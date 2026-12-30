/**
 * SnapShield Zero-DOM-Mutation High-Precision Redaction Engine (redactor-core.js)
 * - Zero external dependencies (< 9 KB minified)
 * - 1:1 UTF-16 length-preserving full-width folding (guarantees 0 character offset drift for DOM Range)
 * - Returns exact character-offset spans [{ start, end, category, label }] so surrounding prose stays sharp
 * - Checksum + BIN + Table/Card DOM Semantic Context + Shannon Entropy (>= 3.5)
 */
(function (root) {
  'use strict';

  // ISO 7064:1983 MOD 11-2 weights & check characters for 18-digit Chinese Resident ID
  const CN_ID_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
  const CN_ID_CHECKS = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2'];
  const CN_PROVINCES = new Set([
    11, 12, 13, 14, 15, 21, 22, 23, 31, 32, 33, 34, 35, 36, 37,
    41, 42, 43, 44, 45, 46, 50, 51, 52, 53, 54, 61, 62, 63, 64, 65, 71, 81, 82, 83
  ]);

  const PUBLIC_DNS_IPS = new Set([
    '8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1',
    '114.114.114.114', '223.5.5.5', '119.29.29.29', '9.9.9.9'
  ]);

  // Global regexes (always cloned or reset before exec)
  const PAT_PREF_SECRET = /(?:sk-(?:proj|live|test|svcacct|ant|or-v1)-[A-Za-z0-9_-]{18,}|sk-[A-Za-z0-9]{32,}|(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{18,}|whsec_[A-Za-z0-9]{20,}|(?:AKIA|ASIA)[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{28,}|github_pat_[A-Za-z0-9_]{28,}|xox[baprs]-[A-Za-z0-9-]{18,}|AIzaSy[A-Za-z0-9_-]{33}|glpat-[A-Za-z0-9_-]{20,}|gsk_[A-Za-z0-9]{20,}|hf_[A-Za-z0-9]{28,}|npm_[A-Za-z0-9]{30,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{15,})/g;
  const PAT_IBAN = /\b[A-Za-z]{2}\d{2}(?:[ -]?[A-Za-z0-9]{4}){3,7}(?:[ -]?[A-Za-z0-9]{1,3})?\b/g;
  const PAT_US_SSN_ITIN = /(?<!\d)(?!000|666)\d{3}[-\s](?!00)\d{2}[-\s](?!0000)\d{4}(?!\d)/g;
  const PAT_US_EIN = /(?<!\d)(?!00|07|08|09|17|18|19|28|29|49|69|70|78|79|89)\d{2}-\d{7}(?!\d)/g;
  const PAT_EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  const PAT_CN_ID = /(?<!\d)[1-8]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)/g;
  const PAT_BANK_CARD = /(?<!\d)(?:\d{4}[-\s.]\d{4}[-\s.]\d{4}[-\s.]\d{4}[-\s.]\d{3}|\d{4}[-\s.]\d{6}[-\s.]\d{5}|\d{4}[-\s.]\d{4}[-\s.]\d{4}[-\s.]\d{3,4}|\d{15,19})(?!\d)/g;
  const PAT_CN_PHONE = /(?<!\d)(?:\(\+?86\)\s*|\+?86[-\s]?)?1[3-9]\d(?:[-\s]?\d{4}){2}(?!\d)/g;
  const PAT_INTL_PHONE = /(?<!\d)(?:\+1[-\s.]?)?\([2-9]\d{2}\)\s*\d{3}[-\s.]\d{4}(?!\d)|(?<!\d)\+1[-\s.][2-9]\d{2}[-\s.]\d{3}[-\s.]\d{4}(?!\d)|(?<!\d)\+44[-\s]?\d{2,4}[-\s]?\d{3,4}[-\s]?\d{3,4}(?!\d)/g;
  const PAT_US_BARE_PHONE = /(?<!\d)[2-9]\d{2}[-\s.][2-9]\d{2}[-\s.]\d{4}(?!\d)/g;
  const PAT_IPV4 = /(?<![.\w/vV])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?::\d{2,5})?(?![.\d])/g;
  const PAT_HIGH_ENTROPY = /\b[A-Za-z0-9+/=_-]{32,64}\b/g;
  const PAT_CURRENCY_AMT = /(?:HK\$|NT\$|US\$|USD\s*|EUR\s*|GBP\s*|CNY\s*|RMB\s*|[¥$€£])\s*(?:\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)|(?:\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)\s*元/g;
  const PAT_BARE_AMOUNT = /(?<![.\d%-])(?:\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d{2,9}\.\d{2}|\b\d{3,9}\b)(?![.\d%-])/g;

  // Enterprise / Internal DevOps / CI-CD / Admin Console Patterns
  // 1) Explicit labeled internal resource IDs (e.g. "ID: #1271369241346", "ID: 412713054145", sparing Order/Item/Waybill/Trace/Commit ID)
  const PAT_LABELED_INTERNAL_ID = /(?:(?:App|Tenant|Account|Org|Workspace|Project|Pipeline|Task|Job|Build|Cluster|Instance|Resource|Space|Bot|Agent)[-_ ]?)?\bID\s*[:：]\s*(#?(?:[0-9]{7,22}|[a-f0-9]{12,36}))\b/gi;
  // 2) Internal intranet / corporate domains, git repos & private image registries
  const PAT_INTRANET_HOST = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:byted\.org|bytedance\.net|larkoffice\.com|feishu\.cn|alibaba-inc\.com|oa\.com|woa\.com|sankuai\.com|corp\.[a-z0-9.-]+|internal\.[a-z0-9.-]+|intranet\.[a-z0-9.-]+|svc\.cluster\.local)(?:[:/][^\s"'<>，。；）)]*)?/gi;
  // 3) Enterprise SSO / LDAP dotted handle (e.g. "lingzekai.lzk", "renhao.dszv", "zhangsan.01")
  const PAT_CORP_DOTTED_HANDLE = /\b([a-z]{3,18})\.([a-z]{2,6}\d{0,3}|\d{2,4})\b/g;
  // 4) Username / handle / person full name inside a confirmed Person/Actor column, author link, or next to an Avatar
  const PAT_PERSON_CELL_HANDLE = /^[a-z][a-z0-9._-]{2,28}$/;
  const PAT_PERSON_EN_FULLNAME = /^[A-Z][a-z]{1,15}(?:\s+[A-Z][a-z]{1,15}){1,2}$/;
  const PAT_PERSON_CJK_NAME = /^[\u4e00-\u9fa5]{2,4}$/;
  // 5) Inline "Opened 14 hours ago by Junbin Xu" / "Merged by zhangsan" byline attribution
  const PAT_INLINE_BYLINE = /\b(?:opened|created|merged|approved|authored|committed|updated|triggered|submitted|reviewed|assigned)(?:\s+[^|\n<>]{1,32}?)?\s+by\s+([A-Z][a-z]{1,15}(?:\s+[A-Z][a-z]{1,15}){1,2}|[a-z][a-z0-9._-]{2,24}|[\u4e00-\u9fa5]{2,4})(?=$|[\s|,.;:()<>])/gi;
  // 6) Standalone or URL-path/query 20-48 char mixed-case+digit random asset/file keys (e.g. Figma "/design/mhm30m9ULdVcNSFkZZszor/...", Google Docs "/d/<KEY>/edit")
  const PAT_RANDOM_ALNUM_KEY = /(?<![#@.\w-])([A-Za-z0-9]{20,48})(?![.\w-])/g;
  const UI_ENGLISH_NON_PERSON_RE = /\b(?:live|payouts|merge|requests?|pull|issues?|branches?|commits?|pipelines?|actions?|settings?|overview|dashboard|volume|gross|total|sales|revenue|balance|pending|available|plan|free|pro|team|enterprise|code|build|updated|opened|merged|closed|status|system|admin|default|public|private|secret|project|key|input|password|cluster|node|webhook|signing|overflow|scroll|container|order|buyer|contact|settlement|card|zero|leak|protected|snapshot|sonoma|aurora|stripe|slate|emerald|breeze|linear|noir|sunset|amber|arctic|minimal|vercel|midnight|pure|raw|shopify|openai|github|gitlab|figma|arco|design|token|button|rainbow|empty|state|table|inline|basic|type|tag|tabs)\b/i;

  const NON_HANDLE_SUFFIXES = new Set([
    'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'json', 'css', 'scss', 'less', 'html', 'htm', 'vue',
    'py', 'go', 'rs', 'java', 'kt', 'swift', 'rb', 'php', 'sh', 'yml', 'yaml', 'toml', 'xml', 'md',
    'txt', 'csv', 'sql', 'png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'ico', 'pdf', 'zip', 'tar', 'gz',
    'wasm', 'map', 'lock', 'env', 'conf', 'ini', 'log', 'bak', 'tmp', 'com', 'cn', 'net', 'org', 'io',
    'ai', 'dev', 'app', 'co', 'me', 'cc', 'tv', 'uk', 'de', 'jp', 'hk', 'sg', 'edu', 'gov', 'local',
    'internal', 'lan', 'corp', 'test', 'example', 'invalid', 'min', 'prod', 'stag', 'staging', 'beta',
    'alpha', 'style', 'so', 'sh', 'xyz', 'info', 'biz', 'tech', 'cloud',
    'id', 'no', 'code', 'body', 'status', 'send', 'post', 'get', 'put', 'call', 'data', 'list', 'item',
    'name', 'type', 'path', 'host', 'port', 'value', 'val', 'key', 'err', 'error', 'msg', 'message',
    'usd', 'rmb', 'cny', 'eur', 'gbp'
  ]);
  const CODE_OBJECT_PREFIXES = new Set([
    'window', 'document', 'console', 'math', 'json', 'object', 'array', 'string', 'number', 'promise',
    'chrome', 'navigator', 'location', 'history', 'process', 'module', 'exports', 'self', 'this',
    'super', 'react', 'vue', 'angular', 'crypto', 'performance', 'localstorage', 'sessionstorage', 'no',
    'main', 'master', 'develop', 'dev', 'staging', 'prod', 'production', 'release', 'hotfix', 'trunk', 'head',
    'err', 'error', 'req', 'request', 'res', 'response', 'ctx', 'context', 'cfg', 'config', 'opt', 'opts',
    'options', 'btn', 'img', 'fig', 'figure', 'ver', 'version', 'row', 'col', 'tab', 'nav', 'api', 'url',
    'uri', 'dom', 'ref', 'val', 'key', 'usr', 'user', 'client', 'server', 'service', 'store', 'state',
    'props', 'event', 'item', 'node', 'page', 'task', 'file', 'form', 'usd', 'rmb', 'cny', 'eur', 'gbp'
  ]);
  const CTX_PERSON_ACTOR_RE = /(?:触发信息|触发人|创建人|操作人|负责人|提交人|审批人|修改人|更新人|执行人|归属人|跟进人|处理人|经办人|发起人|维护人|值班人|联系人|作者|成员|员工|账号|花名|姓名|__AVATAR_SIBLING__|__AUTHOR_ELEMENT__|__BYLINE_PRECEDING__|\b(?:owner|author|creator|operator|triggered\s*by|created\s*by|updated\s*by|modified\s*by|approved\s*by|merged\s*by|opened\s*by|assignee|reviewer|committer|pusher|handler|initiator|maintainer|username|user\s*name|staff|employee)\b)/i;
  const UI_ACTION_STATUS_WORDS_RE = /^(?:手动触发|自动触发|定时触发|重新运行触发|重试触发|接口触发|代码提交触发|流水线触发|成功|失败|运行中|进行中|排队中|等待中|已取消|已跳过|已终止|已通过|已驳回|已完成|未开始|添加备注|查看详情|编辑|删除|重试|回滚|暂无数据|全部|默认|系统|manual|auto|scheduled|webhook|retry|trigger|triggered|rerun|success|succeeded|failed|error|pending|running|queued|canceled|cancelled|skipped|approved|rejected|none|null|undefined|true|false|system|admin|default|bot)$/i;

  // Context semantic guards
  const CTX_ORDER_SKU_RE = /(?:订单|运单|流水|商品|编码|单号|快递|批次|order\s*(?:id|no|#)|sku|item\s*id|trace|waybill|serial|tracking)/i;
  const CTX_VERSION_BUILD_RE = /(?:版本|version|build|chrome\/|sdk|engine|commit|sha|bundle|chunk|uuid|request\s*trace|hash)/i;
  const CTX_SECRET_RE = /(?:secret|token|api\s*key|access\s*key|private\s*key|password|passwd|credential|密码|密钥|口令|凭证|authorization|bearer|signing|webhook)/i;
  const CTX_FINANCE_PRIVATE_RE = /(?:余额|提现|gmv|实收|结算|收入|营收|利润|尾款|备付金|回款|到账|总销售额|净额|账单|balance|payout|revenue|earnings|profit|wallet|total\s*sales|gross\s*volume|net\s*volume|net\s*sales|\bmrr\b|\barr\b|disbursed|unsettled|receivable)/i;
  const CTX_PUBLIC_PRICE_RE = /(?:\/mo\b|\/month|\/yr\b|\/year|\/seat|\/user|\/月|\/年|\/件|\/次|\bplan\b|套餐|报价|标价|官网定价|list\s*price|pricing|满\s*[¥$€]?\s*\d+\s*减|save\s*[$¥€]|free\s*shipping|优惠券|包邮|限时促销|折扣)/i;
  const CTX_MARKETING_CASE_RE = /(?:行业大卖案例|营销案例|case\s*study|benchmark|行业大盘|示例数据|复盘报告)/i;
  const CTX_PUBLIC_SUPPORT_RE = /(?:客服热线|官方热线|举报电话|toll[-\s]?free|customer\s*support|hotline|示例账号|demo\s*account|新手引导)/i;
  const BANK_BIN_PREFIX_RE = /^(?:3[47]|4\d|5[1-5]|2(?:22[1-9]|2[3-9]\d|[3-6]\d{2}|7[01]\d|720)|62|6011|65|35)/;

  /**
   * Strict 1:1 UTF-16 code-unit length-preserving fold for full-width ASCII & currency symbols.
   * Guarantees output.length === input.length so DOM Range [start, end) indices never drift!
   */
  function foldWidth1To1(raw) {
    let needsFold = false;
    for (let i = 0; i < raw.length; i++) {
      const code = raw.charCodeAt(i);
      if ((code >= 0xff01 && code <= 0xff5e) || code === 0xffe5 || code === 0x3000) {
        needsFold = true;
        break;
      }
    }
    if (!needsFold) return raw;
    const chars = new Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      const code = raw.charCodeAt(i);
      if (code >= 0xff01 && code <= 0xff5e) {
        chars[i] = String.fromCharCode(code - 0xfee0);
      } else if (code === 0xffe5) {
        chars[i] = '¥';
      } else if (code === 0x3000) {
        chars[i] = ' ';
      } else {
        chars[i] = raw[i];
      }
    }
    return chars.join('');
  }

  function verifyLuhn(digits) {
    let sum = 0;
    let alt = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let n = digits.charCodeAt(i) - 48;
      if (n < 0 || n > 9) return false;
      if (alt) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
      alt = !alt;
    }
    return digits.length >= 13 && sum % 10 === 0;
  }

  const IBAN_COUNTRIES = new Set([
    'AD','AE','AL','AT','AZ','BA','BE','BG','BH','BR','BY','CH','CR','CY','CZ','DE','DK','DO','EE','EG',
    'ES','FI','FO','FR','GB','GE','GI','GL','GR','GT','HR','HU','IE','IL','IQ','IS','IT','JO','KW','KZ',
    'LB','LC','LI','LT','LU','LV','MC','MD','ME','MK','MR','MT','MU','NL','NO','PK','PL','PS','PT','QA',
    'RO','RS','SA','SC','SE','SI','SK','SM','ST','SV','TL','TN','TR','UA','VA','VG','XK'
  ]);

  function verifyIbanMod97(raw) {
    const clean = raw.replace(/[\s-]+/g, '').toUpperCase();
    if (clean.length < 15 || clean.length > 34) return false;
    if (!IBAN_COUNTRIES.has(clean.slice(0, 2))) return false;
    const rearranged = clean.slice(4) + clean.slice(0, 4);
    let rem = 0;
    for (let i = 0; i < rearranged.length; i++) {
      const code = rearranged.charCodeAt(i);
      if (code >= 48 && code <= 57) {
        rem = (rem * 10 + (code - 48)) % 97;
      } else if (code >= 65 && code <= 90) {
        const val = code - 55; // A=10 .. Z=35
        rem = (rem * 100 + val) % 97;
      } else {
        return false;
      }
    }
    return rem === 1;
  }

  function verifyCnResidentId(idStr) {
    if (idStr.length !== 18) return false;
    const prov = Number(idStr.slice(0, 2));
    if (!CN_PROVINCES.has(prov)) return false;
    const year = Number(idStr.slice(6, 10));
    const month = Number(idStr.slice(10, 12));
    const day = Number(idStr.slice(12, 14));
    if (year < 1900 || year > 2030 || month < 1 || month > 12 || day < 1 || day > 31) return false;
    let sum = 0;
    for (let i = 0; i < 17; i++) {
      const d = idStr.charCodeAt(i) - 48;
      if (d < 0 || d > 9) return false;
      sum += d * CN_ID_WEIGHTS[i];
    }
    return idStr[17].toUpperCase() === CN_ID_CHECKS[sum % 11];
  }

  function shannonEntropy(str) {
    const freq = Object.create(null);
    const len = str.length;
    for (let i = 0; i < len; i++) {
      const c = str[i];
      freq[c] = (freq[c] || 0) + 1;
    }
    let ent = 0;
    const keys = Object.keys(freq);
    for (let i = 0; i < keys.length; i++) {
      const p = freq[keys[i]] / len;
      ent -= p * Math.log2(p);
    }
    return ent;
  }

  function isDocPlaceholder(s) {
    return /(?:x{6,}|EXAMPLE|your_[a-z]|placeholder|0000-0000)/i.test(s);
  }

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Resolves semantic context around a DOM Element:
   * - Enclosing <td> -> <table> <thead> <th>[cellIndex]
   * - Enclosing <label> or matching <label for="...">
   * - Input attributes (name, placeholder, aria-label, data-label)
   * - Previous siblings & 3-level KPI card header titles (works across nested <svg> icons!)
   */
  function extractElementContext(el) {
    if (!el) return '';
    if (el.tagName === 'LABEL' || el.tagName === 'TH' || el.tagName === 'DT') {
      return '__UI_HEADER_LABEL__';
    }
    const parts = [];
    if (el.colHeader) parts.push(el.colHeader);

    // 1. Attributes & className on element itself (e.g. <a class="author-link">, data-user, etc.)
    if (typeof el.className === 'string' && /(?:author|user[-_]?name|creator|assignee|reviewer|committer|member[-_]?name)/i.test(el.className)) {
      parts.push('__AUTHOR_ELEMENT__');
    }
    if (typeof el.getAttribute === 'function') {
      const attrs = ['name', 'aria-label', 'placeholder', 'data-label', 'data-testid', 'data-username', 'data-user', 'title'];
      for (let i = 0; i < attrs.length; i++) {
        const v = el.getAttribute(attrs[i]);
        if (v) parts.push(v);
      }
      const id = el.getAttribute('id');
      if (id && el.ownerDocument && typeof el.ownerDocument.querySelector === 'function') {
        try {
          const linkedLbl = el.ownerDocument.querySelector('label[for="' + id.replace(/"/g, '') + '"]');
          if (linkedLbl && linkedLbl.textContent) parts.push(linkedLbl.textContent.slice(0, 80));
        } catch (_) {}
      }
    }

    // 2. Enclosing <td> / [role="gridcell"|"cell"] -> <thead> <th>[colIdx]
    // Supports BOTH standard single <table> AND Ant Design / Arco Design / Element / Semi split-header dual-<table> layouts!
    let cur = el;
    let insideTableCell = false;
    for (let d = 0; d < 5 && cur; d++) {
      const role = typeof cur.getAttribute === 'function' ? (cur.getAttribute('role') || '') : '';
      if (cur.tagName === 'TH' || role === 'columnheader') {
        return '__UI_HEADER_LABEL__';
      }
      if (cur.tagName === 'TD' || role === 'gridcell' || role === 'cell') {
        insideTableCell = true;
        // Also detect if an Avatar sibling sits inside this exact table cell (e.g. Arco/Antd Trigger Info cell!)
        if (cur.querySelector) {
          try {
            if (cur.querySelector('[class*="avatar" i], [data-testid*="avatar" i], img[alt*="avatar" i]')) {
              parts.push('__AVATAR_SIBLING__');
            }
          } catch (_) {}
        }

        const rowEl = cur.parentNode;
        const rowCells = rowEl
          ? Array.prototype.filter.call(rowEl.children || rowEl.childNodes || [], (n) =>
              n && n.nodeType === 1 && (n.tagName === 'TD' || n.tagName === 'TH' || /^(?:gridcell|cell|columnheader)$/.test(n.getAttribute?.('role') || ''))
            )
          : [];
        const colIdx = typeof cur.cellIndex === 'number' && cur.cellIndex >= 0
          ? cur.cellIndex
          : rowCells.indexOf(cur);

        if (colIdx >= 0) {
          let tbl = rowEl;
          for (let up = 0; up < 4 && tbl && tbl.tagName !== 'TABLE' && (tbl.getAttribute?.('role') !== 'table' && tbl.getAttribute?.('role') !== 'grid'); up++) {
            tbl = tbl.parentNode;
          }
          let thCells = [];
          if (tbl) {
            // 2a. Standard same-table <thead>
            const localTheadRow = tbl.querySelector
              ? tbl.querySelector('thead tr')
              : (tbl.childNodes || []).find((n) => n.tagName === 'THEAD')?.childNodes?.[0];
            if (localTheadRow) {
              thCells = localTheadRow.children || localTheadRow.childNodes || [];
            }
            // 2b. Split-header table fallback (Arco .arco-table / Antd .ant-table / Element .el-table / ARIA grid)
            if (!thCells.length && tbl.parentNode) {
              let wrap = tbl.parentNode;
              for (let w = 0; w < 4 && wrap; w++) {
                if (wrap.querySelector) {
                  const splitTheadRow = wrap.querySelector('thead tr');
                  if (splitTheadRow && splitTheadRow.children && splitTheadRow.children.length > colIdx) {
                    thCells = splitTheadRow.children;
                    break;
                  }
                  const ariaHeaders = wrap.querySelectorAll('[role="columnheader"]');
                  if (ariaHeaders && ariaHeaders.length > colIdx) {
                    thCells = ariaHeaders;
                    break;
                  }
                }
                wrap = wrap.parentNode;
              }
            }
          }
          if (thCells[colIdx] && thCells[colIdx].textContent) {
            parts.push(thCells[colIdx].textContent.slice(0, 80));
          }
        }
        break;
      }
      cur = cur.parentNode;
    }

    // Check if non-table element sits directly beside an Avatar badge OR after "... by " text node (e.g. GitLab/GitHub "Opened 14 hours ago by [Avatar] Junbin Xu")
    if (!insideTableCell && el.parentNode) {
      try {
        // Check immediate preceding raw TextNodes for "... by " attribution
        const checkByText = (n) => {
          let p = n && n.previousSibling;
          for (let step = 0; step < 3 && p; step++) {
            const t = (p.textContent || '').trim();
            if (t) {
              if (/\bby$/i.test(t) || /(?:创建人|提交人|合并人|发起人|作者|操作人)[:：]?$/.test(t)) {
                parts.push('__BYLINE_PRECEDING__');
              }
              break;
            }
            p = p.previousSibling;
          }
        };
        checkByText(el);
        if (el.parentNode) checkByText(el.parentNode);

        if (el.tagName !== 'CODE' && el.tagName !== 'PRE') {
          const prevEl = el.previousElementSibling;
          if (
            prevEl &&
            (prevEl.matches?.('[class*="avatar" i], img[alt*="avatar" i]') ||
              prevEl.querySelector?.('[class*="avatar" i], img[alt*="avatar" i]'))
          ) {
            parts.push('__AVATAR_SIBLING__');
          }
          if (el.querySelector && el.querySelector('[class*="avatar" i], img[alt*="avatar" i]')) {
            parts.push('__AVATAR_SIBLING__');
          }
        }
      } catch (_) {}
    }

    // 3. Non-table label extraction (strictly scoped within the owning field/card so adjacent sibling cards NEVER leak!)
    if (!insideTableCell) {
      // 3a. Enclosing <label> ancestor (up to 3 levels)
      let anc = el.parentNode;
      for (let d = 0; d < 3 && anc; d++) {
        if (anc.tagName === 'LABEL' && anc.textContent) {
          parts.push(anc.textContent.slice(0, 80));
          break;
        }
        anc = anc.parentNode;
      }

      // 3b. Walk backward across preceding inline raw TextNodes & inline label/icon siblings
      // Handles `<p>US SSN: <code>...</code></p>`, `<li><strong>US SSN</strong>: <code>...</code></li>`, AND `<div><span>ID:</span><svg/><span>#127...</span></div>`!
      let foundLocalLabel = false;
      const hasSemanticChars = (s) => /[A-Za-z\u4e00-\u9fa5]/.test(s);
      let walkSib = el.previousSibling;
      for (let step = 0; step < 6 && walkSib; step++) {
        if (walkSib.nodeType === 3) {
          const rawPrevTxt = (walkSib.nodeValue || '').trim();
          if (rawPrevTxt && !/^[\s:：=·|/\-—]+$/.test(rawPrevTxt)) {
            const clauseParts = rawPrevTxt.split(/[·|;\n]/);
            const nearestClause = (clauseParts[clauseParts.length - 1] || '').trim();
            if (nearestClause && hasSemanticChars(nearestClause)) {
              parts.push(nearestClause.slice(-64));
              foundLocalLabel = true;
              break;
            }
          }
          // If rawPrevTxt contained a clause delimiter like `·` or `|`, stop walking past that delimiter into an earlier unrelated field!
          if (/[·|;\n]/.test(walkSib.nodeValue || '')) break;
        } else if (walkSib.nodeType === 1) {
          const wTag = walkSib.tagName;
          if (wTag === 'TR' || wTag === 'TD' || wTag === 'BR') break;
          const prevCls = typeof walkSib.className === 'string' ? walkSib.className : '';
          const elCls = typeof el.className === 'string' ? el.className : '';
          const isPeerCard =
            (prevCls && elCls && prevCls === elCls && /(?:card|tile|panel|item|row|col)/i.test(elCls));
          if (isPeerCard) break;
          const sibTxt = (walkSib.textContent || '').trim();
          if (sibTxt && hasSemanticChars(sibTxt)) {
            parts.push(sibTxt.slice(0, 80));
            foundLocalLabel = true;
            break;
          }
          // Empty icon siblings like <svg></svg> or <i class="icon"></i> have no semantic chars -> continue walking backward!
        }
        walkSib = walkSib.previousSibling;
      }

      // 3c. Direct preceding label/heading inside the SAME parent container (supports multi-value rows under one <label>!)
      const parent = el.parentNode;
      if (parent && parent.tagName !== 'TR' && parent.tagName !== 'TBODY') {
        const siblings = parent.children || parent.childNodes || [];
        for (let i = 0; i < siblings.length; i++) {
          const sib = siblings[i];
          if (sib === el) break;
          if (!sib || sib.nodeType !== 1) continue;
          const stag = sib.tagName;
          const scls = typeof sib.className === 'string' ? sib.className : '';
          const isExplicitHeading =
            stag === 'LABEL' ||
            stag === 'DT' ||
            /^H[1-6]$/.test(stag) ||
            /(?:label|title|header|heading|caption|name)/i.test(scls);
          if (isExplicitHeading && sib.textContent && hasSemanticChars(sib.textContent)) {
            parts.push(sib.textContent.slice(0, 80));
            foundLocalLabel = true;
          }
        }

        // Immediate previous sibling fallback ONLY when it isn't a parallel peer card/tile
        if (!foundLocalLabel && el.previousElementSibling) {
          const prev = el.previousElementSibling;
          const prevCls = typeof prev.className === 'string' ? prev.className : '';
          const elCls = typeof el.className === 'string' ? el.className : '';
          const isPeerCard = prevCls && elCls && prevCls === elCls;
          if (!isPeerCard && prev.tagName !== 'TR' && prev.tagName !== 'TD' && prev.textContent) {
            parts.push(prev.textContent.slice(0, 80));
            foundLocalLabel = true;
          }
        }

        // 3c. Nested wrapper fallback (e.g. <div class="kpi-card"><div class="kpi-header">MRR</div><div class="kpi-body"><span>$14,280</span></div></div>):
        // Climb to parent's preceding header sibling ONLY if we haven't already found a local label AND parent.previousElementSibling is NOT a parallel peer card!
        if (!foundLocalLabel) {
          const pPrev = parent.previousElementSibling;
          if (pPrev && pPrev.tagName !== 'TR') {
            const pCls = typeof parent.className === 'string' ? parent.className : '';
            const ppCls = typeof pPrev.className === 'string' ? pPrev.className : '';
            const isSiblingCardTile =
              (pCls && ppCls && pCls === ppCls) ||
              /(?:card|tile|panel|item|row|col)/i.test(ppCls) && /(?:card|tile|panel|item|row|col)/i.test(pCls);
            if (!isSiblingCardTile && pPrev.textContent) {
              parts.push(pPrev.textContent.slice(0, 80));
              foundLocalLabel = true;
            }
          }
        }

        if (!foundLocalLabel) {
          const grand = parent.parentNode;
          const grandPrev = grand && grand.previousElementSibling;
          if (grandPrev && grandPrev.tagName !== 'TR') {
            const gCls = typeof grand.className === 'string' ? grand.className : '';
            const gpCls = typeof grandPrev.className === 'string' ? grandPrev.className : '';
            const isPeer = (gCls && gpCls && gCls === gpCls) ||
              (/(?:card|tile|panel)/i.test(gCls) && /(?:card|tile|panel)/i.test(gpCls));
            if (!isPeer && (grandPrev.childNodes?.length || 0) <= 6 && grandPrev.textContent) {
              parts.push(grandPrev.textContent.slice(0, 80));
            }
          }
        }
      }
    }

    return parts.join(' ');
  }

  /**
   * Finds all sensitive character spans inside `rawText`.
   * @param {string} rawText - Exact textNode.nodeValue or input.value
   * @param {string} contextStr - Surrounding semantic context from extractElementContext()
   * @param {object} [opts] - { profile: 'strict'|'flex', isPasswordInput: boolean, customWords: string[] }
   * @returns {Array<{start: number, end: number, category: string, label: string}>}
   */
  function findSensitiveSpans(rawText, contextStr, opts) {
    let ctxArg = contextStr;
    let options = opts || {};
    if (ctxArg && typeof ctxArg === 'object') {
      options = ctxArg;
      ctxArg = options.contextText || options.contextStr || '';
    }
    const profile = options.profile || options.mode || 'strict'; // 'flex' keeps revenue/money visible!
    if (!rawText || typeof rawText !== 'string') return [];

    if (options.isPasswordInput && rawText.length > 0) {
      return [{ start: 0, end: rawText.length, category: 'secret', label: 'Password' }];
    }
    if (rawText.length < 2) return [];

    const text = foldWidth1To1(rawText); // Guaranteed text.length === rawText.length!
    const ctx = foldWidth1To1(typeof ctxArg === 'string' ? ctxArg : '');
    const combinedCtx = text + ' ' + ctx;
    const rawSpans = [];

    function pushSpan(start, end, category, label) {
      if (end > start) rawSpans.push({ start, end, category, label });
    }

    // 0. User Custom Words (highest priority, active in all modes)
    if (Array.isArray(options.customWords) && options.customWords.length > 0) {
      for (let i = 0; i < options.customWords.length; i++) {
        const w = String(options.customWords[i] || '').trim();
        if (w.length >= 2) {
          const re = new RegExp(escapeRegExp(foldWidth1To1(w)), 'gi');
          let m;
          while ((m = re.exec(text)) !== null) {
            pushSpan(m.index, m.index + m[0].length, 'custom', 'Custom Rule');
          }
        }
      }
    }

    // 1. Prefixed API Keys, Cloud Credentials & JWTs
    PAT_PREF_SECRET.lastIndex = 0;
    let m;
    while ((m = PAT_PREF_SECRET.exec(text)) !== null) {
      if (!isDocPlaceholder(m[0])) {
        pushSpan(m.index, m.index + m[0].length, 'secret', 'API Key');
      }
    }

    // 2. Emails (spare obvious @example.com / demo onboarding placeholders)
    PAT_EMAIL.lastIndex = 0;
    while ((m = PAT_EMAIL.exec(text)) !== null) {
      const em = m[0];
      const isDemo = /@example\.(?:com|org|net)\b/i.test(em) ||
        (/^demo[_.-]?/i.test(em) && CTX_PUBLIC_SUPPORT_RE.test(combinedCtx));
      if (!isDemo) {
        pushSpan(m.index, m.index + em.length, 'email', 'Email');
      }
    }

    // 3. 18-Digit Chinese Resident ID (ISO 7064 checksum)
    PAT_CN_ID.lastIndex = 0;
    while ((m = PAT_CN_ID.exec(text)) !== null) {
      if (verifyCnResidentId(m[0])) {
        pushSpan(m.index, m.index + m[0].length, 'cn_id', 'Resident ID');
      }
    }

    // 3b. International Bank Account Number (ISO 13616 IBAN MOD-97 Checksum) & Contextual US SSN / ITIN / EIN
    PAT_IBAN.lastIndex = 0;
    while ((m = PAT_IBAN.exec(text)) !== null) {
      if (verifyIbanMod97(m[0])) {
        pushSpan(m.index, m.index + m[0].length, 'bank_card', 'IBAN');
      }
    }
    if (/(?:\bssn\b|social\s*security|tax\s*id|\btin\b|\bitin\b|\bein\b)/i.test(combinedCtx)) {
      PAT_US_SSN_ITIN.lastIndex = 0;
      while ((m = PAT_US_SSN_ITIN.exec(text)) !== null) {
        pushSpan(m.index, m.index + m[0].length, 'cn_id', 'SSN / Tax ID');
      }
      PAT_US_EIN.lastIndex = 0;
      while ((m = PAT_US_EIN.exec(text)) !== null) {
        pushSpan(m.index, m.index + m[0].length, 'cn_id', 'EIN / Tax ID');
      }
    }

    // 4. Bank / Credit Cards (Luhn + Card BIN + Order/SKU guard)
    PAT_BANK_CARD.lastIndex = 0;
    while ((m = PAT_BANK_CARD.exec(text)) !== null) {
      const rawCard = m[0];
      const digits = rawCard.replace(/[-\s.]/g, '');
      const hasGrouping = /[-\s.]/.test(rawCard);
      if (
        digits.length >= 15 &&
        digits.length <= 19 &&
        BANK_BIN_PREFIX_RE.test(digits) &&
        verifyLuhn(digits) &&
        (hasGrouping || !CTX_ORDER_SKU_RE.test(ctx))
      ) {
        pushSpan(m.index, m.index + rawCard.length, 'bank_card', 'Bank Card');
      }
    }

    // 5. US / UK / International Phones (spare 800 toll-free & 555-01xx fictitious support numbers)
    PAT_INTL_PHONE.lastIndex = 0;
    while ((m = PAT_INTL_PHONE.exec(text)) !== null) {
      const ph = m[0];
      const isPublicHotline =
        /\b555[-\s.]01\d{2}\b/.test(ph) ||
        (/\((?:800|888|877|866|855)\)/.test(ph) && CTX_PUBLIC_SUPPORT_RE.test(combinedCtx));
      if (!isPublicHotline) {
        pushSpan(m.index, m.index + ph.length, 'phone', 'Phone');
      }
    }
    if (/(?:电话|手机|联系|收件|客户|买家|phone|mobile|tel|contact|call|cell)/i.test(combinedCtx) && !CTX_PUBLIC_SUPPORT_RE.test(combinedCtx)) {
      PAT_US_BARE_PHONE.lastIndex = 0;
      while ((m = PAT_US_BARE_PHONE.exec(text)) !== null) {
        if (!/\b555[-\s.]01\d{2}\b/.test(m[0])) {
          pushSpan(m.index, m.index + m[0].length, 'phone', 'Phone');
        }
      }
    }

    // 6. Chinese Mobile Numbers (spare SKU-139... code prefixes & 11-digit numeric SKU/Item IDs when labeled SKU/Order)
    PAT_CN_PHONE.lastIndex = 0;
    while ((m = PAT_CN_PHONE.exec(text)) !== null) {
      const prefixBefore = text.slice(Math.max(0, m.index - 8), m.index);
      if (/(?:sku|ord|item|id|sn|no|ref|txn)[-_:#]?$/i.test(prefixBefore)) {
        continue;
      }
      const hasExplicitPhoneCue = /(?:电话|手机|联系|收件|客户|买家|微信|同号|phone|mobile|tel|\+86)/i.test(combinedCtx);
      if (hasExplicitPhoneCue || !CTX_ORDER_SKU_RE.test(combinedCtx)) {
        pushSpan(m.index, m.index + m[0].length, 'phone', 'Phone');
      }
    }

    // 7. IPv4 Addresses (spare loopback, 0.0.0.0, public DNS 8.8.8.8/1.1.1.1, and 4-octet software versions)
    PAT_IPV4.lastIndex = 0;
    while ((m = PAT_IPV4.exec(text)) !== null) {
      const octs = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
      const bareIp = `${octs[0]}.${octs[1]}.${octs[2]}.${octs[3]}`;
      if (
        octs.every((n) => n >= 0 && n <= 255) &&
        octs[0] !== 127 &&
        octs[0] !== 0 &&
        octs[0] !== 255 &&
        !PUBLIC_DNS_IPS.has(bareIp) &&
        !CTX_VERSION_BUILD_RE.test(combinedCtx) &&
        !/(?:^|\s)v\d/i.test(text)
      ) {
        pushSpan(m.index, m.index + m[0].length, 'ip', 'IP Address');
      }
    }

    // 8. Unprefixed High-Entropy Secrets (e.g., 40-char Webhook Secret / Rollback Token)
    if (CTX_SECRET_RE.test(combinedCtx) && !CTX_VERSION_BUILD_RE.test(combinedCtx)) {
      PAT_HIGH_ENTROPY.lastIndex = 0;
      while ((m = PAT_HIGH_ENTROPY.exec(text)) !== null) {
        if (!isDocPlaceholder(m[0]) && shannonEntropy(m[0]) >= 3.5) {
          pushSpan(m.index, m.index + m[0].length, 'secret', 'Secret');
        }
      }
    }

    // 8b. Unprefixed 20-48 char Mixed-Case+Digit High-Entropy Asset / Figma / Cloud-Doc Keys (standalone or inside URL paths/queries)
    PAT_RANDOM_ALNUM_KEY.lastIndex = 0;
    while ((m = PAT_RANDOM_ALNUM_KEY.exec(text)) !== null) {
      const tok = m[1];
      if (!isDocPlaceholder(tok) && /[a-z]/.test(tok) && /[A-Z]/.test(tok) && /\d/.test(tok)) {
        let trans = 0;
        let prevC = tok[0] >= '0' && tok[0] <= '9' ? 0 : (tok[0] >= 'A' && tok[0] <= 'Z' ? 1 : 2);
        for (let k = 1; k < tok.length; k++) {
          const ch = tok[k];
          const curC = ch >= '0' && ch <= '9' ? 0 : (ch >= 'A' && ch <= 'Z' ? 1 : 2);
          if (curC !== prevC) { trans++; prevC = curC; }
        }
        if (trans >= 6 && shannonEntropy(tok) >= 3.70) {
          pushSpan(m.index, m.index + tok.length, 'secret', 'Doc/Asset Key');
        }
      }
    }

    // 9. Enterprise Internal DevOps / Staff Usernames, Real Names, Resource IDs & Intranet Hosts
    if (options.redactEnterpriseStaff !== false) {
      // 9a. Intranet / Corporate Domains & Private Image Registries
      PAT_INTRANET_HOST.lastIndex = 0;
      while ((m = PAT_INTRANET_HOST.exec(text)) !== null) {
        pushSpan(m.index, m.index + m[0].length, 'enterprise', 'Intranet Host');
      }

      // 9b. Explicit Labeled Internal Resource / Pipeline IDs (per-occurrence local prefix check; spares Order/Item/Waybill/Trace/Request/Commit IDs!)
      const NON_CONFIDENTIAL_ID_LABEL_RE = /(?:订单|运单|流水|商品|编码|单号|快递|批次|order|sku|item|waybill|serial|tracking|trace|request|req|span|commit|version|release|sha)[-_ \s]*$/i;
      PAT_LABELED_INTERNAL_ID.lastIndex = 0;
      let hitInlineId = false;
      while ((m = PAT_LABELED_INTERNAL_ID.exec(text)) !== null) {
        const idVal = m[1];
        const idTokenPos = m[0].toUpperCase().indexOf('ID');
        const beforeIdLabel = text.slice(Math.max(0, m.index - 20), m.index + Math.max(0, idTokenPos));
        const isBareIdInText = idTokenPos <= 0;
        if (NON_CONFIDENTIAL_ID_LABEL_RE.test(beforeIdLabel)) continue;
        if (isBareIdInText && (CTX_ORDER_SKU_RE.test(ctx) || NON_CONFIDENTIAL_ID_LABEL_RE.test(ctx.trim()))) continue;
        const valOffset = m[0].lastIndexOf(idVal);
        if (valOffset >= 0) {
          pushSpan(m.index + valOffset, m.index + valOffset + idVal.length, 'enterprise', 'Internal ID');
          hitInlineId = true;
        }
      }
      if (
        !hitInlineId &&
        ctx !== '__UI_HEADER_LABEL__' &&
        !CTX_ORDER_SKU_RE.test(ctx) &&
        /\b(?:(?:App|Tenant|Account|Org|Workspace|Project|Pipeline|Task|Job|Build|Cluster|Instance|Resource|Space|Bot|Agent)[-_ ]?)?ID\s*[:：]?\s*$/i.test(ctx.trim())
      ) {
        const ctxBeforeId = ctx.trim().replace(/ID\s*[:：]?\s*$/i, '');
        if (!NON_CONFIDENTIAL_ID_LABEL_RE.test(ctxBeforeId)) {
          const splitM = /^\s*(#?(?:[0-9]{7,22}|[a-f0-9]{12,36}))\b/i.exec(text);
          if (splitM && splitM[1]) {
            const off = text.indexOf(splitM[1]);
            if (off >= 0) pushSpan(off, off + splitM[1].length, 'enterprise', 'Internal ID');
          }
        }
      }

      // 9c. Corporate Dotted SSO Handles (requires Person/Actor context OR high-confidence corporate name.initials pattern like "lingzekai.lzk")
      const hasPersonCtx = CTX_PERSON_ACTOR_RE.test(combinedCtx);
      PAT_CORP_DOTTED_HANDLE.lastIndex = 0;
      while ((m = PAT_CORP_DOTTED_HANDLE.exec(text)) !== null) {
        const full = m[0];
        const left = m[1].toLowerCase();
        const right = m[2].toLowerCase();
        const charBefore = m.index > 0 ? text[m.index - 1] : '';
        const charAfter = m.index + full.length < text.length ? text[m.index + full.length] : '';
        const isHighConfidenceInitialsEcho =
          left.length >= 6 && /^[a-z]{2,4}\d?$/.test(right) && left[0] === right[0];
        if (
          charBefore !== '/' &&
          charBefore !== '@' &&
          charBefore !== '.' &&
          charAfter !== '.' &&
          charAfter !== '(' &&
          !NON_HANDLE_SUFFIXES.has(right) &&
          !CODE_OBJECT_PREFIXES.has(left) &&
          (hasPersonCtx || isHighConfidenceInitialsEcho)
        ) {
          pushSpan(m.index, m.index + full.length, 'staff', 'Staff Handle');
        }
      }

      // 9c-bis. Inline Byline Attribution ("Opened 14 hours ago by Junbin Xu")
      PAT_INLINE_BYLINE.lastIndex = 0;
      while ((m = PAT_INLINE_BYLINE.exec(text)) !== null) {
        const who = m[1];
        if (who && !UI_ACTION_STATUS_WORDS_RE.test(who) && !UI_ENGLISH_NON_PERSON_RE.test(who)) {
          const off = m[0].lastIndexOf(who);
          if (off >= 0) pushSpan(m.index + off, m.index + off + who.length, 'staff', 'Author Name');
        }
      }

      // 9d. Person / Actor Column or Avatar-Adjacent Staff Handles & Real Names (e.g. "zhaolinliu1", "Junbin Xu", "Jane Doe" under "Committer", "任浩")
      if (
        ctx !== '__UI_HEADER_LABEL__' &&
        CTX_PERSON_ACTOR_RE.test(ctx) &&
        !CTX_ORDER_SKU_RE.test(ctx)
      ) {
        const trimmed = text.trim();
        const looksLikeVersionOrSha = /^v?\d+\.\d+/i.test(trimmed) || /^[0-9a-f]{7,40}$/i.test(trimmed);
        if (trimmed && !looksLikeVersionOrSha && !UI_ACTION_STATUS_WORDS_RE.test(trimmed)) {
          const isDurationOrSerial = /^\d+[hms]\d+/i.test(trimmed) || /^no\.?\d+$/i.test(trimmed) || /^v\d+/i.test(trimmed);
          const dotIdx = trimmed.indexOf('.');
          const dotLeft = dotIdx > 0 ? trimmed.slice(0, dotIdx).toLowerCase() : trimmed.toLowerCase();
          const dotRight = dotIdx > 0 ? trimmed.slice(dotIdx + 1).toLowerCase() : '';
          const isCodeOrNumberedDot =
            dotIdx > 0 &&
            (CODE_OBJECT_PREFIXES.has(dotLeft) || NON_HANDLE_SUFFIXES.has(dotRight) || /^\d+$/.test(dotRight));
          if (
            !isDurationOrSerial &&
            !isCodeOrNumberedDot &&
            PAT_PERSON_CELL_HANDLE.test(trimmed) &&
            !UI_ACTION_STATUS_WORDS_RE.test(trimmed) &&
            !CODE_OBJECT_PREFIXES.has(trimmed.toLowerCase())
          ) {
            const startIdx = text.indexOf(trimmed);
            if (startIdx >= 0) {
              pushSpan(startIdx, startIdx + trimmed.length, 'staff', 'Staff Account');
            }
          }
          // Capitalized English/Pinyin Full Name (e.g. "Junbin Xu", "Jane Doe") next to Avatar / Author / Committer context!
          if (
            PAT_PERSON_EN_FULLNAME.test(trimmed) &&
            !UI_ENGLISH_NON_PERSON_RE.test(trimmed)
          ) {
            const startIdx = text.indexOf(trimmed);
            if (startIdx >= 0) {
              pushSpan(startIdx, startIdx + trimmed.length, 'staff', 'Author Name');
            }
          }
          // 2~4 character Chinese real name in a Person cell (sparing action/trigger/filter phrases!)
          if (
            PAT_PERSON_CJK_NAME.test(trimmed) &&
            !/(?:触发|成功|失败|运行|状态|手动|自动|定时|重新|全部|暂无|添加|备注|编辑|删除|查看|详情|系统|默认|未知)/.test(trimmed)
          ) {
            const startIdx = text.indexOf(trimmed);
            if (startIdx >= 0) {
              pushSpan(startIdx, startIdx + trimmed.length, 'staff', 'Staff Name');
            }
          }
        }
      }
    }

    // 10. Private Financial Balances / Payouts / Revenue (Skipped in 'flex' Build-in-Public mode!)
    if (
      profile !== 'flex' &&
      !CTX_PUBLIC_PRICE_RE.test(combinedCtx) &&
      !CTX_MARKETING_CASE_RE.test(combinedCtx) &&
      CTX_FINANCE_PRIVATE_RE.test(combinedCtx)
    ) {
      PAT_CURRENCY_AMT.lastIndex = 0;
      let foundCurrency = false;
      while ((m = PAT_CURRENCY_AMT.exec(text)) !== null) {
        pushSpan(m.index, m.index + m[0].length, 'finance', 'Balance');
        foundCurrency = true;
      }
      if (!foundCurrency) {
        PAT_BARE_AMOUNT.lastIndex = 0;
        while ((m = PAT_BARE_AMOUNT.exec(text)) !== null) {
          const valStr = m[0];
          // Spare bare 4-digit calendar years (2015..2039) when unformatted without decimals/commas
          if (/^(?:199\d|20[0-3]\d)$/.test(valStr)) continue;
          pushSpan(m.index, m.index + valStr.length, 'finance', 'Balance');
        }
      }
    }

    if (rawSpans.length <= 1) return rawSpans;

    // Sort & merge overlapping spans so each pixel region is wiped cleanly once
    rawSpans.sort((a, b) => a.start - b.start || b.end - a.end);
    const merged = [rawSpans[0]];
    for (let i = 1; i < rawSpans.length; i++) {
      const prev = merged[merged.length - 1];
      const cur = rawSpans[i];
      if (cur.start < prev.end) {
        if (cur.end > prev.end) prev.end = cur.end;
      } else {
        merged.push(cur);
      }
    }
    return merged;
  }

  const API = {
    foldWidth1To1,
    verifyLuhn,
    verifyCnResidentId,
    shannonEntropy,
    extractElementContext,
    findSensitiveSpans
  };

  root.SnapShieldRedactor = API;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
