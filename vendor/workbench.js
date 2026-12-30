/**
 * SnapShield Local Paste / Upload Image Redaction, Vector Annotation & Studio Framing Workbench (workbench.js)
 * - 100% client-side HTML5 Canvas; 0 bytes uploaded; solves restricted tabs (chrome://, CWS) & desktop/PDF/IDE images.
 */
(function () {
  'use strict';

  const CFG = window.SNAPSHIELD_CONFIG || {};
  const hasExt = Boolean(typeof chrome !== 'undefined' && chrome.runtime?.id);

  const state = {
    uiLang: 'auto',
    zh: typeof CFG.resolveIsZh === 'function' ? CFG.resolveIsZh('auto') : false,
    isPro: false,
    themeId: 'sonoma-aurora',
    lastFramedThemeId: 'sonoma-aurora',
    showMacHeader: true,
    customBrand: '',
    tool: 'blur', // 'blur' | 'rect' | 'arrow' | 'step' | 'highlight' | 'text'
    color: '#ef4444',
    srcCanvas: null,
    finalCanvas: null,
    pngBlob: null,
    blurs: [],       // { id, x, y, w, h } in source image pixel coords
    annotations: [], // { id, kind, x1, y1, x2, y2, color, text } in source image pixel coords
    history: [],     // { kind: 'blur'|'remove_blur'|'annot', ... }
    pendingTextPt: null
  };
  let nextId = 1;

  const I18N = {
    zh: {
      title: 'SnapShield 本地图片脱敏与标注工作台',
      zeroUpload: '🛡️ 100% 本机内存处理 · 0 上传',
      restrictedTip: '💡 当前标签页属于浏览器系统受限页（如 chrome:// 或应用商店），已自动为你打开本地图片精修台：直接按 Cmd+V / Ctrl+V 粘贴任意截图即可脱敏标注！',
      upload: '📂 导入图片',
      sample: '🧪 示例图',
      settings: '⚙️ 设置',
      tBlur: '🛡️ 打码',
      tRect: '⬜ 框注',
      tArrow: '↗ 箭头',
      tStep: '① 序号',
      tMark: '🖍️ 荧光',
      tText: 'T 文字',
      undo: '↩ 撤销',
      frameOn: '🌈 美化壳 ✓',
      frameRaw: '📄 纯原图',
      macBar: '🍎 顶栏',
      save: '⬇ 下载 PNG',
      copy: '📋 复制图片',
      copied: '✓ 已复制到剪贴板！',
      emptyTitle: '直接按 Cmd+V / Ctrl+V 粘贴截图，或拖拽 PNG / JPG 图片到此',
      emptySub: '专为桌面软件截图、IDE 终端、PDF、Canvas 图表及受限页面打造：自动扫二维码 + 0-bit 防还原打码 + 红框/箭头/①②③序号标注 + macOS 渐变美化壳。',
      emptyUpload: '📂 选择本地图片',
      emptySample: '🧪 一键加载示例后台截图',
      textAnnotPh: '输入批注文字回车...',
      textAnnotAdd: '添加',
      proKeyPh: '输入 Pro 激活码 (如 SSPRO-...) 永久去广告与角标',
      proActBtn: '激活 Pro',
      sponsorTag: '赞助推荐',
      removeAds: '✨ 去广告/去角标'
    },
    en: {
      title: 'SnapShield Local Image Redact & Annotate Studio',
      zeroUpload: '🛡️ 100% On-Device Memory · 0 Uploads',
      restrictedTip: '💡 Browser system pages block extensions by design — paste (Cmd+V / Ctrl+V) or drop any screenshot here to redact, annotate & frame locally!',
      upload: '📂 Open Image',
      sample: '🧪 Load Sample',
      settings: '⚙️ Settings',
      tBlur: '🛡️ Blur',
      tRect: '⬜ Box',
      tArrow: '↗ Arrow',
      tStep: '① Step',
      tMark: '🖍️ Marker',
      tText: 'T Text',
      undo: '↩ Undo',
      frameOn: '🌈 Frame ✓',
      frameRaw: '📄 Raw',
      macBar: '🍎 Bar',
      save: '⬇ Save PNG',
      copy: '📋 Copy PNG',
      copied: '✓ Copied to Clipboard!',
      emptyTitle: 'Press Cmd+V / Ctrl+V to Paste Screenshot, or Drag & Drop Image Here',
      emptySub: 'Built for desktop apps, IDE terminals, PDFs, Canvas charts & restricted tabs: auto QR wipe + 0-bit Anti-Depix redaction + vector callouts & macOS framing.',
      emptyUpload: '📂 Choose Local Image',
      emptySample: '🧪 Try Built-in Sample Dashboard',
      textAnnotPh: 'Type callout & press Enter...',
      textAnnotAdd: 'Add',
      proKeyPh: 'Enter Pro Key (e.g. SSPRO-...) for lifetime Ad-Free & Zero-Badge',
      proActBtn: 'Activate Pro',
      sponsorTag: 'Sponsored',
      removeAds: '✨ Remove Ads'
    }
  };

  const wbCanvas = document.getElementById('wbCanvas');
  const canvasWrap = document.getElementById('canvasWrap');
  const emptyBox = document.getElementById('emptyBox');
  const wbDragBox = document.getElementById('wbDragBox');
  const fileInput = document.getElementById('fileInput');
  const textBar = document.getElementById('textBar');
  const textAnnotIn = document.getElementById('textAnnotIn');

  function computeWbIsZh(pref) {
    if (typeof CFG.resolveIsZh === 'function') return CFG.resolveIsZh(pref);
    if (pref === 'zh') return true;
    if (pref === 'en') return false;
    const navPrimary = String((navigator.languages && navigator.languages[0]) || navigator.language || '').trim();
    return /^zh(?:[-_]|$)/i.test(navPrimary);
  }

  function dict() { return state.zh ? I18N.zh : I18N.en; }

  function applyI18n() {
    const d = dict();
    document.documentElement.lang = state.zh ? 'zh-CN' : 'en';
    document.title = d.title;
    const wbLangSelect = document.getElementById('wbLangSelect');
    if (wbLangSelect) {
      wbLangSelect.value = state.uiLang || 'auto';
      const autoOpt = wbLangSelect.querySelector('option[value="auto"]');
      if (autoOpt) autoOpt.textContent = state.zh ? '🌐 跟随浏览器 (自动)' : '🌐 Auto (Browser)';
    }
    document.getElementById('wbTitle').textContent = d.title;
    document.getElementById('wbBadge').textContent = d.zeroUpload;
    document.getElementById('uploadBtn').textContent = d.upload;
    document.getElementById('sampleBtn').textContent = d.sample;
    document.getElementById('optionsLinkBtn').textContent = d.settings;
    document.getElementById('tBlur').textContent = d.tBlur;
    document.getElementById('tRect').textContent = d.tRect;
    document.getElementById('tArrow').textContent = d.tArrow;
    document.getElementById('tStep').textContent = d.tStep;
    document.getElementById('tMark').textContent = d.tMark;
    document.getElementById('tText').textContent = d.tText;
    document.getElementById('undoBtn').textContent = d.undo;
    const isRaw = state.themeId === 'clean-raw';
    const rawBtn = document.getElementById('rawBtn');
    rawBtn.textContent = isRaw ? d.frameRaw : d.frameOn;
    rawBtn.classList.toggle('active', !isRaw);
    const macBtn = document.getElementById('macBtn');
    macBtn.textContent = d.macBar;
    macBtn.classList.toggle('active', !isRaw && state.showMacHeader);
    document.getElementById('saveBtn').textContent = d.save;
    document.getElementById('copyBtn').textContent = d.copy;
    document.getElementById('emptyTitle').textContent = d.emptyTitle;
    document.getElementById('emptySub').textContent = d.emptySub;
    document.getElementById('emptyUploadBtn').textContent = d.emptyUpload;
    document.getElementById('emptySampleBtn').textContent = d.emptySample;
    textAnnotIn.placeholder = d.textAnnotPh;
    document.getElementById('textAddBtn').textContent = d.textAdd || d.textAnnotAdd;
    document.getElementById('proKeyIn').placeholder = d.proKeyPh;
    document.getElementById('proActBtn').textContent = d.proActBtn;

    const params = new URLSearchParams(location.search);
    const rb = document.getElementById('restrictedBanner');
    if (params.get('from') === 'restricted_tab' || params.get('from') === 'uninjectable_tab') {
      rb.style.display = 'block';
      rb.textContent = d.restrictedTip;
    }
  }

  function renderThemeSwatches() {
    const box = document.getElementById('themeSwatches');
    box.innerHTML = '';
    (CFG.THEMES || []).filter((t) => Boolean(t.stops)).forEach((th) => {
      const b = document.createElement('button');
      b.className = 'swatch' + (state.themeId === th.id ? ' active' : '');
      b.title = th.name;
      b.style.background = `linear-gradient(135deg, ${th.stops.join(',')})`;
      b.addEventListener('click', () => {
        state.themeId = th.id;
        state.lastFramedThemeId = th.id;
        renderThemeSwatches();
        applyI18n();
        renderComposite();
      });
      box.appendChild(b);
    });
  }

  function samplePerimeterBg(ctx, w, h, rx, ry, rw, rh) {
    const rs = [], gs = [], bs = [];
    const pushPx = (px, py) => {
      const cx = Math.max(0, Math.min(w - 1, Math.round(px)));
      const cy = Math.max(0, Math.min(h - 1, Math.round(py)));
      const d = ctx.getImageData(cx, cy, 1, 1).data;
      rs.push(d[0]); gs.push(d[1]); bs.push(d[2]);
    };
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      pushPx(rx + rw * t, ry - 3);
      pushPx(rx + rw * t, ry + rh + 3);
    }
    rs.sort((a, b) => a - b); gs.sort((a, b) => a - b); bs.sort((a, b) => a - b);
    const m = Math.floor(rs.length / 2);
    return { r: rs[m] ?? 248, g: gs[m] ?? 250, b: bs[m] ?? 252 };
  }

  function applyZeroBitBlurs(card) {
    const ctx = card.getContext('2d', { willReadFrequently: true });
    for (let i = 0; i < state.blurs.length; i++) {
      const b = state.blurs[i];
      const bg = samplePerimeterBg(ctx, card.width, card.height, b.x, b.y, b.w, b.h);
      const lum = 0.299 * bg.r + 0.587 * bg.g + 0.114 * bg.b;
      ctx.save();
      // 1. Full sharp rectangle overwrite first -> guarantees 0-bit plaintext pixel residue even in all 4 corners!
      ctx.fillStyle = `rgb(${bg.r},${bg.g},${bg.b})`;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      // 2. Clip rounded pill boundary so frosted tint & inner dummy bar NEVER overflow narrow boxes!
      const rad = Math.min(6, b.w * 0.3, b.h * 0.3);
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, rad);
      ctx.clip();
      ctx.fillStyle = lum > 145 ? 'rgba(100,116,139,0.22)' : 'rgba(148,163,184,0.24)';
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = lum > 145 ? 'rgba(71,85,105,0.28)' : 'rgba(226,232,240,0.28)';
      const barH = Math.max(4, Math.min(10, b.h * 0.34));
      const padX = Math.min(6, b.w * 0.25);
      const barW = Math.max(2, b.w - padX * 2);
      ctx.beginPath();
      ctx.roundRect(b.x + padX, b.y + (b.h - barH) * 0.5, barW, barH, barH * 0.5);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawAnnotations(card) {
    const ctx = card.getContext('2d');
    const s = Math.max(1, Math.min(2.2, card.width / 820));
    let stepNum = 0;
    for (let i = 0; i < state.annotations.length; i++) {
      const a = state.annotations[i];
      const c = a.color || '#ef4444';
      ctx.save();
      if (a.kind === 'highlight') {
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.roundRect(Math.min(a.x1, a.x2), Math.min(a.y1, a.y2), Math.max(14, Math.abs(a.x2 - a.x1)), Math.max(12, Math.abs(a.y2 - a.y1)), 5 * s);
        ctx.fill();
      } else if (a.kind === 'rect') {
        ctx.shadowColor = 'rgba(2,6,23,0.36)'; ctx.shadowBlur = 8 * s;
        ctx.strokeStyle = c; ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.roundRect(Math.min(a.x1, a.x2), Math.min(a.y1, a.y2), Math.max(10, Math.abs(a.x2 - a.x1)), Math.max(10, Math.abs(a.y2 - a.y1)), 7 * s);
        ctx.stroke();
      } else if (a.kind === 'arrow') {
        const dx = a.x2 - a.x1, dy = a.y2 - a.y1, len = Math.hypot(dx, dy);
        if (len >= 6) {
          const ang = Math.atan2(dy, dx), hl = Math.min(len * 0.52, 20 * s), ha = Math.PI / 6.4;
          ctx.shadowColor = 'rgba(2,6,23,0.42)'; ctx.shadowBlur = 7 * s;
          ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineCap = 'round'; ctx.lineWidth = 3.5 * s;
          ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(a.x2 - hl * 0.72 * Math.cos(ang), a.y2 - hl * 0.72 * Math.sin(ang)); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(a.x2, a.y2);
          ctx.lineTo(a.x2 - hl * Math.cos(ang - ha), a.y2 - hl * Math.sin(ang - ha));
          ctx.lineTo(a.x2 - hl * Math.cos(ang + ha), a.y2 - hl * Math.sin(ang + ha));
          ctx.closePath(); ctx.fill();
        }
      } else if (a.kind === 'step') {
        stepNum++;
        const rad = 14 * s;
        ctx.shadowColor = 'rgba(2,6,23,0.45)'; ctx.shadowBlur = 8 * s;
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(a.x1, a.y1, rad, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0; ctx.lineWidth = 2 * s; ctx.strokeStyle = '#fff'; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(14 * s)}px sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(stepNum), a.x1, a.y1 + 0.5);
      } else if (a.kind === 'text' && a.text) {
        const fp = Math.round(14 * s);
        ctx.font = `700 ${fp}px sans-serif`;
        const tw = ctx.measureText(a.text).width, bw = tw + 18 * s, bh = fp + 12 * s;
        const bx = Math.max(4, Math.min(card.width - bw - 4, a.x1));
        const by = Math.max(4, Math.min(card.height - bh - 4, a.y1 - bh * 0.5));
        ctx.fillStyle = 'rgba(15,23,42,0.93)'; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 7 * s); ctx.fill();
        ctx.lineWidth = 2 * s; ctx.strokeStyle = c; ctx.stroke();
        ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(a.text, bx + 9 * s, by + bh * 0.5 + 0.5);
      }
      ctx.restore();
    }
  }

  function renderComposite() {
    if (!state.srcCanvas) return;
    const work = document.createElement('canvas');
    work.width = state.srcCanvas.width;
    work.height = state.srcCanvas.height;
    work.getContext('2d').drawImage(state.srcCanvas, 0, 0);
    applyZeroBitBlurs(work);
    drawAnnotations(work);

    const th = (CFG.THEMES || []).find((t) => t.id === state.themeId) || (CFG.THEMES && CFG.THEMES[0]);
    if (!th || !th.stops) {
      work._offX = 0; work._offY = 0;
      state.finalCanvas = work;
    } else {
      const s = Math.max(1, Math.min(2, work.width / 800));
      const pad = Math.round(44 * s);
      const hdrH = state.showMacHeader ? Math.round(34 * s) : 0;
      const out = document.createElement('canvas');
      out.width = work.width + pad * 2;
      out.height = work.height + pad * 2 + hdrH;
      const octx = out.getContext('2d');
      const g = octx.createLinearGradient(0, 0, out.width, out.height);
      th.stops.forEach((st, idx) => g.addColorStop(idx / Math.max(1, th.stops.length - 1), st));
      octx.fillStyle = g;
      octx.fillRect(0, 0, out.width, out.height);

      const rad = Math.round(12 * s);
      octx.save();
      octx.shadowColor = 'rgba(2, 6, 23, 0.42)';
      octx.shadowBlur = Math.round(32 * s);
      octx.shadowOffsetY = Math.round(14 * s);
      octx.fillStyle = th.darkFrame ? '#0f172a' : '#ffffff';
      octx.beginPath();
      octx.roundRect(pad, pad, work.width, work.height + hdrH, rad);
      octx.fill();
      octx.restore();

      octx.save();
      octx.beginPath();
      octx.roundRect(pad, pad, work.width, work.height + hdrH, rad);
      octx.clip();
      if (hdrH > 0) {
        octx.fillStyle = th.darkFrame ? '#1e293b' : '#f1f5f9';
        octx.fillRect(pad, pad, work.width, hdrH);
        const cols = ['#ff5f56', '#ffbd2e', '#27c93f'];
        cols.forEach((c, ci) => {
          octx.fillStyle = c;
          octx.beginPath();
          octx.arc(pad + Math.round((18 + ci * 18) * s), pad + hdrH * 0.5, Math.round(5.5 * s), 0, Math.PI * 2);
          octx.fill();
        });
      }
      octx.drawImage(work, pad, pad + hdrH);
      octx.restore();

      const rawWm = state.isPro ? (state.customBrand || '') : (CFG.FREE_WATERMARK_TEXT || 'Redacted locally by SnapShield');
      const displayWm = rawWm ? (state.isPro ? rawWm : '🛡️ ' + rawWm.replace(/^🛡️\s*/, '')) : '';
      if (displayWm) {
        const fs = Math.round(11.5 * s);
        octx.font = `600 ${fs}px -apple-system, BlinkMacSystemFont, sans-serif`;
        const tw = octx.measureText(displayWm).width;
        const pw = tw + 20 * s, ph = fs + 10 * s;
        const px = out.width - pw - Math.round(14 * s), py = out.height - ph - Math.round(10 * s);
        octx.fillStyle = 'rgba(15, 23, 42, 0.74)';
        octx.beginPath(); octx.roundRect(px, py, pw, ph, 999); octx.fill();
        octx.fillStyle = '#e2e8f0'; octx.textBaseline = 'middle';
        octx.fillText(displayWm, px + 10 * s, py + ph * 0.5 + 0.5);
      }

      out._offX = pad;
      out._offY = pad + hdrH;
      state.finalCanvas = out;
    }

    wbCanvas.width = state.finalCanvas.width;
    wbCanvas.height = state.finalCanvas.height;
    wbCanvas.getContext('2d').drawImage(state.finalCanvas, 0, 0);
    state.finalCanvas.toBlob((b) => { state.pngBlob = b; }, 'image/png');
  }

  async function loadBitmapIntoStudio(imgSource) {
    const c = document.createElement('canvas');
    c.width = imgSource.naturalWidth || imgSource.width;
    c.height = imgSource.naturalHeight || imgSource.height;
    c.getContext('2d').drawImage(imgSource, 0, 0);
    state.srcCanvas = c;
    state.blurs = [];
    state.annotations = [];
    state.history = [];

    // Auto-detect QR codes on imported bitmap via native BarcodeDetector!
    if (typeof self.BarcodeDetector === 'function') {
      try {
        const det = new self.BarcodeDetector();
        const codes = await det.detect(c);
        for (let i = 0; i < codes.length; i++) {
          const bb = codes[i].boundingBox;
          if (bb && bb.width >= 10 && bb.height >= 10) {
            state.blurs.push({ id: nextId++, x: bb.x, y: bb.y, w: bb.width, h: bb.height });
          }
        }
      } catch (_) {}
    }

    emptyBox.style.display = 'none';
    canvasWrap.style.display = 'inline-block';
    renderComposite();
  }

  function handleImageFile(file) {
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      loadBitmapIntoStudio(img);
    };
    img.src = url;
  }

  function generateSampleImage() {
    const c = document.createElement('canvas');
    c.width = 960; c.height = 500;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 960, 500);
    ctx.fillStyle = '#0f172a'; ctx.font = '800 22px sans-serif';
    ctx.fillText('Production Incident & Customer Payout Triage (Local Paste Demo)', 36, 52);
    ctx.fillStyle = '#64748b'; ctx.font = '14px sans-serif';
    ctx.fillText('Drag over sensitive keys to wipe (0-bit Anti-Depix), then switch to Box / Arrow / ① Step to annotate!', 36, 82);

    const rows = [
      ['Order #450026109283', 'vip.buyer@enterprise.io', '+1 (415) 890-2314', '$18,450.00'],
      ['Stripe API Secret', 'sk_test_51NzQ8KLm9xR4pW2vT7nB5cZ1yH6jD3sA', 'Node: 47.104.182.39', 'HTTP 502 Error'],
      ['Internal Pipeline', 'harbor.corp.internal/agent:v3.0', 'Owner: alex.rivera', 'Latency: 1,840ms']
    ];
    rows.forEach((r, idx) => {
      const y = 125 + idx * 105;
      ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(36, y, 888, 84, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a'; ctx.font = '700 15px monospace';
      ctx.fillText(r[0], 56, y + 34);
      ctx.fillStyle = '#e11d48'; ctx.fillText(r[1], 270, y + 34);
      ctx.fillStyle = '#334155'; ctx.font = '14px sans-serif';
      ctx.fillText(r[2], 56, y + 62);
      ctx.fillStyle = '#0284c7'; ctx.font = '700 15px sans-serif';
      ctx.fillText(r[3], 740, y + 48);
    });

    loadBitmapIntoStudio(c);
    // Pre-wipe the sample email & secret key so first-time user sees both redaction & annotation immediately!
    state.blurs.push({ id: nextId++, x: 264, y: 140, w: 220, h: 26 });
    state.blurs.push({ id: nextId++, x: 264, y: 245, w: 395, h: 26 });
    const a1 = nextId++, a2 = nextId++;
    state.annotations.push({ id: a1, kind: 'rect', x1: 725, y1: 245, x2: 895, y2: 295, color: '#ef4444' });
    state.annotations.push({ id: a2, kind: 'step', x1: 710, y1: 270, color: '#ef4444' });
    state.history.push({ kind: 'annot', id: a1 }, { kind: 'annot', id: a2 });
    renderComposite();
  }

  function clientToSrcPx(clientX, clientY) {
    if (!state.finalCanvas || !state.srcCanvas) return null;
    const r = wbCanvas.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return null;
    const fx = ((clientX - r.left) / r.width) * state.finalCanvas.width;
    const fy = ((clientY - r.top) / r.height) * state.finalCanvas.height;
    const sx = fx - (state.finalCanvas._offX || 0);
    const sy = fy - (state.finalCanvas._offY || 0);
    return {
      x: Math.max(0, Math.min(state.srcCanvas.width, sx)),
      y: Math.max(0, Math.min(state.srcCanvas.height, sy)),
      inside: sx >= 0 && sy >= 0 && sx <= state.srcCanvas.width && sy <= state.srcCanvas.height
    };
  }

  let dragStart = null;
  wbCanvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || !state.srcCanvas) return;
    dragStart = { cx: e.clientX, cy: e.clientY };
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragStart) return;
    if (typeof e.buttons === 'number' && (e.buttons & 1) === 0) {
      dragStart = null; wbDragBox.style.display = 'none'; return;
    }
    const dx = Math.abs(e.clientX - dragStart.cx), dy = Math.abs(e.clientY - dragStart.cy);
    if ((dx >= 6 || dy >= 5) && state.tool !== 'step' && state.tool !== 'text') {
      wbDragBox.style.display = 'block';
      wbDragBox.style.borderColor = state.tool === 'blur' ? '#fbbf24' : state.color;
      wbDragBox.style.left = `${Math.min(dragStart.cx, e.clientX)}px`;
      wbDragBox.style.top = `${Math.min(dragStart.cy, e.clientY)}px`;
      wbDragBox.style.width = `${dx}px`;
      wbDragBox.style.height = `${dy}px`;
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (!dragStart) return;
    const st = dragStart;
    dragStart = null;
    wbDragBox.style.display = 'none';
    const p1 = clientToSrcPx(st.cx, st.cy);
    const p2 = clientToSrcPx(e.clientX, e.clientY);
    if (!p1 || !p2) return;
    const dragged = Math.abs(e.clientX - st.cx) >= 6 || Math.abs(e.clientY - st.cy) >= 5;

    if (state.tool === 'step' && p2.inside) {
      const s = Math.max(1, Math.min(2.2, state.srcCanvas.width / 820));
      const hitRadius = 16 * s;
      for (let i = state.annotations.length - 1; i >= 0; i--) {
        const a = state.annotations[i];
        if (a.kind === 'step' && Math.hypot(p2.x - a.x1, p2.y - a.y1) <= hitRadius) {
          const removed = state.annotations.splice(i, 1)[0];
          state.history.push({ kind: 'remove_annot', item: removed, index: i });
          renderComposite();
          return;
        }
      }
      const id = nextId++;
      state.annotations.push({ id, kind: 'step', x1: p2.x, y1: p2.y, color: state.color });
      state.history.push({ kind: 'annot', id });
      renderComposite();
    } else if (state.tool === 'text' && p2.inside) {
      state.pendingTextPt = { x: p2.x, y: p2.y };
      textBar.style.display = 'inline-flex';
      textAnnotIn.value = '';
      textAnnotIn.focus();
    } else if ((state.tool === 'rect' || state.tool === 'arrow' || state.tool === 'highlight') && dragged) {
      const id = nextId++;
      state.annotations.push({ id, kind: state.tool, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, color: state.color });
      state.history.push({ kind: 'annot', id });
      renderComposite();
    } else if (state.tool === 'blur') {
      if (dragged) {
        const id = nextId++;
        const b = { id, x: Math.min(p1.x, p2.x), y: Math.min(p1.y, p2.y), w: Math.max(10, Math.abs(p2.x - p1.x)), h: Math.max(10, Math.abs(p2.y - p1.y)) };
        state.blurs.push(b);
        state.history.push({ kind: 'blur', id });
        renderComposite();
      } else if (p2.inside) {
        for (let i = state.blurs.length - 1; i >= 0; i--) {
          const b = state.blurs[i];
          if (p2.x >= b.x && p2.x <= b.x + b.w && p2.y >= b.y && p2.y <= b.y + b.h) {
            const removed = state.blurs.splice(i, 1)[0];
            state.history.push({ kind: 'remove_blur', item: removed });
            renderComposite();
            return;
          }
        }
      }
    }
  });

  function performUndo() {
    const act = state.history.pop();
    if (!act) return;
    if (act.kind === 'annot') {
      const idx = state.annotations.findIndex((a) => a.id === act.id);
      if (idx >= 0) state.annotations.splice(idx, 1);
    } else if (act.kind === 'remove_annot' && act.item) {
      const ins = Math.min(state.annotations.length, Math.max(0, Number(act.index) || 0));
      state.annotations.splice(ins, 0, act.item);
    } else if (act.kind === 'blur') {
      const idx = state.blurs.findIndex((b) => b.id === act.id);
      if (idx >= 0) state.blurs.splice(idx, 1);
    } else if (act.kind === 'remove_blur' && act.item) {
      state.blurs.push(act.item);
    }
    renderComposite();
  }

  document.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tool = btn.getAttribute('data-tool');
      document.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('active', b === btn));
      if (state.tool !== 'text') textBar.style.display = 'none';
    });
  });
  document.querySelectorAll('[data-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.color = btn.getAttribute('data-color');
      document.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });
  const commitText = () => {
    const t = textAnnotIn.value.trim();
    if (t && state.pendingTextPt) {
      const id = nextId++;
      state.annotations.push({ id, kind: 'text', x1: state.pendingTextPt.x, y1: state.pendingTextPt.y, text: t, color: state.color });
      state.history.push({ kind: 'annot', id });
      textAnnotIn.value = '';
      textBar.style.display = 'none';
      state.pendingTextPt = null;
      renderComposite();
    }
  };
  document.getElementById('textAddBtn').addEventListener('click', commitText);
  textAnnotIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') commitText();
    else if (e.key === 'Escape') {
      state.pendingTextPt = null;
      textBar.style.display = 'none';
    }
  });

  document.getElementById('undoBtn').addEventListener('click', performUndo);
  document.getElementById('rawBtn').addEventListener('click', () => {
    state.themeId = state.themeId === 'clean-raw' ? (state.lastFramedThemeId || 'sonoma-aurora') : 'clean-raw';
    renderThemeSwatches(); applyI18n(); renderComposite();
  });
  document.getElementById('macBtn').addEventListener('click', () => {
    state.showMacHeader = !state.showMacHeader;
    applyI18n(); renderComposite();
  });
  document.getElementById('uploadBtn').addEventListener('click', () => fileInput.click());
  document.getElementById('emptyUploadBtn').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => { if (fileInput.files[0]) handleImageFile(fileInput.files[0]); });
  document.getElementById('sampleBtn').addEventListener('click', generateSampleImage);
  document.getElementById('emptySampleBtn').addEventListener('click', generateSampleImage);
  const wbLangSelect = document.getElementById('wbLangSelect');
  if (wbLangSelect) {
    wbLangSelect.addEventListener('change', async () => {
      state.uiLang = wbLangSelect.value || 'auto';
      state.zh = computeWbIsZh(state.uiLang);
      applyI18n();
      refreshSponsorBar();
      if (hasExt && chrome.storage?.local) {
        try {
          const st = await chrome.storage.local.get(['snapshield_settings']);
          const nextSettings = Object.assign({}, CFG.DEFAULT_SETTINGS || {}, st?.snapshield_settings || {}, { uiLang: state.uiLang });
          await chrome.storage.local.set({ snapshield_settings: nextSettings });
        } catch (_) {}
      } else {
        try { localStorage.setItem('snapshield_ui_lang', state.uiLang); } catch (_) {}
      }
    });
  }
  document.getElementById('optionsLinkBtn').addEventListener('click', () => {
    if (hasExt && chrome.runtime?.openOptionsPage) chrome.runtime.openOptionsPage();
  });

  document.getElementById('saveBtn').addEventListener('click', () => {
    if (!state.pngBlob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(state.pngBlob);
    a.download = `snapshield-studio-${Date.now()}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  });
  document.getElementById('copyBtn').addEventListener('click', async () => {
    if (!state.pngBlob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': state.pngBlob })]);
      const btn = document.getElementById('copyBtn');
      btn.classList.add('copied');
      btn.textContent = dict().copied;
      setTimeout(() => { btn.classList.remove('copied'); btn.textContent = dict().copy; }, 2000);
    } catch (_) {}
  });

  // Global Paste & Drag-Drop
  window.addEventListener('paste', (e) => {
    const items = e.clipboardData?.items || [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        handleImageFile(items[i].getAsFile());
        break;
      }
    }
  });
  window.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault(); performUndo();
    }
  });
  const dropStage = document.getElementById('dropStage');
  dropStage.addEventListener('dragover', (e) => { e.preventDefault(); emptyBox.classList.add('dragover'); });
  dropStage.addEventListener('dragleave', () => emptyBox.classList.remove('dragover'));
  dropStage.addEventListener('drop', (e) => {
    e.preventDefault(); emptyBox.classList.remove('dragover');
    if (e.dataTransfer?.files?.[0]) handleImageFile(e.dataTransfer.files[0]);
  });

  async function refreshSponsorBar() {
    const bar = document.getElementById('sponsorBar');
    if (state.isPro) {
      bar.style.display = 'none';
      document.getElementById('proInlineBar').style.display = 'none';
      return;
    }
    let res = null;
    if (hasExt) {
      res = await new Promise((r) => chrome.runtime.sendMessage({ type: 'SNAPSHIELD_GET_SPONSOR' }, (x) => r(x)));
    } else if (Array.isArray(CFG.SPONSOR_SLOTS) && CFG.SPONSOR_SLOTS.length > 0) {
      res = { ok: true, hidden: false, mode: CFG.MONETIZATION_MODE || 'hybrid', slot: CFG.SPONSOR_SLOTS[0] };
    }
    if (!res || res.hidden || !res.slot) { bar.style.display = 'none'; return; }
    const sl = res.slot;
    const d = dict();
    bar.innerHTML = '';
    const left = document.createElement('div');
    left.style.cssText = 'display:flex;align-items:center;gap:8px;';
    const tag = document.createElement('span');
    tag.style.cssText = `font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:4px;background:rgba(255,255,255,0.08);color:${sl.accent || '#38bdf8'};`;
    tag.textContent = d.sponsorTag;
    const a = document.createElement('a');
    a.href = /^https:\/\//i.test(sl.url || '') ? sl.url : '#';
    a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.style.cssText = 'color:#e2e8f0;text-decoration:none;font-weight:600;';
    a.textContent = `${state.zh ? (sl.titleZh || sl.titleEn) : (sl.titleEn || sl.titleZh)}  ${state.zh ? (sl.ctaZh || '↗') : (sl.ctaEn || '↗')}`;
    left.append(tag, a);
    bar.appendChild(left);

    if ((res.mode || CFG.MONETIZATION_MODE || 'hybrid') !== 'ads_only') {
      const rm = document.createElement('button');
      rm.className = 'pill-btn';
      rm.style.cssText = 'padding:4px 10px;font-size:11.5px;color:#c7d2fe;';
      rm.textContent = d.removeAds;
      rm.addEventListener('click', () => {
        const pb = document.getElementById('proInlineBar');
        pb.style.display = pb.style.display === 'flex' ? 'none' : 'flex';
      });
      bar.appendChild(rm);
    }
    bar.style.display = 'flex';
  }

  document.getElementById('proCloseBtn').addEventListener('click', () => {
    document.getElementById('proInlineBar').style.display = 'none';
  });
  function verifyOfflineProKey(rawKey) {
    const m = /^SSPRO-([0-9A-F]{4})-([0-9A-F]{4})-([0-9A-F]{4})-([0-9A-F]{4})$/i.exec(String(rawKey || '').trim());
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

  document.getElementById('proActBtn').addEventListener('click', () => {
    const key = document.getElementById('proKeyIn').value.trim();
    if (!key) return;
    const msgEl = document.getElementById('proMsg');
    if (hasExt) {
      chrome.runtime.sendMessage({ type: 'SNAPSHIELD_ACTIVATE_LICENSE', key }, (res) => {
        if (res && res.ok) {
          state.isPro = true; refreshSponsorBar(); renderComposite();
        } else {
          msgEl.textContent = (res && res.error) || (state.zh ? '激活码无效' : 'Invalid key');
        }
      });
    } else if (verifyOfflineProKey(key)) {
      state.isPro = true;
      refreshSponsorBar();
      renderComposite();
    } else {
      msgEl.style.color = '#fca5a5';
      msgEl.textContent = state.zh ? '请输入有效离线激活码 (SSPRO-...)' : 'Enter a valid SSPRO-... key';
    }
  });

  if (hasExt && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.snapshield_license) {
        state.isPro = Boolean(changes.snapshield_license.newValue && changes.snapshield_license.newValue.active);
        refreshSponsorBar();
        renderComposite();
      }
      if (changes.snapshield_settings) {
        const s = changes.snapshield_settings.newValue || {};
        state.customBrand = s.customBrandWatermark || '';
        state.uiLang = s.uiLang || 'auto';
        state.zh = computeWbIsZh(state.uiLang);
        applyI18n();
        refreshSponsorBar();
        renderComposite();
      }
    });
  }

  window.addEventListener('languagechange', () => {
    if ((state.uiLang || 'auto') === 'auto') {
      state.zh = computeWbIsZh('auto');
      applyI18n();
      refreshSponsorBar();
    }
  });

  (async function init() {
    if (hasExt && chrome.storage?.local) {
      const st = await chrome.storage.local.get(['snapshield_license', 'snapshield_settings']);
      state.isPro = Boolean(st?.snapshield_license?.active);
      const s = st?.snapshield_settings || {};
      if (s.themeId) { state.themeId = s.themeId; if (s.themeId !== 'clean-raw') state.lastFramedThemeId = s.themeId; }
      if (s.showMacHeader !== undefined) state.showMacHeader = s.showMacHeader !== false;
      state.customBrand = s.customBrandWatermark || '';
      state.uiLang = s.uiLang || 'auto';
      state.zh = computeWbIsZh(state.uiLang);
    } else {
      let savedPref = 'auto';
      try { savedPref = localStorage.getItem('snapshield_ui_lang') || 'auto'; } catch (_) {}
      state.uiLang = savedPref;
      state.zh = computeWbIsZh(state.uiLang);
    }
    renderThemeSwatches();
    applyI18n();
    refreshSponsorBar();
  })();
})();
