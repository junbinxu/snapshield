/**
 * SnapShield Isolated Shadow-DOM Capture Glass, 8-Handle Selection & Zero-Entropy Studio Compositor (content-snap.js)
 * - Full-screen Shadow-DOM interaction glass (`pointer-events: auto`): 0 webpage link jumps, 0 HTML5 drag bugs
 * - Unified Hover Auto-Block + Freehand Drag Selection (zero mode-switching) + 8-handle resizable locked frame
 * - Direct on-selection Frosted-Glass Mosaic editing: click any word/chip or drag any box to blur; click any blur to unblur
 * - 0-bit Anti-Depix solid median-background pixel wipe + Chrome native BarcodeDetector + optional local AI scan
 */
(function () {
  'use strict';

  if (typeof window.__SNAPSHIELD_DESTROY__ === 'function') {
    try { window.__SNAPSHIELD_DESTROY__(); } catch (_) {}
  }

  const registeredWinListeners = [];
  function addWinListener(type, fn, capture) {
    window.addEventListener(type, fn, capture);
    registeredWinListeners.push({ type, fn, capture });
  }
  function removeAllWinListeners() {
    while (registeredWinListeners.length > 0) {
      const it = registeredWinListeners.pop();
      window.removeEventListener(it.type, it.fn, it.capture);
    }
  }

  let lastRightClickPoint = { x: Math.round(window.innerWidth / 2), y: Math.round(window.innerHeight / 2) };
  let hasRecordedRightClick = false;
  function onTrackContextMenu(ev) {
    lastRightClickPoint = { x: ev.clientX, y: ev.clientY };
    hasRecordedRightClick = true;
  }
  addWinListener('contextmenu', onTrackContextMenu, true);

  const hadExtensionRuntimeAtBoot = (function () {
    try {
      return Boolean(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
    } catch (_) {
      return false;
    }
  })();
  function isOrphanedAfterExtensionReload() {
    if (!hadExtensionRuntimeAtBoot) return false;
    try {
      return !(typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id);
    } catch (_) {
      return true;
    }
  }

  const CFG = window.SNAPSHIELD_CONFIG || {};
  const Core = window.SnapShieldRedactor;
  if (!Core) {
    console.error('[SnapShield] Redactor core missing.');
    return;
  }

  function detectBrowserZhFallback() {
    if (typeof CFG.detectBrowserIsZh === 'function') return CFG.detectBrowserIsZh();
    try {
      const extUi = (typeof chrome !== 'undefined' && chrome.i18n?.getUILanguage?.()) || '';
      if (extUi) return /^zh(?:[-_]|$)/i.test(String(extUi).trim());
      const navPrimary = (typeof navigator !== 'undefined' && Array.isArray(navigator.languages) && navigator.languages[0])
        ? navigator.languages[0]
        : (typeof navigator !== 'undefined' ? navigator.language : '');
      if (navPrimary) return /^zh(?:[-_]|$)/i.test(String(navPrimary).trim());
    } catch (_) {}
    return false;
  }

  function isZhActive() {
    const rawPref = state.settings && state.settings.uiLang;
    const pref = (!rawPref || rawPref === 'auto') && typeof window.__SNAPSHIELD_UI_LANG__ === 'string'
      ? window.__SNAPSHIELD_UI_LANG__
      : (rawPref || 'auto');
    if (pref === 'zh') return true;
    if (pref === 'en') return false;
    return detectBrowserZhFallback();
  }

  const DICT_ZH = {
    langBtn: 'EN',
    langTitle: 'Switch interface to English',
    selectTitle: '✂️ 按住左键拖拽框选 · 或单击高亮模块',
    selectLongArmedTitle: '📜 请框选或单击你要长截图的区域（松手即自动向下滚动拼接！）',
    selectFullBtn: '🖥️ 全屏',
    selectWorkbenchBtn: '🖼️ 粘贴图片',
    selectRegionLongBtn: '📜 区域长截图',
    selectRegionLongArmed: '📜 请框选区域...',
    selectLongBtn: '整页长截',
    detectedFmt: (n) => `🛡️ 检出 ${n} 处敏感项`,
    wipedFmt: (n) => `🛡️ 已打码 ${n} 处`,
    editGuideMove: '💡 按住选框内部可直接【拖动位置】· 拖四边/圆点【调整大小】· 点蓝色马赛克取消 · 点下方「🖌️ 手动打码」涂抹新区域',
    editGuideBrush: '🖌️ 手动打码模式：选区内【单击文字】或【拖拽框选】新增打码 · 再点下方「🖌️ 手动打码 ✓」切回拖动选框',
    brushOff: '🖌️ 手动打码',
    brushOn: '🖌️ 手动打码 ✓',
    undo: '↩ 撤销',
    reselect: '🔄 重选',
    styleBtn: '🎨 外观 ▾',
    longDownBtn: '📜 向下长截',
    longDownTitle: '锁定当前框选范围与列宽，自动向下滚动拼接长截图（支持中途改手动滚轮）',
    longRailTitle: '📜 长截图实时拼接',
    longModeManualBtn: '⏸ 改手动滚轮',
    longModeAutoBtn: '▶ 继续自动滚',
    longManualHint: '请在蓝色虚线框内滚动鼠标滚轮 / 触控板，停止滚动自动接图',
    longAutoDoneHint: '已滚到底部（也可继续手动滚轮补截，或点下方完成）',
    longStopBtn: '✓ 完成并预览',
    longProgressFmt: (page, cnt) => `第 ${page} 屏 · 已脱敏 ${cnt} 处`,
    studioUnblurTag: '点击取消打码',
    zoomFitWidth: '🔍 适宽精修 ✓',
    zoomFitAll: '🔍 全图总览',
    backToCrop: '← 返回调选区',
    strict: '💰 隐藏金额 ✓',
    flex: '💰 保留金额',
    staffOn: '👤 账号人名 ✓',
    staffOff: '👤 账号人名',
    qrOn: '📱 二维码 ✓',
    qrOff: '📱 二维码',
    frameOn: '🌈 美化壳 ✓',
    frameRaw: '📄 纯原图',
    macBar: '🍎 顶栏',
    moveGrip: '✥ 拖此移框',
    aiBtn: '✨ AI 识密',
    aiCfgTitle: '切换 AI 平台 / 模型 (支持 14 大国内外与本地平台)',
    aiScanning: '✨ 识密中...',
    aiSaveScan: '保存并识密',
    aiRunLocal: '立即识密',
    previewBtn: '👁️ 成品预览',
    savePng: '⬇ 下载',
    copyNow: '📋 完成并复制',
    copying: '⏳ 生成中...',
    reEditToast: '✏️ 微调',
    studioCopyNow: '📋 确认无误 · 复制图片',
    copiedOk: '✓ 已复制脱敏截图！可直接粘贴',
    copiedFallback: '✓ 已生成脱敏截图',
    studioTip: '💡 打码模式：【点已打码处 = 取消恢复】·【点文字/拖拽 = 补打码】｜切换左侧工具可画红框、箭头、①②③序号与文字批注',
    toolBlur: '🛡️ 打码',
    toolRect: '⬜ 框注',
    toolArrow: '↗ 箭头',
    toolStep: '① 序号',
    toolMark: '🖍️ 荧光',
    toolText: 'T 文字',
    textAnnotPh: '输入批注文字，按回车添加...',
    textAnnotAdd: '添加批注',
    sponsorBadge: '赞助推荐',
    removeAdsBtn: '✨ 去广告/去角标',
    proInlinePh: '输入 Pro 激活码 (如 SSPRO-...) 即刻永久去广告与角标',
    proActivateBtn: '立即激活',
    proBuyBtn: '获取激活码 ($19 终身) ↗',
    done: '关闭'
  };

  const DICT_EN = {
    langBtn: '中',
    langTitle: '切换界面为简体中文',
    selectTitle: '✂️ Drag anywhere to crop · or Single-click a card',
    selectLongArmedTitle: '📜 Drag a box over the area/table to scroll-capture!',
    selectFullBtn: '🖥️ Full',
    selectWorkbenchBtn: '🖼️ Paste Img',
    selectRegionLongBtn: '📜 Area Long Snap',
    selectRegionLongArmed: '📜 Drag Area Now...',
    selectLongBtn: 'Full Long',
    detectedFmt: (n) => `🛡️ ${n} sensitive found`,
    wipedFmt: (n) => `🛡️ ${n} wiped`,
    editGuideMove: '💡 Drag inside box to [Move] · Drag any border/handle to [Resize] · Click blue pill to unblur · Click [🖌️ Brush] to add blur',
    editGuideBrush: '🖌️ Brush Mode ON: [Click word] or [Drag box] inside crop to blur · Click [🖌️ Brush ✓] below to return to Move mode',
    brushOff: '🖌️ Brush',
    brushOn: '🖌️ Brush ✓',
    undo: '↩ Undo',
    reselect: '🔄 Crop',
    styleBtn: '🎨 Style ▾',
    longDownBtn: '📜 Scroll Long',
    longDownTitle: 'Lock current horizontal selection bounds and scroll-stitch downward with live preview',
    longRailTitle: '📜 Live Long Stitch',
    longModeManualBtn: '⏸ Manual Wheel',
    longModeAutoBtn: '▶ Auto Scroll',
    longManualHint: 'Scroll your mouse wheel / trackpad inside the dashed box to stitch',
    longAutoDoneHint: 'Reached bottom (scroll wheel for more, or click Finish below)',
    longStopBtn: '✓ Finish & Preview',
    longProgressFmt: (page, cnt) => `Page ${page} · ${cnt} wiped`,
    studioUnblurTag: 'Click to Unblur',
    zoomFitWidth: '🔍 100% Width ✓',
    zoomFitAll: '🔍 Fit All',
    backToCrop: '← Adjust Crop',
    strict: '💰 Money ✓',
    flex: '💰 Keep $',
    staffOn: '👤 Staff ✓',
    staffOff: '👤 Staff',
    qrOn: '📱 QR ✓',
    qrOff: '📱 QR',
    frameOn: '🌈 Frame ✓',
    frameRaw: '📄 Raw',
    macBar: '🍎 Bar',
    moveGrip: '✥ Move',
    aiBtn: '✨ AI Scan',
    aiCfgTitle: 'Switch AI Provider / Model (14 Global, CN & Local LLMs)',
    aiScanning: '✨ Scanning...',
    aiSaveScan: 'Save & Scan',
    aiRunLocal: 'Scan Now',
    previewBtn: '👁️ Preview',
    savePng: '⬇ Save',
    copyNow: '📋 Copy PNG',
    copying: '⏳ Exporting...',
    reEditToast: '✏️ Edit',
    studioCopyNow: '📋 Confirm & Copy PNG',
    copiedOk: '✓ Redacted PNG Copied!',
    copiedFallback: '✓ Ready to Download / Copy',
    studioTip: '💡 Blur tool: [Click blurred pill = Unblur] · [Click/Drag = Add Blur] | Switch tools to draw Boxes, Arrows, ①②③ Steps & Text',
    toolBlur: '🛡️ Blur',
    toolRect: '⬜ Box',
    toolArrow: '↗ Arrow',
    toolStep: '① Step',
    toolMark: '🖍️ Marker',
    toolText: 'T Text',
    textAnnotPh: 'Type callout text & press Enter...',
    textAnnotAdd: 'Add Text',
    sponsorBadge: 'Sponsored',
    removeAdsBtn: '✨ Remove Ads',
    proInlinePh: 'Enter Pro License Key (e.g. SSPRO-...) for lifetime Ad-Free & Zero-Badge',
    proActivateBtn: 'Activate',
    proBuyBtn: 'Get Lifetime Key ($19) ↗',
    done: 'Close'
  };

  const I18N = new Proxy({}, {
    get(_target, prop) {
      return (isZhActive() ? DICT_ZH : DICT_EN)[prop];
    }
  });

  const state = {
    stage: 'closed', // 'closed' | 'selecting' | 'editing' | 'studio'
    open: false,
    studioOpen: false,
    studioFitWidth: false,
    brushMode: false,
    pendingLongAfterSelect: false,
    capturing: false,
    longScrollStopRequested: false,
    longScrollCancelled: false,
    longManualMode: false,
    isPro: false,
    lastFramedThemeId: 'sonoma-aurora',
    customToolbarPos: null, // { left, top } when user drags toolbar manually
    settings: Object.assign({}, CFG.DEFAULT_SETTINGS),
    redactions: [],     // { id, anchorKey, x, y, w, h, category, label, exempt, manual }
    manualRects: [],    // Persistent manual boxes added by user
    annotations: [],    // Vector Studio annotations: { id, kind: 'rect'|'arrow'|'step'|'highlight'|'text', x1, y1, x2, y2, color, text }
    studioTool: 'blur', // 'blur' | 'rect' | 'arrow' | 'step' | 'highlight' | 'text'
    studioColor: '#ef4444',
    pendingTextPt: null,
    exemptAnchorKeys: new Set(), // Persistent geometric keys exempted by user across rescans
    historyStack: [],   // Unified Undo stack: { kind: 'add_manual', id } | { kind: 'remove_manual', item } | { kind: 'toggle_exempt', id, anchorKey, prevExempt }
    snappedEl: null,
    snapStack: [],
    snapStackIdx: 0,
    hoverRect: null,
    lockedRect: null,   // { x, y, w, h } in viewport CSS coordinates
    lockedEl: null,
    hoverTokenRect: null,
    studioSession: null,
    lastMouseX: Math.round(window.innerWidth / 2),
    lastMouseY: Math.round(window.innerHeight / 2)
  };

  let hostEl = null;
  let shadow = null;
  let els = {};
  let nextItemId = 1;
  let qrDomScanToken = 0;
  const uiClickMap = new WeakMap();

  function bindUiClick(el, fn) {
    if (el && typeof fn === 'function') uiClickMap.set(el, fn);
  }
  function invokeUiClick(el, ev) {
    const fn = el && uiClickMap.get(el);
    if (fn && !el.disabled) return fn(ev);
  }

  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  async function loadStorageState() {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      try {
        const data = await chrome.storage.local.get(['snapshield_license', 'snapshield_settings']);
        state.isPro = Boolean(data.snapshield_license && data.snapshield_license.active);
        state.settings = Object.assign({}, CFG.DEFAULT_SETTINGS, data.snapshield_settings || {});
      } catch (_) {}
    }
  }

  async function persistSettingsPatch(patch) {
    Object.assign(state.settings, patch);
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      try {
        await chrome.storage.local.set({ snapshield_settings: state.settings });
      } catch (_) {}
    }
  }

  // ==========================================================================
  // 1. Geometry, Visibility, Overflow Clipping & Occlusion Helpers
  // ==========================================================================

  function intersectRects(a, b) {
    if (!a || !b) return null;
    const x1 = Math.max(a.x, b.x);
    const y1 = Math.max(a.y, b.y);
    const x2 = Math.min(a.x + a.w, b.x + b.w);
    const y2 = Math.min(a.y + a.h, b.y + b.h);
    if (x2 <= x1 || y2 <= y1) return null;
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }

  function clampSelectionRect(r) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const x = Math.max(0, Math.min(vw - 32, Math.round(r.x)));
    const y = Math.max(0, Math.min(vh - 28, Math.round(r.y)));
    const w = Math.max(32, Math.min(vw - x, Math.round(r.w)));
    const h = Math.max(28, Math.min(vh - y, Math.round(r.h)));
    return { x, y, w, h };
  }

  function pointInRect(px, py, r, pad) {
    if (!r) return false;
    const p = pad || 0;
    return px >= r.x - p && px <= r.x + r.w + p && py >= r.y - p && py <= r.y + r.h + p;
  }

  function computeVisibleClippedRect(domRect, anchorEl) {
    if (!domRect || domRect.width < 2 || domRect.height < 2) return null;
    let curRect = { x: domRect.left, y: domRect.top, w: domRect.width, h: domRect.height };
    curRect = intersectRects(curRect, { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight });
    if (!curRect || curRect.w < 3 || curRect.h < 3) return null;

    let el = anchorEl;
    while (el && el.nodeType === 1 && el !== document.documentElement) {
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) {
        return null;
      }
      if (el !== anchorEl && el !== document.body) {
        const ox = cs.overflowX;
        const oy = cs.overflowY;
        if (ox !== 'visible' || oy !== 'visible') {
          const er = el.getBoundingClientRect();
          curRect = intersectRects(curRect, {
            x: ox !== 'visible' ? er.left : -1e5,
            y: oy !== 'visible' ? er.top : -1e5,
            w: ox !== 'visible' ? er.width : 2e5,
            h: oy !== 'visible' ? er.height : 2e5
          });
          if (!curRect || curRect.w < 3 || curRect.h < 3) return null;
        }
      }
      el = el.parentElement;
    }
    return curRect;
  }

  let measureCtx = null;
  function measureInputTextWidthPx(text, computedStyle) {
    if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
    const fontSize = parseFloat(computedStyle.fontSize) || 14;
    measureCtx.font =
      computedStyle.font ||
      `${computedStyle.fontWeight || 400} ${fontSize}px ${computedStyle.fontFamily || 'sans-serif'}`;
    const letterSpacing = parseFloat(computedStyle.letterSpacing) || 0;
    return measureCtx.measureText(text).width + Math.max(0, text.length - 1) * letterSpacing;
  }

  function hostElementFromPoint(px, py) {
    const cx = Math.min(window.innerWidth - 2, Math.max(2, px));
    const cy = Math.min(window.innerHeight - 2, Math.max(2, py));
    if (document.elementsFromPoint) {
      const stack = document.elementsFromPoint(cx, cy);
      for (let i = 0; i < stack.length; i++) {
        const el = stack[i];
        if (el && el !== hostEl && !(hostEl && hostEl.contains(el))) return el;
      }
      return null;
    }
    return document.elementFromPoint(cx, cy);
  }

  function isPointForeignOccluded(px, py, anchorEl) {
    const topEl = hostElementFromPoint(px, py);
    if (!topEl) return false;
    if (anchorEl === topEl || anchorEl.contains(topEl) || topEl.contains(anchorEl)) return false;
    if (anchorEl.parentElement && anchorEl.parentElement.contains(topEl)) {
      const topPos = window.getComputedStyle(topEl).position;
      if (topPos !== 'fixed' && topPos !== 'sticky') return false;
    }
    return true;
  }

  function isOccludedByOverlay(rect, anchorEl) {
    if (!anchorEl) return false;
    const midY = rect.y + rect.h * 0.5;
    return (
      isPointForeignOccluded(rect.x + rect.w * 0.2, midY, anchorEl) &&
      isPointForeignOccluded(rect.x + rect.w * 0.5, midY, anchorEl) &&
      isPointForeignOccluded(rect.x + rect.w * 0.8, midY, anchorEl)
    );
  }

  // ==========================================================================
  // 2. Read-Only DOM Sensitive Span, Avatar+Author, Iframe & Native QR Scanner
  // ==========================================================================

  function fnv1aShort(str) {
    const s = String(str || '').trim();
    if (!s) return '0';
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return (h >>> 0).toString(36);
  }

  function makeAutoAnchorKey(category, r, textVal) {
    const fp = textVal ? fnv1aShort(textVal) : `${Math.round(r.w / 6)}`;
    return `${category}:${fp}:${Math.round(r.x / 8)}:${Math.round(r.y / 8)}`;
  }

  function collectViewportSensitiveItems(customScanOpts, scopeFilterRect) {
    const found = [];
    const avatarEls = [];
    const qrCandidateEls = [];
    const aiCandidates = [];
    const seenAiTexts = new Map();
    const scanOpts = Object.assign(
      {
        profile: state.settings.redactionProfile || 'strict',
        redactEnterpriseStaff: state.settings.redactEnterpriseStaff !== false,
        customWords: state.settings.customWords || []
      },
      customScanOpts || {}
    );

    const activeManualBoxes = state.manualRects.filter((m) => !m.exempt);

    function walkRoot(rootNode, offsetX, offsetY, frameClipBox) {
      if (!rootNode) return;
      const docRef = rootNode.ownerDocument || (rootNode.nodeType === 9 ? rootNode : document);
      const winRef = docRef.defaultView || window;
      const range = docRef.createRange();

      const shiftRect = (domR) => ({
        left: domR.left + offsetX,
        top: domR.top + offsetY,
        right: domR.right + offsetX,
        bottom: domR.bottom + offsetY,
        width: domR.width,
        height: domR.height
      });

      const clipInFrame = (domRect, anchorEl) => {
        if (!domRect || domRect.width < 2 || domRect.height < 2) return null;
        let cur = offsetX === 0 && offsetY === 0
          ? computeVisibleClippedRect(domRect, anchorEl)
          : {
              x: domRect.left + offsetX,
              y: domRect.top + offsetY,
              w: domRect.width,
              h: domRect.height
            };
        if (!cur) return null;
        if (frameClipBox) {
          cur = intersectRects(cur, frameClipBox);
          if (!cur || cur.w < 3 || cur.h < 3) return null;
        }
        cur = intersectRects(cur, { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight });
        return cur && cur.w >= 3 && cur.h >= 3 ? cur : null;
      };

      const walker = docRef.createTreeWalker(
        rootNode,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
        {
          acceptNode(node) {
            if (node === hostEl) return NodeFilter.FILTER_REJECT;
            if (node.nodeType === 1) {
              const tag = node.tagName;
              if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG' || tag === 'TEMPLATE') {
                return NodeFilter.FILTER_REJECT;
              }
              return NodeFilter.FILTER_ACCEPT;
            }
            if (avatarEls.length > 0 && node.parentElement) {
              for (let a = 0; a < avatarEls.length; a++) {
                if (avatarEls[a].contains(node)) return NodeFilter.FILTER_REJECT;
              }
            }
            return NodeFilter.FILTER_ACCEPT;
          }
        }
      );

      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeType === 1) {
          const tag = node.tagName;

          // Recurse into open Shadow DOMs on host page (e.g. Web Components / Micro-Frontends)
          if (node !== hostEl && node.shadowRoot) {
            walkRoot(node.shadowRoot, offsetX, offsetY, frameClipBox);
          }

          if ((tag === 'IMG' || tag === 'CANVAS') && offsetX === 0 && offsetY === 0 && (customScanOpts?.collectAllCategories || state.settings.redactQrBarcodes !== false)) {
            const qrR = node.getBoundingClientRect();
            if (qrR.width >= 36 && qrR.width <= 460 && qrR.height >= 36 && qrR.height <= 460 && qrR.bottom > 0 && qrR.top < window.innerHeight) {
              if (!scopeFilterRect || intersectRects({ x: qrR.left, y: qrR.top, w: qrR.width, h: qrR.height }, scopeFilterRect)) {
                qrCandidateEls.push(node);
              }
            }
          }

          if (scanOpts.redactEnterpriseStaff) {
            const cls = typeof node.className === 'string' ? node.className : '';
            const testId = node.getAttribute('data-testid') || '';
            const alt = node.getAttribute('alt') || '';
            const src = tag === 'IMG' ? (node.getAttribute('src') || '') : '';
            const isAvatarEl =
              !/(?:logo|brand|app-icon|emoji)/i.test(cls) &&
              (/(?:^|[\s_-])avatar(?:$|[\s_-])/i.test(cls) ||
                /(?:arco|ant|semi|el|mui|byte|lark|feishu|gl|gh)-avatar/i.test(cls) ||
                /avatar/i.test(testId) ||
                (tag === 'IMG' && /(?:avatar|头像|portrait|profile[-_]?pic)/i.test(alt + ' ' + cls + ' ' + src)));

            if (isAvatarEl && !avatarEls.some((a) => a.contains(node))) {
              const ar = node.getBoundingClientRect();
              if (ar.width >= 15 && ar.width <= 68 && ar.height >= 15 && ar.height <= 68 && Math.abs(ar.width - ar.height) <= 14) {
                const clipped = clipInFrame(ar, node);
                if (clipped && (!scopeFilterRect || intersectRects(clipped, scopeFilterRect)) && (offsetX !== 0 || !isOccludedByOverlay(clipped, node))) {
                  avatarEls.push(node);
                  found.push({
                    id: nextItemId++,
                    x: clipped.x,
                    y: clipped.y,
                    w: clipped.w,
                    h: clipped.h,
                    category: 'avatar',
                    label: isZhActive() ? '员工头像' : 'Staff Avatar',
                    textFp: src || alt || 'avatar',
                    exempt: false,
                    manual: false
                  });

                  const candContainers = [node.parentElement, node.parentElement?.parentElement].filter(Boolean);
                  for (let ci = 0; ci < candContainers.length; ci++) {
                    const box = candContainers[ci];
                    const tw = docRef.createTreeWalker(box, NodeFilter.SHOW_TEXT);
                    let tn;
                    let paired = false;
                    while ((tn = tw.nextNode())) {
                      if (node.contains(tn)) continue;
                      const txt = (tn.nodeValue || '').trim();
                      if (txt.length < 2 || txt.length > 32) continue;
                      if (/^(?:opened|merged|closed|created|updated|by|at|on|in|ago|\d+.*ago|手动触发|自动触发|定时触发|重新运行触发|成功|失败|-|·|\|)$/i.test(txt)) {
                        continue;
                      }
                      try {
                        range.selectNodeContents(tn);
                        const tr = range.getBoundingClientRect();
                        if (
                          tr.width >= 8 &&
                          tr.width <= 220 &&
                          Math.abs((tr.top + tr.height * 0.5) - (ar.top + ar.height * 0.5)) <= 22 &&
                          tr.left >= ar.right - 6 &&
                          tr.left - ar.right <= 42
                        ) {
                          const nameClip = clipInFrame(tr, tn.parentElement || box);
                          if (nameClip && (!scopeFilterRect || intersectRects(nameClip, scopeFilterRect)) && (offsetX !== 0 || !isOccludedByOverlay(nameClip, tn.parentElement || box))) {
                            found.push({
                              id: nextItemId++,
                              x: nameClip.x,
                              y: nameClip.y,
                              w: nameClip.w,
                              h: nameClip.h,
                              category: 'staff',
                              label: isZhActive() ? '关联姓名/账号' : 'Author Name',
                              textFp: txt,
                              exempt: false,
                              manual: false
                            });
                            paired = true;
                            break;
                          }
                        }
                      } catch (_) {}
                    }
                    if (paired) break;
                  }
                  continue;
                }
              }
            }
          }

          if (tag === 'INPUT' || tag === 'TEXTAREA') {
            const type = (node.getAttribute('type') || 'text').toLowerCase();
            if (type === 'hidden' || type === 'submit' || type === 'button' || type === 'checkbox' || type === 'radio') {
              continue;
            }
            const val = node.value || node.getAttribute('value') || '';
            if (!val) continue;
            const isPwd = type === 'password';
            const ctx = Core.extractElementContext(node);
            const spans = Core.findSensitiveSpans(val, ctx, Object.assign({}, scanOpts, { isPasswordInput: isPwd }));
            if (spans.length > 0) {
              const r = node.getBoundingClientRect();
              const cs = winRef.getComputedStyle(node);
              const pl = parseFloat(cs.paddingLeft) || 8;
              const pr = parseFloat(cs.paddingRight) || 8;
              const pt = parseFloat(cs.paddingTop) || 4;
              const pb = parseFloat(cs.paddingBottom) || 4;
              const bl = parseFloat(cs.borderLeftWidth) || 1;
              const bt = parseFloat(cs.borderTopWidth) || 1;
              const fontSize = parseFloat(cs.fontSize) || 14;
              const innerLeft = r.left + bl + pl;
              const availW = Math.max(16, r.width - pl - pr - bl * 2);
              const availH = Math.max(14, r.height - pt - pb - bt * 2);

              let boxLeft = innerLeft - 2;
              let boxWidth = availW + 4;
              let boxTop = r.top + bt + pt;
              let boxHeight = availH;
              if (tag === 'INPUT') {
                const measuredRaw = measureInputTextWidthPx(val, cs);
                const measuredBullets = isPwd ? measureInputTextWidthPx('•'.repeat(val.length), cs) : 0;
                const trueTextW = Math.min(availW, Math.max(38, Math.ceil(Math.max(measuredRaw, measuredBullets) + 10)));
                const align = (cs.textAlign || 'left').toLowerCase();
                const isRtl = cs.direction === 'rtl';
                if (align === 'right' || (align === 'end' && !isRtl) || (align === 'start' && isRtl)) {
                  boxLeft = innerLeft + availW - trueTextW - 2;
                } else if (align === 'center') {
                  boxLeft = innerLeft + (availW - trueTextW) * 0.5 - 2;
                }
                boxWidth = Math.min(availW + 4, trueTextW + 4);
                // Vertically center on tall <input> fields so centered text is never half-exposed!
                boxHeight = Math.min(availH, Math.max(16, fontSize * 1.52));
                boxTop = r.top + bt + pt + Math.max(0, (availH - boxHeight) * 0.5);
              }

              const subDomRect = { left: boxLeft, top: boxTop, width: boxWidth, height: boxHeight };
              const clipped = clipInFrame(subDomRect, node);
              if (clipped && (!scopeFilterRect || intersectRects(clipped, scopeFilterRect)) && (offsetX !== 0 || !isOccludedByOverlay(clipped, node))) {
                found.push({
                  id: nextItemId++,
                  x: clipped.x,
                  y: clipped.y,
                  w: clipped.w,
                  h: clipped.h,
                  category: spans[0].category,
                  label: spans[0].label,
                  textFp: val,
                  exempt: false,
                  manual: false
                });
              }
            }
          }

          if (tag === 'IFRAME') {
            let walkedSameOrigin = false;
            try {
              if (node.contentDocument && node.contentDocument.body) {
                const fr = node.getBoundingClientRect();
                const cs = winRef.getComputedStyle(node);
                const bl = parseFloat(cs.borderLeftWidth) || 0;
                const bt = parseFloat(cs.borderTopWidth) || 0;
                const fClip = clipInFrame(fr, node);
                if (fClip) {
                  walkRoot(node.contentDocument.body, offsetX + fr.left + bl, offsetY + fr.top + bt, fClip);
                  walkedSameOrigin = true;
                }
              }
            } catch (_) {}

            if (!walkedSameOrigin && state.settings.shieldCrossOriginIframes !== false) {
              const src = node.getAttribute('src') || '';
              if (src && !src.startsWith('about:') && !src.startsWith('javascript:')) {
                try {
                  const u = new URL(src, window.location.href);
                  const isCrossOrigin = u.origin !== window.location.origin;
                  const hostRisky =
                    (CFG.HIGH_RISK_IFRAME_HOSTS || []).some((h) => u.hostname === h || u.hostname.endsWith('.' + h)) ||
                    /(?:stripe|paypal|checkout|payment|billing|card|auth)/i.test(u.hostname + u.pathname);
                  if (isCrossOrigin && hostRisky) {
                    const clipped = clipInFrame(node.getBoundingClientRect(), node);
                    if (clipped && (!scopeFilterRect || intersectRects(clipped, scopeFilterRect))) {
                      found.push({
                        id: nextItemId++,
                        x: clipped.x,
                        y: clipped.y,
                        w: clipped.w,
                        h: clipped.h,
                        category: 'iframe_shield',
                        label: 'Payment Frame',
                        textFp: u.hostname,
                        exempt: false,
                        manual: false
                      });
                    }
                  }
                } catch (_) {}
              }
            }
          }
        } else if (node.nodeType === 3) {
          const raw = node.nodeValue;
          // Allow 2-char strings so 2-character Chinese real names ("张三", "任浩") & 2-char custom terms are never skipped!
          if (!raw || raw.length < 2 || !/\S/.test(raw)) continue;
          const parentEl = node.parentElement;
          if (!parentEl) continue;

          const pr = shiftRect(parentEl.getBoundingClientRect());
          if (pr.bottom < 0 || pr.top > window.innerHeight || pr.right < 0 || pr.left > window.innerWidth || pr.width < 2) {
            continue;
          }
          if (scopeFilterRect && !intersectRects({ x: pr.left, y: pr.top, w: pr.width, h: pr.height }, scopeFilterRect)) {
            continue;
          }

          const ctx = Core.extractElementContext(parentEl);
          const spans = Core.findSensitiveSpans(raw, ctx, scanOpts);
          if (spans.length > 0) {
            for (let i = 0; i < spans.length; i++) {
              const sp = spans[i];
              const matchedVal = raw.slice(sp.start, sp.end);
              try {
                range.setStart(node, sp.start);
                range.setEnd(node, sp.end);
                const rects = range.getClientRects();
                for (let k = 0; k < rects.length; k++) {
                  const clipped = clipInFrame(rects[k], parentEl);
                  if (clipped && (!scopeFilterRect || intersectRects(clipped, scopeFilterRect)) && (offsetX !== 0 || !isOccludedByOverlay(clipped, parentEl))) {
                    found.push({
                      id: nextItemId++,
                      x: clipped.x,
                      y: clipped.y,
                      w: clipped.w,
                      h: clipped.h,
                      category: sp.category,
                      label: sp.label,
                      textFp: matchedVal,
                      exempt: false,
                      manual: false
                    });
                  }
                }
              } catch (_) {}
            }
          } else if (customScanOpts?.collectAiCandidates) {
            const trimmed = raw.trim();
            if (trimmed.length >= 3 && trimmed.length <= 90 && !/^[\d\s.,:%+-/]+$/.test(trimmed) && !/^(?:No\.\d+|\d+[hms]\d+.*)$/i.test(trimmed)) {
              try {
                range.selectNodeContents(node);
                const rects = range.getClientRects();
                const clippedList = [];
                for (let k = 0; k < rects.length; k++) {
                  const c = clipInFrame(rects[k], parentEl);
                  if (c && (!scopeFilterRect || intersectRects(c, scopeFilterRect)) && (offsetX !== 0 || !isOccludedByOverlay(c, parentEl))) {
                    const alreadyManuallyCovered = activeManualBoxes.some((mb) => Boolean(intersectRects(mb, c)));
                    if (!alreadyManuallyCovered) clippedList.push(c);
                  }
                }
                if (clippedList.length > 0) {
                  if (!seenAiTexts.has(trimmed)) {
                    seenAiTexts.set(trimmed, clippedList);
                    aiCandidates.push({ text: trimmed, rects: clippedList });
                  } else {
                    seenAiTexts.get(trimmed).push(...clippedList);
                  }
                }
              } catch (_) {}
            }
          }
        }
      }
    }

    walkRoot(document.body || document.documentElement, 0, 0, null);
    return { found, qrCandidateEls, aiCandidates };
  }

  function scanViewportRedactions() {
    if (state.studioOpen && state.studioSession && state.studioSession.isFrozenSnapshot) {
      syncFrozenCategoryToggles();
      renderAllUiState();
      return;
    }

    const { found, qrCandidateEls } = collectViewportSensitiveItems();

    const prevAutoIdMap = new Map();
    for (let i = 0; i < state.redactions.length; i++) {
      const old = state.redactions[i];
      if (!old.manual && old.anchorKey) {
        prevAutoIdMap.set(old.anchorKey, old.id);
      }
    }

    const deduped = [];
    for (let i = 0; i < found.length; i++) {
      const cur = found[i];
      const dup = deduped.some(
        (d) =>
          Math.abs(d.x - cur.x) <= 5 &&
          Math.abs(d.y - cur.y) <= 5 &&
          Math.abs(d.w - cur.w) <= 8 &&
          Math.abs(d.h - cur.h) <= 8
      );
      if (!dup) {
        const aKey = makeAutoAnchorKey(cur.category, cur, cur.textFp);
        cur.anchorKey = aKey;
        if (prevAutoIdMap.has(aKey)) cur.id = prevAutoIdMap.get(aKey);
        if (state.exemptAnchorKeys.has(aKey)) cur.exempt = true;
        deduped.push(cur);
      }
    }

    for (let i = 0; i < state.manualRects.length; i++) {
      deduped.push(Object.assign({}, state.manualRects[i]));
    }

    state.redactions = deduped;
    renderAllUiState();

    // Async background pass: detect live QR codes in <img>/<canvas> via Chrome native BarcodeDetector!
    if (qrCandidateEls.length > 0 && typeof self.BarcodeDetector === 'function') {
      const token = ++qrDomScanToken;
      (async () => {
        try {
          const det = new self.BarcodeDetector();
          let addedQr = false;
          for (let qi = 0; qi < Math.min(12, qrCandidateEls.length); qi++) {
            if (token !== qrDomScanToken) return;
            const el = qrCandidateEls[qi];
            try {
              const codes = await det.detect(el);
              if (codes && codes.length > 0) {
                const er = el.getBoundingClientRect();
                const natW = el.naturalWidth || el.width || er.width;
                const natH = el.naturalHeight || el.height || er.height;
                const sx = er.width / Math.max(1, natW);
                const sy = er.height / Math.max(1, natH);
                for (let ci = 0; ci < codes.length; ci++) {
                  const bb = codes[ci].boundingBox;
                  const qRect = bb && bb.width >= 8
                    ? { left: er.left + bb.x * sx, top: er.top + bb.y * sy, width: bb.width * sx, height: bb.height * sy }
                    : er;
                  const clipped = computeVisibleClippedRect(qRect, el);
                  if (clipped) {
                    const exists = state.redactions.some(
                      (r) => Math.abs(r.x - clipped.x) < 10 && Math.abs(r.y - clipped.y) < 10
                    );
                    if (!exists) {
                      const qrKey = makeAutoAnchorKey('qrcode', clipped);
                      const reusedId = prevAutoIdMap.has(qrKey) ? prevAutoIdMap.get(qrKey) : nextItemId++;
                      const isQrExempt = state.exemptAnchorKeys.has(qrKey) || state.settings.redactQrBarcodes === false;
                      state.redactions.push({
                        id: reusedId,
                        anchorKey: qrKey,
                        x: clipped.x,
                        y: clipped.y,
                        w: clipped.w,
                        h: clipped.h,
                        category: 'qrcode',
                        label: isZhActive() ? '二维码/条码' : 'QR/Barcode',
                        exempt: isQrExempt,
                        manual: false
                      });
                      addedQr = true;
                    }
                  }
                }
              }
            } catch (_) {}
          }
          if (addedQr && token === qrDomScanToken) {
            renderAllUiState();
            if (state.studioOpen) refreshStudioPreview();
          }
        } catch (_) {}
      })();
    }
  }

  // ==========================================================================
  // 3. Smart Block Candidate Finder (Skips Tiny Inline Tags, Clips Tall Blocks)
  // ==========================================================================

  const INLINE_SKIP_TAGS = new Set([
    'SPAN', 'CODE', 'A', 'STRONG', 'B', 'EM', 'I', 'SMALL', 'TIME', 'LABEL', 'KBD', 'SUB', 'SUP', 'MARK', 'ABBR', 'CITE', 'Q', 'BR', 'WBR', 'IMG', 'SVG', 'PATH', 'INPUT', 'BUTTON'
  ]);

  function getVisibleBlockRect(el) {
    if (!el || el === document.body || el === document.documentElement || el === hostEl) return null;
    if (INLINE_SKIP_TAGS.has(el.tagName)) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 160 || r.height < 42) return null;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const vis = intersectRects(
      { x: r.left, y: r.top, w: r.width, h: r.height },
      { x: 4, y: 4, w: vw - 8, h: vh - 8 }
    );
    if (!vis || vis.w < 150 || vis.h < 40) return null;
    if (vis.w > vw * 0.97 && vis.h > vh * 0.95) return null;
    return vis;
  }

  function scoreBlockCandidate(el) {
    const tag = el.tagName;
    if (tag === 'TABLE' || tag === 'ARTICLE' || tag === 'DIALOG' || tag === 'FORM' || tag === 'PRE' || tag === 'BLOCKQUOTE' || tag === 'ASIDE') {
      return 3;
    }
    const role = el.getAttribute('role') || '';
    const cls = typeof el.className === 'string' ? el.className : '';
    if (
      role === 'dialog' ||
      role === 'region' ||
      role === 'table' ||
      role === 'tabpanel' ||
      /(?:\b|_|-)(?:card|panel|modal|drawer|widget|box|table|chart|metric|kpi|stat|tile|sheet|markdown|md|description|detail|comment|diff|pipeline|mr|issue)(?:\b|_|-)/i.test(cls)
    ) {
      return 3;
    }
    const cs = window.getComputedStyle(el);
    const hasBg = cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
    const hasBorder =
      (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none') ||
      (parseFloat(cs.borderBottomWidth) > 0 && cs.borderBottomStyle !== 'none');
    const hasShadow = cs.boxShadow && cs.boxShadow !== 'none';
    const hasRadius = parseFloat(cs.borderTopLeftRadius) >= 4;
    if ((hasBg && (hasBorder || hasShadow || hasRadius)) || (hasBorder && hasRadius) || hasShadow) {
      return 3;
    }
    if (tag === 'SECTION' || tag === 'DIV' || tag === 'MAIN' || tag === 'UL' || tag === 'OL') {
      return 1;
    }
    return 0;
  }

  function buildSnapChainFromPoint(clientX, clientY) {
    const startEl = hostElementFromPoint(clientX, clientY);
    if (!startEl) return [];

    const tier3 = [];
    const tier1 = [];
    let cur = startEl;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const vis = getVisibleBlockRect(cur);
      if (vis) {
        const sc = scoreBlockCandidate(cur);
        const list = sc >= 3 ? tier3 : sc >= 1 ? tier1 : null;
        if (list) {
          const prev = list[list.length - 1];
          if (!prev || Math.abs(prev.rect.w - vis.w) > 10 || Math.abs(prev.rect.h - vis.h) > 10) {
            list.push({ el: cur, rect: vis });
          }
        }
      }
      cur = cur.parentElement;
    }

    const combined = tier3.length > 0 ? tier3.concat(tier1) : tier1;
    return combined;
  }

  function smartFindTokenRectAtViewportPoint(vpX, vpY) {
    let resultRect = null;
    try {
      const hitEl = hostElementFromPoint(vpX, vpY);
      // Pierce through captureGlass/layerBoxes WITHOUT hiding hostEl or selectionFrame!
      const prevGlassDisplay = els.captureGlass ? els.captureGlass.style.display : '';
      const prevPillsPe = els.layerBoxes ? els.layerBoxes.style.pointerEvents : '';
      if (els.captureGlass) els.captureGlass.style.display = 'none';
      if (els.layerBoxes) els.layerBoxes.style.pointerEvents = 'none';
      let caret = null;
      try {
        caret = document.caretRangeFromPoint ? document.caretRangeFromPoint(vpX, vpY) : null;
      } finally {
        if (els.captureGlass) els.captureGlass.style.display = prevGlassDisplay;
        if (els.layerBoxes) els.layerBoxes.style.pointerEvents = prevPillsPe;
      }

      if (hitEl && hitEl !== document.body && hitEl !== document.documentElement) {
        const hr = hitEl.getBoundingClientRect();
        const tag = hitEl.tagName;
        const isCompactInline =
          hr.width >= 10 &&
          hr.width <= 300 &&
          hr.height >= 10 &&
          hr.height <= 42 &&
          /^(?:CODE|A|SPAN|STRONG|B|EM|KBD|IMG|LABEL|TIME|TD|TH)$/.test(tag);
        if (isCompactInline) {
          resultRect = { x: hr.left, y: hr.top, w: hr.width, h: hr.height };
        }
      }

      if (!resultRect && caret && caret.startContainer && caret.startContainer.nodeType === 3) {
        const tn = caret.startContainer;
        const str = tn.nodeValue || '';
        if (str.trim().length > 0) {
          const delimRe = /[\s,，。；：、()（）【】「」『』《》<>|·/—]/;
          let s = Math.min(str.length - 1, Math.max(0, caret.startOffset));
          if (delimRe.test(str[s]) && s > 0 && !delimRe.test(str[s - 1])) s--;
          let left = s;
          let right = s + 1;
          while (left > 0 && !delimRe.test(str[left - 1]) && s - left < 28) left--;
          while (right < str.length && !delimRe.test(str[right]) && right - s < 28) right++;
          if (right > left) {
            const r = document.createRange();
            r.setStart(tn, left);
            r.setEnd(tn, right);
            const wr = r.getBoundingClientRect();
            if (wr.width >= 6 && wr.height >= 8) {
              resultRect = { x: wr.left, y: wr.top, w: wr.width, h: wr.height };
            }
          }
        }
      }

      if (!resultRect && hitEl && hitEl !== document.body && hitEl !== document.documentElement) {
        const hr = hitEl.getBoundingClientRect();
        if (hr.width >= 12 && hr.width <= 460 && hr.height >= 10 && hr.height <= 64) {
          resultRect = { x: hr.left, y: hr.top, w: hr.width, h: hr.height };
        }
      }
    } catch (_) {}

    if (!resultRect) {
      resultRect = { x: vpX - 40, y: vpY - 11, w: 80, h: 22 };
    }
    return resultRect;
  }

  // ==========================================================================
  // 4. Zero-Entropy Pixel Wipe & macOS Studio Wallpaper Compositor
  // ==========================================================================

  function medianOf(arr) {
    if (arr.length === 0) return 245;
    const sorted = arr.slice().sort((a, b) => a - b);
    return sorted[sorted.length >> 1];
  }

  function samplePerimeterMedianRgb(ctx, W, H, rx, ry, rw, rh) {
    const rs = [], gs = [], bs = [];
    const pad = 3;
    const pts = [
      [rx - pad, ry + rh * 0.25], [rx - pad, ry + rh * 0.75],
      [rx + rw + pad, ry + rh * 0.25], [rx + rw + pad, ry + rh * 0.75],
      [rx + rw * 0.2, ry - pad], [rx + rw * 0.5, ry - pad], [rx + rw * 0.8, ry - pad],
      [rx + rw * 0.2, ry + rh + pad], [rx + rw * 0.5, ry + rh + pad], [rx + rw * 0.8, ry + rh + pad]
    ];
    for (let i = 0; i < pts.length; i++) {
      const sx = Math.min(W - 1, Math.max(0, Math.round(pts[i][0])));
      const sy = Math.min(H - 1, Math.max(0, Math.round(pts[i][1])));
      try {
        const d = ctx.getImageData(sx, sy, 1, 1).data;
        if (d[3] > 20) {
          rs.push(d[0]);
          gs.push(d[1]);
          bs.push(d[2]);
        }
      } catch (_) {}
    }
    return { r: medianOf(rs), g: medianOf(gs), b: medianOf(bs) };
  }

  function roundRectPath(ctx, x, y, w, h, rad) {
    const r = Math.max(0, Math.min(rad, w * 0.5, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function applyZeroEntropyFrostedRedactions(cardCanvas, cropCssRect, scaleX, scaleY) {
    const ctx = cardCanvas.getContext('2d', { willReadFrequently: true });
    const W = cardCanvas.width;
    const H = cardCanvas.height;
    let appliedCount = 0;

    for (let i = 0; i < state.redactions.length; i++) {
      const item = state.redactions[i];
      if (item.exempt || item.categoryDisabled) continue;
      const inter = intersectRects(item, cropCssRect);
      if (!inter || inter.w < 2 || inter.h < 2) continue;

      const rx = Math.max(0, Math.floor((inter.x - cropCssRect.x) * scaleX - 2 * scaleX));
      const ry = Math.max(0, Math.floor((inter.y - cropCssRect.y) * scaleY - 1 * scaleY));
      const rw = Math.min(W - rx, Math.ceil(inter.w * scaleX + 4 * scaleX));
      const rh = Math.min(H - ry, Math.ceil(inter.h * scaleY + 2 * scaleY));
      if (rw < 3 || rh < 3) continue;

      const bg = samplePerimeterMedianRgb(ctx, W, H, rx, ry, rw, rh);
      ctx.save();
      ctx.fillStyle = `rgb(${bg.r}, ${bg.g}, ${bg.b})`;
      ctx.fillRect(rx, ry, rw, rh);

      const lum = 0.299 * bg.r + 0.587 * bg.g + 0.114 * bg.b;
      const isLightBg = lum > 142;
      const rad = Math.min(6 * scaleX, rh * 0.34);

      roundRectPath(ctx, rx, ry, rw, rh, rad);
      ctx.fillStyle = isLightBg ? 'rgba(15, 23, 42, 0.09)' : 'rgba(248, 250, 252, 0.15)';
      ctx.fill();
      ctx.clip();

      const bucketSeed = Math.max(1, Math.round(rw / (18 * scaleX)));
      const barH = Math.max(3 * scaleY, Math.min(11 * scaleY, rh * 0.42));
      const barY = ry + (rh - barH) * 0.5;
      ctx.filter = `blur(${Math.max(1.6, 2.2 * scaleX).toFixed(1)}px)`;
      ctx.fillStyle = isLightBg ? 'rgba(30, 41, 59, 0.36)' : 'rgba(226, 232, 240, 0.44)';

      let cursorX = rx + 6 * scaleX;
      const maxX = rx + rw - 6 * scaleX;
      let stepIdx = 0;
      while (cursorX < maxX - 4 * scaleX) {
        const segW = Math.min(maxX - cursorX, ((bucketSeed * 17 + stepIdx * 11) % 3 + 2) * 8 * scaleX);
        roundRectPath(ctx, cursorX, barY, segW, barH, barH * 0.45);
        ctx.fill();
        cursorX += segW + 5 * scaleX;
        stepIdx++;
      }
      ctx.filter = 'none';
      ctx.restore();

      ctx.save();
      roundRectPath(ctx, rx + 0.5, ry + 0.5, Math.max(1, rw - 1), Math.max(1, rh - 1), rad);
      ctx.strokeStyle = isLightBg ? 'rgba(15, 23, 42, 0.13)' : 'rgba(255, 255, 255, 0.19)';
      ctx.lineWidth = Math.max(1, 0.9 * scaleX);
      ctx.stroke();
      ctx.restore();

      appliedCount++;
    }
    return appliedCount;
  }

  function composeStudioFramedCanvas(cardCanvas, scale, snappedCardBgCss, snappedCardRadiusPx, isFreehandCrop) {
    const themes = CFG.THEMES || [];
    const theme = themes.find((t) => t.id === state.settings.themeId) || themes[0];

    if (!theme || !theme.stops) {
      cardCanvas._cardOffsetX = 0;
      cardCanvas._cardOffsetY = 0;
      return cardCanvas;
    }

    const padMap = { sm: 28, md: 46, lg: 68 };
    const padCss = padMap[state.settings.paddingSize] || 46;
    const pad = Math.round(padCss * scale);
    const showHeader = state.settings.showMacHeader !== false;
    const headerH = showHeader ? Math.round(34 * scale) : 0;

    const cardW = cardCanvas.width;
    const cardH = cardCanvas.height;

    // Multi-point 4-edge perimeter background sampling: prevents single-pixel dark header or text-glyph color bleed!
    let fillBehindCard = snappedCardBgCss;
    let uniformPerimeter = false;
    try {
      const cctx = cardCanvas.getContext('2d', { willReadFrequently: true });
      const insetX = Math.min(Math.max(2, Math.round(8 * scale)), Math.floor(cardW * 0.2));
      const insetY = Math.min(Math.max(2, Math.round(6 * scale)), Math.floor(cardH * 0.2));
      const sampleEdge = (pts) => {
        const rs = [], gs = [], bs = [];
        for (let i = 0; i < pts.length; i++) {
          const sx = Math.min(cardW - 1, Math.max(0, Math.round(pts[i][0])));
          const sy = Math.min(cardH - 1, Math.max(0, Math.round(pts[i][1])));
          const d = cctx.getImageData(sx, sy, 1, 1).data;
          if (d[3] > 200) { rs.push(d[0]); gs.push(d[1]); bs.push(d[2]); }
        }
        return rs.length ? [medianOf(rs), medianOf(gs), medianOf(bs)] : null;
      };
      const topC = sampleEdge([[cardW * 0.2, insetY], [cardW * 0.4, insetY], [cardW * 0.6, insetY], [cardW * 0.8, insetY]]);
      const botC = sampleEdge([[cardW * 0.2, cardH - 1 - insetY], [cardW * 0.4, cardH - 1 - insetY], [cardW * 0.6, cardH - 1 - insetY], [cardW * 0.8, cardH - 1 - insetY]]);
      const leftC = sampleEdge([[insetX, cardH * 0.25], [insetX, cardH * 0.5], [insetX, cardH * 0.75]]);
      const rightC = sampleEdge([[cardW - 1 - insetX, cardH * 0.25], [cardW - 1 - insetX, cardH * 0.5], [cardW - 1 - insetX, cardH * 0.75]]);
      const bodyEdges = [botC, leftC, rightC].filter(Boolean);
      if (bodyEdges.length > 0) {
        const mr = medianOf(bodyEdges.map((c) => c[0]));
        const mg = medianOf(bodyEdges.map((c) => c[1]));
        const mb = medianOf(bodyEdges.map((c) => c[2]));
        fillBehindCard = `rgb(${mr}, ${mg}, ${mb})`;
        const allEdges = [topC, botC, leftC, rightC].filter(Boolean);
        const maxDist = allEdges.reduce((mx, c) => Math.max(mx, Math.hypot(c[0] - mr, c[1] - mg, c[2] - mb)), 0);
        uniformPerimeter = maxDist <= 42;
      }
    } catch (_) {}
    if (!fillBehindCard || fillBehindCard === 'rgba(0, 0, 0, 0)' || fillBehindCard === 'transparent') {
      fillBehindCard = theme.darkFrame ? '#0f172a' : '#ffffff';
    }

    // Apply Xnapper-style breathing innerMatte ONLY on uniform-background freehand crops of sufficient size;
    // mixed header+body crops (like dark navbar atop white body) stay 100% flush edge-to-edge!
    const innerMatte = (isFreehandCrop && uniformPerimeter && cardW >= 180 * scale && cardH >= 80 * scale)
      ? Math.round(14 * scale)
      : 0;
    const winW = cardW + innerMatte * 2;
    const winH = cardH + headerH + innerMatte * 2;

    const watermarkText = state.isPro
      ? (state.settings.customBrandWatermark || '')
      : (CFG.FREE_WATERMARK_TEXT || 'Redacted locally by SnapShield');
    const bottomExtra = watermarkText ? Math.round(14 * scale) : 0;

    const outW = winW + pad * 2;
    const outH = winH + pad * 2 + bottomExtra;
    const out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext('2d');

    const radAngle = ((theme.angle || 135) * Math.PI) / 180;
    const cx = outW * 0.5;
    const cy = outH * 0.5;
    const diag = Math.hypot(outW, outH) * 0.5;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(radAngle) * diag,
      cy - Math.sin(radAngle) * diag,
      cx + Math.cos(radAngle) * diag,
      cy + Math.sin(radAngle) * diag
    );
    theme.stops.forEach((col, idx) => grad.addColorStop(idx / Math.max(1, theme.stops.length - 1), col));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, outW, outH);

    const glow = ctx.createRadialGradient(outW * 0.18, outH * 0.12, 10, outW * 0.18, outH * 0.12, outW * 0.65);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, outW, outH);

    const winX = pad;
    const winY = pad;
    const radius = Math.max(Math.round(13 * scale), Math.round((snappedCardRadiusPx || 0) * scale));

    ctx.save();
    ctx.shadowColor = 'rgba(2, 6, 23, 0.42)';
    ctx.shadowBlur = Math.round(44 * scale);
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.round(20 * scale);
    roundRectPath(ctx, winX, winY, winW, winH, radius);
    ctx.fillStyle = fillBehindCard;
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, winX, winY, winW, winH, radius);
    ctx.clip();

    ctx.fillStyle = fillBehindCard;
    ctx.fillRect(winX, winY, winW, winH);

    const innerCardR = Math.round((snappedCardRadiusPx || 0) * scale);
    ctx.drawImage(cardCanvas, winX + innerMatte, winY + headerH + innerMatte);
    if (!isFreehandCrop && showHeader && innerCardR > 1) {
      let sideBorderCss = null;
      try {
        const cctx = cardCanvas.getContext('2d', { willReadFrequently: true });
        const midY = Math.min(cardH - 1, Math.round(cardH * 0.5));
        const bpx = cctx.getImageData(0, midY, 1, 1).data;
        if (bpx[3] > 180) sideBorderCss = `rgb(${bpx[0]}, ${bpx[1]}, ${bpx[2]})`;
      } catch (_) {}

      const patchSz = innerCardR + Math.ceil(2 * scale);
      ctx.fillStyle = fillBehindCard;
      ctx.fillRect(winX, winY + headerH, patchSz, patchSz);
      ctx.fillRect(winX + cardW - patchSz, winY + headerH, patchSz, patchSz);

      if (sideBorderCss && sideBorderCss !== fillBehindCard) {
        const bw = Math.max(1, Math.round(1 * scale));
        ctx.fillStyle = sideBorderCss;
        ctx.fillRect(winX, winY + headerH, bw, patchSz);
        ctx.fillRect(winX + cardW - bw, winY + headerH, bw, patchSz);
      }
    }

    if (showHeader) {
      ctx.fillStyle = theme.darkFrame ? '#161f33' : '#f8fafc';
      ctx.fillRect(winX, winY, winW, headerH);
      ctx.fillStyle = theme.darkFrame ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
      ctx.fillRect(winX, winY + headerH - Math.max(1, Math.round(1 * scale)), winW, Math.max(1, Math.round(1 * scale)));

      const dotY = winY + headerH * 0.5;
      const dotR = 5.4 * scale;
      const colors = ['#ff5f57', '#febc2e', '#28c840'];
      for (let d = 0; d < 3; d++) {
        ctx.beginPath();
        ctx.arc(winX + (18 + d * 18) * scale, dotY, dotR, 0, Math.PI * 2);
        ctx.fillStyle = colors[d];
        ctx.fill();
      }

      const titleStr = state.settings.showDomainTitle ? (window.location.hostname || 'Protected View') : 'Zero-Leak Protected Snapshot';
      ctx.font = `600 ${Math.round(11.5 * scale)}px -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif`;
      ctx.fillStyle = theme.darkFrame ? 'rgba(226, 232, 240, 0.65)' : 'rgba(71, 85, 105, 0.72)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (winW > 260 * scale) ctx.fillText(titleStr, winX + winW * 0.5, dotY);
    }
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, winX + 0.5, winY + 0.5, winW - 1, winH - 1, radius);
    ctx.strokeStyle = theme.darkFrame ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = Math.max(1, scale);
    ctx.stroke();
    ctx.restore();

    if (watermarkText) {
      ctx.save();
      const maxAvailW = Math.max(48 * scale, outW - 16 * scale);
      let fontPx = Math.round(11 * scale);
      let label = state.isPro ? watermarkText : `🛡️ ${watermarkText}`;
      ctx.font = `600 ${fontPx}px -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif`;
      let tw = ctx.measureText(label).width;
      if (tw + 20 * scale > maxAvailW && !state.isPro) {
        label = '🛡️ SnapShield';
        tw = ctx.measureText(label).width;
      }
      if (tw + 16 * scale > maxAvailW) {
        fontPx = Math.max(Math.round(8 * scale), Math.floor(fontPx * ((maxAvailW - 14 * scale) / Math.max(1, tw))));
        ctx.font = `600 ${fontPx}px -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif`;
        tw = ctx.measureText(label).width;
      }
      const pillW = Math.min(maxAvailW, tw + 18 * scale);
      const pillH = Math.max(16 * scale, fontPx * 2);
      const pillX = outW - pad - pillW >= 8 * scale
        ? outW - pad - pillW
        : Math.max(Math.round(8 * scale), Math.round((outW - pillW) * 0.5));
      const pillY = outH - Math.max(7 * scale, (pad + bottomExtra - pillH) * 0.48) - pillH * 0.45;

      roundRectPath(ctx, pillX, pillY, pillW, pillH, pillH * 0.5);
      ctx.fillStyle = 'rgba(9, 13, 22, 0.34)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = Math.max(1, 0.8 * scale);
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pillX + pillW * 0.5, pillY + pillH * 0.52);
      ctx.restore();
    }

    out._cardOffsetX = winX + innerMatte;
    out._cardOffsetY = winY + headerH + innerMatte;
    return out;
  }

  // ==========================================================================
  // 5. Viewport Capture & Export Pipeline
  // ==========================================================================

  const sleepMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let lastTabCaptureTs = 0;

  async function waitCaptureQuotaWindow() {
    const elapsed = Date.now() - lastTabCaptureTs;
    if (lastTabCaptureTs > 0 && elapsed < 545) {
      await sleepMs(545 - elapsed);
    }
  }

  async function requestViewportBitmapDataUrl() {
    let lastErrMsg = '';
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      for (let attempt = 0; attempt < 3; attempt++) {
        await waitCaptureQuotaWindow();
        try {
          const res = await new Promise((resolve) => {
            chrome.runtime.sendMessage({ type: 'SNAPSHIELD_CAPTURE_TAB' }, (reply) => {
              if (chrome.runtime.lastError) resolve({ ok: false, error: chrome.runtime.lastError.message });
              else resolve(reply || { ok: false });
            });
          });
          lastTabCaptureTs = Date.now();
          if (res && res.ok && res.dataUrl) return res.dataUrl;
          lastErrMsg = (res && res.error) || '';
          if (lastErrMsg && /MAX_CAPTURE_VISIBLE_TAB|quota/i.test(lastErrMsg)) {
            await sleepMs(620);
            continue;
          }
        } catch (e) {
          lastErrMsg = (e && e.message) || '';
        }
        break;
      }
    }
    if (typeof window.__SNAPSHIELD_CAPTURE_HOOK__ === 'function') {
      return await window.__SNAPSHIELD_CAPTURE_HOOK__();
    }
    if (lastErrMsg && /^TAB_SWITCHED:/i.test(lastErrMsg)) {
      throw new Error(
        isZhActive()
          ? '截图过程中检测到了切换标签页，已自动中止以防画面错位。请留在当前标签页重试。'
          : 'Active tab changed during capture; aborted to prevent cross-tab mismatch.'
      );
    }
    throw new Error(
      isZhActive()
        ? '浏览器截图通道不可用（若刚刷新过插件，请按 Cmd+R 刷新当前网页；或在普通 http/https 网页上使用）。'
        : (lastErrMsg || 'Capture channel unavailable. Refresh this webpage (Cmd+R) once if you just reloaded the extension.')
    );
  }

  function loadImage(dataUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to decode captured viewport bitmap.'));
      img.src = dataUrl;
    });
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Canvas PNG encoding failed.'))), 'image/png');
    });
  }

  async function captureViewportIntoSession(targetCssRect, snappedTargetEl) {
    let activeRect = targetCssRect || state.lockedRect || { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
    const cropCss = intersectRects(activeRect, { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight });
    if (!cropCss || cropCss.w < 16 || cropCss.h < 16) throw new Error('Selection area too small.');

    let snappedBgCss = '';
    let snappedRadiusPx = 0;
    if (snappedTargetEl && snappedTargetEl.nodeType === 1) {
      const cs = window.getComputedStyle(snappedTargetEl);
      snappedBgCss = cs.backgroundColor || '';
      snappedRadiusPx = parseFloat(cs.borderTopLeftRadius) || 0;
    }

    // Hide floating clutter FIRST, then freeze all categories + AI candidates on the exact pre-shutter DOM!
    const restoreEdgeClutter = suppressFloatingEdgeClutter();
    let rawDataUrl;
    let frozenScan;
    try {
      await waitCaptureQuotaWindow();
      frozenScan = collectViewportSensitiveItems(
        { profile: 'strict', redactEnterpriseStaff: true, collectAllCategories: true, collectAiCandidates: true },
        cropCss
      );
      hostEl.style.display = 'none';
      await nextFrame();
      await nextFrame();
      rawDataUrl = await requestViewportBitmapDataUrl();
    } finally {
      restoreEdgeClutter();
    }
    const rawImg = await loadImage(rawDataUrl);

    const vv = window.visualViewport;
    const vvLeft = vv ? vv.offsetLeft : 0;
    const vvTop = vv ? vv.offsetTop : 0;
    const cssW = vv ? vv.width : window.innerWidth;
    const cssH = vv ? vv.height : window.innerHeight;
    const scaleX = rawImg.naturalWidth / cssW;
    const scaleY = rawImg.naturalHeight / cssH;

    const sx = Math.max(0, Math.round((cropCss.x + vvLeft) * scaleX));
    const sy = Math.max(0, Math.round((cropCss.y + vvTop) * scaleY));
    const sw = Math.min(rawImg.naturalWidth - sx, Math.max(1, Math.round(cropCss.w * scaleX)));
    const sh = Math.min(rawImg.naturalHeight - sy, Math.max(1, Math.round(cropCss.h * scaleY)));

    const cleanCardCanvas = document.createElement('canvas');
    cleanCardCanvas.width = sw;
    cleanCardCanvas.height = sh;
    cleanCardCanvas.getContext('2d').drawImage(rawImg, sx, sy, sw, sh, 0, 0, sw, sh);

    // Build frozen snapshot redactions (preserving user's explicit exemptions & manual blurs) so Studio never re-queries mutated live DOM!
    const prevAutoIdMap = new Map();
    for (let i = 0; i < state.redactions.length; i++) {
      const old = state.redactions[i];
      if (!old.manual && old.anchorKey) prevAutoIdMap.set(old.anchorKey, old.id);
    }
    const frozenList = [];
    for (let i = 0; i < frozenScan.found.length; i++) {
      const cur = frozenScan.found[i];
      const dup = frozenList.some(
        (d) =>
          Math.abs(d.x - cur.x) <= 5 &&
          Math.abs(d.y - cur.y) <= 5 &&
          Math.abs(d.w - cur.w) <= 8 &&
          Math.abs(d.h - cur.h) <= 8
      );
      if (!dup) {
        const aKey = makeAutoAnchorKey(cur.category, cur, cur.textFp);
        cur.anchorKey = aKey;
        if (prevAutoIdMap.has(aKey)) cur.id = prevAutoIdMap.get(aKey);
        if (state.exemptAnchorKeys.has(aKey)) cur.exempt = true;
        cur.categoryDisabled = false;
        frozenList.push(cur);
      }
    }
    for (let i = 0; i < state.manualRects.length; i++) {
      frozenList.push(Object.assign({}, state.manualRects[i]));
    }

    // Always detect bitmap QR codes onto the frozen snapshot (toggled cleanly via categoryDisabled in Studio!)
    if (typeof self.BarcodeDetector === 'function') {
      try {
        const detector = new self.BarcodeDetector();
        const barcodes = await Promise.race([
          detector.detect(cleanCardCanvas),
          new Promise((resolve) => setTimeout(() => resolve([]), 380))
        ]);
        for (let bi = 0; bi < barcodes.length; bi++) {
          const bb = barcodes[bi].boundingBox;
          if (bb && bb.width >= 12 && bb.height >= 12) {
            const qrVpRect = {
              x: cropCss.x + bb.x / scaleX,
              y: cropCss.y + bb.y / scaleY,
              w: bb.width / scaleX,
              h: bb.height / scaleY
            };
            const exists = frozenList.some(
              (r) => r.category === 'qrcode' && Math.abs(r.x - qrVpRect.x) < 10 && Math.abs(r.y - qrVpRect.y) < 10
            );
            if (!exists) {
              const qrKey = makeAutoAnchorKey('qrcode', qrVpRect, barcodes[bi].rawValue || 'qr');
              frozenList.push({
                id: prevAutoIdMap.has(qrKey) ? prevAutoIdMap.get(qrKey) : nextItemId++,
                anchorKey: qrKey,
                x: qrVpRect.x,
                y: qrVpRect.y,
                w: qrVpRect.w,
                h: qrVpRect.h,
                category: 'qrcode',
                label: isZhActive() ? '二维码/条码' : 'QR/Barcode',
                exempt: state.exemptAnchorKeys.has(qrKey),
                categoryDisabled: false,
                manual: false
              });
            }
          }
        }
      } catch (_) {}
    }

    const frozenAiCandidates = (frozenScan.aiCandidates || []).slice(0, 120).map((c, idx) => ({
      id: idx + 1,
      text: c.text,
      rects: c.rects
    }));

    state.redactions = frozenList;
    state.studioFitWidth = false;
    state.studioSession = {
      cleanCardCanvas,
      cropCss,
      scaleX,
      scaleY,
      snappedBgCss,
      snappedRadiusPx,
      isFreehandCrop: !snappedTargetEl,
      isFrozenSnapshot: true,
      isLongCapture: false,
      frozenAiCandidates,
      wipedCount: 0,
      finalCanvas: null,
      pngBlob: null,
      previewUrl: ''
    };
    syncFrozenCategoryToggles();
    return state.studioSession;
  }

  function drawVectorAnnotationsOnCard(cardCanvas, cropCss, scaleX, scaleY) {
    if (!Array.isArray(state.annotations) || state.annotations.length === 0) return 0;
    const ctx = cardCanvas.getContext('2d');
    const sAvg = Math.max(1, (scaleX + scaleY) * 0.5);
    let stepOrdinal = 0;

    for (let i = 0; i < state.annotations.length; i++) {
      const a = state.annotations[i];
      const color = a.color || '#ef4444';
      const x1 = (a.x1 - cropCss.x) * scaleX;
      const y1 = (a.y1 - cropCss.y) * scaleY;
      const x2 = ((a.x2 !== undefined ? a.x2 : a.x1) - cropCss.x) * scaleX;
      const y2 = ((a.y2 !== undefined ? a.y2 : a.y1) - cropCss.y) * scaleY;

      ctx.save();
      if (a.kind === 'highlight') {
        const rx = Math.min(x1, x2);
        const ry = Math.min(y1, y2);
        const rw = Math.max(14 * sAvg, Math.abs(x2 - x1));
        const rh = Math.max(12 * sAvg, Math.abs(y2 - y1));
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, 5 * sAvg);
        ctx.fill();
      } else if (a.kind === 'rect') {
        const rx = Math.min(x1, x2);
        const ry = Math.min(y1, y2);
        const rw = Math.max(10 * sAvg, Math.abs(x2 - x1));
        const rh = Math.max(10 * sAvg, Math.abs(y2 - y1));
        ctx.shadowColor = 'rgba(2, 6, 23, 0.36)';
        ctx.shadowBlur = 8 * sAvg;
        ctx.strokeStyle = color;
        ctx.lineWidth = 3 * sAvg;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rh, 7 * sAvg);
        ctx.stroke();
      } else if (a.kind === 'arrow') {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy);
        if (len >= 6) {
          const angle = Math.atan2(dy, dx);
          const headLen = Math.min(len * 0.52, 18 * sAvg);
          const headAngle = Math.PI / 6.4;
          const shaftEndX = x2 - headLen * 0.72 * Math.cos(angle);
          const shaftEndY = y2 - headLen * 0.72 * Math.sin(angle);

          ctx.shadowColor = 'rgba(2, 6, 23, 0.42)';
          ctx.shadowBlur = 7 * sAvg;
          ctx.strokeStyle = color;
          ctx.fillStyle = color;
          ctx.lineCap = 'round';
          ctx.lineWidth = 3.4 * sAvg;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(shaftEndX, shaftEndY);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - headLen * Math.cos(angle - headAngle), y2 - headLen * Math.sin(angle - headAngle));
          ctx.lineTo(x2 - headLen * Math.cos(angle + headAngle), y2 - headLen * Math.sin(angle + headAngle));
          ctx.closePath();
          ctx.fill();
        }
      } else if (a.kind === 'step') {
        stepOrdinal++;
        const rad = 13.5 * sAvg;
        ctx.shadowColor = 'rgba(2, 6, 23, 0.45)';
        ctx.shadowBlur = 8 * sAvg;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x1, y1, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2 * sAvg;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 ${Math.round(13.5 * sAvg)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(stepOrdinal), x1, y1 + 0.5 * sAvg);
      } else if (a.kind === 'text' && a.text) {
        const fontPx = Math.round(13.5 * sAvg);
        ctx.font = `700 ${fontPx}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
        const padX = 9 * sAvg;
        const padY = 5.5 * sAvg;
        const tw = ctx.measureText(a.text).width;
        const bw = tw + padX * 2;
        const bh = fontPx + padY * 2;
        const bx = Math.max(4 * sAvg, Math.min(cardCanvas.width - bw - 4 * sAvg, x1));
        const by = Math.max(4 * sAvg, Math.min(cardCanvas.height - bh - 4 * sAvg, y1 - bh * 0.5));
        ctx.shadowColor = 'rgba(2, 6, 23, 0.45)';
        ctx.shadowBlur = 9 * sAvg;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.93)';
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 7 * sAvg);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2 * sAvg;
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(a.text, bx + padX, by + bh * 0.5 + 0.5 * sAvg);
      }
      ctx.restore();
    }
    return state.annotations.length;
  }

  let localSponsorFallbackIdx = 0;
  function requestSponsorSlotData() {
    return new Promise((resolve) => {
      if (state.isPro) {
        resolve({ ok: true, hidden: true, mode: CFG.MONETIZATION_MODE || 'hybrid' });
        return;
      }
      if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage && !isOrphanedAfterExtensionReload()) {
        try {
          chrome.runtime.sendMessage({ type: 'SNAPSHIELD_GET_SPONSOR' }, (res) => {
            if (chrome.runtime.lastError || !res) {
              const slots = CFG.SPONSOR_SLOTS || [];
              resolve(slots.length ? { ok: true, hidden: false, mode: CFG.MONETIZATION_MODE || 'hybrid', slot: slots[localSponsorFallbackIdx++ % slots.length] } : { ok: true, hidden: true });
            } else {
              resolve(res);
            }
          });
          return;
        } catch (_) {}
      }
      const slots = CFG.SPONSOR_SLOTS || [];
      resolve(slots.length ? { ok: true, hidden: false, mode: CFG.MONETIZATION_MODE || 'hybrid', slot: slots[localSponsorFallbackIdx++ % slots.length] } : { ok: true, hidden: true });
    });
  }

  function verifyLocalOfflineProKey(key) {
    const m = /^SSPRO-([0-9A-F]{4})-([0-9A-F]{4})-([0-9A-F]{4})-([0-9A-F]{4})$/i.exec(String(key || '').trim());
    if (!m) return false;
    const payload = `${m[1]}-${m[2]}-${m[3]}`.toUpperCase();
    let h = 0x811c9dc5;
    const salted = `SNAPSHIELD_V1:${payload}:PRO_BUYOUT`;
    for (let i = 0; i < salted.length; i++) {
      h ^= salted.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return m[4].toUpperCase() === (h & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  }

  async function renderStudioCompositeToBlob() {
    const sess = state.studioSession;
    const workCard = document.createElement('canvas');
    workCard.width = sess.cleanCardCanvas.width;
    workCard.height = sess.cleanCardCanvas.height;
    workCard.getContext('2d', { willReadFrequently: true }).drawImage(sess.cleanCardCanvas, 0, 0);

    const wipedCount = applyZeroEntropyFrostedRedactions(workCard, sess.cropCss, sess.scaleX, sess.scaleY);
    drawVectorAnnotationsOnCard(workCard, sess.cropCss, sess.scaleX, sess.scaleY);
    const finalCanvas = composeStudioFramedCanvas(
      workCard,
      (sess.scaleX + sess.scaleY) * 0.5,
      sess.snappedBgCss,
      sess.snappedRadiusPx,
      sess.isFreehandCrop
    );
    const pngBlob = await canvasToBlob(finalCanvas);
    const previewUrl = finalCanvas.toDataURL('image/png');
    sess.wipedCount = wipedCount;
    sess.finalCanvas = finalCanvas;
    sess.pngBlob = pngBlob;
    sess.previewUrl = previewUrl;

    window.__SNAPSHIELD_LAST_EXPORT__ = {
      ok: true,
      copiedToClipboard: false,
      wipedCount,
      width: finalCanvas.width,
      height: finalCanvas.height,
      dataUrl: previewUrl,
      timestamp: Date.now()
    };
    return { wipedCount, finalCanvas, pngBlob, previewUrl };
  }

  async function executeCaptureAndCopy(targetCssRect, snappedTargetEl, opts) {
    if (state.capturing) return;
    const options = opts || {};
    state.capturing = true;
    try {
      await captureViewportIntoSession(targetCssRect, snappedTargetEl);
      const res = await renderStudioCompositeToBlob();

      if (options.skipReview === true || options.directAction === 'copy') {
        let copiedOk = false;
        if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': res.pngBlob })]);
            copiedOk = true;
          } catch (_) {}
        }
        window.__SNAPSHIELD_LAST_EXPORT__.copiedToClipboard = copiedOk;
        closeHud(true);
        showResultToast(res.previewUrl, res.pngBlob, res.wipedCount, copiedOk);
        return;
      }

      if (options.directAction === 'download') {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(res.pngBlob);
        a.download = `snapshield-${Date.now()}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        closeHud(true);
        showResultToast(res.previewUrl, res.pngBlob, res.wipedCount, false);
        return;
      }

      await openReviewStudio();
    } catch (err) {
      if (hostEl) hostEl.style.display = 'block';
      showErrorToast(err && err.message ? err.message : 'Capture failed.');
    } finally {
      state.capturing = false;
    }
  }

  // ==========================================================================
  // 5b. Auto-Scrolling Long Screenshot Engine (Window + Inner Scroll Containers)
  // ==========================================================================

  function syncFrozenCategoryToggles() {
    if (!state.studioSession || !state.studioSession.isFrozenSnapshot) return;
    const staffOn = state.settings.redactEnterpriseStaff !== false;
    const moneyOn = state.settings.redactionProfile !== 'flex';
    const qrOn = state.settings.redactQrBarcodes !== false;
    for (let i = 0; i < state.redactions.length; i++) {
      const r = state.redactions[i];
      if (r.manual) {
        r.categoryDisabled = false;
        continue;
      }
      if (r.category === 'finance') r.categoryDisabled = !moneyOn;
      else if (r.category === 'avatar' || r.category === 'staff' || r.category === 'enterprise') r.categoryDisabled = !staffOn;
      else if (r.category === 'qrcode') r.categoryDisabled = !qrOn;
      else r.categoryDisabled = false;
    }
  }

  function detectInkWordBoxOnBitmap(cardCanvas, px, py, scaleX, scaleY) {
    try {
      const W = cardCanvas.width;
      const H = cardCanvas.height;
      const cx = Math.min(W - 2, Math.max(1, Math.round(px)));
      const cy = Math.min(H - 2, Math.max(1, Math.round(py)));
      const rX = Math.max(24, Math.round(140 * scaleX));
      const rY = Math.max(12, Math.round(24 * scaleY));
      const x0 = Math.max(0, cx - rX);
      const y0 = Math.max(0, cy - rY);
      const sw = Math.min(W - x0, rX * 2);
      const sh = Math.min(H - y0, rY * 2);
      const img = cardCanvas.getContext('2d', { willReadFrequently: true }).getImageData(x0, y0, sw, sh).data;

      const rs = [], gs = [], bs = [];
      for (let sy = 0; sy < sh; sy += Math.max(1, Math.floor(sh / 7))) {
        for (let sx = 0; sx < sw; sx += Math.max(1, Math.floor(sw / 9))) {
          const idx = (sy * sw + sx) * 4;
          rs.push(img[idx]); gs.push(img[idx + 1]); bs.push(img[idx + 2]);
        }
      }
      const br = medianOf(rs), bg = medianOf(gs), bb = medianOf(bs);
      const isInk = (lx, ly) => {
        const idx = (ly * sw + lx) * 4;
        return Math.abs(img[idx] - br) + Math.abs(img[idx + 1] - bg) + Math.abs(img[idx + 2] - bb) > 38;
      };

      const lcx = cx - x0;
      const lcy = cy - y0;
      const bandCheckW = Math.max(4, Math.round(12 * scaleX));
      const rowHasInk = (ly) => {
        for (let lx = Math.max(0, lcx - bandCheckW); lx <= Math.min(sw - 1, lcx + bandCheckW); lx++) {
          if (isInk(lx, ly)) return true;
        }
        return false;
      };

      let top = lcy, bot = lcy;
      let blankUp = 0, blankDown = 0;
      const maxRowGap = Math.max(1, Math.round(2 * scaleY));
      while (top > 0 && blankUp <= maxRowGap) {
        top--;
        if (rowHasInk(top)) blankUp = 0; else blankUp++;
      }
      top += blankUp;
      while (bot < sh - 1 && blankDown <= maxRowGap) {
        bot++;
        if (rowHasInk(bot)) blankDown = 0; else blankDown++;
      }
      bot -= blankDown;

      if (bot - top >= Math.max(4, Math.round(6 * scaleY))) {
        const colHasInk = (lx) => {
          for (let ly = top; ly <= bot; ly++) {
            if (isInk(lx, ly)) return true;
          }
          return false;
        };
        const maxColGap = Math.max(3, Math.round(6.5 * scaleX));
        let left = lcx, right = lcx;
        let gL = 0, gR = 0;
        while (left > 0 && gL <= maxColGap) {
          left--;
          if (colHasInk(left)) gL = 0; else gL++;
        }
        left += gL;
        while (right < sw - 1 && gR <= maxColGap) {
          right++;
          if (colHasInk(right)) gR = 0; else gR++;
        }
        right -= gR;
        if (right - left >= Math.max(6, Math.round(8 * scaleX))) {
          return {
            x: (x0 + left) / scaleX - 2,
            y: (y0 + top) / scaleY - 1,
            w: (right - left) / scaleX + 4,
            h: (bot - top) / scaleY + 2
          };
        }
      }
    } catch (_) {}
    return { x: px / scaleX - 38, y: py / scaleY - 11, w: 76, h: 22 };
  }

  function suppressFloatingEdgeClutter() {
    const saved = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const all = document.body ? document.body.querySelectorAll('*') : [];
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if (el === hostEl || (hostEl && hostEl.contains(el))) continue;
      const cs = window.getComputedStyle(el);
      if (cs.position !== 'fixed') continue;
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 10 || r.height < 10) continue;
      const isSmallEdgeWidget =
        r.width <= 112 &&
        r.height <= 156 &&
        (r.right >= vw - 56 || r.left <= 56 || r.bottom >= vh - 56);
      if (!isSmallEdgeWidget) continue;
      saved.push({
        el,
        val: el.style.getPropertyValue('visibility'),
        pri: el.style.getPropertyPriority('visibility')
      });
      el.style.setProperty('visibility', 'hidden', 'important');
    }
    return () => {
      for (let i = 0; i < saved.length; i++) {
        const s = saved[i];
        if (s.val) s.el.style.setProperty('visibility', s.val, s.pri || '');
        else s.el.style.removeProperty('visibility');
      }
    };
  }

  function resolveScrollTarget(customCropRect) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const docEl = document.scrollingElement || document.documentElement;
    const docRange = docEl ? Math.max(0, docEl.scrollHeight - vh) : 0;

    const candidates = new Set();
    const checkAndAdd = (el) => {
      if (!el || el.nodeType !== 1 || el === document.body || el === document.documentElement || el === hostEl) return;
      const cs = window.getComputedStyle(el);
      if (!/^(?:auto|scroll|overlay)$/i.test(cs.overflowY)) return;
      if (el.scrollHeight - el.clientHeight >= 24 && el.clientHeight >= 110 && el.clientWidth >= 140) {
        candidates.add(el);
      }
    };

    const scope = customCropRect || { x: 0, y: 0, w: vw, h: vh };
    const samplePts = [
      [scope.x + scope.w * 0.5, scope.y + Math.min(scope.h * 0.35, 160)],
      [scope.x + scope.w * 0.5, scope.y + scope.h * 0.55],
      [scope.x + scope.w * 0.5, scope.y + scope.h * 0.8],
      [scope.x + scope.w * 0.3, scope.y + scope.h * 0.5],
      [scope.x + scope.w * 0.7, scope.y + scope.h * 0.5]
    ];
    for (let i = 0; i < samplePts.length; i++) {
      let cur = hostElementFromPoint(samplePts[i][0], samplePts[i][1]);
      while (cur && cur !== document.body && cur !== document.documentElement) {
        checkAndAdd(cur);
        cur = cur.parentElement || (cur.getRootNode && cur.getRootNode().host) || null;
      }
    }

    const walkOpenRoots = (rootNode) => {
      const nodes = rootNode.querySelectorAll ? rootNode.querySelectorAll('*') : [];
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (el === hostEl) continue;
        checkAndAdd(el);
        if (el.shadowRoot) walkOpenRoots(el.shadowRoot);
      }
    };
    if (document.body) walkOpenRoots(document.body);

    let bestInnerEl = null;
    let bestInnerScore = 0;
    for (const el of candidates) {
      const sr = el.getBoundingClientRect();
      const inter = intersectRects(scope, { x: sr.left, y: sr.top, w: sr.width, h: sr.height });
      if (!inter || inter.w < scope.w * 0.38 || inter.h < Math.min(110, scope.h * 0.35)) continue;
      const range = el.scrollHeight - el.clientHeight;
      const overlapRatio = (inter.w * inter.h) / Math.max(1, scope.w * scope.h);
      const score = range * (0.5 + overlapRatio);
      if (score > bestInnerScore) {
        bestInnerScore = score;
        bestInnerEl = el;
      }
    }

    if (bestInnerEl) {
      const innerRange = bestInnerEl.scrollHeight - bestInnerEl.clientHeight;
      if (innerRange >= 32 && (customCropRect ? innerRange >= docRange * 0.35 : innerRange > docRange)) {
        return { isWindow: false, el: bestInnerEl };
      }
    }
    if (docRange >= 24) {
      return { isWindow: true, el: docEl };
    }
    if (bestInnerEl) {
      return { isWindow: false, el: bestInnerEl };
    }
    return { isWindow: true, el: docEl };
  }

  function suppressStickyAndFixedElements(scrollEl) {
    const saved = [];
    const vh = window.innerHeight;
    const all = document.body ? document.body.querySelectorAll('*') : [];
    for (let i = 0; i < all.length; i++) {
      const el = all[i];
      if (el === hostEl || (hostEl && hostEl.contains(el))) continue;
      if (scrollEl && (el === scrollEl || el.contains(scrollEl))) continue;
      const cs = window.getComputedStyle(el);
      const pos = cs.position;
      if (pos !== 'fixed' && pos !== 'sticky') continue;
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.height > vh * 0.45 || r.width < 4 || r.height < 4) continue;
      saved.push({
        el,
        val: el.style.getPropertyValue('visibility'),
        pri: el.style.getPropertyPriority('visibility')
      });
      el.style.setProperty('visibility', 'hidden', 'important');
    }
    return () => {
      for (let i = 0; i < saved.length; i++) {
        const s = saved[i];
        if (s.val) s.el.style.setProperty('visibility', s.val, s.pri || '');
        else s.el.style.removeProperty('visibility');
      }
    };
  }

  // 1D Visual Row-Luminance Correlation: checks zero-shift identity first, then finds unique upward pixel shift on virtual tables!
  function estimateVisualScrollDeltaCss(prevImg, curImg, cropX, cropW, matchTop, matchBottom, scaleX, scaleY) {
    try {
      const bandCssH = matchBottom - matchTop;
      if (bandCssH < 90) return 0;
      const sampleW = 120;
      const sampleH = Math.max(80, Math.round(bandCssH));
      const sx = Math.max(0, Math.round(cropX * scaleX));
      const sy = Math.max(0, Math.round(matchTop * scaleY));
      const sw = Math.max(16, Math.round(cropW * scaleX));
      const sh = Math.max(40, Math.round(bandCssH * scaleY));

      const c1 = document.createElement('canvas');
      c1.width = sampleW; c1.height = sampleH;
      const ctx1 = c1.getContext('2d', { willReadFrequently: true });
      ctx1.drawImage(prevImg, sx, sy, sw, sh, 0, 0, sampleW, sampleH);
      const d1 = ctx1.getImageData(0, 0, sampleW, sampleH).data;

      const c2 = document.createElement('canvas');
      c2.width = sampleW; c2.height = sampleH;
      const ctx2 = c2.getContext('2d', { willReadFrequently: true });
      ctx2.drawImage(curImg, sx, sy, sw, sh, 0, 0, sampleW, sampleH);
      const d2 = ctx2.getImageData(0, 0, sampleW, sampleH).data;

      const tplH = Math.min(28, Math.floor(sampleH * 0.24));
      const tplY1 = sampleH - tplH - 10;
      if (tplY1 < 20) return 0;

      // 0. Identity / Stationary Frame Guard: if zero-shift MAE across the viewport is already tiny, nothing scrolled!
      let zeroErr = 0, zeroCnt = 0;
      for (let r = 10; r < sampleH - 10; r += 3) {
        for (let x = 10; x < sampleW - 10; x += 4) {
          const idx = (r * sampleW + x) * 4;
          zeroErr += Math.abs(d1[idx] - d2[idx]) + Math.abs(d1[idx + 1] - d2[idx + 1]) + Math.abs(d1[idx + 2] - d2[idx + 2]);
          zeroCnt += 3;
        }
      }
      if (zeroErr / Math.max(1, zeroCnt) < 3.2) return 0;

      let rowDiffSum = 0;
      for (let r = 0; r < tplH - 1; r++) {
        for (let x = 8; x < sampleW - 8; x += 3) {
          const iA = ((tplY1 + r) * sampleW + x) * 4;
          const iB = ((tplY1 + r + 1) * sampleW + x) * 4;
          rowDiffSum += Math.abs(d1[iA] - d1[iB]) + Math.abs(d1[iA + 1] - d1[iB + 1]);
        }
      }
      if (rowDiffSum < 140) return 0;

      let bestShift = 0;
      let bestErr = Infinity;
      const maxShift = tplY1 - 6;
      for (let shift = 14; shift <= maxShift; shift++) {
        const y2Start = tplY1 - shift;
        let err = 0;
        let count = 0;
        for (let r = 0; r < tplH; r += 2) {
          for (let x = 10; x < sampleW - 10; x += 4) {
            const i1 = ((tplY1 + r) * sampleW + x) * 4;
            const i2 = ((y2Start + r) * sampleW + x) * 4;
            err += Math.abs(d1[i1] - d2[i2]) + Math.abs(d1[i1 + 1] - d2[i2 + 1]) + Math.abs(d1[i1 + 2] - d2[i2 + 2]);
            count += 3;
          }
          if (err / Math.max(1, count) > 14) break;
        }
        const mae = err / Math.max(1, count);
        if (mae < bestErr) {
          bestErr = mae;
          bestShift = shift;
        }
      }
      if (bestShift >= 14 && bestErr < 6.8) {
        return Math.round((bestShift / sampleH) * bandCssH);
      }
    } catch (_) {}
    return 0;
  }

  async function executeScrollingLongCapture(customCropRect) {
    if (state.capturing) return;
    ensureShadowUi();
    state.capturing = true;
    state.longScrollStopRequested = false;
    state.longScrollCancelled = false;
    state.longManualMode = false;
    state.pendingLongAfterSelect = false;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fromSelection = Boolean(customCropRect);
    const target = resolveScrollTarget(customCropRect);
    const scEl = target.el;
    const isWin = target.isWindow;

    const origWinScrollX = window.scrollX || 0;
    const getScrollTop = () => (isWin ? (window.scrollY || (scEl && scEl.scrollTop) || 0) : (scEl ? scEl.scrollTop : 0));
    const setScrollTop = (v) => {
      if (isWin) window.scrollTo(origWinScrollX, v);
      else if (scEl) scEl.scrollTop = v;
    };

    const origScrollTop = getScrollTop();
    const origScrollBehavior = scEl ? scEl.style.scrollBehavior : '';
    const origDocScrollBehavior = document.documentElement.style.scrollBehavior;
    if (scEl) scEl.style.scrollBehavior = 'auto';
    document.documentElement.style.scrollBehavior = 'auto';

    let restoreSticky = null;
    const restoreEdgeClutter = suppressFloatingEdgeClutter();
    let wheelOrScrollHandler = null;
    let scrollTargetListenerEl = null;
    let virtualWheelMovedPx = 0;
    let virtualWheelPoint = { x: vw * 0.5, y: vh * 0.5 };

    // Snapshot any manual blurs & explicit exemptions the user ALREADY placed on Screen 1 before clicking Long Scroll!
    const preExistingManuals = state.manualRects.map((m) => Object.assign({}, m));
    const preExistingExemptKeys = new Set(state.exemptAnchorKeys);

    if (els.captureGlass) els.captureGlass.style.display = 'none';
    if (els.spotlightDim) els.spotlightDim.style.display = 'none';
    if (els.topSelectBar) els.topSelectBar.style.display = 'none';
    if (els.selectionFrame) els.selectionFrame.style.display = 'none';
    if (els.editGuideRow) els.editGuideRow.style.display = 'none';
    if (els.editToolbar) els.editToolbar.style.display = 'none';
    if (els.stylePopover) els.stylePopover.style.display = 'none';
    if (els.inlineKeyPopover) els.inlineKeyPopover.style.display = 'none';
    if (els.tokenHoverBox) els.tokenHoverBox.style.display = 'none';
    if (els.layerBoxes) els.layerBoxes.innerHTML = '';

    try {
      let vpTop = 0;
      let vpBottom = vh;
      let cropX = 0;
      let cropW = vw;

      if (!isWin && scEl) {
        const sr = scEl.getBoundingClientRect();
        vpTop = Math.max(0, Math.round(sr.top));
        vpBottom = Math.min(vh, Math.round(sr.bottom));
        cropX = Math.max(0, Math.round(sr.left));
        cropW = Math.min(vw - cropX, Math.round(sr.width));
      }

      if (fromSelection && customCropRect) {
        const clampedX = Math.max(0, Math.round(customCropRect.x));
        const clampedRight = Math.min(vw, Math.round(customCropRect.x + customCropRect.w));
        if (clampedRight - clampedX >= 40) {
          cropX = clampedX;
          cropW = clampedRight - clampedX;
        }
        if (!isWin && scEl) {
          const sr = scEl.getBoundingClientRect();
          vpTop = Math.max(0, Math.round(Math.max(sr.top, 0)));
          vpBottom = Math.min(vh, Math.round(sr.bottom));
        }
      }

      if (!fromSelection) {
        setScrollTop(0);
        await nextFrame();
        await nextFrame();
      }

      const firstSliceTop = fromSelection && customCropRect
        ? Math.min(vpBottom - 28, Math.max(vpTop, Math.round(customCropRect.y)))
        : vpTop;
      // For virtual-scroller correlation, match strictly within the selected crop box bottom if user drew a sub-viewport box!
      const activeVisualBottom = (fromSelection && customCropRect && isWin)
        ? Math.min(vpBottom, Math.max(firstSliceTop + 90, Math.round(customCropRect.y + customCropRect.h)))
        : vpBottom;
      const bandH = Math.max(80, vpBottom - vpTop);

      const showLiveLongChrome = () => {
        if (els.longActiveOutline) {
          els.longActiveOutline.style.display = 'block';
          els.longActiveOutline.style.left = `${cropX}px`;
          els.longActiveOutline.style.top = `${firstSliceTop}px`;
          els.longActiveOutline.style.width = `${cropW}px`;
          els.longActiveOutline.style.height = `${activeVisualBottom - firstSliceTop}px`;
        }
        if (els.longLiveRail) {
          const placeLeft = cropX + cropW > vw - 210 && cropX >= 200;
          els.longLiveRail.style.left = placeLeft ? '16px' : 'auto';
          els.longLiveRail.style.right = placeLeft ? 'auto' : '16px';
          els.longLiveRail.style.display = 'flex';
        }
      };

      const slices = [];
      const longRedactions = [];
      const preservedDocManuals = [];
      const longAiMap = new Map();
      const longAiCandidates = [];
      let totalCssH = 0;
      let scaleX = window.devicePixelRatio || 1;
      let scaleY = scaleX;

      // Carry over pre-existing manual / AI blurs on Screen 1 into stitched document coordinates!
      const firstBandScope = { x: cropX, y: firstSliceTop, w: cropW, h: vpBottom - firstSliceTop };
      for (let mIdx = 0; mIdx < preExistingManuals.length; mIdx++) {
        const mb = preExistingManuals[mIdx];
        if (mb.exempt) continue;
        const inter = intersectRects(mb, firstBandScope);
        if (inter && inter.w >= 4 && inter.h >= 4) {
          const docManual = {
            id: nextItemId++,
            x: inter.x - cropX,
            y: inter.y - firstSliceTop,
            w: inter.w,
            h: inter.h,
            category: mb.category || 'manual',
            label: mb.label || (isZhActive() ? '手动打码' : 'Manual Blur'),
            exempt: false,
            categoryDisabled: false,
            manual: true
          };
          preservedDocManuals.push(docManual);
          longRedactions.push(docManual);
        }
      }

      const MAX_SLICES = 20;
      const MAX_TOTAL_CSS_H = 14000;
      let prevScroll = getScrollTop();
      let lastFullViewportImg = null;

      // Ultra-brief (<35ms) shutter helper: waits Chrome rate-limit quota WHILE rail stays 100% visible & clickable!
      const snapCleanViewportImage = async () => {
        await waitCaptureQuotaWindow();
        hostEl.style.display = 'none';
        let rawUrl;
        try {
          await nextFrame();
          await nextFrame();
          rawUrl = await requestViewportBitmapDataUrl();
        } finally {
          hostEl.style.display = 'block';
          showLiveLongChrome();
        }
        return await loadImage(rawUrl);
      };

      const isCategoryCurrentlyEnabled = (cat) => {
        if (cat === 'finance') return state.settings.redactionProfile !== 'flex';
        if (cat === 'avatar' || cat === 'staff' || cat === 'enterprise') return state.settings.redactEnterpriseStaff !== false;
        if (cat === 'qrcode') return state.settings.redactQrBarcodes !== false;
        return true;
      };

      const updateLiveRailThumbnail = () => {
        if (!els.longRailCanvas || slices.length === 0) return;
        const thumbW = 144;
        const thumbScale = thumbW / Math.max(1, cropW);
        const thumbH = Math.max(40, Math.min(360, Math.round(totalCssH * thumbScale)));
        const drawScaleY = thumbH / Math.max(1, totalCssH);
        els.longRailCanvas.width = thumbW * 2;
        els.longRailCanvas.height = thumbH * 2;
        els.longRailCanvas.style.width = `${thumbW}px`;
        els.longRailCanvas.style.height = `${thumbH}px`;
        const tctx = els.longRailCanvas.getContext('2d');
        tctx.scale(2, 2);
        let ty = 0;
        for (let i = 0; i < slices.length; i++) {
          const sl = slices[i];
          const sx = Math.max(0, Math.round(cropX * sl.scaleX));
          const sy = Math.max(0, Math.round(sl.cropTopCss * sl.scaleY));
          const sw = Math.min(sl.img.naturalWidth - sx, Math.max(1, Math.round(cropW * sl.scaleX)));
          const sh = Math.min(sl.img.naturalHeight - sy, Math.max(1, Math.round(sl.sliceCssH * sl.scaleY)));
          const dh = Math.max(1, sl.sliceCssH * drawScaleY);
          tctx.drawImage(sl.img, sx, sy, sw, sh, 0, ty, thumbW, dh);
          ty += dh;
        }
        // Paint active redaction masks onto live thumbnail too (safe even during live screen sharing!)
        let activeEnabledCount = 0;
        tctx.fillStyle = 'rgba(100, 116, 139, 0.85)';
        for (let i = 0; i < longRedactions.length; i++) {
          const r = longRedactions[i];
          if (r.exempt || (!r.manual && !isCategoryCurrentlyEnabled(r.category))) continue;
          activeEnabledCount++;
          tctx.fillRect(
            r.x * thumbScale,
            r.y * drawScaleY,
            Math.max(2, r.w * thumbScale),
            Math.max(1.5, r.h * drawScaleY)
          );
        }
        if (els.longRailTitleEl) els.longRailTitleEl.textContent = I18N.longRailTitle;
        if (els.longProgressText) els.longProgressText.textContent = I18N.longProgressFmt(slices.length, activeEnabledCount);
        if (els.longModeBtn) els.longModeBtn.textContent = state.longManualMode ? I18N.longModeAutoBtn : I18N.longModeManualBtn;
        if (els.longStopBtn) els.longStopBtn.textContent = I18N.longStopBtn;
      };

      // Unified Slice Committer: ALWAYS runs DOM sensitive scan + seam union-merge + QR scan (for BOTH native & virtual scroll!)
      async function captureSingleLongSlice(sliceTopCss, sliceHeightCss, preCapturedImg) {
        const scopeRect = { x: cropX, y: sliceTopCss, w: cropW, h: sliceHeightCss };
        const scanRes = collectViewportSensitiveItems(
          { profile: 'strict', redactEnterpriseStaff: true, collectAllCategories: true, collectAiCandidates: true },
          scopeRect
        );

        for (let i = 0; i < scanRes.found.length; i++) {
          const it = scanRes.found[i];
          const inter = intersectRects(it, scopeRect);
          if (!inter || inter.w < 3 || inter.h < 3) continue;
          const docX = inter.x - cropX;
          const docY = totalCssH + (inter.y - sliceTopCss);
          const origKey = makeAutoAnchorKey(it.category, it, it.textFp);
          const wasUserExempt = preExistingExemptKeys.has(origKey);

          // Seam Union-Merge: if a row split across the previous slice boundary, merge top+bottom halves into one full box!
          const seamMatch = longRedactions.find(
            (d) =>
              !d.manual &&
              d.category === it.category &&
              Math.abs(d.x - docX) <= 10 &&
              Math.abs(d.w - inter.w) <= 18 &&
              docY <= d.y + d.h + 6 &&
              docY + inter.h >= d.y - 6
          );
          if (seamMatch) {
            const minX = Math.min(seamMatch.x, docX);
            const minY = Math.min(seamMatch.y, docY);
            const maxR = Math.max(seamMatch.x + seamMatch.w, docX + inter.w);
            const maxB = Math.max(seamMatch.y + seamMatch.h, docY + inter.h);
            seamMatch.x = minX;
            seamMatch.y = minY;
            seamMatch.w = maxR - minX;
            seamMatch.h = maxB - minY;
          } else {
            const mapped = {
              id: nextItemId++,
              x: docX,
              y: docY,
              w: inter.w,
              h: inter.h,
              category: it.category,
              label: it.label,
              textFp: it.textFp,
              exempt: wasUserExempt,
              categoryDisabled: false,
              manual: false
            };
            mapped.anchorKey = makeAutoAnchorKey(mapped.category, mapped, it.textFp);
            if (wasUserExempt) state.exemptAnchorKeys.add(mapped.anchorKey);
            longRedactions.push(mapped);
          }
        }

        for (let a = 0; a < scanRes.aiCandidates.length; a++) {
          const cand = scanRes.aiCandidates[a];
          const mappedRects = [];
          for (let r = 0; r < cand.rects.length; r++) {
            const inter = intersectRects(cand.rects[r], scopeRect);
            if (inter && inter.w >= 4 && inter.h >= 4) {
              mappedRects.push({
                x: inter.x - cropX,
                y: totalCssH + (inter.y - sliceTopCss),
                w: inter.w,
                h: inter.h
              });
            }
          }
          if (mappedRects.length > 0) {
            if (!longAiMap.has(cand.text)) {
              if (longAiCandidates.length < 150) {
                const entry = { id: longAiCandidates.length + 1, text: cand.text, rects: mappedRects };
                longAiMap.set(cand.text, entry);
                longAiCandidates.push(entry);
              }
            } else {
              longAiMap.get(cand.text).rects.push(...mappedRects);
            }
          }
        }

        const rawImg = preCapturedImg || (await snapCleanViewportImage());
        lastFullViewportImg = rawImg;

        const vv = window.visualViewport;
        const cssW = vv ? vv.width : vw;
        const cssH = vv ? vv.height : vh;
        scaleX = rawImg.naturalWidth / cssW;
        scaleY = rawImg.naturalHeight / cssH;

        if (typeof self.BarcodeDetector === 'function') {
          try {
            const sliceTmp = document.createElement('canvas');
            const sx = Math.max(0, Math.round(cropX * scaleX));
            const sy = Math.max(0, Math.round(sliceTopCss * scaleY));
            const sw = Math.min(rawImg.naturalWidth - sx, Math.max(1, Math.round(cropW * scaleX)));
            const sh = Math.min(rawImg.naturalHeight - sy, Math.max(1, Math.round(sliceHeightCss * scaleY)));
            sliceTmp.width = sw;
            sliceTmp.height = sh;
            sliceTmp.getContext('2d').drawImage(rawImg, sx, sy, sw, sh, 0, 0, sw, sh);
            const det = new self.BarcodeDetector();
            const codes = await Promise.race([det.detect(sliceTmp), sleepMs(220).then(() => [])]);
            for (let bi = 0; bi < (codes || []).length; bi++) {
              const bb = codes[bi].boundingBox;
              if (bb && bb.width >= 12 && bb.height >= 12) {
                const docX = bb.x / scaleX;
                const docY = totalCssH + bb.y / scaleY;
                const docW = bb.width / scaleX;
                const docH = bb.height / scaleY;
                const exists = longRedactions.some(
                  (r) => r.category === 'qrcode' && Math.abs(r.x - docX) < 12 && Math.abs(r.y - docY) < 12
                );
                if (!exists) {
                  const qrItem = {
                    id: nextItemId++,
                    x: docX,
                    y: docY,
                    w: docW,
                    h: docH,
                    category: 'qrcode',
                    label: isZhActive() ? '二维码/条码' : 'QR/Barcode',
                    exempt: false,
                    categoryDisabled: false,
                    manual: false
                  };
                  qrItem.anchorKey = makeAutoAnchorKey('qrcode', qrItem, codes[bi].rawValue || 'qr');
                  longRedactions.push(qrItem);
                }
              }
            }
          } catch (_) {}
        }

        slices.push({ img: rawImg, cropTopCss: sliceTopCss, sliceCssH: sliceHeightCss, scaleX, scaleY });
        totalCssH += sliceHeightCss;
        updateLiveRailThumbnail();
      }

      // Capture Slice 0 (using activeVisualBottom when user selected a virtual sub-box, or vpBottom for native scroll)
      const slice0Bottom = (!isWin || (scEl && scEl.scrollHeight > vh + 20)) ? vpBottom : activeVisualBottom;
      await captureSingleLongSlice(firstSliceTop, slice0Bottom - firstSliceTop, null);

      // Single serialized task queue for manual wheel / scrollbar scrolling (zero race with Auto or Finish!)
      let activeManualPromise = null;
      let sawDownwardWheelSignal = false;
      let wheelDebounceTimer = null;

      const runManualDeltaPass = async () => {
        if (state.longScrollStopRequested || state.longScrollCancelled || slices.length >= MAX_SLICES || totalCssH >= MAX_TOTAL_CSS_H) {
          return;
        }
        if (!restoreSticky) restoreSticky = suppressStickyAndFixedElements(isWin ? null : scEl);
        const userTargetScroll = getScrollTop();
        const totalDelta = userTargetScroll - prevScroll;

        // Guard 1: User scrolled UP (reviewing earlier rows) -> never run virtual probe or duplicate rows!
        if (totalDelta < -2) {
          sawDownwardWheelSignal = false;
          return;
        }

        // Guard 2: Native container scrolled down (if user flicked > 1 screen, step intermediate slices sequentially so 0 rows are lost!)
        if (totalDelta >= 6) {
          sawDownwardWheelSignal = false;
          const maxStep = Math.max(96, Math.floor(bandH * 0.88));
          while (prevScroll + 5 < userTargetScroll && !state.longScrollStopRequested && !state.longScrollCancelled && slices.length < MAX_SLICES) {
            const nextPos = Math.min(userTargetScroll, prevScroll + maxStep);
            if (nextPos !== getScrollTop()) {
              setScrollTop(nextPos);
              await nextFrame();
              await nextFrame();
            }
            const actualPos = getScrollTop();
            const stepDelta = actualPos - prevScroll;
            if (stepDelta < 4) break;
            prevScroll = actualPos;
            await captureSingleLongSlice(vpBottom - stepDelta, stepDelta, null);
          }
          return;
        }

        // Guard 3: Virtualized scroller (scrollTop stayed unchanged AFTER an explicit downward wheel event inside selection!)
        if (sawDownwardWheelSignal && lastFullViewportImg) {
          sawDownwardWheelSignal = false;
          const probeImg = await snapCleanViewportImage();
          const visMatchH = activeVisualBottom - firstSliceTop;
          const visDelta = estimateVisualScrollDeltaCss(
            lastFullViewportImg,
            probeImg,
            cropX,
            cropW,
            firstSliceTop,
            activeVisualBottom,
            scaleX,
            scaleY
          );
          if (visDelta >= 16) {
            const sh = Math.min(visMatchH, visDelta);
            // Runs FULL DOM sensitive scan + QR scan + seam merge on the virtual slice!
            await captureSingleLongSlice(activeVisualBottom - sh, sh, probeImg);
          }
        }
      };

      const scheduleManualCheck = (ev) => {
        if (!state.longManualMode) return;
        if (ev && ev.type === 'wheel') {
          if (ev.deltaY > 0) sawDownwardWheelSignal = true;
          else if (ev.deltaY < 0) sawDownwardWheelSignal = false;
        }
        clearTimeout(wheelDebounceTimer);
        wheelDebounceTimer = setTimeout(() => {
          const prevTask = activeManualPromise || Promise.resolve();
          activeManualPromise = prevTask.then(runManualDeltaPass).catch(() => {});
        }, 220);
      };

      wheelOrScrollHandler = scheduleManualCheck;
      window.addEventListener('wheel', wheelOrScrollHandler, { passive: true, capture: true });
      scrollTargetListenerEl = isWin ? window : scEl;
      if (scrollTargetListenerEl) {
        scrollTargetListenerEl.addEventListener('scroll', wheelOrScrollHandler, { passive: true, capture: true });
      }

      // Main Auto-Scroll + Manual-Wheel Loop
      while (!state.longScrollStopRequested && !state.longScrollCancelled && slices.length < MAX_SLICES && totalCssH < MAX_TOTAL_CSS_H) {
        if (state.longManualMode) {
          if (els.longRailHint) {
            els.longRailHint.style.display = 'block';
            els.longRailHint.textContent = I18N.longManualHint;
          }
          await sleepMs(120);
          continue;
        }
        if (els.longRailHint) els.longRailHint.style.display = 'none';
        // Re-anchor prevScroll in case user scrolled during Manual mode before switching back to Auto
        if (activeManualPromise) await activeManualPromise;
        prevScroll = Math.max(prevScroll, getScrollTop());

        if (!restoreSticky) {
          restoreSticky = suppressStickyAndFixedElements(isWin ? null : scEl);
        }
        const stepGoal = Math.max(96, Math.floor(bandH * 0.82));
        setScrollTop(prevScroll + stepGoal);
        await nextFrame();
        await sleepMs(100);
        await nextFrame();
        let curScroll = getScrollTop();
        let actualDelta = curScroll - prevScroll;

        if (actualDelta >= 3) {
          prevScroll = curScroll;
          const sliceHeightCss = Math.min(bandH, actualDelta);
          await captureSingleLongSlice(vpBottom - sliceHeightCss, sliceHeightCss, null);
          continue;
        }

        // Virtualized table Auto-Scroll Fallback: dispatch synthetic WheelEvent inside crop center AND check both scrollTop & visual shift!
        let appendedVirtual = false;
        virtualWheelPoint = {
          x: Math.max(4, Math.min(vw - 4, cropX + cropW * 0.5)),
          y: Math.max(4, Math.min(vh - 4, firstSliceTop + (activeVisualBottom - firstSliceTop) * 0.5))
        };
        const midEl = hostElementFromPoint(virtualWheelPoint.x, virtualWheelPoint.y);
        if (midEl && lastFullViewportImg) {
          try {
            const wheelStep = Math.max(120, Math.floor((activeVisualBottom - firstSliceTop) * 0.65));
            midEl.dispatchEvent(new WheelEvent('wheel', { deltaY: wheelStep, deltaMode: 0, bubbles: true, cancelable: true }));
            await sleepMs(130);
            await nextFrame();
            curScroll = getScrollTop();
            actualDelta = curScroll - prevScroll;
            if (actualDelta >= 3) {
              prevScroll = curScroll;
              const sh = Math.min(bandH, actualDelta);
              await captureSingleLongSlice(vpBottom - sh, sh, null);
              appendedVirtual = true;
            } else {
              const probeImg = await snapCleanViewportImage();
              const visDelta = estimateVisualScrollDeltaCss(
                lastFullViewportImg,
                probeImg,
                cropX,
                cropW,
                firstSliceTop,
                activeVisualBottom,
                scaleX,
                scaleY
              );
              if (visDelta >= 16) {
                virtualWheelMovedPx += wheelStep;
                const sh = Math.min(activeVisualBottom - firstSliceTop, visDelta);
                await captureSingleLongSlice(activeVisualBottom - sh, sh, probeImg);
                appendedVirtual = true;
              }
            }
          } catch (_) {}
        }

        if (!appendedVirtual) {
          break;
        }
      }

      clearTimeout(wheelDebounceTimer);
      if (activeManualPromise) {
        await activeManualPromise;
      }

      if (els.longLiveRail) els.longLiveRail.style.display = 'none';
      if (els.longActiveOutline) els.longActiveOutline.style.display = 'none';

      if (state.longScrollCancelled) {
        closeHud(false);
        return;
      }
      if (slices.length === 0 || totalCssH < 16) {
        throw new Error('Long screenshot capture produced an empty canvas.');
      }

      // If page couldn't scroll at all (slices.length === 1) and user explicitly drew a sub-viewport box, respect exact customCropRect.h!
      if (slices.length === 1 && fromSelection && customCropRect) {
        const exactUserH = Math.max(28, Math.min(slices[0].sliceCssH, Math.round(customCropRect.y + customCropRect.h) - firstSliceTop));
        if (exactUserH < slices[0].sliceCssH) {
          slices[0].sliceCssH = exactUserH;
          totalCssH = exactUserH;
          for (let i = longRedactions.length - 1; i >= 0; i--) {
            const inter = intersectRects(longRedactions[i], { x: 0, y: 0, w: cropW, h: totalCssH });
            if (!inter || inter.h < 3) longRedactions.splice(i, 1);
            else {
              longRedactions[i].y = inter.y;
              longRedactions[i].h = inter.h;
            }
          }
        }
      }

      const maxDeviceScale = Math.min(scaleY, 15400 / Math.max(1, totalCssH));
      const outScaleX = Math.min(scaleX, maxDeviceScale);
      const outScaleY = maxDeviceScale;

      const cleanCardCanvas = document.createElement('canvas');
      cleanCardCanvas.width = Math.max(1, Math.round(cropW * outScaleX));
      cleanCardCanvas.height = Math.max(1, Math.round(totalCssH * outScaleY));
      const cctx = cleanCardCanvas.getContext('2d');

      // Cumulative boundary rounding eliminates high-DPR multi-slice drift!
      let accCssY = 0;
      for (let i = 0; i < slices.length; i++) {
        const sl = slices[i];
        const sx = Math.max(0, Math.round(cropX * sl.scaleX));
        const sy = Math.max(0, Math.round(sl.cropTopCss * sl.scaleY));
        const sw = Math.min(sl.img.naturalWidth - sx, Math.max(1, Math.round(cropW * sl.scaleX)));
        const sh = Math.min(sl.img.naturalHeight - sy, Math.max(1, Math.round(sl.sliceCssH * sl.scaleY)));
        const y0Px = Math.round(accCssY * outScaleY);
        accCssY += sl.sliceCssH;
        const y1Px = i === slices.length - 1 ? cleanCardCanvas.height : Math.round(accCssY * outScaleY);
        const dh = Math.max(1, y1Px - y0Px);
        cctx.drawImage(sl.img, sx, sy, sw, sh, 0, y0Px, cleanCardCanvas.width, dh);
      }

      state.manualRects = preservedDocManuals;
      state.historyStack = [];
      state.redactions = longRedactions;
      state.studioFitWidth = false;
      state.studioSession = {
        cleanCardCanvas,
        cropCss: { x: 0, y: 0, w: cropW, h: totalCssH },
        scaleX: outScaleX,
        scaleY: outScaleY,
        snappedBgCss: '',
        snappedRadiusPx: 0,
        isFreehandCrop: true,
        isFrozenSnapshot: true,
        isLongCapture: true,
        longPageCount: slices.length,
        frozenAiCandidates: longAiCandidates,
        wipedCount: 0,
        finalCanvas: null,
        pngBlob: null,
        previewUrl: ''
      };
      syncFrozenCategoryToggles();
      state.studioFitWidth = cleanCardCanvas.height > cleanCardCanvas.width * 1.25;
      await openReviewStudio();
    } catch (err) {
      if (els.longLiveRail) els.longLiveRail.style.display = 'none';
      if (els.longActiveOutline) els.longActiveOutline.style.display = 'none';
      if (hostEl) hostEl.style.display = 'block';
      showErrorToast(err && err.message ? err.message : 'Long capture failed.');
    } finally {
      if (wheelOrScrollHandler) {
        window.removeEventListener('wheel', wheelOrScrollHandler, true);
        if (scrollTargetListenerEl) scrollTargetListenerEl.removeEventListener('scroll', wheelOrScrollHandler, true);
      }
      if (virtualWheelMovedPx > 0) {
        try {
          const midEl = hostElementFromPoint(virtualWheelPoint.x, virtualWheelPoint.y) || hostElementFromPoint(vw * 0.5, vh * 0.5);
          if (midEl) {
            midEl.dispatchEvent(new WheelEvent('wheel', { deltaY: -virtualWheelMovedPx, deltaMode: 0, bubbles: true, cancelable: true }));
          }
        } catch (_) {}
      }
      restoreEdgeClutter();
      if (restoreSticky) {
        try { restoreSticky(); } catch (_) {}
      }
      setScrollTop(origScrollTop);
      if (scEl) scEl.style.scrollBehavior = origScrollBehavior;
      document.documentElement.style.scrollBehavior = origDocScrollBehavior;
      state.capturing = false;
      state.longScrollStopRequested = false;
      state.longScrollCancelled = false;
      state.longManualMode = false;
    }
  }

  // ==========================================================================
  // 6. Optional AI Semantic Scan (Chrome Local Gemini Nano -> Inline DeepSeek)
  // ==========================================================================

  async function tryBrowserBuiltInGeminiNano(candidates) {
    try {
      const LM = (typeof self !== 'undefined' && self.LanguageModel) || (typeof window !== 'undefined' && window.ai && window.ai.languageModel);
      if (!LM) return null;
      if (typeof LM.availability === 'function') {
        const avail = await LM.availability();
        if (avail !== 'available' && avail !== 'readily') return null;
      } else if (typeof LM.capabilities === 'function') {
        const cap = await LM.capabilities();
        if (!cap || cap.available === 'no') return null;
      }
      const t0 = Date.now();
      const session = await LM.create({
        systemPrompt:
          'You are a screenshot privacy auditor. Return ONLY JSON {"redact_ids":[numbers]} listing ids of items containing confidential internal project/service names, client names, or real person names. Never flag generic UI buttons, statuses, or dates.'
      });
      const rawOut = await session.prompt(JSON.stringify(candidates));
      if (typeof session.destroy === 'function') session.destroy();
      const m = String(rawOut || '').match(/\{[\s\S]*\}/);
      if (!m) return null;
      const parsed = JSON.parse(m[0]);
      const redactIds = Array.isArray(parsed.redact_ids) ? parsed.redact_ids.map(Number).filter(Number.isFinite) : [];
      return { ok: true, engine: 'Chrome Gemini Nano', redactIds, latencyMs: Date.now() - t0 };
    } catch (_) {
      return null;
    }
  }

  async function loadStoredAiConfig() {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      try {
        const st = await chrome.storage.local.get(['snapshield_ai_config']);
        if (st && st.snapshield_ai_config) return st.snapshield_ai_config;
      } catch (_) {}
    }
    return { providerId: 'openai', providerProfiles: {} };
  }

  async function openInlineAiBar(triggerSource, errNotice) {
    const aiCfg = await loadStoredAiConfig();
    if (triggerSource === 'studio' && els.studioInlineKeyBar) {
      els.studioInlineKeyBar.style.display = 'flex';
      if (els.studioAiCtrl) els.studioAiCtrl.hydrate(aiCfg, errNotice);
    } else if (els.inlineKeyPopover) {
      els.inlineKeyPopover.style.display = 'flex';
      if (els.editAiCtrl) els.editAiCtrl.hydrate(aiCfg, errNotice);
      layoutEditingChrome();
    }
  }

  async function runOptionalAiSemanticScan(triggerSource) {
    const zh = isZhActive();
    const aiCfg = await loadStoredAiConfig();
    const selProviderId = aiCfg.providerId || 'openai';
    const providers = CFG.AI_PROVIDERS || [];
    const preset = providers.find((p) => p.id === selProviderId) || providers[1] || {};
    const prof = (aiCfg.providerProfiles && aiCfg.providerProfiles[selProviderId]) || {};
    const legacySame = !(aiCfg.providerProfiles && aiCfg.providerProfiles[selProviderId]) && aiCfg.providerId === selProviderId;
    const activeKey = String(prof.apiKey !== undefined ? prof.apiKey : (legacySame && aiCfg.apiKey ? aiCfg.apiKey : '')).trim();

    const scopeRect = state.studioOpen && state.studioSession
      ? state.studioSession.cropCss
      : (state.lockedRect || { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight });

    const candidates = [];
    const seenTexts = new Map();

    if (state.studioOpen && state.studioSession && state.studioSession.isFrozenSnapshot && Array.isArray(state.studioSession.frozenAiCandidates)) {
      const storedList = state.studioSession.frozenAiCandidates;
      for (let i = 0; i < storedList.length; i++) {
        const entry = storedList[i];
        seenTexts.set(entry.text, { id: entry.id, rects: entry.rects });
        candidates.push({ id: entry.id, text: entry.text });
      }
    } else {
      const liveScan = collectViewportSensitiveItems(
        {
          profile: 'strict',
          redactEnterpriseStaff: true,
          customWords: state.settings.customWords || [],
          collectAiCandidates: true
        },
        scopeRect
      );
      for (let i = 0; i < liveScan.aiCandidates.length && candidates.length < 120; i++) {
        const c = liveScan.aiCandidates[i];
        const id = candidates.length + 1;
        seenTexts.set(c.text, { id, rects: c.rects });
        candidates.push({ id, text: c.text });
      }
    }

    const hasExtensionMessaging = Boolean(typeof chrome !== 'undefined' && chrome.runtime?.sendMessage && hadExtensionRuntimeAtBoot);
    if (!hasExtensionMessaging) {
      const localRes = await tryBrowserBuiltInGeminiNano(candidates);
      if (!localRes) {
        const demoMsg = zh
          ? '当前处于独立网页演示沙盒（无后台扩展通道），请安装 Chrome 插件后使用 14 大平台 AI 语义识密。'
          : 'Web demo sandbox cannot send external cloud API calls. Install the Chrome Extension to use 14-provider AI Scan.';
        if (triggerSource === 'studio' && els.studioTipBanner) els.studioTipBanner.textContent = `⚠️ ${demoMsg}`;
        else showErrorToast(demoMsg);
        return;
      }
    }

    if (candidates.length === 0) {
      if (preset.requiresKey && !activeKey) {
        await openInlineAiBar(triggerSource);
      } else if (triggerSource === 'studio' && els.studioTipBanner) {
        els.studioTipBanner.textContent = zh ? '✓ 当前选区内敏感词条已全部覆盖，无需额外 AI 补码' : '✓ All visible items in selection are already covered.';
      } else {
        showErrorToast(zh ? '✓ 当前选区内敏感词条已全部覆盖，无需额外 AI 补码。' : 'All visible items in selection are already covered.');
      }
      return;
    }

    let res = null;
    if (selProviderId === 'chrome_builtin' || (!activeKey && preset.requiresKey)) {
      res = await tryBrowserBuiltInGeminiNano(candidates);
      if (!res && selProviderId === 'chrome_builtin') {
        await openInlineAiBar(
          triggerSource,
          zh ? '当前浏览器尚未开启内置 Gemini Nano，请切换下方任意平台' : 'Chrome Gemini Nano unavailable; pick any provider'
        );
        return;
      }
    }

    if (!res && typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      res = await new Promise((resolve) => {
        chrome.runtime.sendMessage({ type: 'SNAPSHIELD_AI_SEMANTIC_SCAN', candidates }, (reply) => {
          if (chrome.runtime.lastError) resolve({ ok: false, error: chrome.runtime.lastError.message });
          else resolve(reply || { ok: false });
        });
      });
    }

    if (!res || !res.ok) {
      await openInlineAiBar(triggerSource, res && !res.needKey ? res.error : '');
      return;
    }

    const hitSet = new Set(res.redactIds || []);
    let added = 0;
    for (const entry of seenTexts.values()) {
      if (hitSet.has(entry.id)) {
        for (let r = 0; r < entry.rects.length; r++) {
          const box = entry.rects[r];
          addManualBlurRect(box, 'ai_semantic', zh ? 'AI 语义机密' : 'AI Confidential');
          added++;
        }
      }
    }
    renderAllUiState();
    if (state.studioOpen) {
      if (els.studioTipBanner) {
        els.studioTipBanner.textContent = zh
          ? `✨ AI 识密完成（${res.engine || 'AI'} · ${res.latencyMs || 0}ms）：新增 ${added} 处打码！点打码块可取消`
          : `✨ AI Scan (${res.engine || 'AI'} · ${res.latencyMs || 0}ms): added ${added} redactions!`;
      }
      await refreshStudioPreview();
    }
  }

  function addManualBlurRect(rect, category, label) {
    if (!rect || rect.w < 4 || rect.h < 4) return;
    const item = {
      id: nextItemId++,
      x: rect.x,
      y: rect.y,
      w: rect.w,
      h: rect.h,
      category: category || 'manual',
      label: label || (isZhActive() ? '手动打码' : 'Manual Blur'),
      exempt: false,
      manual: true
    };
    state.manualRects.push(item);
    state.redactions.push(item);
    state.historyStack.push({ kind: 'add_manual', id: item.id });
    renderAllUiState();
  }

  function toggleRedactionItem(item) {
    if (!item) return;
    if (item.manual && !item.exempt) {
      const rIdx = state.redactions.findIndex((r) => r.id === item.id);
      if (rIdx >= 0) state.redactions.splice(rIdx, 1);
      const mIdx = state.manualRects.findIndex((m) => m.id === item.id);
      if (mIdx >= 0) state.manualRects.splice(mIdx, 1);
      state.historyStack.push({ kind: 'remove_manual', item: Object.assign({}, item) });
    } else {
      const prev = Boolean(item.exempt);
      item.exempt = !prev;
      if (item.anchorKey) {
        if (item.exempt) state.exemptAnchorKeys.add(item.anchorKey);
        else state.exemptAnchorKeys.delete(item.anchorKey);
      }
      state.historyStack.push({ kind: 'toggle_exempt', id: item.id, anchorKey: item.anchorKey || null, prevExempt: prev });
    }
    renderAllUiState();
  }

  function performUnifiedUndo() {
    while (state.historyStack.length > 0) {
      const act = state.historyStack.pop();
      if (act.kind === 'add_annotation') {
        const aIdx = state.annotations.findIndex((a) => a.id === act.id);
        if (aIdx >= 0) {
          state.annotations.splice(aIdx, 1);
          renderAllUiState();
          return true;
        }
      } else if (act.kind === 'remove_annotation' && act.item) {
        const insIdx = Math.min(state.annotations.length, Math.max(0, Number(act.index) || 0));
        state.annotations.splice(insIdx, 0, Object.assign({}, act.item));
        renderAllUiState();
        return true;
      } else if (act.kind === 'add_manual') {
        const rIdx = state.redactions.findIndex((r) => r.id === act.id);
        const mIdx = state.manualRects.findIndex((m) => m.id === act.id);
        if (rIdx >= 0 || mIdx >= 0) {
          if (rIdx >= 0) state.redactions.splice(rIdx, 1);
          if (mIdx >= 0) state.manualRects.splice(mIdx, 1);
          renderAllUiState();
          return true;
        }
      } else if (act.kind === 'remove_manual' && act.item) {
        const restored = Object.assign({}, act.item, { exempt: false });
        state.manualRects.push(restored);
        state.redactions.push(restored);
        renderAllUiState();
        return true;
      } else if (act.kind === 'toggle_exempt') {
        const target = state.redactions.find(
          (r) => r.id === act.id || (act.anchorKey && r.anchorKey === act.anchorKey)
        );
        if (target) {
          target.exempt = act.prevExempt;
          if (target.anchorKey) {
            if (target.exempt) state.exemptAnchorKeys.add(target.anchorKey);
            else state.exemptAnchorKeys.delete(target.anchorKey);
          }
          renderAllUiState();
          return true;
        } else if (act.anchorKey) {
          if (act.prevExempt) state.exemptAnchorKeys.add(act.anchorKey);
          else state.exemptAnchorKeys.delete(act.anchorKey);
        }
      }
    }
    return false;
  }

  // ==========================================================================
  // 7. Shadow-DOM UI: Full-Screen Capture Glass + 8-Handle Frame + Studio Modal
  // ==========================================================================

  // Reconstructs full internal event path across closed Shadow DOM during window-level capture phase!
  function getEventPath(e) {
    const raw = e && typeof e.composedPath === 'function' ? e.composedPath() : [];
    if (!shadow || !hostEl) return raw;
    if (raw.length > 0 && raw[0] !== hostEl && raw.includes(shadow)) return raw;
    const targetedHost = Boolean((e && e.target === hostEl) || (raw.length > 0 && raw[0] === hostEl));
    if (!targetedHost) return raw;

    let leaf = null;
    const evType = e ? e.type : '';
    const isKey = evType === 'keydown' || evType === 'keyup' || evType === 'keypress';
    const isZeroSyntheticClick = evType === 'click' && e.detail === 0 && e.clientX === 0 && e.clientY === 0;
    if (isKey) {
      leaf = shadow.activeElement || null;
    } else if (!isZeroSyntheticClick && Number.isFinite(e.clientX) && Number.isFinite(e.clientY)) {
      try {
        leaf = shadow.elementFromPoint(e.clientX, e.clientY);
      } catch (_) {}
      if (leaf && typeof leaf.getRootNode === 'function' && leaf.getRootNode() !== shadow) {
        leaf = null;
      }
    }
    if (!leaf && shadow.activeElement) {
      leaf = shadow.activeElement;
    }
    if (!leaf) return raw;

    const inner = [];
    let cur = leaf;
    while (cur) {
      inner.push(cur);
      if (cur === shadow) break;
      cur = cur.parentNode || null;
    }
    const rest = raw.length > 0 && raw[0] === hostEl
      ? raw
      : [hostEl, document.body, document.documentElement, document, window];
    return inner.concat(rest);
  }

  function ensureShadowUi() {
    if (hostEl && hostEl.isConnected) return;
    if (hostEl && !hostEl.isConnected) {
      document.documentElement.appendChild(hostEl);
      return;
    }
    const staleHost = document.getElementById('snapshield-shadow-host');
    if (staleHost) staleHost.remove();

    hostEl = document.createElement('div');
    hostEl.id = 'snapshield-shadow-host';
    hostEl.dataset.version = CFG.VERSION || '2.0.0';
    hostEl.style.cssText = 'position:fixed;inset:0;z-index:2147483647;pointer-events:none;margin:0;padding:0;border:0;';
    // Use closed Shadow DOM inside real Chrome Extension tabs so host-page scripts can NEVER inspect extension UI DOM!
    shadow = hostEl.attachShadow({ mode: hadExtensionRuntimeAtBoot ? 'closed' : 'open' });
    // Fallback capture click dispatcher inside shadow root for zero-coordinate programmatic .click() calls
    shadow.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (Date.now() < suppressPostGestureClickUntil) {
        suppressPostGestureClickUntil = 0;
        ev.preventDefault();
        return;
      }
      const sPath = ev.composedPath ? ev.composedPath() : [];
      for (let i = 0; i < sPath.length; i++) {
        const n = sPath[i];
        if (n === shadow || n === hostEl) break;
        if (n && uiClickMap.has(n)) {
          ev.preventDefault();
          invokeUiClick(n, ev);
          return;
        }
      }
    }, true);

    const style = document.createElement('style');
    style.textContent = `
      :host { all: initial; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif; }
      * { box-sizing: border-box; user-select: none; }

      /* Full-Screen Interactive Capture & Editing Glass (100% isolates pointer events from host webpage!) */
      .capture-glass {
        position: fixed; inset: 0; pointer-events: auto; cursor: crosshair; z-index: 2; display: none;
      }

      /* Top Minimal Prompt Bar during Selecting Stage */
      .top-select-bar {
        position: fixed; top: 16px; left: 50%; transform: translateX(-50%);
        display: none; align-items: center; gap: 10px;
        background: rgba(15, 23, 42, 0.94); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
        border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 999px;
        padding: 7px 14px; color: #f8fafc; font-size: 12.5px; font-weight: 600;
        box-shadow: 0 18px 42px rgba(2, 6, 23, 0.52); pointer-events: auto; z-index: 15;
        white-space: nowrap;
      }

      /* Dedicated Low-Layer Spotlight Dimmer (z-index 6: dims background webpage ONLY, NEVER darkens toolbars z-index 15..25!) */
      .spotlight-dim {
        position: fixed; border-radius: 8px; pointer-events: none; display: none; z-index: 6;
        box-shadow: 0 0 0 9999px rgba(2, 6, 23, 0.54), 0 0 24px rgba(99, 102, 241, 0.35);
      }
      .spotlight-dim.locked {
        border-radius: 4px;
        box-shadow: 0 0 0 9999px rgba(2, 6, 23, 0.60);
      }

      /* High-Layer Crisp Border & 8 Resize Handles (z-index 21: 0 dark mask, keeps handles clickable above toolbars!) */
      .selection-frame {
        position: fixed; border: 2px solid #818cf8; border-radius: 8px;
        pointer-events: none; display: none; z-index: 21;
      }
      .selection-frame.locked {
        border: 2px solid #6366f1; border-radius: 4px;
        box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.35);
      }
      .size-tag {
        position: absolute; top: -26px; left: 0;
        background: rgba(15, 23, 42, 0.92); color: #e2e8f0; font-size: 11px; font-weight: 600;
        padding: 2px 8px; border-radius: 5px; border: 1px solid rgba(255,255,255,0.14);
        white-space: nowrap; pointer-events: none;
      }
      .selection-frame.locked .size-tag { display: none; }

      /* Top-Level Viewport-Clamped Guide & Pan Bar (entire bar is draggable move handle; never leaks clicks through!) */
      .edit-guide-row {
        position: fixed; top: 8px; left: 8px;
        display: none; align-items: center; gap: 6px; z-index: 19;
        max-width: calc(100vw - 16px); pointer-events: auto; cursor: move;
      }
      .move-grip {
        background: #4f46e5; color: #fff; font-size: 11.5px; font-weight: 700;
        padding: 4px 9px; border-radius: 6px; cursor: move; pointer-events: auto;
        box-shadow: 0 6px 16px rgba(0,0,0,0.38); white-space: nowrap; flex-shrink: 0;
      }
      .move-grip:hover { background: #6366f1; }
      .edit-guide-tag {
        background: rgba(15, 23, 42, 0.95); color: #fde68a; font-size: 11.5px; font-weight: 600;
        padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(245, 158, 11, 0.38);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        max-width: calc(100vw - 115px); pointer-events: auto; cursor: move;
        box-shadow: 0 6px 16px rgba(0,0,0,0.38);
      }

      /* 8 Draggable Resize Handles on Locked Selection Frame (z-index 22: never occluded!) */
      .handle {
        position: absolute; width: 12px; height: 12px; background: #ffffff;
        border: 2px solid #4f46e5; border-radius: 50%; pointer-events: auto; display: none;
        box-shadow: 0 2px 6px rgba(0,0,0,0.48); z-index: 22;
      }
      .selection-frame.locked .handle, .selection-frame.hover-resizable .handle { display: block; }
      .handle[data-h="nw"] { top: -6px; left: -6px; cursor: nwse-resize; }
      .handle[data-h="n"]  { top: -6px; left: calc(50% - 6px); cursor: ns-resize; }
      .handle[data-h="ne"] { top: -6px; right: -6px; cursor: nesw-resize; }
      .handle[data-h="e"]  { top: calc(50% - 6px); right: -6px; cursor: ew-resize; }
      .handle[data-h="se"] { bottom: -6px; right: -6px; cursor: nwse-resize; }
      .handle[data-h="s"]  { bottom: -6px; left: calc(50% - 6px); cursor: ns-resize; }
      .handle[data-h="sw"] { bottom: -6px; left: -6px; cursor: nesw-resize; }
      .handle[data-h="w"]  { top: calc(50% - 6px); left: -6px; cursor: ew-resize; }

      /* Live Frosted-Glass Mosaic Redaction Blocks */
      .redact-pill {
        position: fixed; border-radius: 5px;
        background: rgba(100, 116, 139, 0.46);
        backdrop-filter: blur(13px) saturate(135%); -webkit-backdrop-filter: blur(13px) saturate(135%);
        border: 1.5px solid rgba(56, 189, 248, 0.88);
        box-shadow: 0 1px 4px rgba(2, 6, 23, 0.25);
        pointer-events: auto; cursor: pointer; z-index: 8;
        transition: background 0.12s ease, border-color 0.12s ease;
      }
      .redact-pill:hover {
        border-color: #f43f5e; background: rgba(244, 63, 94, 0.22);
      }
      .redact-pill::after {
        content: "×"; position: absolute; top: -7px; right: -7px;
        width: 15px; height: 15px; border-radius: 50%;
        background: #0f172a; color: #f8fafc; border: 1px solid rgba(255,255,255,0.4);
        font-size: 11px; font-weight: 700; line-height: 13px; text-align: center;
        opacity: 0; transition: opacity 0.12s ease; pointer-events: none;
      }
      .redact-pill:hover::after { opacity: 1; background: #e11d48; }
      .redact-pill.exempt {
        backdrop-filter: none; -webkit-backdrop-filter: none;
        background: rgba(148, 163, 184, 0.06);
        border: 1.5px dashed rgba(148, 163, 184, 0.55);
        box-shadow: none; opacity: 0.55;
      }
      .redact-pill.exempt:hover {
        opacity: 1; border-color: #38bdf8; background: rgba(56, 189, 248, 0.15);
      }
      .redact-pill.exempt::after { content: "+"; background: #0284c7; }

      /* Hover Word Target Preview & Custom Drag Marquee inside Locked Selection */
      .token-hover-box {
        position: fixed; border: 1.5px dashed #f59e0b; background: rgba(245, 158, 11, 0.14);
        border-radius: 4px; pointer-events: none; display: none; z-index: 7;
      }
      .drag-blur-marquee {
        position: fixed; border: 2px dashed #fbbf24; background: rgba(245, 158, 11, 0.22);
        backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
        border-radius: 5px; pointer-events: none; display: none; z-index: 40;
      }

      /* Feishu-Style Draggable Floating Action Toolbar attached to Locked Selection */
      .edit-toolbar {
        position: fixed; display: none; align-items: center; gap: 5px; flex-wrap: wrap;
        background: rgba(15, 23, 42, 0.96); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
        border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 12px;
        padding: 6px 9px; color: #f8fafc; font-size: 11.5px;
        box-shadow: 0 18px 44px rgba(2, 6, 23, 0.58); pointer-events: auto; z-index: 17;
        max-width: calc(100vw - 16px);
      }
      .toolbar-grip {
        color: #64748b; font-size: 13px; line-height: 1; padding: 3px 3px;
        cursor: move; border-radius: 4px; letter-spacing: -1px;
      }
      .toolbar-grip:hover { color: #e2e8f0; background: rgba(255,255,255,0.08); }
      .pill-btn {
        background: rgba(255, 255, 255, 0.08); color: #e2e8f0;
        border: 1px solid rgba(255, 255, 255, 0.11); border-radius: 7px;
        padding: 4px 8px; font-size: 11.5px; font-weight: 600; cursor: pointer;
        display: inline-flex; align-items: center; gap: 4px; font-family: inherit;
        transition: 0.12s ease; white-space: nowrap;
      }
      .pill-btn:hover { background: rgba(255, 255, 255, 0.15); color: #fff; }
      .pill-btn.on-blue { background: rgba(56, 189, 248, 0.18); color: #7dd3fc; border-color: rgba(56, 189, 248, 0.38); }
      .pill-btn.on-green { background: rgba(16, 185, 129, 0.18); color: #6ee7b7; border-color: rgba(16, 185, 129, 0.38); }
      .pill-btn.on-amber { background: rgba(245, 158, 11, 0.26); border-color: rgba(251, 191, 36, 0.72); color: #fef3c7; box-shadow: 0 0 0 1px rgba(251, 191, 36, 0.35); }
      .pill-btn.ai-pill { background: rgba(168, 85, 247, 0.2); color: #e9d5ff; border-color: rgba(168, 85, 247, 0.42); }
      .pill-btn.ai-pill:hover { background: rgba(168, 85, 247, 0.34); color: #fff; }
      .count-badge {
        font-size: 11.5px; font-weight: 700; color: #38bdf8;
        background: rgba(56, 189, 248, 0.13); border: 1px solid rgba(56, 189, 248, 0.32);
        padding: 4px 9px; border-radius: 999px; white-space: nowrap;
      }
      .swatches { display: inline-flex; align-items: center; gap: 4px; padding: 0 2px; }
      .swatch {
        width: 15px; height: 15px; border-radius: 50%; cursor: pointer;
        border: 2px solid rgba(255, 255, 255, 0.25); padding: 0; transition: transform 0.12s ease;
      }
      .swatch:hover { transform: scale(1.15); }
      .swatch.active { border-color: #fff; box-shadow: 0 0 0 2px #6366f1; transform: scale(1.1); }
      .snap-cta {
        background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #fff; border: 0;
        border-radius: 8px; padding: 6px 13px; font-size: 12.5px; font-weight: 700;
        cursor: pointer; box-shadow: 0 4px 14px rgba(99, 102, 241, 0.45); font-family: inherit;
        white-space: nowrap;
      }
      .snap-cta:hover { filter: brightness(1.08); }
      .close-btn {
        background: transparent; color: #94a3b8; border: 0; font-size: 14px;
        cursor: pointer; padding: 4px 7px; border-radius: 6px; font-family: inherit;
      }
      .close-btn:hover { color: #fff; background: rgba(239, 68, 68, 0.28); }
      .divider { width: 1px; height: 18px; background: rgba(255,255,255,0.12); margin: 0 2px; }

      .ai-combo {
        display: inline-flex; align-items: stretch; border-radius: 7px; overflow: hidden;
        border: 1px solid rgba(168, 85, 247, 0.45); background: rgba(168, 85, 247, 0.18);
      }
      .ai-combo button {
        background: transparent; color: #e9d5ff; border: 0; padding: 5px 8px;
        font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; white-space: nowrap;
      }
      .ai-combo button:hover { background: rgba(168, 85, 247, 0.34); color: #fff; }
      .ai-combo .ai-caret {
        padding: 5px 6px; border-left: 1px solid rgba(168, 85, 247, 0.35); font-size: 10.5px;
      }
      .inline-key-popover {
        position: fixed; display: none; align-items: center; gap: 6px; flex-wrap: wrap;
        background: #1e1b4b; border: 1px solid rgba(168, 85, 247, 0.5); border-radius: 10px;
        padding: 7px 11px; color: #e9d5ff; font-size: 12px; z-index: 25; pointer-events: auto;
        box-shadow: 0 14px 36px rgba(0,0,0,0.58); max-width: calc(100vw - 16px);
      }
      .ai-bar-select, .ai-bar-input {
        background: #090d16; color: #f8fafc; border: 1px solid rgba(255,255,255,0.22);
        border-radius: 6px; padding: 5px 8px; font-size: 12px; font-family: inherit; user-select: text;
      }
      .ai-bar-select { max-width: 210px; cursor: pointer; }
      .ai-bar-model { width: 132px; }
      .ai-bar-ep { width: 210px; }
      .ai-bar-key { width: 175px; }

      /* Full-HD WYSIWYG Framed Preview Studio Modal */
      .studio-backdrop {
        position: fixed; inset: 0; background: rgba(2, 6, 23, 0.82);
        backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
        display: none; align-items: center; justify-content: center;
        padding: 16px; pointer-events: auto; z-index: 30;
      }
      .studio-modal {
        background: #0f172a; border: 1px solid rgba(255, 255, 255, 0.16);
        border-radius: 18px; width: min(1240px, 95vw); max-height: 93vh;
        display: flex; flex-direction: column; overflow: hidden;
        box-shadow: 0 28px 80px rgba(0, 0, 0, 0.68); color: #f8fafc;
      }
      .studio-top {
        display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap;
        gap: 8px; padding: 10px 16px; background: rgba(15, 23, 42, 0.96);
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }
      .studio-tip-banner {
        background: rgba(245, 158, 11, 0.13); border-bottom: 1px solid rgba(245, 158, 11, 0.25);
        color: #fde68a; font-size: 12.5px; font-weight: 600; text-align: center; padding: 6px 14px;
      }
      .studio-stage {
        position: relative; flex: 1; overflow: auto; overscroll-behavior: contain; display: flex;
        align-items: center; justify-content: center; padding: 16px;
        background: repeating-conic-gradient(#0b1120 0% 25%, #0f172a 0% 50%) 50% / 20px 20px;
      }
      .studio-canvas-wrap { position: relative; display: inline-block; line-height: 0; }
      .studio-canvas-wrap canvas {
        max-width: min(1180px, 90vw); max-height: calc(90vh - 165px);
        width: auto; height: auto; border-radius: 10px; cursor: crosshair;
        box-shadow: 0 14px 40px rgba(0, 0, 0, 0.5);
      }
      .studio-stage.fit-width {
        align-items: flex-start;
      }
      .studio-stage.fit-width .studio-canvas-wrap canvas {
        max-height: none;
        max-width: min(1120px, 88vw);
      }
      .studio-hover-ring {
        position: absolute; display: none; pointer-events: none; border-radius: 6px;
        border: 2px dashed #f43f5e; background: rgba(244, 63, 94, 0.16);
        box-shadow: 0 0 0 1px rgba(255,255,255,0.5); z-index: 5;
      }
      .studio-hover-ring span {
        position: absolute; top: -22px; left: 50%; transform: translateX(-50%);
        background: #e11d48; color: #fff; font-size: 10.5px; font-weight: 700;
        padding: 2px 7px; border-radius: 999px; white-space: nowrap; line-height: 1.3;
        box-shadow: 0 4px 10px rgba(0,0,0,0.4);
      }
      .style-popover {
        position: fixed; display: none; align-items: center; gap: 7px; flex-wrap: wrap;
        background: rgba(15, 23, 42, 0.98); border: 1px solid rgba(255, 255, 255, 0.18); border-radius: 10px;
        padding: 7px 11px; color: #f8fafc; font-size: 11.5px; z-index: 24; pointer-events: auto;
        box-shadow: 0 14px 36px rgba(0,0,0,0.58); max-width: calc(100vw - 16px);
      }
      .long-active-outline {
        position: fixed; display: none; pointer-events: none; z-index: 41;
        border: 2.5px dashed #818cf8; border-radius: 6px;
        box-shadow: 0 0 0 9999px rgba(2, 6, 23, 0.35), 0 0 20px rgba(99, 102, 241, 0.45);
      }
      .long-live-rail {
        position: fixed; right: 16px; top: 50%; transform: translateY(-50%);
        width: 178px; display: none; flex-direction: column; align-items: stretch; gap: 8px;
        background: rgba(15, 23, 42, 0.96); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
        border: 1.5px solid rgba(129, 140, 248, 0.6); border-radius: 14px;
        padding: 11px 12px; color: #f8fafc; font-size: 12px;
        box-shadow: 0 22px 54px rgba(2, 6, 23, 0.68); pointer-events: auto; z-index: 43;
      }
      .long-rail-thumb-box {
        background: #090d16; border: 1px solid rgba(255,255,255,0.12); border-radius: 8px;
        padding: 5px; display: flex; justify-content: center; max-height: 374px; overflow: hidden;
      }
      .long-rail-thumb-box canvas { border-radius: 4px; display: block; }
      .studio-foot {
        display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap;
        gap: 10px; padding: 11px 16px; background: rgba(15, 23, 42, 0.98);
        border-top: 1px solid rgba(255, 255, 255, 0.1);
      }
      .btn-copy-primary {
        background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #fff; border: 0;
        border-radius: 10px; padding: 9px 20px; font-size: 13.5px; font-weight: 700;
        cursor: pointer; box-shadow: 0 6px 18px rgba(99, 102, 241, 0.45); font-family: inherit;
      }
      .btn-copy-primary.copied { background: linear-gradient(135deg, #059669, #10b981); }

      .toast-card {
        position: fixed; top: 20px; right: 20px; width: 300px;
        background: rgba(15, 23, 42, 0.96); backdrop-filter: blur(16px);
        border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 14px;
        padding: 12px; color: #f8fafc; pointer-events: auto; z-index: 35;
        box-shadow: 0 20px 44px rgba(2, 6, 23, 0.55); display: none;
      }
      .toast-card img {
        width: 100%; max-height: 150px; object-fit: contain; border-radius: 8px;
        background: #090d16; margin: 8px 0; border: 1px solid rgba(255,255,255,0.08);
      }
      .toast-actions { display: flex; gap: 8px; }
      .toast-actions button {
        flex: 1; padding: 6px 10px; border-radius: 8px; border: 0; font-size: 12px;
        font-weight: 600; cursor: pointer; font-family: inherit;
      }
    `;

    const captureGlass = document.createElement('div');
    captureGlass.className = 'capture-glass';

    const topSelectBar = document.createElement('div');
    topSelectBar.className = 'top-select-bar';
    topSelectBar.innerHTML = `
      <span id="selectTitleSpan">${I18N.selectTitle}</span>
      <span class="count-badge" id="selectCountBadge">🛡️ 0</span>
      <button class="pill-btn ai-pill" id="selectRegionLongBtn">${I18N.selectRegionLongBtn}</button>
      <button class="pill-btn" id="selectLongBtn">${I18N.selectLongBtn}</button>
      <button class="pill-btn on-blue" id="selectFullBtn">${I18N.selectFullBtn}</button>
      <button class="pill-btn" id="selectWorkbenchBtn">${I18N.selectWorkbenchBtn}</button>
      <button class="pill-btn" id="selectLangBtn" title="${I18N.langTitle}">${I18N.langBtn}</button>
      <div class="divider"></div>
      <button class="close-btn" id="selectCloseBtn" title="Esc">✕</button>
    `;

    const spotlightDim = document.createElement('div');
    spotlightDim.className = 'spotlight-dim';

    const selectionFrame = document.createElement('div');
    selectionFrame.className = 'selection-frame';
    selectionFrame.innerHTML = `
      <div class="size-tag" id="sizeTag">0 × 0</div>
      <div class="handle" data-h="nw"></div>
      <div class="handle" data-h="n"></div>
      <div class="handle" data-h="ne"></div>
      <div class="handle" data-h="e"></div>
      <div class="handle" data-h="se"></div>
      <div class="handle" data-h="s"></div>
      <div class="handle" data-h="sw"></div>
      <div class="handle" data-h="w"></div>
    `;

    const editGuideRow = document.createElement('div');
    editGuideRow.className = 'edit-guide-row';
    editGuideRow.id = 'editGuideRow';
    editGuideRow.innerHTML = `
      <span class="move-grip" id="moveGripBtn">${I18N.moveGrip}</span>
      <span class="edit-guide-tag" id="editGuideTag">${I18N.editGuideMove}</span>
    `;

    const tokenHoverBox = document.createElement('div');
    tokenHoverBox.className = 'token-hover-box';

    const layerBoxes = document.createElement('div');

    const editToolbar = document.createElement('div');
    editToolbar.className = 'edit-toolbar';
    editToolbar.innerHTML = `
      <span class="toolbar-grip" id="toolbarGripBtn" title="SnapShield v${CFG.VERSION || '2.0.0'}">⠿</span>
      <span class="count-badge" id="editCountBadge">🛡️ 0</span>
      <button class="pill-btn" id="editBrushBtn">${I18N.brushOff}</button>
      <button class="pill-btn" id="editUndoBtn">${I18N.undo}</button>
      <div class="divider"></div>
      <button class="pill-btn" id="editStaffBtn"></button>
      <button class="pill-btn" id="editProfileBtn"></button>
      <div class="ai-combo">
        <button id="editAiBtn">${I18N.aiBtn}</button>
        <button class="ai-caret" id="editAiCfgBtn" title="${I18N.aiCfgTitle}">▾</button>
      </div>
      <button class="pill-btn" id="editStyleBtn">${I18N.styleBtn}</button>
      <div class="divider"></div>
      <button class="pill-btn" id="editReselectBtn">${I18N.reselect}</button>
      <button class="pill-btn ai-pill" id="editLongBtn" title="${I18N.longDownTitle}">${I18N.longDownBtn}</button>
      <button class="pill-btn on-blue" id="editPreviewBtn">${I18N.previewBtn}</button>
      <button class="pill-btn" id="editSaveBtn">${I18N.savePng}</button>
      <button class="snap-cta" id="editCopyBtn">${I18N.copyNow}</button>
      <button class="close-btn" id="editCloseBtn" title="Esc">✕</button>
    `;

    const stylePopover = document.createElement('div');
    stylePopover.className = 'style-popover';
    stylePopover.innerHTML = `
      <div class="swatches" id="editSwatchBar"></div>
      <button class="pill-btn" id="editRawToggleBtn"></button>
      <button class="pill-btn" id="editMacBtn">${I18N.macBar}</button>
      <button class="pill-btn" id="editLangBtn" title="${I18N.langTitle}">${I18N.langBtn}</button>
      <button class="close-btn" id="stylePopCloseBtn" style="padding:2px 6px;font-size:12px;">✕</button>
    `;

    const inlineKeyPopover = document.createElement('div');
    inlineKeyPopover.className = 'inline-key-popover';

    const dragBlurMarquee = document.createElement('div');
    dragBlurMarquee.className = 'drag-blur-marquee';

    const studioBackdrop = document.createElement('div');
    studioBackdrop.className = 'studio-backdrop';
    studioBackdrop.innerHTML = `
      <div class="studio-modal">
        <div class="studio-top">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <span class="count-badge" id="studioCountBadge">🛡️ 0</span>
            <button class="pill-btn" id="studioStaffBtn"></button>
            <button class="pill-btn" id="studioProfileBtn"></button>
            <button class="pill-btn" id="studioQrBtn"></button>
            <div class="ai-combo">
              <button id="studioAiBtn">${I18N.aiBtn}</button>
              <button class="ai-caret" id="studioAiCfgBtn" title="${I18N.aiCfgTitle}">▾</button>
            </div>
            <button class="pill-btn" id="studioUndoBtn">${I18N.undo}</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <div class="swatches" id="studioSwatchBar"></div>
            <button class="pill-btn" id="studioZoomBtn"></button>
            <button class="pill-btn" id="studioRawToggleBtn"></button>
            <button class="pill-btn" id="studioMacBtn">${I18N.macBar}</button>
            <button class="pill-btn" id="studioLangBtn" title="${I18N.langTitle}">${I18N.langBtn}</button>
            <button class="close-btn" id="studioCloseTopBtn" title="Esc">✕</button>
          </div>
        </div>
        <div id="studioInlineKeyBar" style="display:none;align-items:center;gap:6px;flex-wrap:wrap;padding:8px 16px;background:#1e1b4b;border-bottom:1px solid rgba(168,85,247,0.3);font-size:12px;"></div>
        <div id="studioAnnotBar" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 16px;background:rgba(15,23,42,0.92);border-bottom:1px solid rgba(255,255,255,0.08);font-size:12px;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
            <button class="pill-btn on-blue" data-stool="blur" id="sToolBlur">${I18N.toolBlur}</button>
            <button class="pill-btn" data-stool="rect" id="sToolRect">${I18N.toolRect}</button>
            <button class="pill-btn" data-stool="arrow" id="sToolArrow">${I18N.toolArrow}</button>
            <button class="pill-btn" data-stool="step" id="sToolStep">${I18N.toolStep}</button>
            <button class="pill-btn" data-stool="highlight" id="sToolMark">${I18N.toolMark}</button>
            <button class="pill-btn" data-stool="text" id="sToolText">${I18N.toolText}</button>
            <div class="divider"></div>
            <div style="display:inline-flex;align-items:center;gap:5px;" id="studioAnnotColors">
              <button class="swatch active" data-scolor="#ef4444" style="background:#ef4444;" title="Red"></button>
              <button class="swatch" data-scolor="#f59e0b" style="background:#f59e0b;" title="Amber"></button>
              <button class="swatch" data-scolor="#10b981" style="background:#10b981;" title="Emerald"></button>
              <button class="swatch" data-scolor="#3b82f6" style="background:#3b82f6;" title="Blue"></button>
            </div>
          </div>
          <div id="studioTextInputBar" style="display:none;align-items:center;gap:6px;">
            <input id="studioTextAnnotInput" class="ai-bar-input" type="text" style="width:210px;" placeholder="${I18N.textAnnotPh}" />
            <button class="snap-cta" id="studioTextAnnotAddBtn" style="padding:4px 10px;font-size:11.5px;">${I18N.textAnnotAdd}</button>
            <button class="close-btn" id="studioTextAnnotCancelBtn" style="padding:2px 6px;font-size:12px;">✕</button>
          </div>
        </div>
        <div class="studio-tip-banner" id="studioTipBanner">${I18N.studioTip}</div>
        <div class="studio-stage">
          <div class="studio-canvas-wrap">
            <canvas id="studioPreviewCanvas"></canvas>
            <div class="studio-hover-ring" id="studioHoverRing"><span id="studioHoverTag"></span></div>
          </div>
        </div>
        <div id="studioProInlineBar" style="display:none;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 16px;background:#172554;border-top:1px solid rgba(96,165,250,0.35);font-size:12px;">
          <div style="display:flex;align-items:center;gap:6px;flex:1;min-width:260px;">
            <input id="studioProKeyInput" class="ai-bar-input" type="text" style="flex:1;max-width:310px;" placeholder="${I18N.proInlinePh}" />
            <button class="snap-cta" id="studioProActivateBtn" style="padding:5px 12px;font-size:11.5px;">${I18N.proActivateBtn}</button>
            <span id="studioProMsg" style="font-size:11.5px;color:#93c5fd;"></span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <button class="pill-btn on-blue" id="studioProBuyLinkBtn">${I18N.proBuyBtn}</button>
            <button class="close-btn" id="studioProCloseBtn" style="padding:2px 6px;font-size:12px;">✕</button>
          </div>
        </div>
        <div id="studioSponsorBar" style="display:none;align-items:center;justify-content:space-between;gap:10px;padding:6px 16px;background:rgba(9,13,22,0.94);border-top:1px solid rgba(255,255,255,0.07);font-size:11.5px;color:#cbd5e1;"></div>
        <div class="studio-foot">
          <div style="display:flex;gap:8px;">
            <button class="pill-btn" id="studioBackCropBtn" style="padding:8px 14px;font-size:12.5px;">${I18N.backToCrop}</button>
            <button class="pill-btn" id="studioReselectBtn" style="padding:8px 14px;font-size:12.5px;">${I18N.reselect}</button>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <button class="pill-btn" id="studioSaveBtn" style="padding:8px 14px;font-size:12.5px;">${I18N.savePng}</button>
            <button class="btn-copy-primary" id="studioCopyBtn">${I18N.studioCopyNow}</button>
          </div>
        </div>
      </div>
    `;

    const toast = document.createElement('div');
    toast.className = 'toast-card';
    toast.style.width = '340px';

    const longActiveOutline = document.createElement('div');
    longActiveOutline.className = 'long-active-outline';

    const longLiveRail = document.createElement('div');
    longLiveRail.className = 'long-live-rail';
    longLiveRail.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;font-weight:700;font-size:12px;">
        <span id="longRailTitleEl">${I18N.longRailTitle}</span>
        <button class="close-btn" id="longCancelBtn" style="padding:1px 5px;font-size:12px;">✕</button>
      </div>
      <div id="longProgressText" style="font-size:11.5px;color:#7dd3fc;font-weight:600;">📜 ...</div>
      <div class="long-rail-thumb-box"><canvas id="longRailCanvas"></canvas></div>
      <div id="longRailHint" style="display:none;font-size:11px;color:#fde68a;line-height:1.38;"></div>
      <button class="pill-btn" id="longModeBtn" style="justify-content:center;width:100%;padding:5px 8px;">${I18N.longModeManualBtn}</button>
      <button class="snap-cta" id="longStopBtn" style="width:100%;padding:6px 10px;font-size:12px;">${I18N.longStopBtn}</button>
    `;

    shadow.append(
      style,
      captureGlass,
      spotlightDim,
      tokenHoverBox,
      layerBoxes,
      topSelectBar,
      editToolbar,
      stylePopover,
      editGuideRow,
      selectionFrame,
      inlineKeyPopover,
      studioBackdrop,
      dragBlurMarquee,
      longActiveOutline,
      longLiveRail,
      toast
    );
    document.documentElement.appendChild(hostEl);

    els = {
      captureGlass,
      spotlightDim,
      topSelectBar,
      selectTitleSpan: topSelectBar.querySelector('#selectTitleSpan'),
      selectCountBadge: topSelectBar.querySelector('#selectCountBadge'),
      selectRegionLongBtn: topSelectBar.querySelector('#selectRegionLongBtn'),
      selectFullBtn: topSelectBar.querySelector('#selectFullBtn'),
      selectWorkbenchBtn: topSelectBar.querySelector('#selectWorkbenchBtn'),
      selectLongBtn: topSelectBar.querySelector('#selectLongBtn'),
      selectLangBtn: topSelectBar.querySelector('#selectLangBtn'),
      selectCloseBtn: topSelectBar.querySelector('#selectCloseBtn'),
      selectionFrame,
      sizeTag: selectionFrame.querySelector('#sizeTag'),
      handles: Array.from(selectionFrame.querySelectorAll('.handle')),
      editGuideRow,
      editGuideTag: editGuideRow.querySelector('#editGuideTag'),
      moveGripBtn: editGuideRow.querySelector('#moveGripBtn'),
      tokenHoverBox,
      layerBoxes,
      editToolbar,
      stylePopover,
      toolbarGripBtn: editToolbar.querySelector('#toolbarGripBtn'),
      editCountBadge: editToolbar.querySelector('#editCountBadge'),
      editBrushBtn: editToolbar.querySelector('#editBrushBtn'),
      editUndoBtn: editToolbar.querySelector('#editUndoBtn'),
      editStaffBtn: editToolbar.querySelector('#editStaffBtn'),
      editProfileBtn: editToolbar.querySelector('#editProfileBtn'),
      editAiBtn: editToolbar.querySelector('#editAiBtn'),
      editAiCfgBtn: editToolbar.querySelector('#editAiCfgBtn'),
      editStyleBtn: editToolbar.querySelector('#editStyleBtn'),
      editSwatchBar: stylePopover.querySelector('#editSwatchBar'),
      editRawToggleBtn: stylePopover.querySelector('#editRawToggleBtn'),
      editMacBtn: stylePopover.querySelector('#editMacBtn'),
      editLangBtn: stylePopover.querySelector('#editLangBtn'),
      stylePopCloseBtn: stylePopover.querySelector('#stylePopCloseBtn'),
      editReselectBtn: editToolbar.querySelector('#editReselectBtn'),
      editLongBtn: editToolbar.querySelector('#editLongBtn'),
      editPreviewBtn: editToolbar.querySelector('#editPreviewBtn'),
      editSaveBtn: editToolbar.querySelector('#editSaveBtn'),
      editCopyBtn: editToolbar.querySelector('#editCopyBtn'),
      editCloseBtn: editToolbar.querySelector('#editCloseBtn'),
      inlineKeyPopover,
      dragBlurMarquee,
      studioBackdrop,
      studioStage: studioBackdrop.querySelector('.studio-stage'),
      studioCountBadge: studioBackdrop.querySelector('#studioCountBadge'),
      studioStaffBtn: studioBackdrop.querySelector('#studioStaffBtn'),
      studioProfileBtn: studioBackdrop.querySelector('#studioProfileBtn'),
      studioQrBtn: studioBackdrop.querySelector('#studioQrBtn'),
      studioAiBtn: studioBackdrop.querySelector('#studioAiBtn'),
      studioAiCfgBtn: studioBackdrop.querySelector('#studioAiCfgBtn'),
      studioUndoBtn: studioBackdrop.querySelector('#studioUndoBtn'),
      studioSwatchBar: studioBackdrop.querySelector('#studioSwatchBar'),
      studioZoomBtn: studioBackdrop.querySelector('#studioZoomBtn'),
      studioRawToggleBtn: studioBackdrop.querySelector('#studioRawToggleBtn'),
      studioMacBtn: studioBackdrop.querySelector('#studioMacBtn'),
      studioLangBtn: studioBackdrop.querySelector('#studioLangBtn'),
      studioCloseTopBtn: studioBackdrop.querySelector('#studioCloseTopBtn'),
      studioInlineKeyBar: studioBackdrop.querySelector('#studioInlineKeyBar'),
      studioAnnotBar: studioBackdrop.querySelector('#studioAnnotBar'),
      studioToolBtns: Array.from(studioBackdrop.querySelectorAll('[data-stool]')),
      studioColorBtns: Array.from(studioBackdrop.querySelectorAll('[data-scolor]')),
      studioTextInputBar: studioBackdrop.querySelector('#studioTextInputBar'),
      studioTextAnnotInput: studioBackdrop.querySelector('#studioTextAnnotInput'),
      studioTextAnnotAddBtn: studioBackdrop.querySelector('#studioTextAnnotAddBtn'),
      studioTextAnnotCancelBtn: studioBackdrop.querySelector('#studioTextAnnotCancelBtn'),
      studioProInlineBar: studioBackdrop.querySelector('#studioProInlineBar'),
      studioProKeyInput: studioBackdrop.querySelector('#studioProKeyInput'),
      studioProActivateBtn: studioBackdrop.querySelector('#studioProActivateBtn'),
      studioProMsg: studioBackdrop.querySelector('#studioProMsg'),
      studioProBuyLinkBtn: studioBackdrop.querySelector('#studioProBuyLinkBtn'),
      studioProCloseBtn: studioBackdrop.querySelector('#studioProCloseBtn'),
      studioSponsorBar: studioBackdrop.querySelector('#studioSponsorBar'),
      studioTipBanner: studioBackdrop.querySelector('#studioTipBanner'),
      studioPreviewCanvas: studioBackdrop.querySelector('#studioPreviewCanvas'),
      studioHoverRing: studioBackdrop.querySelector('#studioHoverRing'),
      studioHoverTag: studioBackdrop.querySelector('#studioHoverTag'),
      studioBackCropBtn: studioBackdrop.querySelector('#studioBackCropBtn'),
      studioReselectBtn: studioBackdrop.querySelector('#studioReselectBtn'),
      studioSaveBtn: studioBackdrop.querySelector('#studioSaveBtn'),
      studioCopyBtn: studioBackdrop.querySelector('#studioCopyBtn'),
      longActiveOutline,
      longLiveRail,
      longRailTitleEl: longLiveRail.querySelector('#longRailTitleEl'),
      longRailCanvas: longLiveRail.querySelector('#longRailCanvas'),
      longRailHint: longLiveRail.querySelector('#longRailHint'),
      longModeBtn: longLiveRail.querySelector('#longModeBtn'),
      longCancelBtn: longLiveRail.querySelector('#longCancelBtn'),
      longProgressText: longLiveRail.querySelector('#longProgressText'),
      longStopBtn: longLiveRail.querySelector('#longStopBtn'),
      toast
    };

    els.editAiCtrl = mountMultiProviderAiBar(inlineKeyPopover, 'editing');
    els.studioAiCtrl = mountMultiProviderAiBar(els.studioInlineKeyBar, 'studio');

    installShadowBubbleFirewall();
    bindGlassAndToolbarInteractions();
    bindStudioControls();
  }

  function mountMultiProviderAiBar(container, source) {
    const providers = CFG.AI_PROVIDERS || [];
    container.innerHTML = `
      <select class="ai-bar-select" aria-label="AI Provider"></select>
      <input class="ai-bar-input ai-bar-model" type="text" placeholder="Model..." />
      <input class="ai-bar-input ai-bar-ep" type="text" placeholder="https://.../v1/chat/completions" style="display:none;" />
      <input class="ai-bar-input ai-bar-key" type="password" placeholder="API Key..." />
      <button class="snap-cta ai-bar-save" style="padding:4px 11px;font-size:11.5px;"></button>
      <span class="ai-bar-err" style="color:#fca5a5;font-size:11.5px;display:none;"></span>
      <button class="close-btn ai-bar-close">✕</button>
    `;
    const sel = container.querySelector('.ai-bar-select');
    const modelIn = container.querySelector('.ai-bar-model');
    const epIn = container.querySelector('.ai-bar-ep');
    const keyIn = container.querySelector('.ai-bar-key');
    const saveBtn = container.querySelector('.ai-bar-save');
    const errSpan = container.querySelector('.ai-bar-err');
    const closeBtn = container.querySelector('.ai-bar-close');

    let cachedCfg = { providerId: 'openai', providerProfiles: {} };

    function rebuildOptions() {
      const zh = isZhActive();
      const curVal = sel.value || cachedCfg.providerId || 'openai';
      sel.innerHTML = '';
      providers.forEach((p) => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = zh ? p.nameZh : p.nameEn;
        sel.appendChild(opt);
      });
      sel.value = providers.some((p) => p.id === curVal) ? curVal : 'openai';
    }

    function syncFieldsForProvider(pid) {
      const zh = isZhActive();
      const preset = providers.find((p) => p.id === pid) || providers[1] || {};
      const prof = (cachedCfg.providerProfiles && cachedCfg.providerProfiles[pid]) || {};
      const legacySame = !(cachedCfg.providerProfiles && cachedCfg.providerProfiles[pid]) && cachedCfg.providerId === pid;
      const isBuiltin = pid === 'chrome_builtin';
      modelIn.style.display = isBuiltin ? 'none' : 'inline-block';
      epIn.style.display = preset.showEndpoint ? 'inline-block' : 'none';
      keyIn.style.display = isBuiltin ? 'none' : 'inline-block';

      modelIn.value = prof.model || (legacySame && cachedCfg.model ? cachedCfg.model : '') || preset.defaultModel || '';
      epIn.value = prof.endpoint || (legacySame && cachedCfg.endpoint ? cachedCfg.endpoint : '') || preset.endpoint || '';
      const hasSavedKey = Boolean(prof.apiKey || (legacySame && cachedCfg.apiKey));
      // Security: NEVER write saved plaintext API keys back into host-page DOM <input>!
      keyIn.value = '';
      keyIn.dataset.hasSaved = hasSavedKey ? '1' : '0';
      keyIn.placeholder = hasSavedKey
        ? (zh ? '✓ 本机已存密钥（留空直接复用）' : '✓ Key saved locally (blank = reuse)')
        : (preset.keyPlaceholder || 'API Key (local only)...');
      saveBtn.textContent = (isBuiltin || !preset.requiresKey) ? I18N.aiRunLocal : I18N.aiSaveScan;
      if (source === 'editing' && container.style.display === 'flex') layoutEditingChrome();
    }

    sel.addEventListener('change', () => {
      errSpan.style.display = 'none';
      syncFieldsForProvider(sel.value);
    });

    const saveAndTrigger = async () => {
      const pid = sel.value || 'openai';
      const preset = providers.find((p) => p.id === pid) || {};
      const prof = (cachedCfg.providerProfiles && cachedCfg.providerProfiles[pid]) || {};
      const legacySame = !(cachedCfg.providerProfiles && cachedCfg.providerProfiles[pid]) && cachedCfg.providerId === pid;
      const prevStoredKey = prof.apiKey || (legacySame && cachedCfg.apiKey ? cachedCfg.apiKey : '') || '';
      const typedKey = keyIn.value.trim();
      const keyVal = typedKey || prevStoredKey;
      const modelVal = modelIn.value.trim() || preset.defaultModel || '';
      // Preserve custom/enterprise proxy endpoint configured in Options even when preset.showEndpoint is false!
      const epVal = (preset.showEndpoint ? epIn.value.trim() : (prof.endpoint || preset.endpoint)) || preset.endpoint || '';

      if (preset.requiresKey && !keyVal) {
        errSpan.textContent = isZhActive() ? '请填入该平台 API Key' : 'Please enter API Key';
        errSpan.style.display = 'inline';
        keyIn.focus();
        return;
      }

      const profiles = Object.assign({}, cachedCfg.providerProfiles || {});
      if (pid !== 'chrome_builtin') {
        profiles[pid] = { apiKey: keyVal, model: modelVal, endpoint: epVal };
      }
      const nextCfg = {
        providerId: pid,
        providerProfiles: profiles
      };
      cachedCfg = nextCfg;
      keyIn.value = '';
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        await chrome.storage.local.set({ snapshield_ai_config: nextCfg });
      }
      container.style.display = 'none';
      invokeUiClick(source === 'studio' ? els.studioAiBtn : els.editAiBtn);
    };

    bindUiClick(saveBtn, saveAndTrigger);
    bindUiClick(closeBtn, () => {
      container.style.display = 'none';
    });

    rebuildOptions();

    return {
      saveBtn,
      containsInput(node) {
        return node === modelIn || node === epIn || node === keyIn || node === sel;
      },
      refreshLang() {
        rebuildOptions();
        const preset = providers.find((p) => p.id === sel.value) || {};
        saveBtn.textContent = (sel.value === 'chrome_builtin' || !preset.requiresKey) ? I18N.aiRunLocal : I18N.aiSaveScan;
      },
      hydrate(aiCfg, errNotice) {
        cachedCfg = Object.assign({ providerId: 'openai', providerProfiles: {} }, aiCfg || {});
        rebuildOptions();
        sel.value = providers.some((p) => p.id === cachedCfg.providerId) ? cachedCfg.providerId : 'openai';
        syncFieldsForProvider(sel.value);
        if (errNotice) {
          errSpan.textContent = errNotice;
          errSpan.style.display = 'inline';
        } else {
          errSpan.style.display = 'none';
        }
        if (keyIn.style.display !== 'none' && !keyIn.value) keyIn.focus();
      }
    };
  }

  function syncStaticI18nLabels() {
    if (!els.captureGlass) return;
    if (els.selectTitleSpan) {
      els.selectTitleSpan.textContent = state.pendingLongAfterSelect ? I18N.selectLongArmedTitle : I18N.selectTitle;
      els.selectTitleSpan.style.color = state.pendingLongAfterSelect ? '#e9d5ff' : '#f8fafc';
    }
    if (els.selectRegionLongBtn) {
      els.selectRegionLongBtn.textContent = state.pendingLongAfterSelect ? I18N.selectRegionLongArmed : I18N.selectRegionLongBtn;
      els.selectRegionLongBtn.style.boxShadow = state.pendingLongAfterSelect ? '0 0 0 2px #a855f7' : 'none';
    }
    if (els.selectFullBtn) els.selectFullBtn.textContent = I18N.selectFullBtn;
    if (els.selectWorkbenchBtn) els.selectWorkbenchBtn.textContent = I18N.selectWorkbenchBtn;
    if (els.selectLongBtn) els.selectLongBtn.textContent = I18N.selectLongBtn;
    if (els.moveGripBtn) els.moveGripBtn.textContent = I18N.moveGrip;
    if (els.editGuideTag) els.editGuideTag.textContent = state.brushMode ? I18N.editGuideBrush : I18N.editGuideMove;
    if (els.editBrushBtn) {
      els.editBrushBtn.textContent = state.brushMode ? I18N.brushOn : I18N.brushOff;
      els.editBrushBtn.classList.toggle('on-amber', Boolean(state.brushMode));
    }
    if (els.editUndoBtn) els.editUndoBtn.textContent = I18N.undo;
    if (els.editAiBtn && !els.editAiBtn.disabled) els.editAiBtn.textContent = I18N.aiBtn;
    if (els.editAiCfgBtn) els.editAiCfgBtn.title = I18N.aiCfgTitle;
    if (els.editStyleBtn) els.editStyleBtn.textContent = I18N.styleBtn;
    if (els.editMacBtn) els.editMacBtn.textContent = I18N.macBar;
    if (els.editReselectBtn) els.editReselectBtn.textContent = I18N.reselect;
    if (els.editLongBtn) {
      els.editLongBtn.textContent = I18N.longDownBtn;
      els.editLongBtn.title = I18N.longDownTitle;
    }
    if (els.editPreviewBtn) els.editPreviewBtn.textContent = I18N.previewBtn;
    if (els.editSaveBtn) els.editSaveBtn.textContent = I18N.savePng;
    if (els.editCopyBtn) els.editCopyBtn.textContent = I18N.copyNow;
    if (els.studioZoomBtn) {
      els.studioZoomBtn.textContent = state.studioFitWidth ? I18N.zoomFitWidth : I18N.zoomFitAll;
      els.studioZoomBtn.classList.toggle('on-blue', Boolean(state.studioFitWidth));
    }
    if (els.studioStage) {
      els.studioStage.classList.toggle('fit-width', Boolean(state.studioFitWidth));
    }
    if (els.studioAiBtn && !els.studioAiBtn.disabled) els.studioAiBtn.textContent = I18N.aiBtn;
    if (els.studioAiCfgBtn) els.studioAiCfgBtn.title = I18N.aiCfgTitle;
    if (els.studioUndoBtn) els.studioUndoBtn.textContent = I18N.undo;
    if (els.studioMacBtn) els.studioMacBtn.textContent = I18N.macBar;
    if (els.studioTipBanner) els.studioTipBanner.textContent = I18N.studioTip;
    if (els.studioToolBtns) {
      const toolLabelMap = {
        blur: I18N.toolBlur,
        rect: I18N.toolRect,
        arrow: I18N.toolArrow,
        step: I18N.toolStep,
        highlight: I18N.toolMark,
        text: I18N.toolText
      };
      els.studioToolBtns.forEach((btn) => {
        const tk = btn.getAttribute('data-stool');
        if (toolLabelMap[tk]) btn.textContent = toolLabelMap[tk];
        btn.classList.toggle('on-blue', state.studioTool === tk);
      });
    }
    if (els.studioColorBtns) {
      els.studioColorBtns.forEach((cb) => {
        cb.classList.toggle('active', cb.getAttribute('data-scolor') === state.studioColor);
      });
    }
    if (els.studioTextAnnotInput) els.studioTextAnnotInput.placeholder = I18N.textAnnotPh;
    if (els.studioTextAnnotAddBtn) els.studioTextAnnotAddBtn.textContent = I18N.textAnnotAdd;
    if (els.studioProKeyInput) els.studioProKeyInput.placeholder = I18N.proInlinePh;
    if (els.studioProActivateBtn) els.studioProActivateBtn.textContent = I18N.proActivateBtn;
    if (els.studioProBuyLinkBtn) els.studioProBuyLinkBtn.textContent = I18N.proBuyBtn;
    if (els.studioBackCropBtn) els.studioBackCropBtn.textContent = I18N.backToCrop;
    if (els.studioReselectBtn) els.studioReselectBtn.textContent = I18N.reselect;
    if (els.studioSaveBtn) els.studioSaveBtn.textContent = I18N.savePng;
    if (els.studioCopyBtn && !els.studioCopyBtn.classList.contains('copied')) {
      els.studioCopyBtn.textContent = I18N.studioCopyNow;
    }
    [els.selectLangBtn, els.editLangBtn, els.studioLangBtn].forEach((b) => {
      if (!b) return;
      b.textContent = I18N.langBtn;
      b.title = I18N.langTitle;
    });
    if (els.editAiCtrl) els.editAiCtrl.refreshLang();
    if (els.studioAiCtrl) els.studioAiCtrl.refreshLang();
  }

  function installShadowBubbleFirewall() {
    const stopBubble = (ev) => ev.stopPropagation();
    const roots = [
      els.captureGlass,
      els.selectionFrame,
      els.editGuideRow,
      els.layerBoxes,
      els.topSelectBar,
      els.editToolbar,
      els.stylePopover,
      els.inlineKeyPopover,
      els.studioBackdrop,
      els.longLiveRail,
      els.toast
    ];
    const evNames = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'contextmenu', 'keydown', 'keypress', 'keyup'];
    for (let i = 0; i < roots.length; i++) {
      const r = roots[i];
      if (!r) continue;
      for (let j = 0; j < evNames.length; j++) {
        r.addEventListener(evNames[j], stopBubble, false);
      }
    }
  }

  function syncSelectionBoxDom(rect, isLocked) {
    if (!els.selectionFrame || !els.spotlightDim) return;
    if (!rect) {
      els.selectionFrame.style.display = 'none';
      els.spotlightDim.style.display = 'none';
      return;
    }
    els.selectionFrame.classList.toggle('locked', Boolean(isLocked));
    els.selectionFrame.classList.toggle('hover-resizable', Boolean(!isLocked && !state.pendingLongAfterSelect && rect.w >= 60 && rect.h >= 40));
    els.spotlightDim.classList.toggle('locked', Boolean(isLocked));
    const cssL = `${rect.x}px`;
    const cssT = `${rect.y}px`;
    const cssW = `${rect.w}px`;
    const cssH = `${rect.h}px`;
    els.selectionFrame.style.display = 'block';
    els.selectionFrame.style.left = cssL;
    els.selectionFrame.style.top = cssT;
    els.selectionFrame.style.width = cssW;
    els.selectionFrame.style.height = cssH;
    els.spotlightDim.style.display = 'block';
    els.spotlightDim.style.left = cssL;
    els.spotlightDim.style.top = cssT;
    els.spotlightDim.style.width = cssW;
    els.spotlightDim.style.height = cssH;
    if (!isLocked && els.sizeTag) {
      els.sizeTag.textContent = `${Math.round(rect.w)} × ${Math.round(rect.h)}`;
    }
  }

  function renderSwatches() {
    [els.editSwatchBar, els.studioSwatchBar].forEach((bar) => {
      if (!bar) return;
      bar.innerHTML = '';
      (CFG.THEMES || []).filter((th) => Boolean(th.stops)).forEach((th) => {
        const b = document.createElement('button');
        b.className = 'swatch' + (state.settings.themeId === th.id ? ' active' : '');
        b.title = th.name;
        b.style.background = `linear-gradient(135deg, ${th.stops.join(',')})`;
        bindUiClick(b, () => {
          state.lastFramedThemeId = th.id;
          persistSettingsPatch({ themeId: th.id });
          renderAllUiState();
          if (state.studioOpen) refreshStudioPreview();
        });
        bar.appendChild(b);
      });
    });
  }

  // ==========================================================================
  // 8. Rendering Stage UI ('selecting' vs 'editing' vs 'studio')
  // ==========================================================================

  function updateHandleEdgeClamping(r) {
    if (!els.handles || !r) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    // Account for 2px border on .selection-frame (padding-box origin is +2px inset from border-box)
    const leftOff = Math.max(-6, -r.x - 2);
    const topOff = Math.max(-6, -r.y - 2);
    const rightOff = Math.max(-6, -(vw - (r.x + r.w)) - 2);
    const botOff = Math.max(-6, -(vh - (r.y + r.h)) - 2);

    for (let i = 0; i < els.handles.length; i++) {
      const h = els.handles[i];
      const d = h.dataset.h;
      if (d.includes('w')) h.style.left = `${leftOff}px`;
      if (d.includes('e')) h.style.right = `${rightOff}px`;
      if (d.includes('n')) h.style.top = `${topOff}px`;
      if (d.includes('s')) h.style.bottom = `${botOff}px`;
    }
  }

  function layoutEditingChrome() {
    const r = state.lockedRect;
    if (!r || state.stage !== 'editing') {
      els.editToolbar.style.display = 'none';
      if (els.stylePopover) els.stylePopover.style.display = 'none';
      els.editGuideRow.style.display = 'none';
      els.inlineKeyPopover.style.display = 'none';
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // 1. Reset left/top before measuring so flex-wrap dimensions are 100% accurate on narrow screens!
    els.editToolbar.style.display = 'flex';
    els.editToolbar.style.left = '8px';
    els.editToolbar.style.top = '8px';
    const tbW = els.editToolbar.offsetWidth || 720;
    const tbH = els.editToolbar.offsetHeight || 44;

    els.editGuideRow.style.display = 'inline-flex';
    els.editGuideRow.style.left = '8px';
    els.editGuideRow.style.top = '8px';
    const gW = els.editGuideRow.offsetWidth || 480;
    const gH = els.editGuideRow.offsetHeight || 28;

    const spaceAbove = r.y;
    const spaceBelow = vh - (r.y + r.h);

    // 2. Place Edit Toolbar (respect manual drag position if user moved it!)
    let tbLeft, tbTop;
    if (state.customToolbarPos) {
      tbLeft = Math.max(8, Math.min(vw - tbW - 8, Math.round(state.customToolbarPos.left)));
      tbTop = Math.max(8, Math.min(vh - tbH - 8, Math.round(state.customToolbarPos.top)));
    } else {
      tbLeft = Math.max(8, Math.min(vw - tbW - 8, Math.round(r.x + r.w - tbW)));
      if (spaceBelow >= tbH + 14) {
        tbTop = Math.round(r.y + r.h + 10);
      } else if (spaceAbove >= tbH + gH + 22) {
        // Stack toolbar cleanly ABOVE guide row so moveGripBtn right above selection is NEVER occluded!
        tbTop = Math.round(r.y - gH - 8 - tbH - 8);
      } else if (spaceAbove >= tbH + 12) {
        tbTop = Math.round(r.y - tbH - 10);
      } else {
        // Tall / fullscreen selection: inset >=20px above bottom border & >=18px left of right border so s/se/sw/e handles stay 100% uncovered!
        tbLeft = Math.max(8, Math.min(vw - tbW - 18, Math.round(r.x + r.w - tbW - 18)));
        const insideTop = Math.round(r.y + r.h - tbH - 20);
        tbTop = Math.max(Math.round(r.y + 20), Math.min(vh - tbH - 18, insideTop));
      }
    }
    els.editToolbar.style.left = `${tbLeft}px`;
    els.editToolbar.style.top = `${tbTop}px`;

    // 3. Place Guide & Move-Grip Row with 100% viewport right-clamping & zero overlap against Toolbar or tiny crops!
    let gLeft = Math.max(8, Math.min(vw - gW - 8, Math.round(r.x)));
    const boxesCollide = (ax, ay, aw, ah, bx, by, bw, bh, pad) =>
      !(ax + aw + pad <= bx || bx + bw + pad <= ax || ay + ah + pad <= by || by + bh + pad <= ay);

    const candAboveSel = Math.round(r.y - gH - 8);
    const candAboveTb = Math.round(tbTop - gH - 8);
    const candBelowTb = Math.round(tbTop + tbH + 8);
    const candBelowSel = Math.round(r.y + r.h + 10);

    let gTop;
    if (candAboveSel >= 8 && !boxesCollide(gLeft, candAboveSel, gW, gH, tbLeft, tbTop, tbW, tbH, 6)) {
      gTop = candAboveSel;
    } else if (tbTop < r.y && candAboveTb >= 8 && !boxesCollide(gLeft, candAboveTb, gW, gH, tbLeft, tbTop, tbW, tbH, 6)) {
      gTop = candAboveTb;
    } else if (tbTop >= r.y + r.h && candBelowTb + gH <= vh - 8 && !boxesCollide(gLeft, candBelowTb, gW, gH, tbLeft, tbTop, tbW, tbH, 6)) {
      // Top-edge small selection: put guide cleanly below toolbar so tiny selection & east handle stay 100% clear!
      gTop = candBelowTb;
    } else if (candBelowSel + gH <= vh - 8 && !boxesCollide(gLeft, candBelowSel, gW, gH, tbLeft, tbTop, tbW, tbH, 6)) {
      gTop = candBelowSel;
    } else {
      // Fullscreen / ultra-tall selection: place inset 16px inside top-left, clear of nw/n/w handles & toolbar!
      gLeft = Math.max(16, Math.min(vw - gW - 16, Math.round(r.x + 16)));
      gTop = Math.max(16, Math.round(r.y + 16));
      if (boxesCollide(gLeft, gTop, gW, gH, tbLeft, tbTop, tbW, tbH, 6)) {
        gTop = candBelowTb + gH <= vh - 8 ? candBelowTb : Math.max(8, tbTop - gH - 8);
      }
    }
    els.editGuideRow.style.left = `${gLeft}px`;
    els.editGuideRow.style.top = `${gTop}px`;

    // 4. Position inline AI Key Popover or Style Popover without colliding with Toolbar, Guide Row, or Selection Handles
    const positionSubPopover = (popEl) => {
      if (!popEl || popEl.style.display !== 'flex') return;
      popEl.style.left = '8px';
      const popW = popEl.offsetWidth || 360;
      const popH = popEl.offsetHeight || 38;
      const popLeft = Math.max(8, Math.min(vw - popW - 8, tbLeft + Math.round((tbW - popW) * 0.5)));
      const hitsToolbar = (y) => boxesCollide(popLeft, y, popW, popH, tbLeft, tbTop, tbW, tbH, 4);
      const hitsGuide = (y) => boxesCollide(popLeft, y, popW, popH, gLeft, gTop, gW, gH, 4);
      const hitsSel = (y) => boxesCollide(popLeft, y, popW, popH, r.x, r.y, r.w, r.h, 6);

      const candidates = [
        tbTop >= r.y + r.h ? tbTop + tbH + 6 : tbTop - popH - 6,
        tbTop + tbH + 6,
        gTop + gH + 6,
        tbTop - popH - 6,
        gTop - popH - 6
      ];
      let chosenTop = null;
      for (let i = 0; i < candidates.length; i++) {
        const cy = Math.round(candidates[i]);
        if (cy >= 8 && cy + popH <= vh - 8 && !hitsToolbar(cy) && !hitsGuide(cy) && !hitsSel(cy)) {
          chosenTop = cy;
          break;
        }
      }
      if (chosenTop === null) {
        for (let i = 0; i < candidates.length; i++) {
          const cy = Math.round(candidates[i]);
          if (cy >= 8 && cy + popH <= vh - 8 && !hitsToolbar(cy) && !hitsGuide(cy)) {
            chosenTop = cy;
            break;
          }
        }
      }
      if (chosenTop === null) {
        chosenTop = Math.max(8, Math.min(vh - popH - 8, tbTop + tbH + 6));
      }
      popEl.style.left = `${popLeft}px`;
      popEl.style.top = `${chosenTop}px`;
    };
    positionSubPopover(els.inlineKeyPopover);
    positionSubPopover(els.stylePopover);
  }

  function renderRedactionPills() {
    if (!els.layerBoxes) return;
    els.layerBoxes.innerHTML = '';
    if (state.stage !== 'selecting' && state.stage !== 'editing') return;

    const clipScope = state.stage === 'editing' && state.lockedRect
      ? state.lockedRect
      : { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };

    for (let i = 0; i < state.redactions.length; i++) {
      const item = state.redactions[i];
      if (item.categoryDisabled) continue;
      const inter = intersectRects(item, clipScope);
      if (!inter || inter.w < 3 || inter.h < 3) continue;

      const div = document.createElement('div');
      div.className = 'redact-pill' + (item.exempt ? ' exempt' : '');
      div.style.left = `${inter.x - 2}px`;
      div.style.top = `${inter.y - 1}px`;
      div.style.width = `${inter.w + 4}px`;
      div.style.height = `${inter.h + 2}px`;
      // In 'selecting' stage, pills don't block starting a selection drag; in 'editing' stage, clicking toggles blur!
      div.style.pointerEvents = state.stage === 'editing' ? 'auto' : 'none';
      div.title = isZhActive()
        ? `${item.label} — 单击${item.exempt ? '恢复打码' : '取消打码（保留原文）'}`
        : `${item.label} — Click to ${item.exempt ? 're-blur' : 'unblur'}`;

      bindUiClick(div, () => {
        toggleRedactionItem(item);
      });
      els.layerBoxes.appendChild(div);
    }
  }

  function renderAllUiState() {
    if (!els.captureGlass) return;
    syncStaticI18nLabels();

    const totalActive = state.redactions.filter((r) => !r.exempt && !r.categoryDisabled).length;
    els.selectCountBadge.textContent = I18N.detectedFmt(totalActive);

    const activeInSelection = state.lockedRect
      ? state.redactions.filter((r) => !r.exempt && !r.categoryDisabled && intersectRects(r, state.lockedRect)).length
      : totalActive;
    els.editCountBadge.textContent = I18N.wipedFmt(activeInSelection);

    const staffOn = state.settings.redactEnterpriseStaff !== false;
    const hideMoney = state.settings.redactionProfile !== 'flex';
    const qrOn = state.settings.redactQrBarcodes !== false;
    const macOn = state.settings.showMacHeader !== false;

    [els.editStaffBtn, els.studioStaffBtn].forEach((b) => {
      if (!b) return;
      b.textContent = staffOn ? I18N.staffOn : I18N.staffOff;
      b.classList.toggle('on-blue', staffOn);
    });
    [els.editProfileBtn, els.studioProfileBtn].forEach((b) => {
      if (!b) return;
      b.textContent = hideMoney ? I18N.strict : I18N.flex;
      b.classList.toggle('on-green', hideMoney);
    });
    if (els.studioQrBtn) {
      els.studioQrBtn.textContent = qrOn ? I18N.qrOn : I18N.qrOff;
      els.studioQrBtn.classList.toggle('on-blue', qrOn);
    }
    const isRaw = state.settings.themeId === 'clean-raw';
    if (!isRaw && state.settings.themeId) state.lastFramedThemeId = state.settings.themeId;

    [els.editRawToggleBtn, els.studioRawToggleBtn].forEach((b) => {
      if (!b) return;
      b.textContent = isRaw ? I18N.frameRaw : I18N.frameOn;
      b.classList.toggle('on-blue', !isRaw);
    });
    [els.editMacBtn, els.studioMacBtn].forEach((b) => {
      if (b) b.style.opacity = !isRaw && macOn ? '1' : '0.4';
    });
    [els.editUndoBtn, els.studioUndoBtn].forEach((b) => {
      if (b) b.style.opacity = state.historyStack.length > 0 ? '1' : '0.4';
    });
    renderSwatches();

    if (state.stage === 'selecting') {
      els.captureGlass.style.display = 'block';
      els.topSelectBar.style.display = 'flex';
      els.editToolbar.style.display = 'none';
      if (els.stylePopover) els.stylePopover.style.display = 'none';
      els.editGuideRow.style.display = 'none';
      els.inlineKeyPopover.style.display = 'none';
      els.studioBackdrop.style.display = 'none';
      els.tokenHoverBox.style.display = 'none';
      syncSelectionBoxDom(state.hoverRect, false);
      renderRedactionPills();
    } else if (state.stage === 'editing' && state.lockedRect) {
      els.captureGlass.style.display = 'block';
      els.topSelectBar.style.display = 'none';
      els.studioBackdrop.style.display = 'none';
      syncSelectionBoxDom(state.lockedRect, true);
      updateHandleEdgeClamping(state.lockedRect);
      renderRedactionPills();
      layoutEditingChrome();
    } else if (state.stage === 'studio') {
      els.captureGlass.style.display = 'none';
      els.topSelectBar.style.display = 'none';
      syncSelectionBoxDom(null, false);
      els.editGuideRow.style.display = 'none';
      els.tokenHoverBox.style.display = 'none';
      els.editToolbar.style.display = 'none';
      if (els.stylePopover) els.stylePopover.style.display = 'none';
      els.inlineKeyPopover.style.display = 'none';
      els.layerBoxes.innerHTML = '';
    }
  }

  function enterSelectingStage() {
    state.stage = 'selecting';
    state.open = true;
    state.studioOpen = false;
    state.brushMode = false;
    state.lockedRect = null;
    state.lockedEl = null;
    state.customToolbarPos = null;
    activePointerDownUiTarget = null;
    setEditingChromeDragSuppressed(false);
    const chain = buildSnapChainFromPoint(state.lastMouseX, state.lastMouseY);
    state.snapStack = chain;
    state.snapStackIdx = 0;
    state.snappedEl = chain[0] ? chain[0].el : null;
    state.hoverRect = chain[0] ? chain[0].rect : null;
    renderAllUiState();
  }

  function enterEditingStage(rect, targetEl) {
    state.stage = 'editing';
    state.open = true;
    state.studioOpen = false;
    state.brushMode = false;
    state.customToolbarPos = null;
    activePointerDownUiTarget = null;
    setEditingChromeDragSuppressed(false);
    state.lockedRect = clampSelectionRect(rect);
    state.lockedEl = targetEl || null;
    renderAllUiState();
  }

  // ==========================================================================
  // 9. Unified Mouse Interactions on Capture Glass & 8 Resize Handles
  // ==========================================================================

  let sDragStart = null;
  let activePointerDownUiTarget = null;
  let activePointerDownPt = { x: 0, y: 0 };
  let suppressPostGestureClickUntil = 0;

  function findUiClickTargetInPath(path) {
    if (!path) return null;
    for (let i = 0; i < path.length; i++) {
      const n = path[i];
      if (n === hostEl || n === shadow) break;
      if (n && uiClickMap.has(n)) return n;
    }
    return null;
  }

  function setEditingChromeDragSuppressed(suppressed) {
    if (els.editToolbar) {
      // Keep translucent (0.38) instead of 0 so toolbars NEVER feel like they vanished while staying 100% click-through!
      els.editToolbar.style.opacity = suppressed ? '0.38' : '1';
      els.editToolbar.style.pointerEvents = suppressed ? 'none' : 'auto';
    }
    if (els.editGuideRow) {
      els.editGuideRow.style.opacity = suppressed ? '0.38' : '1';
      els.editGuideRow.style.pointerEvents = suppressed ? 'none' : 'auto';
    }
    if (suppressed) {
      if (els.stylePopover) els.stylePopover.style.display = 'none';
      if (els.inlineKeyPopover) els.inlineKeyPopover.style.display = 'none';
    }
  }

  function detectPerimeterResizeHandle(px, py, r) {
    if (!r) return null;
    const cornerBand = 14;
    const edgeBand = 10;
    if (px < r.x - cornerBand || px > r.x + r.w + cornerBand || py < r.y - cornerBand || py > r.y + r.h + cornerBand) {
      return null;
    }
    const nearW = Math.abs(px - r.x) <= cornerBand;
    const nearE = Math.abs(px - (r.x + r.w)) <= cornerBand;
    const nearN = Math.abs(py - r.y) <= cornerBand;
    const nearS = Math.abs(py - (r.y + r.h)) <= cornerBand;
    if (nearN && nearW) return 'nw';
    if (nearN && nearE) return 'ne';
    if (nearS && nearW) return 'sw';
    if (nearS && nearE) return 'se';
    if (Math.abs(py - r.y) <= edgeBand && px >= r.x && px <= r.x + r.w) return 'n';
    if (Math.abs(py - (r.y + r.h)) <= edgeBand && px >= r.x && px <= r.x + r.w) return 's';
    if (Math.abs(px - r.x) <= edgeBand && py >= r.y && py <= r.y + r.h) return 'w';
    if (Math.abs(px - (r.x + r.w)) <= edgeBand && py >= r.y && py <= r.y + r.h) return 'e';
    return null;
  }

  function cursorForResizeHandle(h) {
    if (h === 'nw' || h === 'se') return 'nwse-resize';
    if (h === 'ne' || h === 'sw') return 'nesw-resize';
    if (h === 'n' || h === 's') return 'ns-resize';
    if (h === 'e' || h === 'w') return 'ew-resize';
    return 'crosshair';
  }

  function bindGlassAndToolbarInteractions() {
    let gesture = null;
    // gesture types:
    // - { kind: 'select', startX, startY, initialHover, initialEl }
    // - { kind: 'resize', handle, startX, startY, origRect }
    // - { kind: 'move', startX, startY, origRect }
    // - { kind: 'move_toolbar', startX, startY, origLeft, origTop }
    // - { kind: 'blur', startX, startY }

    const isProgressUiActive = (path) =>
      els.longLiveRail && els.longLiveRail.style.display === 'flex' && path.includes(hostEl);

    addWinListener('dragstart', (e) => {
      if (isOrphanedAfterExtensionReload()) return;
      if (state.stage === 'closed' && !state.capturing) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);

    addWinListener('pointerdown', (e) => {
      if (isOrphanedAfterExtensionReload()) { destroyInstance(); return; }
      const path = getEventPath(e);
      const toastActive = els.toast && els.toast.style.display === 'block' && path.includes(hostEl);
      if (state.capturing && !isProgressUiActive(path)) return;
      if (state.stage === 'closed' && !state.capturing && !toastActive && !isProgressUiActive(path)) return;
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    }, true);

    addWinListener('pointerup', (e) => {
      if (isOrphanedAfterExtensionReload()) return;
      const path = getEventPath(e);
      const toastActive = els.toast && els.toast.style.display === 'block' && path.includes(hostEl);
      if (state.capturing && !isProgressUiActive(path)) return;
      if (state.stage === 'closed' && !state.capturing && !toastActive && !isProgressUiActive(path)) return;
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    }, true);

    addWinListener('mousedown', (e) => {
      if (isOrphanedAfterExtensionReload()) { destroyInstance(); return; }
      const path = getEventPath(e);
      const insideHost = path.includes(hostEl);
      const toastActive = els.toast && els.toast.style.display === 'block' && insideHost;
      const progActive = isProgressUiActive(path);
      if (state.capturing && !progActive) return;
      if (state.stage === 'closed' && !state.capturing && !toastActive && !progActive) return;

      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();

      // Allow clicking Live Long Rail buttons while state.capturing is true!
      suppressPostGestureClickUntil = 0;
      if (progActive && path.includes(els.longLiveRail)) {
        activePointerDownUiTarget = findUiClickTargetInPath(path);
        activePointerDownPt = { x: e.clientX, y: e.clientY };
        return;
      }
      activePointerDownUiTarget = null;
      if (e.button !== 0 || state.capturing) return;

      const topNode = path[0];
      if (topNode && /^(?:INPUT|SELECT|OPTION|TEXTAREA)$/i.test(topNode.tagName)) return;

      // 1. Draggable Edit Toolbar Grip
      if (path.includes(els.toolbarGripBtn) && state.stage === 'editing') {
        e.preventDefault();
        const tbR = els.editToolbar.getBoundingClientRect();
        gesture = { kind: 'move_toolbar', startX: e.clientX, startY: e.clientY, origLeft: tbR.left, origTop: tbR.top };
        return;
      }

      // 2. Entire Top Guide & Move Bar (dragging anywhere on the top guide pill moves the selection, never loses it!)
      if (path.includes(els.editGuideRow) && state.stage === 'editing' && state.lockedRect) {
        e.preventDefault();
        gesture = { kind: 'move', startX: e.clientX, startY: e.clientY, origRect: Object.assign({}, state.lockedRect) };
        return;
      }

      // 3. Explicit 8 Handle Dots (works in BOTH 'editing' AND 'selecting' auto-hover box so dragging an auto-snapped box handle never makes it disappear!)
      const handleEl = path.find((n) => n && n.classList && n.classList.contains('handle'));
      if (handleEl && (state.stage === 'editing' || (state.stage === 'selecting' && !state.pendingLongAfterSelect && state.hoverRect))) {
        e.preventDefault();
        if (state.stage === 'selecting' && state.hoverRect) {
          state.lockedRect = clampSelectionRect(state.hoverRect);
          state.lockedEl = null;
          state.stage = 'editing';
          renderAllUiState();
        }
        if (state.lockedRect) {
          gesture = { kind: 'resize', handle: handleEl.dataset.h, startX: e.clientX, startY: e.clientY, origRect: Object.assign({}, state.lockedRect) };
          return;
        }
      }

      // 4. Studio HD Preview Canvas Drag/Click
      if (path.includes(els.studioPreviewCanvas) && state.studioOpen) {
        e.preventDefault();
        sDragStart = { cx: e.clientX, cy: e.clientY };
        return;
      }

      // 5. Top Select Bar: let explicit buttons click, but dragging non-button area starts top-of-page crop!
      if (path.includes(els.topSelectBar)) {
        const hitBtn = findUiClickTargetInPath(path);
        if (hitBtn) {
          activePointerDownUiTarget = hitBtn;
          activePointerDownPt = { x: e.clientX, y: e.clientY };
          return;
        }
        if (state.stage === 'selecting') {
          e.preventDefault();
          gesture = {
            kind: 'select',
            startX: e.clientX,
            startY: e.clientY,
            initialHover: state.hoverRect ? Object.assign({}, state.hoverRect) : null,
            initialEl: state.snappedEl || null
          };
          return;
        }
      }

      // 6. Buttons / Pills / Toolbars inside Shadow DOM
      const isInteractiveUi = path.some(
        (n) =>
          n === els.editToolbar ||
          n === els.stylePopover ||
          n === els.inlineKeyPopover ||
          n === els.studioBackdrop ||
          n === els.toast ||
          n === els.longLiveRail ||
          (n && n.classList && n.classList.contains('redact-pill'))
      );
      if (isInteractiveUi) {
        const clickedUiBtn = findUiClickTargetInPath(path);
        if (!clickedUiBtn && state.stage === 'editing' && state.lockedRect && !state.studioOpen) {
          const borderHandle = detectPerimeterResizeHandle(e.clientX, e.clientY, state.lockedRect);
          if (borderHandle) {
            e.preventDefault();
            gesture = {
              kind: 'resize',
              handle: borderHandle,
              startX: e.clientX,
              startY: e.clientY,
              origRect: Object.assign({}, state.lockedRect)
            };
            return;
          }
        }
        activePointerDownUiTarget = clickedUiBtn;
        activePointerDownPt = { x: e.clientX, y: e.clientY };
        return;
      }

      // 7. Capture Glass Interaction (auto-dismiss open sub-popovers on canvas click, plus full-perimeter 16px border resize!)
      if (path.includes(els.captureGlass)) {
        e.preventDefault();
        if (els.stylePopover && els.stylePopover.style.display === 'flex') {
          els.stylePopover.style.display = 'none';
        }
        if (els.inlineKeyPopover && els.inlineKeyPopover.style.display === 'flex') {
          els.inlineKeyPopover.style.display = 'none';
        }
        if (state.stage === 'selecting') {
          // If user grabs the border/corner of the currently highlighted hoverRect, lock & resize it directly instead of wiping it to 0x0!
          const hoverBorderHandle = !state.pendingLongAfterSelect && state.hoverRect
            ? detectPerimeterResizeHandle(e.clientX, e.clientY, state.hoverRect)
            : null;
          if (hoverBorderHandle) {
            state.lockedRect = clampSelectionRect(state.hoverRect);
            state.lockedEl = null;
            state.stage = 'editing';
            renderAllUiState();
            gesture = {
              kind: 'resize',
              handle: hoverBorderHandle,
              startX: e.clientX,
              startY: e.clientY,
              origRect: Object.assign({}, state.lockedRect)
            };
          } else {
            gesture = {
              kind: 'select',
              startX: e.clientX,
              startY: e.clientY,
              initialHover: state.hoverRect ? Object.assign({}, state.hoverRect) : null,
              initialEl: state.snappedEl || null
            };
          }
        } else if (state.stage === 'editing' && state.lockedRect) {
          const borderHandle = detectPerimeterResizeHandle(e.clientX, e.clientY, state.lockedRect);
          if (borderHandle) {
            gesture = {
              kind: 'resize',
              handle: borderHandle,
              startX: e.clientX,
              startY: e.clientY,
              origRect: Object.assign({}, state.lockedRect)
            };
          } else if (pointInRect(e.clientX, e.clientY, state.lockedRect, 0)) {
            if (state.brushMode) {
              gesture = { kind: 'blur', startX: e.clientX, startY: e.clientY };
            } else {
              // Mainstream SOTA (WeChat / Feishu / CleanShot X): dragging inside the selection box MOVES the box directly!
              gesture = { kind: 'move', startX: e.clientX, startY: e.clientY, origRect: Object.assign({}, state.lockedRect) };
            }
          } else {
            // Dragging >= 18px outside lockedRect redraws a new selection; single accidental tap (< 18px) outside keeps current selection intact!
            gesture = { kind: 'reselect_drag', startX: e.clientX, startY: e.clientY };
          }
        }
        return;
      }

      if (!insideHost) {
        e.preventDefault();
      }
    }, true);

    addWinListener('click', (e) => {
      if (isOrphanedAfterExtensionReload()) return;
      const path = getEventPath(e);
      const insideHost = path.includes(hostEl);
      const toastActive = els.toast && els.toast.style.display === 'block' && insideHost;
      const progActive = isProgressUiActive(path);
      if (state.capturing && !progActive) return;
      if (state.stage === 'closed' && !state.capturing && !toastActive && !progActive) return;

      const isZeroSyntheticClick = e.detail === 0 && e.clientX === 0 && e.clientY === 0;
      if (Date.now() < suppressPostGestureClickUntil) {
        suppressPostGestureClickUntil = 0;
        activePointerDownUiTarget = null;
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        return;
      }

      if (insideHost && path[0] === hostEl && isZeroSyntheticClick) {
        return;
      }

      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();

      if (!insideHost) {
        activePointerDownUiTarget = null;
        e.preventDefault();
        return;
      }
      const matchedUiBtn = findUiClickTargetInPath(path);
      if (!isZeroSyntheticClick) {
        const expectedUiBtn = activePointerDownUiTarget;
        activePointerDownUiTarget = null;
        if (matchedUiBtn && matchedUiBtn === expectedUiBtn) {
          e.preventDefault();
          invokeUiClick(matchedUiBtn, e);
        } else {
          e.preventDefault();
        }
        return;
      }
      if (matchedUiBtn) {
        e.preventDefault();
        invokeUiClick(matchedUiBtn, e);
      }
    }, true);

    addWinListener('auxclick', (e) => {
      if (isOrphanedAfterExtensionReload()) return;
      if (state.stage === 'closed' && !state.capturing) return;
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    }, true);

    addWinListener('mousemove', (e) => {
      if (isOrphanedAfterExtensionReload()) { destroyInstance(); return; }
      if (state.stage === 'closed' || state.stage === 'studio' || state.capturing) return;
      state.lastMouseX = e.clientX;
      state.lastMouseY = e.clientY;

      // Self-healing guard: if mouse button was released outside browser viewport, finalize gesture cleanly!
      if (gesture && typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
        gesture = null;
        setEditingChromeDragSuppressed(false);
        els.dragBlurMarquee.style.display = 'none';
        if (els.topSelectBar) {
          els.topSelectBar.style.opacity = '1';
          els.topSelectBar.style.pointerEvents = 'auto';
        }
        renderAllUiState();
      }

      if (!gesture) {
        if (state.stage === 'selecting') {
          const hoverEdge = !state.pendingLongAfterSelect && state.hoverRect
            ? detectPerimeterResizeHandle(e.clientX, e.clientY, state.hoverRect)
            : null;
          if (hoverEdge) {
            els.captureGlass.style.cursor = cursorForResizeHandle(hoverEdge);
            updateHandleEdgeClamping(state.hoverRect);
            return;
          }
          els.captureGlass.style.cursor = 'crosshair';
          const chain = buildSnapChainFromPoint(e.clientX, e.clientY);
          state.snapStack = chain;
          state.snapStackIdx = 0;
          state.snappedEl = chain[0] ? chain[0].el : null;
          state.hoverRect = chain[0] ? chain[0].rect : null;
          syncSelectionBoxDom(state.hoverRect, false);
          if (state.hoverRect) updateHandleEdgeClamping(state.hoverRect);
        } else if (state.stage === 'editing' && state.lockedRect) {
          const path = getEventPath(e);
          const overToolbarOrPill = path.some(
            (n) =>
              n === els.editToolbar ||
              n === els.editGuideRow ||
              n === els.stylePopover ||
              n === els.inlineKeyPopover ||
              (n && n.classList && (n.classList.contains('redact-pill') || n.classList.contains('handle')))
          );
          if (!overToolbarOrPill) {
            const borderHandle = detectPerimeterResizeHandle(e.clientX, e.clientY, state.lockedRect);
            if (borderHandle) {
              els.captureGlass.style.cursor = cursorForResizeHandle(borderHandle);
              els.tokenHoverBox.style.display = 'none';
              return;
            }
            els.captureGlass.style.cursor = pointInRect(e.clientX, e.clientY, state.lockedRect, 0)
              ? (state.brushMode ? 'crosshair' : 'move')
              : 'crosshair';
          }
          if (state.brushMode && !overToolbarOrPill && pointInRect(e.clientX, e.clientY, state.lockedRect, -2)) {
            const tok = intersectRects(smartFindTokenRectAtViewportPoint(e.clientX, e.clientY), state.lockedRect);
            if (tok && tok.w >= 6 && tok.h >= 6) {
              els.tokenHoverBox.style.display = 'block';
              els.tokenHoverBox.style.left = `${tok.x - 2}px`;
              els.tokenHoverBox.style.top = `${tok.y - 1}px`;
              els.tokenHoverBox.style.width = `${tok.w + 4}px`;
              els.tokenHoverBox.style.height = `${tok.h + 2}px`;
              return;
            }
          }
          els.tokenHoverBox.style.display = 'none';
        }
        return;
      }

      const dx = e.clientX - gesture.startX;
      const dy = e.clientY - gesture.startY;
      const dist = Math.hypot(dx, dy);

      if (gesture.kind === 'select' && dist >= 6) {
        if (els.topSelectBar) {
          els.topSelectBar.style.opacity = '0.2';
          els.topSelectBar.style.pointerEvents = 'none';
        }
        const rx = Math.min(gesture.startX, e.clientX);
        const ry = Math.min(gesture.startY, e.clientY);
        const rw = Math.abs(dx);
        const rh = Math.abs(dy);
        state.hoverRect = { x: rx, y: ry, w: rw, h: rh };
        syncSelectionBoxDom(state.hoverRect, false);
      } else if (gesture.kind === 'reselect_drag' && dist >= 18) {
        setEditingChromeDragSuppressed(true);
        const rx = Math.min(gesture.startX, e.clientX);
        const ry = Math.min(gesture.startY, e.clientY);
        const rw = Math.max(32, Math.abs(dx));
        const rh = Math.max(28, Math.abs(dy));
        state.lockedRect = clampSelectionRect({ x: rx, y: ry, w: rw, h: rh });
        state.lockedEl = null;
        syncSelectionBoxDom(state.lockedRect, true);
        updateHandleEdgeClamping(state.lockedRect);
        renderRedactionPills();
      } else if (gesture.kind === 'move_toolbar') {
        state.customToolbarPos = {
          left: gesture.origLeft + dx,
          top: gesture.origTop + dy
        };
        layoutEditingChrome();
      } else if (gesture.kind === 'move') {
        if (dist >= 2) setEditingChromeDragSuppressed(true);
        const o = gesture.origRect;
        const nx = Math.max(0, Math.min(window.innerWidth - o.w, Math.round(o.x + dx)));
        const ny = Math.max(0, Math.min(window.innerHeight - o.h, Math.round(o.y + dy)));
        state.lockedRect = { x: nx, y: ny, w: o.w, h: o.h };
        state.lockedEl = null;
        syncSelectionBoxDom(state.lockedRect, true);
        updateHandleEdgeClamping(state.lockedRect);
        renderRedactionPills();
      } else if (gesture.kind === 'resize') {
        if (dist >= 2) setEditingChromeDragSuppressed(true);
        const o = gesture.origRect;
        let x1 = o.x;
        let y1 = o.y;
        let x2 = o.x + o.w;
        let y2 = o.y + o.h;
        const h = gesture.handle;
        if (h.includes('w')) x1 = Math.min(x2 - 36, o.x + dx);
        if (h.includes('e')) x2 = Math.max(x1 + 36, o.x + o.w + dx);
        if (h.includes('n')) y1 = Math.min(y2 - 30, o.y + dy);
        if (h.includes('s')) y2 = Math.max(y1 + 30, o.y + o.h + dy);
        state.lockedRect = clampSelectionRect({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
        state.lockedEl = null;
        syncSelectionBoxDom(state.lockedRect, true);
        updateHandleEdgeClamping(state.lockedRect);
        renderRedactionPills();
      } else if (gesture.kind === 'blur' && dist >= 6) {
        setEditingChromeDragSuppressed(true);
        els.tokenHoverBox.style.display = 'none';
        const box = intersectRects(
          {
            x: Math.min(gesture.startX, e.clientX),
            y: Math.min(gesture.startY, e.clientY),
            w: Math.abs(dx),
            h: Math.abs(dy)
          },
          state.lockedRect
        );
        if (box) {
          els.dragBlurMarquee.style.display = 'block';
          els.dragBlurMarquee.style.left = `${box.x}px`;
          els.dragBlurMarquee.style.top = `${box.y}px`;
          els.dragBlurMarquee.style.width = `${box.w}px`;
          els.dragBlurMarquee.style.height = `${box.h}px`;
        }
      }
    }, true);

    addWinListener('mouseup', (e) => {
      if (els.topSelectBar) {
        els.topSelectBar.style.opacity = '1';
        els.topSelectBar.style.pointerEvents = 'auto';
      }
      if (state.stage !== 'closed' || state.capturing) {
        // IMPORTANT: Use stopPropagation() (NOT stopImmediatePropagation!) so Studio's own window mouseup listener ALWAYS executes!
        e.stopPropagation();
      }
      if (!gesture) return;
      const g = gesture;
      gesture = null;
      suppressPostGestureClickUntil = Date.now() + 32;
      activePointerDownUiTarget = null;
      setEditingChromeDragSuppressed(false);
      els.dragBlurMarquee.style.display = 'none';

      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;
      const dist = Math.hypot(dx, dy);

      if (g.kind === 'resize' || g.kind === 'move' || g.kind === 'move_toolbar' || g.kind === 'reselect_drag') {
        renderAllUiState();
        return;
      }

      if (g.kind === 'select') {
        let finalSelectedRect;
        let finalSelectedEl = null;
        if (dist >= 6) {
          finalSelectedRect = clampSelectionRect({
            x: Math.min(g.startX, e.clientX),
            y: Math.min(g.startY, e.clientY),
            w: Math.max(40, Math.abs(dx)),
            h: Math.max(32, Math.abs(dy))
          });
        } else {
          const chain = buildSnapChainFromPoint(e.clientX, e.clientY);
          const picked = g.initialHover
            ? { rect: g.initialHover, el: g.initialEl }
            : (chain[0] || {
                rect: {
                  x: Math.max(16, e.clientX - 320),
                  y: Math.max(16, e.clientY - 180),
                  w: Math.min(640, window.innerWidth - 32),
                  h: Math.min(360, window.innerHeight - 32)
                },
                el: null
              });
          finalSelectedRect = clampSelectionRect(picked.rect);
          finalSelectedEl = picked.el;
        }

        if (state.pendingLongAfterSelect) {
          state.pendingLongAfterSelect = false;
          executeScrollingLongCapture(finalSelectedRect);
        } else {
          enterEditingStage(finalSelectedRect, finalSelectedEl);
        }
        return;
      }

      if (g.kind === 'blur' && state.lockedRect) {
        if (dist >= 6) {
          const customBlur = intersectRects(
            {
              x: Math.min(g.startX, e.clientX),
              y: Math.min(g.startY, e.clientY),
              w: Math.abs(dx),
              h: Math.abs(dy)
            },
            state.lockedRect
          );
          if (customBlur && customBlur.w >= 8 && customBlur.h >= 6) {
            addManualBlurRect(customBlur);
          } else {
            renderAllUiState();
          }
        } else {
          const snappedWord = intersectRects(smartFindTokenRectAtViewportPoint(e.clientX, e.clientY), state.lockedRect);
          if (snappedWord && snappedWord.w >= 5 && snappedWord.h >= 5) {
            addManualBlurRect(snappedWord);
          } else {
            renderAllUiState();
          }
        }
      }
    }, true);

    // Top Selecting Bar Buttons
    bindUiClick(els.selectRegionLongBtn, () => {
      state.pendingLongAfterSelect = !state.pendingLongAfterSelect;
      renderAllUiState();
    });
    bindUiClick(els.selectFullBtn, () => {
      state.pendingLongAfterSelect = false;
      enterEditingStage({ x: 0, y: 0, w: window.innerWidth, h: window.innerHeight }, null);
    });
    if (els.selectWorkbenchBtn) {
      bindUiClick(els.selectWorkbenchBtn, () => {
        if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage && !isOrphanedAfterExtensionReload()) {
          closeHud(false);
          chrome.runtime.sendMessage({ type: 'SNAPSHIELD_OPEN_WORKBENCH', from: 'hud_top_bar' });
        } else {
          closeHud(false);
          window.open('./vendor/workbench.html', '_blank', 'noopener,noreferrer');
        }
      });
    }
    bindUiClick(els.selectLongBtn, () => {
      state.pendingLongAfterSelect = false;
      executeScrollingLongCapture(null);
    });
    bindUiClick(els.selectCloseBtn, () => closeHud(false));
    bindUiClick(els.longStopBtn, () => {
      state.longScrollStopRequested = true;
    });
    bindUiClick(els.longCancelBtn, () => {
      state.longScrollCancelled = true;
    });
    bindUiClick(els.longModeBtn, () => {
      state.longManualMode = !state.longManualMode;
      if (els.longModeBtn) {
        els.longModeBtn.textContent = state.longManualMode ? I18N.longModeAutoBtn : I18N.longModeManualBtn;
        els.longModeBtn.classList.toggle('on-blue', state.longManualMode);
      }
      if (els.longRailHint) {
        els.longRailHint.style.display = state.longManualMode ? 'block' : 'none';
        els.longRailHint.textContent = I18N.longManualHint;
      }
    });

    // Editing Floating Toolbar Buttons
    bindUiClick(els.editBrushBtn, () => {
      state.brushMode = !state.brushMode;
      els.tokenHoverBox.style.display = 'none';
      renderAllUiState();
    });
    bindUiClick(els.editUndoBtn, () => {
      performUnifiedUndo();
    });

    const toggleRawOrFramed = () => {
      const nextId = state.settings.themeId === 'clean-raw' ? (state.lastFramedThemeId || 'sonoma-aurora') : 'clean-raw';
      persistSettingsPatch({ themeId: nextId });
      renderAllUiState();
      if (state.studioOpen) refreshStudioPreview();
    };
    bindUiClick(els.editRawToggleBtn, toggleRawOrFramed);
    bindUiClick(els.studioRawToggleBtn, toggleRawOrFramed);

    bindUiClick(els.editStaffBtn, () => {
      persistSettingsPatch({ redactEnterpriseStaff: state.settings.redactEnterpriseStaff === false });
      scanViewportRedactions();
    });

    bindUiClick(els.editProfileBtn, () => {
      const next = state.settings.redactionProfile === 'flex' ? 'strict' : 'flex';
      persistSettingsPatch({ redactionProfile: next });
      scanViewportRedactions();
    });

    const toggleMacHeaderSmart = () => {
      if (state.settings.themeId === 'clean-raw') {
        persistSettingsPatch({ themeId: state.lastFramedThemeId || 'sonoma-aurora', showMacHeader: true });
      } else {
        persistSettingsPatch({ showMacHeader: !state.settings.showMacHeader });
      }
      renderAllUiState();
      if (state.studioOpen) refreshStudioPreview();
    };

    bindUiClick(els.editMacBtn, toggleMacHeaderSmart);

    const toggleUiLanguage = () => {
      const curPref = (state.settings && state.settings.uiLang) || 'auto';
      const targetZh = !isZhActive();
      const nextLang = targetZh === detectBrowserZhFallback() ? 'auto' : (targetZh ? 'zh' : 'en');
      if (typeof window.__SNAPSHIELD_ON_LANG_CHANGE__ === 'function') {
        try { window.__SNAPSHIELD_ON_LANG_CHANGE__(nextLang); } catch (_) {}
      }
      persistSettingsPatch({ uiLang: nextLang });
      renderAllUiState();
      if (state.studioOpen) {
        refreshStudioSponsorBar();
        refreshStudioPreview();
      }
    };
    bindUiClick(els.selectLangBtn, toggleUiLanguage);
    bindUiClick(els.editLangBtn, toggleUiLanguage);
    bindUiClick(els.studioLangBtn, toggleUiLanguage);

    bindUiClick(els.editAiBtn, async () => {
      els.editAiBtn.disabled = true;
      els.editAiBtn.textContent = I18N.aiScanning;
      try {
        await runOptionalAiSemanticScan('editing');
        layoutEditingChrome();
      } finally {
        els.editAiBtn.disabled = false;
        els.editAiBtn.textContent = I18N.aiBtn;
      }
    });

    bindUiClick(els.editAiCfgBtn, async () => {
      if (els.stylePopover) els.stylePopover.style.display = 'none';
      if (els.inlineKeyPopover.style.display === 'flex') {
        els.inlineKeyPopover.style.display = 'none';
      } else {
        await openInlineAiBar('editing');
      }
    });

    bindUiClick(els.editStyleBtn, () => {
      if (els.inlineKeyPopover) els.inlineKeyPopover.style.display = 'none';
      if (els.stylePopover.style.display === 'flex') {
        els.stylePopover.style.display = 'none';
      } else {
        els.stylePopover.style.display = 'flex';
        layoutEditingChrome();
      }
    });
    bindUiClick(els.stylePopCloseBtn, () => {
      if (els.stylePopover) els.stylePopover.style.display = 'none';
    });

    bindUiClick(els.editReselectBtn, () => enterSelectingStage());
    bindUiClick(els.editLongBtn, () => {
      if (state.lockedRect) executeScrollingLongCapture(state.lockedRect);
    });
    bindUiClick(els.editPreviewBtn, () => {
      if (state.lockedRect) executeCaptureAndCopy(state.lockedRect, state.lockedEl);
    });
    bindUiClick(els.editSaveBtn, () => {
      if (state.lockedRect) executeCaptureAndCopy(state.lockedRect, state.lockedEl, { directAction: 'download' });
    });
    bindUiClick(els.editCopyBtn, () => {
      if (state.lockedRect) executeCaptureAndCopy(state.lockedRect, state.lockedEl, { directAction: 'copy' });
    });
    bindUiClick(els.editCloseBtn, () => closeHud(false));
  }

  // ==========================================================================
  // 10. Full-HD WYSIWYG Framed Preview Studio Modal Controls
  // ==========================================================================

  function studioClientPointToViewportCss(clientX, clientY) {
    const sess = state.studioSession;
    const c = els.studioPreviewCanvas;
    if (!sess || !sess.finalCanvas || !c) return null;
    const cr = c.getBoundingClientRect();
    if (cr.width < 4 || cr.height < 4) return null;
    const fx = ((clientX - cr.left) / cr.width) * sess.finalCanvas.width;
    const fy = ((clientY - cr.top) / cr.height) * sess.finalCanvas.height;
    const cardPxX = fx - (sess.finalCanvas._cardOffsetX || 0);
    const cardPxY = fy - (sess.finalCanvas._cardOffsetY || 0);
    const insideCard =
      cardPxX >= 0 && cardPxY >= 0 && cardPxX <= sess.cleanCardCanvas.width && cardPxY <= sess.cleanCardCanvas.height;
    return {
      vpX: sess.cropCss.x + cardPxX / sess.scaleX,
      vpY: sess.cropCss.y + cardPxY / sess.scaleY,
      insideCard
    };
  }

  let studioRenderChain = Promise.resolve();
  let studioRenderSeq = 0;

  function refreshStudioPreview() {
    if (!state.studioSession) return Promise.resolve();
    const mySeq = ++studioRenderSeq;
    const job = async () => {
      const sess = state.studioSession;
      if (!sess) return;
      const res = await renderStudioCompositeToBlob();
      if (mySeq !== studioRenderSeq || state.studioSession !== sess) return;
      const dst = els.studioPreviewCanvas;
      dst.width = res.finalCanvas.width;
      dst.height = res.finalCanvas.height;
      const avgScale = Math.max(1, (sess.scaleX + sess.scaleY) * 0.5);
      const naturalCssW = Math.round(res.finalCanvas.width / avgScale);
      dst.style.maxWidth = state.studioFitWidth ? `min(1120px, 88vw, ${naturalCssW}px)` : '';
      dst.getContext('2d').drawImage(res.finalCanvas, 0, 0);
      els.studioCountBadge.textContent = I18N.wipedFmt(res.wipedCount);
      els.studioCopyBtn.classList.remove('copied');
      els.studioCopyBtn.textContent = I18N.studioCopyNow;
    };
    studioRenderChain = studioRenderChain.then(job, job);
    return studioRenderChain;
  }

  async function refreshStudioSponsorBar() {
    if (!els.studioSponsorBar) return;
    if (state.isPro) {
      els.studioSponsorBar.style.display = 'none';
      if (els.studioProInlineBar) els.studioProInlineBar.style.display = 'none';
      return;
    }
    const res = await requestSponsorSlotData();
    if (!res || res.hidden || !res.slot || !state.studioOpen) {
      els.studioSponsorBar.style.display = 'none';
      return;
    }
    const zh = isZhActive();
    const sl = res.slot;
    const allowProUpgrade = (res.mode || CFG.MONETIZATION_MODE || 'hybrid') !== 'ads_only';
    els.studioSponsorBar.innerHTML = '';

    const leftWrap = document.createElement('div');
    leftWrap.style.cssText = 'display:flex;align-items:center;gap:8px;min-width:0;flex:1;';
    const tag = document.createElement('span');
    tag.style.cssText = `font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;background:rgba(255,255,255,0.08);color:${sl.accent || '#38bdf8'};border:1px solid rgba(255,255,255,0.12);white-space:nowrap;`;
    tag.textContent = I18N.sponsorBadge;
    const linkBtn = document.createElement('button');
    linkBtn.style.cssText = 'background:transparent;border:0;color:#e2e8f0;font-size:11.5px;font-weight:600;cursor:pointer;text-align:left;padding:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:inherit;';
    linkBtn.textContent = `${zh ? (sl.titleZh || sl.titleEn) : (sl.titleEn || sl.titleZh)}  ${zh ? (sl.ctaZh || '↗') : (sl.ctaEn || '↗')}`;
    bindUiClick(linkBtn, () => {
      if (sl.url && /^https:\/\//i.test(sl.url)) {
        window.open(sl.url, '_blank', 'noopener,noreferrer');
      }
    });
    leftWrap.append(tag, linkBtn);
    els.studioSponsorBar.appendChild(leftWrap);

    if (allowProUpgrade) {
      const rmBtn = document.createElement('button');
      rmBtn.className = 'pill-btn';
      rmBtn.id = 'studioRemoveAdsBtn';
      rmBtn.style.cssText = 'padding:3px 8px;font-size:11px;color:#c7d2fe;border-color:rgba(129,140,248,0.35);';
      rmBtn.textContent = I18N.removeAdsBtn;
      bindUiClick(rmBtn, () => {
        if (els.studioProInlineBar) {
          const showing = els.studioProInlineBar.style.display === 'flex';
          els.studioProInlineBar.style.display = showing ? 'none' : 'flex';
          if (!showing && els.studioProKeyInput) els.studioProKeyInput.focus();
        }
      });
      els.studioSponsorBar.appendChild(rmBtn);
    }
    els.studioSponsorBar.style.display = 'flex';
  }

  async function openReviewStudio() {
    ensureShadowUi();
    state.stage = 'studio';
    state.open = false;
    state.studioOpen = true;
    hostEl.style.display = 'block';
    els.toast.style.display = 'none';
    attachActiveKeyListeners();
    renderAllUiState();
    // Pre-render final HD dimensions onto #studioPreviewCanvas BEFORE displaying modal -> 0px layout shift!
    await refreshStudioPreview();
    if (state.studioOpen) {
      els.studioBackdrop.style.display = 'flex';
      refreshStudioSponsorBar();
    }
  }

  function closeReviewStudio() {
    state.studioOpen = false;
    if (els.studioBackdrop) els.studioBackdrop.style.display = 'none';
    closeHud(false);
  }

  function studioViewportRectToCanvasWrapBox(r) {
    const sess = state.studioSession;
    const c = els.studioPreviewCanvas;
    if (!sess || !sess.finalCanvas || !c) return null;
    const cr = c.getBoundingClientRect();
    if (cr.width < 4 || cr.height < 4) return null;
    const dispScaleX = cr.width / sess.finalCanvas.width;
    const dispScaleY = cr.height / sess.finalCanvas.height;
    const offX = sess.finalCanvas._cardOffsetX || 0;
    const offY = sess.finalCanvas._cardOffsetY || 0;
    const fx = offX + (r.x - sess.cropCss.x) * sess.scaleX;
    const fy = offY + (r.y - sess.cropCss.y) * sess.scaleY;
    const fw = r.w * sess.scaleX;
    const fh = r.h * sess.scaleY;
    return {
      left: fx * dispScaleX - 2,
      top: fy * dispScaleY - 2,
      width: fw * dispScaleX + 4,
      height: fh * dispScaleY + 4
    };
  }

  function bindStudioControls() {
    // Prevent wheel scrolling on Studio backdrop margin from scrolling the underlying host webpage!
    if (els.studioBackdrop) {
      els.studioBackdrop.addEventListener('wheel', (ev) => {
        if (!state.studioOpen) return;
        const path = ev.composedPath ? ev.composedPath() : [];
        if (!path.includes(els.studioStage)) {
          ev.preventDefault();
        }
        ev.stopPropagation();
      }, { passive: false });
    }
    if (els.studioStage) {
      els.studioStage.addEventListener('scroll', () => {
        if (els.studioHoverRing) els.studioHoverRing.style.display = 'none';
      }, { passive: true });
    }

    addWinListener('mousemove', (e) => {
      if (!state.studioOpen) return;
      // Self-healing guard: if mouse button was released anywhere (even outside browser window), clear sDragStart immediately!
      if (sDragStart && typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
        sDragStart = null;
        els.dragBlurMarquee.style.display = 'none';
      }
      if (sDragStart) {
        if (els.studioHoverRing) els.studioHoverRing.style.display = 'none';
        const dx = Math.abs(e.clientX - sDragStart.cx);
        const dy = Math.abs(e.clientY - sDragStart.cy);
        if ((dx >= 6 || dy >= 5) && state.studioTool !== 'step' && state.studioTool !== 'text') {
          els.dragBlurMarquee.style.display = 'block';
          els.dragBlurMarquee.style.borderColor = state.studioTool === 'blur' ? '#fbbf24' : state.studioColor;
          els.dragBlurMarquee.style.background = state.studioTool === 'blur' ? 'rgba(245, 158, 11, 0.22)' : 'rgba(255, 255, 255, 0.06)';
          els.dragBlurMarquee.style.left = `${Math.min(sDragStart.cx, e.clientX)}px`;
          els.dragBlurMarquee.style.top = `${Math.min(sDragStart.cy, e.clientY)}px`;
          els.dragBlurMarquee.style.width = `${dx}px`;
          els.dragBlurMarquee.style.height = `${dy}px`;
        }
        return;
      }

      // Live Studio Hover Feedback: highlight active blurred pill under cursor with "Click to Unblur" ring (in blur tool mode)!
      const path = getEventPath(e);
      if (!path.includes(els.studioPreviewCanvas)) {
        if (els.studioHoverRing) els.studioHoverRing.style.display = 'none';
        return;
      }
      const pt = studioClientPointToViewportCss(e.clientX, e.clientY);
      if (!pt || !pt.insideCard) {
        if (els.studioHoverRing) els.studioHoverRing.style.display = 'none';
        els.studioPreviewCanvas.style.cursor = 'default';
        return;
      }
      if (state.studioTool !== 'blur') {
        if (els.studioHoverRing) els.studioHoverRing.style.display = 'none';
        els.studioPreviewCanvas.style.cursor = state.studioTool === 'text' ? 'text' : 'crosshair';
        return;
      }
      let hoveredItem = null;
      for (let i = state.redactions.length - 1; i >= 0; i--) {
        const r = state.redactions[i];
        if (!r.exempt && !r.categoryDisabled && pt.vpX >= r.x - 4 && pt.vpX <= r.x + r.w + 4 && pt.vpY >= r.y - 3 && pt.vpY <= r.y + r.h + 3) {
          hoveredItem = r;
          break;
        }
      }
      if (hoveredItem && els.studioHoverRing) {
        const box = studioViewportRectToCanvasWrapBox(hoveredItem);
        if (box) {
          els.studioHoverRing.style.display = 'block';
          els.studioHoverRing.style.left = `${box.left}px`;
          els.studioHoverRing.style.top = `${box.top}px`;
          els.studioHoverRing.style.width = `${box.width}px`;
          els.studioHoverRing.style.height = `${box.height}px`;
          if (els.studioHoverTag) els.studioHoverTag.textContent = I18N.studioUnblurTag;
          els.studioPreviewCanvas.style.cursor = 'pointer';
          return;
        }
      }
      if (els.studioHoverRing) els.studioHoverRing.style.display = 'none';
      els.studioPreviewCanvas.style.cursor = 'crosshair';
    }, true);

    addWinListener('mouseup', (e) => {
      if (!sDragStart || !state.studioOpen) return;
      const start = sDragStart;
      sDragStart = null;
      suppressPostGestureClickUntil = Date.now() + 32;
      activePointerDownUiTarget = null;
      els.dragBlurMarquee.style.display = 'none';

      const screenDx = Math.abs(e.clientX - start.cx);
      const screenDy = Math.abs(e.clientY - start.cy);
      const wasDragGesture = screenDx >= 6 || screenDy >= 5;

      const p1 = studioClientPointToViewportCss(start.cx, start.cy);
      const p2 = studioClientPointToViewportCss(e.clientX, e.clientY);
      if (!p1 || !p2) return;

      // Vector Annotation Tools inside Studio ('step', 'text', 'rect', 'arrow', 'highlight')
      if (state.studioTool === 'step') {
        if (!p2.insideCard) return;
        for (let i = state.annotations.length - 1; i >= 0; i--) {
          const a = state.annotations[i];
          if (a.kind === 'step' && Math.hypot(p2.vpX - a.x1, p2.vpY - a.y1) <= 17) {
            const removed = state.annotations.splice(i, 1)[0];
            state.historyStack.push({ kind: 'remove_annotation', item: removed, index: i });
            renderAllUiState();
            refreshStudioPreview();
            return;
          }
        }
        const id = nextItemId++;
        state.annotations.push({ id, kind: 'step', x1: p2.vpX, y1: p2.vpY, color: state.studioColor });
        state.historyStack.push({ kind: 'add_annotation', id });
        renderAllUiState();
        refreshStudioPreview();
        return;
      }
      if (state.studioTool === 'text') {
        if (!p2.insideCard) return;
        state.pendingTextPt = { vpX: p2.vpX, vpY: p2.vpY };
        if (els.studioTextInputBar && els.studioTextAnnotInput) {
          els.studioTextInputBar.style.display = 'inline-flex';
          els.studioTextAnnotInput.value = '';
          els.studioTextAnnotInput.focus();
        }
        return;
      }
      if (state.studioTool === 'rect' || state.studioTool === 'arrow' || state.studioTool === 'highlight') {
        if (!wasDragGesture) return;
        const id = nextItemId++;
        state.annotations.push({
          id,
          kind: state.studioTool,
          x1: p1.vpX,
          y1: p1.vpY,
          x2: p2.vpX,
          y2: p2.vpY,
          color: state.studioColor
        });
        state.historyStack.push({ kind: 'add_annotation', id });
        renderAllUiState();
        refreshStudioPreview();
        return;
      }

      if (wasDragGesture) {
        // Unified Drag Contract: once user saw the drag marquee, NEVER fall through to single-click unblur!
        const vpW = Math.max(6, Math.abs(p2.vpX - p1.vpX));
        const vpH = Math.max(6, Math.abs(p2.vpY - p1.vpY));
        addManualBlurRect({ x: Math.min(p1.vpX, p2.vpX), y: Math.min(p1.vpY, p2.vpY), w: vpW, h: vpH });
        refreshStudioPreview();
        return;
      }

      if (!p2.insideCard) return;
      const vx = p2.vpX;
      const vy = p2.vpY;

      for (let i = state.redactions.length - 1; i >= 0; i--) {
        const r = state.redactions[i];
        if (!r.exempt && !r.categoryDisabled && vx >= r.x - 4 && vx <= r.x + r.w + 4 && vy >= r.y - 3 && vy <= r.y + r.h + 3) {
          toggleRedactionItem(r);
          refreshStudioPreview();
          return;
        }
      }

      const sess = state.studioSession;
      if (sess && sess.cleanCardCanvas) {
        const wordRect = detectInkWordBoxOnBitmap(
          sess.cleanCardCanvas,
          (vx - sess.cropCss.x) * sess.scaleX,
          (vy - sess.cropCss.y) * sess.scaleY,
          sess.scaleX,
          sess.scaleY
        );
        addManualBlurRect({
          x: sess.cropCss.x + wordRect.x,
          y: sess.cropCss.y + wordRect.y,
          w: wordRect.w,
          h: wordRect.h
        });
      }
      refreshStudioPreview();
    }, true);

    if (els.studioToolBtns) {
      els.studioToolBtns.forEach((btn) => {
        bindUiClick(btn, () => {
          state.studioTool = btn.getAttribute('data-stool') || 'blur';
          if (state.studioTool !== 'text' && els.studioTextInputBar) {
            els.studioTextInputBar.style.display = 'none';
          }
          renderAllUiState();
        });
      });
    }
    if (els.studioColorBtns) {
      els.studioColorBtns.forEach((cb) => {
        bindUiClick(cb, () => {
          state.studioColor = cb.getAttribute('data-scolor') || '#ef4444';
          renderAllUiState();
        });
      });
    }
    const commitStudioTextAnnotation = () => {
      const txt = (els.studioTextAnnotInput?.value || '').trim();
      if (txt && state.pendingTextPt) {
        const id = nextItemId++;
        state.annotations.push({
          id,
          kind: 'text',
          x1: state.pendingTextPt.vpX,
          y1: state.pendingTextPt.vpY,
          text: txt,
          color: state.studioColor
        });
        state.historyStack.push({ kind: 'add_annotation', id });
        state.pendingTextPt = null;
        if (els.studioTextAnnotInput) els.studioTextAnnotInput.value = '';
        if (els.studioTextInputBar) els.studioTextInputBar.style.display = 'none';
        renderAllUiState();
        refreshStudioPreview();
      }
    };
    if (els.studioTextAnnotAddBtn) bindUiClick(els.studioTextAnnotAddBtn, commitStudioTextAnnotation);
    if (els.studioTextAnnotCancelBtn) {
      bindUiClick(els.studioTextAnnotCancelBtn, () => {
        state.pendingTextPt = null;
        if (els.studioTextInputBar) els.studioTextInputBar.style.display = 'none';
      });
    }
    if (els.studioProActivateBtn) {
      bindUiClick(els.studioProActivateBtn, async () => {
        const rawK = (els.studioProKeyInput?.value || '').trim();
        if (!rawK) return;
        const zh = isZhActive();
        if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage && !isOrphanedAfterExtensionReload()) {
          chrome.runtime.sendMessage({ type: 'SNAPSHIELD_ACTIVATE_LICENSE', key: rawK }, (res) => {
            if (res && res.ok) {
              state.isPro = true;
              refreshStudioSponsorBar();
              refreshStudioPreview();
            } else if (els.studioProMsg) {
              els.studioProMsg.style.color = '#fca5a5';
              els.studioProMsg.textContent = (res && res.error) || (zh ? '激活码无效' : 'Invalid key');
            }
          });
        } else if (verifyLocalOfflineProKey(rawK)) {
          state.isPro = true;
          refreshStudioSponsorBar();
          refreshStudioPreview();
        } else if (els.studioProMsg) {
          els.studioProMsg.style.color = '#fca5a5';
          els.studioProMsg.textContent = zh ? '请输入有效离线激活码 (SSPRO-...)' : 'Enter a valid SSPRO-... key';
        }
      });
    }
    if (els.studioProBuyLinkBtn) {
      bindUiClick(els.studioProBuyLinkBtn, () => {
        const url = CFG.CHECKOUT_PRO_URL || '';
        const isPlaceholder = /prod_snapshield_(pro_lifetime|team_5seats)\b/.test(url);
        if (url && /^https:\/\//i.test(url) && !isPlaceholder) {
          window.open(url, '_blank', 'noopener,noreferrer');
        } else if (els.studioProMsg) {
          els.studioProMsg.style.color = '#fde68a';
          els.studioProMsg.textContent = isZhActive()
            ? '当前为赞助免费版；支持输入离线企业码 SSPRO-... 即刻去广告'
            : 'Sponsor-supported edition; enter an SSPRO-... key to remove ads';
        }
      });
    }
    if (els.studioProCloseBtn) {
      bindUiClick(els.studioProCloseBtn, () => {
        if (els.studioProInlineBar) els.studioProInlineBar.style.display = 'none';
      });
    }

    bindUiClick(els.studioZoomBtn, () => {
      state.studioFitWidth = !state.studioFitWidth;
      renderAllUiState();
      refreshStudioPreview();
    });

    bindUiClick(els.studioStaffBtn, () => {
      persistSettingsPatch({ redactEnterpriseStaff: state.settings.redactEnterpriseStaff === false });
      scanViewportRedactions();
      refreshStudioPreview();
    });

    bindUiClick(els.studioProfileBtn, () => {
      const next = state.settings.redactionProfile === 'flex' ? 'strict' : 'flex';
      persistSettingsPatch({ redactionProfile: next });
      scanViewportRedactions();
      refreshStudioPreview();
    });

    bindUiClick(els.studioQrBtn, async () => {
      const next = state.settings.redactQrBarcodes === false;
      persistSettingsPatch({ redactQrBarcodes: next });
      if (state.studioSession && state.studioSession.isFrozenSnapshot) {
        syncFrozenCategoryToggles();
        renderAllUiState();
        await refreshStudioPreview();
        return;
      }
      if (next) {
        for (const k of Array.from(state.exemptAnchorKeys)) {
          if (String(k).startsWith('qrcode:')) state.exemptAnchorKeys.delete(k);
        }
        let hasQrItem = false;
        for (let i = 0; i < state.redactions.length; i++) {
          if (state.redactions[i].category === 'qrcode') {
            state.redactions[i].exempt = false;
            hasQrItem = true;
          }
        }
        if (!hasQrItem && state.studioSession?.cleanCardCanvas && typeof self.BarcodeDetector === 'function') {
          try {
            const sess = state.studioSession;
            const det = new self.BarcodeDetector();
            const codes = await Promise.race([
              det.detect(sess.cleanCardCanvas),
              new Promise((resolve) => setTimeout(() => resolve([]), 380))
            ]);
            for (let bi = 0; bi < codes.length; bi++) {
              const bb = codes[bi].boundingBox;
              if (bb && bb.width >= 12 && bb.height >= 12) {
                const qrVpRect = {
                  x: sess.cropCss.x + bb.x / sess.scaleX,
                  y: sess.cropCss.y + bb.y / sess.scaleY,
                  w: bb.width / sess.scaleX,
                  h: bb.height / sess.scaleY
                };
                const qrKey = makeAutoAnchorKey('qrcode', qrVpRect);
                state.redactions.push({
                  id: nextItemId++,
                  anchorKey: qrKey,
                  x: qrVpRect.x,
                  y: qrVpRect.y,
                  w: qrVpRect.w,
                  h: qrVpRect.h,
                  category: 'qrcode',
                  label: isZhActive() ? '二维码/条码' : 'QR/Barcode',
                  exempt: false,
                  manual: false
                });
              }
            }
          } catch (_) {}
        }
      } else {
        for (let i = 0; i < state.redactions.length; i++) {
          if (state.redactions[i].category === 'qrcode') state.redactions[i].exempt = true;
        }
      }
      renderAllUiState();
      await refreshStudioPreview();
    });

    bindUiClick(els.studioAiBtn, async () => {
      els.studioAiBtn.disabled = true;
      els.studioAiBtn.textContent = I18N.aiScanning;
      try {
        await runOptionalAiSemanticScan('studio');
      } finally {
        els.studioAiBtn.disabled = false;
        els.studioAiBtn.textContent = I18N.aiBtn;
      }
    });

    bindUiClick(els.studioAiCfgBtn, async () => {
      if (els.studioInlineKeyBar.style.display === 'flex') {
        els.studioInlineKeyBar.style.display = 'none';
      } else {
        await openInlineAiBar('studio');
      }
    });

    bindUiClick(els.studioUndoBtn, () => {
      if (performUnifiedUndo()) refreshStudioPreview();
    });

    bindUiClick(els.studioMacBtn, () => {
      if (state.settings.themeId === 'clean-raw') {
        persistSettingsPatch({ themeId: state.lastFramedThemeId || 'sonoma-aurora', showMacHeader: true });
      } else {
        persistSettingsPatch({ showMacHeader: !state.settings.showMacHeader });
      }
      renderAllUiState();
      refreshStudioPreview();
    });

    bindUiClick(els.studioBackCropBtn, () => {
      const wasLong = Boolean(state.studioSession && state.studioSession.isLongCapture);
      const crop = state.studioSession ? state.studioSession.cropCss : state.lockedRect;
      state.studioOpen = false;
      state.studioSession = null;
      state.pendingTextPt = null;
      if (els.studioTextInputBar) els.studioTextInputBar.style.display = 'none';
      if (wasLong) {
        // Clear stitched-document coordinate manual boxes & annotations so they never leak as ghost viewport items!
        state.manualRects = [];
        state.annotations = [];
        state.historyStack = [];
        scanViewportRedactions();
        enterSelectingStage();
      } else {
        scanViewportRedactions();
        enterEditingStage(crop || { x: 40, y: 40, w: 640, h: 420 }, state.lockedEl);
      }
    });

    bindUiClick(els.studioReselectBtn, () => {
      state.studioOpen = false;
      state.studioSession = null;
      state.pendingTextPt = null;
      if (els.studioTextInputBar) els.studioTextInputBar.style.display = 'none';
      state.manualRects = [];
      state.annotations = [];
      state.historyStack = [];
      scanViewportRedactions();
      enterSelectingStage();
    });

    bindUiClick(els.studioSaveBtn, async () => {
      await studioRenderChain;
      const sess = state.studioSession;
      if (!sess || !sess.pngBlob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(sess.pngBlob);
      a.download = `snapshield-${Date.now()}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    });

    bindUiClick(els.studioCopyBtn, async () => {
      await studioRenderChain;
      const sess = state.studioSession;
      if (!sess || !sess.pngBlob) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': sess.pngBlob })]);
        els.studioCopyBtn.classList.add('copied');
        els.studioCopyBtn.textContent = I18N.copiedOk;
        if (window.__SNAPSHIELD_LAST_EXPORT__) window.__SNAPSHIELD_LAST_EXPORT__.copiedToClipboard = true;
        setTimeout(() => {
          if (state.studioOpen) closeReviewStudio();
        }, 800);
      } catch (_) {
        showErrorToast(isZhActive() ? '剪贴板写入受限，请点击左侧「⬇ 下载」保存图片。' : 'Clipboard restricted; click Save.');
      }
    });

    bindUiClick(els.studioCloseTopBtn, closeReviewStudio);
  }

  // ==========================================================================
  // 11. Keyboard Shortcuts, Scroll Sync, Toast & Lifecycle
  // ==========================================================================

  function onWindowKeyDown(e) {
    if (isOrphanedAfterExtensionReload()) { destroyInstance(); return; }
    if (state.capturing && els.longLiveRail && els.longLiveRail.style.display === 'flex') {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        state.longScrollStopRequested = true;
      } else if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        state.longScrollCancelled = true;
      }
      return;
    }
    if (state.stage === 'closed') return;

    // 100% isolate keydown from host document Capture & Bubble hotkey listeners (e.g. GitLab '/', 's', '?')!
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();

    const path = getEventPath(e);
    const topEl = (shadow && shadow.activeElement) || path[0];
    const inStudioBar = els.studioAiCtrl && els.studioAiCtrl.containsInput(topEl);
    const inEditBar = els.editAiCtrl && els.editAiCtrl.containsInput(topEl);
    const inTextAnnot = topEl === els.studioTextAnnotInput;
    const inProKey = topEl === els.studioProKeyInput;
    const inAnyShadowInput = Boolean(topEl && /^(?:INPUT|TEXTAREA|SELECT)$/i.test(topEl.tagName));
    const inInlineInput = Boolean(inStudioBar || inEditBar || inTextAnnot || inProKey || inAnyShadowInput);

    if (inInlineInput) {
      if (e.key === 'Escape') {
        e.preventDefault();
        els.studioInlineKeyBar.style.display = 'none';
        els.inlineKeyPopover.style.display = 'none';
        if (els.studioTextInputBar) els.studioTextInputBar.style.display = 'none';
        if (els.studioProInlineBar) els.studioProInlineBar.style.display = 'none';
      } else if (e.key === 'Enter' && topEl && topEl.tagName === 'INPUT') {
        e.preventDefault();
        if (inTextAnnot && els.studioTextAnnotAddBtn) invokeUiClick(els.studioTextAnnotAddBtn);
        else if (inProKey && els.studioProActivateBtn) invokeUiClick(els.studioProActivateBtn);
        else if (inStudioBar) invokeUiClick(els.studioAiCtrl.saveBtn);
        else if (inEditBar) invokeUiClick(els.editAiCtrl.saveBtn);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      closeHud(false);
    } else if (e.key === 'Enter' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c')) {
      e.preventDefault();
      if (state.stage === 'studio') invokeUiClick(els.studioCopyBtn);
      else if (state.stage === 'editing') invokeUiClick(els.editCopyBtn);
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (state.stage === 'studio') invokeUiClick(els.studioUndoBtn);
      else if (state.stage === 'editing') invokeUiClick(els.editUndoBtn);
    } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && state.stage === 'selecting' && state.snapStack.length > 1) {
      e.preventDefault();
      state.snapStackIdx = e.key === 'ArrowUp'
        ? Math.min(state.snapStack.length - 1, state.snapStackIdx + 1)
        : Math.max(0, state.snapStackIdx - 1);
      const item = state.snapStack[state.snapStackIdx];
      state.snappedEl = item.el;
      state.hoverRect = item.rect;
      renderAllUiState();
    } else if (!e.metaKey && !e.ctrlKey) {
      e.preventDefault();
    }
  }

  function onWindowKeyUpOrPress(e) {
    if (isOrphanedAfterExtensionReload()) return;
    if (state.stage === 'closed') return;
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    const path = getEventPath(e);
    const topEl = (shadow && shadow.activeElement) || path[0];
    const inInlineInput = Boolean(
      (topEl && /^(?:INPUT|TEXTAREA|SELECT)$/i.test(topEl.tagName)) ||
      (els.studioAiCtrl && els.studioAiCtrl.containsInput(topEl)) ||
      (els.editAiCtrl && els.editAiCtrl.containsInput(topEl))
    );
    if (!inInlineInput && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
    }
  }

  function attachActiveKeyListeners() {
    window.addEventListener('keydown', onWindowKeyDown, true);
    window.addEventListener('keypress', onWindowKeyUpOrPress, true);
    window.addEventListener('keyup', onWindowKeyUpOrPress, true);
  }

  function detachActiveKeyListeners() {
    window.removeEventListener('keydown', onWindowKeyDown, true);
    window.removeEventListener('keypress', onWindowKeyUpOrPress, true);
    window.removeEventListener('keyup', onWindowKeyUpOrPress, true);
  }

  let scrollRafPending = false;
  function onViewportScrollOrResize() {
    if (state.stage !== 'selecting' && state.stage !== 'editing') return;
    if (state.capturing || scrollRafPending) return;
    scrollRafPending = true;
    requestAnimationFrame(() => {
      scrollRafPending = false;
      if (state.stage === 'editing' && state.lockedRect) {
        state.lockedRect = clampSelectionRect(state.lockedRect);
      }
      if (state.stage === 'selecting' || state.stage === 'editing') scanViewportRedactions();
    });
  }

  let toastTimer = null;
  function showResultToast(previewUrl, pngBlob, wipedCount, copiedOk) {
    ensureShadowUi();
    hostEl.style.display = 'block';
    els.toast.style.display = 'block';
    const retryCopyBtnHtml = copiedOk
      ? ''
      : `<button id="retryCopyToastBtn" style="background:#059669;color:#fff;">${isZhActive() ? '📋 复制' : '📋 Copy'}</button>`;
    els.toast.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;font-size:12.5px;font-weight:700;">
        <span id="toastStatusSpan" style="color:${copiedOk ? '#34d399' : '#fbbf24'};">${copiedOk ? I18N.copiedOk : I18N.copiedFallback}</span>
        <span style="color:#38bdf8;font-size:11.5px;">${I18N.wipedFmt(wipedCount)}</span>
      </div>
      <img src="${previewUrl}" alt="Redacted Snapshot" />
      <div class="toast-actions">
        ${retryCopyBtnHtml}
        <button id="reEditToastBtn" style="background:rgba(56,189,248,0.18);color:#7dd3fc;border:1px solid rgba(56,189,248,0.35);">${I18N.reEditToast}</button>
        <button id="dlPngBtn" style="background:#6366f1;color:#fff;">${I18N.savePng}</button>
        <button id="dismissToastBtn" style="background:rgba(255,255,255,0.09);color:#cbd5e1;">${I18N.done}</button>
      </div>
      <div id="toastSponsorSlot" style="display:none;margin-top:9px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.09);font-size:11px;align-items:center;gap:6px;"></div>
    `;
    if (!state.isPro) {
      requestSponsorSlotData().then((spRes) => {
        const spBox = els.toast && els.toast.querySelector('#toastSponsorSlot');
        if (!spBox || !spRes || spRes.hidden || !spRes.slot) return;
        const zh = isZhActive();
        const sl = spRes.slot;
        spBox.innerHTML = '';
        const badge = document.createElement('span');
        badge.style.cssText = `font-size:9.5px;font-weight:700;padding:1px 5px;border-radius:4px;background:rgba(255,255,255,0.08);color:${sl.accent || '#38bdf8'};white-space:nowrap;`;
        badge.textContent = I18N.sponsorBadge;
        const btn = document.createElement('button');
        btn.style.cssText = 'background:transparent;border:0;color:#cbd5e1;font-size:11px;cursor:pointer;text-align:left;padding:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;font-family:inherit;';
        btn.textContent = zh ? (sl.titleZh || sl.titleEn) : (sl.titleEn || sl.titleZh);
        bindUiClick(btn, () => {
          if (sl.url && /^https:\/\//i.test(sl.url)) {
            window.open(sl.url, '_blank', 'noopener,noreferrer');
          }
        });
        spBox.append(badge, btn);
        spBox.style.display = 'flex';
      });
    }
    const retryBtn = els.toast.querySelector('#retryCopyToastBtn');
    if (retryBtn) {
      bindUiClick(retryBtn, async () => {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
          const sp = els.toast.querySelector('#toastStatusSpan');
          if (sp) { sp.style.color = '#34d399'; sp.textContent = I18N.copiedOk; }
          retryBtn.style.display = 'none';
        } catch (_) {}
      });
    }
    bindUiClick(els.toast.querySelector('#reEditToastBtn'), () => {
      clearTimeout(toastTimer);
      els.toast.style.display = 'none';
      if (state.studioSession) openReviewStudio();
      else openHud();
    });
    bindUiClick(els.toast.querySelector('#dlPngBtn'), () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(pngBlob);
      a.download = `snapshield-${Date.now()}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    });
    bindUiClick(els.toast.querySelector('#dismissToastBtn'), () => {
      els.toast.style.display = 'none';
      if (state.stage === 'closed') hostEl.style.display = 'none';
    });

    clearTimeout(toastTimer);
    const scheduleAutoHide = () => {
      clearTimeout(toastTimer);
      if (!copiedOk) return;
      toastTimer = setTimeout(() => {
        if (state.stage === 'closed' && els.toast) {
          els.toast.style.display = 'none';
          hostEl.style.display = 'none';
        }
      }, 12000);
    };
    els.toast.onmouseenter = () => clearTimeout(toastTimer);
    els.toast.onmouseleave = scheduleAutoHide;
    scheduleAutoHide();
  }

  function showErrorToast(message) {
    ensureShadowUi();
    hostEl.style.display = 'block';
    els.toast.style.display = 'block';
    els.toast.innerHTML = `
      <div style="font-size:12.5px;font-weight:700;color:#f87171;margin-bottom:6px;">⚠️ SnapShield</div>
      <div style="font-size:12px;color:#cbd5e1;margin-bottom:10px;line-height:1.45;"></div>
      <div class="toast-actions">
        <button id="errCloseBtn" style="background:rgba(255,255,255,0.1);color:#fff;">OK</button>
      </div>
    `;
    els.toast.querySelector('div:nth-child(2)').textContent = message;
    bindUiClick(els.toast.querySelector('#errCloseBtn'), () => {
      els.toast.style.display = 'none';
      if (state.stage === 'closed') hostEl.style.display = 'none';
    });
  }

  function resetFreshCaptureSession() {
    state.studioSession = null;
    state.studioFitWidth = false;
    state.studioTool = 'blur';
    state.pendingTextPt = null;
    state.manualRects = [];
    state.annotations = [];
    state.exemptAnchorKeys.clear();
    state.historyStack = [];
    state.pendingLongAfterSelect = false;
  }

  async function openHud() {
    clearTimeout(toastTimer);
    resetFreshCaptureSession();
    await loadStorageState();
    ensureShadowUi();
    hostEl.style.display = 'block';
    els.toast.style.display = 'none';

    scanViewportRedactions();
    enterSelectingStage();

    attachActiveKeyListeners();
    window.addEventListener('scroll', onViewportScrollOrResize, true);
    window.addEventListener('resize', onViewportScrollOrResize, true);
  }

  function closeHud(keepHostForToast) {
    state.stage = 'closed';
    state.open = false;
    state.studioOpen = false;
    state.pendingLongAfterSelect = false;
    sDragStart = null;
    activePointerDownUiTarget = null;
    setEditingChromeDragSuppressed(false);
    detachActiveKeyListeners();
    window.removeEventListener('scroll', onViewportScrollOrResize, true);
    window.removeEventListener('resize', onViewportScrollOrResize, true);

    if (els.captureGlass) els.captureGlass.style.display = 'none';
    if (els.spotlightDim) els.spotlightDim.style.display = 'none';
    if (els.topSelectBar) els.topSelectBar.style.display = 'none';
    if (els.selectionFrame) els.selectionFrame.style.display = 'none';
    if (els.editGuideRow) els.editGuideRow.style.display = 'none';
    if (els.tokenHoverBox) els.tokenHoverBox.style.display = 'none';
    if (els.editToolbar) els.editToolbar.style.display = 'none';
    if (els.stylePopover) els.stylePopover.style.display = 'none';
    if (els.inlineKeyPopover) els.inlineKeyPopover.style.display = 'none';
    if (els.studioBackdrop) els.studioBackdrop.style.display = 'none';
    if (els.studioHoverRing) els.studioHoverRing.style.display = 'none';
    if (els.dragBlurMarquee) els.dragBlurMarquee.style.display = 'none';
    if (els.longActiveOutline) els.longActiveOutline.style.display = 'none';
    if (els.longLiveRail) els.longLiveRail.style.display = 'none';
    if (els.layerBoxes) els.layerBoxes.innerHTML = '';

    if (hostEl && !keepHostForToast) {
      if (els.toast) els.toast.style.display = 'none';
      hostEl.style.display = 'none';
    }
  }

  function destroyInstance() {
    closeHud(false);
    removeAllWinListeners();
    if (hostEl) {
      hostEl.remove();
      hostEl = null;
    }
  }
  window.__SNAPSHIELD_DESTROY__ = destroyInstance;

  addWinListener('languagechange', () => {
    const pref = (state.settings && state.settings.uiLang) || 'auto';
    if (pref !== 'auto') return;
    if (state.studioOpen) {
      renderAllUiState();
      refreshStudioSponsorBar();
      refreshStudioPreview();
    } else if (state.stage !== 'closed') {
      renderAllUiState();
    }
  }, false);

  if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || isOrphanedAfterExtensionReload()) return;
      if (changes.snapshield_license) {
        state.isPro = Boolean(changes.snapshield_license.newValue && changes.snapshield_license.newValue.active);
        if (state.isPro && els.toast) {
          const tsp = els.toast.querySelector('#toastSponsorSlot');
          if (tsp) tsp.style.display = 'none';
        }
        if (state.studioOpen) {
          refreshStudioSponsorBar();
          refreshStudioPreview();
        }
      }
      if (changes.snapshield_settings) {
        state.settings = Object.assign({}, CFG.DEFAULT_SETTINGS, changes.snapshield_settings.newValue || {});
        if (state.studioOpen) {
          syncFrozenCategoryToggles();
          renderAllUiState();
          refreshStudioPreview();
        } else if (state.stage !== 'closed') {
          renderAllUiState();
        }
      }
    });
  }

  if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg) return false;
      if (msg.type === 'SNAPSHIELD_PING') {
        sendResponse({ ok: true, version: CFG.VERSION || '2.0.0', stage: state.stage });
        return false;
      }
      if (msg.type === 'SNAPSHIELD_FORCE_DESTROY') {
        destroyInstance();
        sendResponse({ ok: true, destroyed: true });
        return false;
      }
      if (msg.type === 'SNAPSHIELD_OPEN_HUD') {
        openHud();
        sendResponse({ ok: true, open: true, version: CFG.VERSION || '2.0.0' });
        return false;
      }
      if (msg.type === 'SNAPSHIELD_TOGGLE_HUD') {
        if (state.stage !== 'closed') closeHud(false);
        else openHud();
        sendResponse({ ok: true, open: state.stage !== 'closed', version: CFG.VERSION || '2.0.0' });
        return false;
      }
      if (msg.type === 'SNAPSHIELD_SNAP_CONTEXT_TARGET') {
        (async () => {
          resetFreshCaptureSession();
          await loadStorageState();
          ensureShadowUi();
          hostEl.style.display = 'block';
          attachActiveKeyListeners();
          scanViewportRedactions();
          if (!hasRecordedRightClick) {
            enterSelectingStage();
            return;
          }
          const chain = buildSnapChainFromPoint(lastRightClickPoint.x, lastRightClickPoint.y);
          const picked = chain[0] || {
            rect: { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight },
            el: null
          };
          enterEditingStage(picked.rect, picked.el);
        })();
        sendResponse({ ok: true });
        return false;
      }
      if (msg.type === 'SNAPSHIELD_SNAP_FULL_VIEWPORT') {
        (async () => {
          resetFreshCaptureSession();
          await loadStorageState();
          ensureShadowUi();
          hostEl.style.display = 'block';
          attachActiveKeyListeners();
          scanViewportRedactions();
          enterEditingStage({ x: 0, y: 0, w: window.innerWidth, h: window.innerHeight }, null);
        })();
        sendResponse({ ok: true });
        return false;
      }
      if (msg.type === 'SNAPSHIELD_SNAP_LONG_SCROLL') {
        (async () => {
          resetFreshCaptureSession();
          await loadStorageState();
          ensureShadowUi();
          hostEl.style.display = 'block';
          attachActiveKeyListeners();
          executeScrollingLongCapture(null);
        })();
        sendResponse({ ok: true });
        return false;
      }
      return false;
    });
  }

  window.__SNAPSHIELD_INSTANCE__ = {
    openHud,
    closeHud,
    scanViewportRedactions,
    executeCaptureAndCopy,
    executeScrollingLongCapture,
    enterEditingStage,
    getState: () => state
  };
})();
