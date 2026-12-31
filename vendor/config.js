/**
 * SnapShield Commercial, Multilingual & Multi-Provider AI Runtime Configuration
 * Zero-server architecture: daily capture/redaction makes 0 network requests.
 * Optional AI semantic scan supports Chrome Built-in Gemini Nano + 13 major global/CN platforms on demand.
 */
(function (root) {
  'use strict';

  function detectBrowserIsZh() {
    try {
      const extUi = (typeof chrome !== 'undefined' && chrome.i18n && typeof chrome.i18n.getUILanguage === 'function')
        ? String(chrome.i18n.getUILanguage() || '').trim()
        : '';
      if (extUi) return /^zh(?:[-_]|$)/i.test(extUi);
    } catch (_) {}
    try {
      const navPrimary = (typeof navigator !== 'undefined' && Array.isArray(navigator.languages) && navigator.languages[0])
        ? String(navigator.languages[0]).trim()
        : (typeof navigator !== 'undefined' && navigator.language ? String(navigator.language).trim() : '');
      if (navPrimary) return /^zh(?:[-_]|$)/i.test(navPrimary);
    } catch (_) {}
    return false;
  }

  function resolveIsZh(uiLangPref) {
    if (uiLangPref === 'zh') return true;
    if (uiLangPref === 'en') return false;
    return detectBrowserIsZh();
  }

  function nextToggledUiLang(currentPref) {
    const targetZh = !resolveIsZh(currentPref);
    return targetZh === detectBrowserIsZh() ? 'auto' : (targetZh ? 'zh' : 'en');
  }

  const SNAPSHIELD_CONFIG = {
    BRAND_NAME: 'SnapShield',
    VERSION: '3.0.1',
    detectBrowserIsZh,
    resolveIsZh,
    nextToggledUiLang,
    FREE_WATERMARK_TEXT: 'Redacted locally by SnapShield',

    // Dual Monetization Mode:
    // - 'hybrid'   : 100% features free with discreet CWS-compliant Sponsor slots + optional $19 Pro buyout to remove all Ads & Badge forever
    // - 'ads_only' : 100% free with Sponsor/Affiliate slots only (0 payment account required; hides all checkout buttons!)
    MONETIZATION_MODE: 'hybrid',
    ETHICAL_ADS_PUBLISHER: '',      // Optional EthicalAds publisher slug (fetches pure JSON via background.js; 0 remote JS, 0 cookies)
    REMOTE_SPONSORS_JSON_URL: 'https://snapshield.meixinlabs.com/sponsors.json',   // Cloud-hot-swappable static HTTPS sponsors.json URL (0 extension republish needed!)

    // Curated Local Developer & Creator Sponsor / Affiliate Slots (0 network latency, 0 tracking cookies, 100% CWS MV3 compliant)
    // Replace `?utm_source=snapshield` with your affiliate links (`?ref=your_id`) to earn CPA/rev-share from Day 1 with $0 merchant setup!
    SPONSOR_SLOTS: [
      {
        id: 'sp-self-serve-ad',
        accent: '#818cf8',
        titleZh: '📣 正在做出海 SaaS 或开发者工具？直投 SnapShield 原生赞助位 ($99/月)',
        titleEn: '📣 Building a DevTool or SaaS? Reach security-first founders right here ($99/mo)',
        ctaZh: '自助投放 ↗',
        ctaEn: 'Book Slot ↗',
        url: 'https://www.creem.io/product/prod_59mzCxwiP3zbs6OiMFyfpp'
      },
      {
        id: 'sp-affiliate-30',
        accent: '#10b981',
        titleZh: '💰 推荐 SnapShield 赚取 30% 美元分佣（180 天归因 · Creem 自动结算）',
        titleEn: '💰 Share SnapShield with founders & devs — Earn 30% commission per sale',
        ctaZh: '加入分销 ↗',
        ctaEn: 'Earn 30% ↗',
        url: 'https://affiliates.creem.io/join/snapshield'
      },
      {
        id: 'sp-1password-dev',
        accent: '#38bdf8',
        titleZh: '1Password Developer — 告别明文 .env 与截图漏 Key',
        titleEn: '1Password Developer — Eliminate plaintext .env & leaked SSH/API keys',
        ctaZh: '免费试用 ↗',
        ctaEn: 'Try Free ↗',
        url: 'https://1password.com/developers?utm_source=snapshield'
      },
      {
        id: 'sp-cloudflare-pages',
        accent: '#f59e0b',
        titleZh: 'Cloudflare Workers & Pages — $0 静态与边缘 AI 应用全球秒级部署',
        titleEn: 'Cloudflare Workers & Pages — Deploy full-stack & AI apps globally for $0',
        ctaZh: '立即部署 ↗',
        ctaEn: 'Deploy Free ↗',
        url: 'https://pages.cloudflare.com/?utm_source=snapshield'
      }
    ],

    // 1-Click Industry Redaction Dictionary Preset Packs (Options & Local Workbench — Overseas English & CN Bilingual)
    INDUSTRY_RULE_PACKS: [
      {
        id: 'ecommerce',
        nameZh: '🛍️ 电商卖家防泄密包',
        nameEn: '🛍️ Shopify & Amazon Seller Pack',
        wordsEn: ['Supplier Cost', 'Wholesale Price', 'COGS', 'Unit Margin', 'Alibaba Supplier', 'Dropship Vendor', 'Fulfillment Center', 'Tracking Number', 'PayPal Payout', 'Buyer Address'],
        wordsZh: ['供应商', '拿货价', '底价', '佣金比例', '微信号', '旺旺号', '收货地址', '货源', 'Supplier Cost', 'Wholesale']
      },
      {
        id: 'devops',
        nameZh: '🔐 研发运维内网安全包',
        nameEn: '🔐 AWS & Kubernetes SecOps Pack',
        wordsEn: ['corp.internal', 'bastion-host', 'kubeconfig', 'prod-rds', 'staging-secret', 'internal-alb', 'vpc-peering', 'secret_access_key', 'service-account', 'vault-token'],
        wordsZh: ['corp.internal', '跳板机', '堡垒机', 'kubeconfig', 'prod-db', 'staging-key', 'internal-api', 'secret_key']
      },
      {
        id: 'saas_b2b',
        nameZh: '💼 B2B 客户与合同脱敏包',
        nameEn: '💼 B2B SaaS & NDA Deal Pack',
        wordsEn: ['Enterprise NDA', 'Contract Value', 'ACV', 'Client Legal Name', 'MSA Reference', 'Wire Routing', 'SOC2 Confidential', 'Acquisition Target', 'Term Sheet', 'Account Executive'],
        wordsZh: ['甲方全称', '合同编号', '签约金额', '底单', '回款账户', 'Enterprise NDA', 'Contract Value', 'Client Legal']
      }
    ],

    // Merchant of Record (MoR) Keyless Client-Side License Endpoints (CORS-enabled, 0 API secret in extension)
    MOR_PROVIDER: 'creem',
    CHECKOUT_PRO_URL: 'https://www.creem.io/product/prod_2bRQFNOjMaS6Nx0DXmjwJN',
    CHECKOUT_TEAM_URL: 'https://www.creem.io/product/prod_3iPpm9GxvB4AJvP9D0D0dD',
    CREEM_ACTIVATE_ENDPOINT: 'https://api.creem.io/v1/client/licenses/activate',
    CREEM_VALIDATE_ENDPOINT: 'https://api.creem.io/v1/client/licenses/validate',
    CREEM_DEACTIVATE_ENDPOINT: 'https://api.creem.io/v1/client/licenses/deactivate',
    POLAR_ACTIVATE_ENDPOINT: 'https://api.polar.sh/v1/customer-portal/license-keys/activate',
    POLAR_DEACTIVATE_ENDPOINT: 'https://api.polar.sh/v1/customer-portal/license-keys/deactivate',
    POLAR_ORGANIZATION_ID: '',

    // On-Demand Multi-Platform AI Providers Registry (4 Native Protocols: chrome_builtin, openai_compat, anthropic, gemini)
    AI_PROVIDERS: [
      {
        id: 'chrome_builtin',
        protocol: 'chrome_builtin',
        requiresKey: false,
        showEndpoint: false,
        nameZh: '🖥️ Chrome 内置本地 AI (Gemini Nano · 免费离线)',
        nameEn: '🖥️ Chrome Built-in AI (Gemini Nano · Free Offline)',
        shortName: 'Chrome Gemini Nano',
        endpoint: '',
        defaultModel: 'gemini-nano',
        keyPlaceholder: ''
      },
      {
        id: 'openai',
        protocol: 'openai_compat',
        requiresKey: true,
        showEndpoint: false,
        nameZh: '🟢 OpenAI (GPT-4o-mini / GPT-4.1)',
        nameEn: '🟢 OpenAI',
        shortName: 'OpenAI',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        defaultModel: 'gpt-4o-mini',
        keyPlaceholder: 'sk-proj-...'
      },
      {
        id: 'anthropic',
        protocol: 'anthropic',
        requiresKey: true,
        showEndpoint: false,
        nameZh: '🟣 Anthropic Claude (原生协议)',
        nameEn: '🟣 Anthropic Claude',
        shortName: 'Claude',
        endpoint: 'https://api.anthropic.com/v1/messages',
        defaultModel: 'claude-haiku-4-5',
        keyPlaceholder: 'sk-ant-...'
      },
      {
        id: 'gemini',
        protocol: 'gemini',
        requiresKey: true,
        showEndpoint: false,
        nameZh: '🔵 Google Gemini API (原生协议)',
        nameEn: '🔵 Google Gemini API',
        shortName: 'Google Gemini',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
        defaultModel: 'gemini-2.5-flash',
        keyPlaceholder: 'AIzaSy...'
      },
      {
        id: 'openrouter',
        protocol: 'openai_compat',
        requiresKey: true,
        showEndpoint: false,
        nameZh: '🌐 OpenRouter (全球多模型聚合)',
        nameEn: '🌐 OpenRouter',
        shortName: 'OpenRouter',
        endpoint: 'https://openrouter.ai/api/v1/chat/completions',
        defaultModel: 'google/gemini-2.5-flash',
        keyPlaceholder: 'sk-or-v1-...'
      },
      {
        id: 'groq',
        protocol: 'openai_compat',
        requiresKey: true,
        showEndpoint: false,
        nameZh: '🚀 Groq (LPU 极速推理)',
        nameEn: '🚀 Groq',
        shortName: 'Groq',
        endpoint: 'https://api.groq.com/openai/v1/chat/completions',
        defaultModel: 'llama-3.3-70b-versatile',
        keyPlaceholder: 'gsk_...'
      },
      {
        id: 'ollama',
        protocol: 'openai_compat',
        requiresKey: false,
        showEndpoint: true,
        nameZh: '🦙 本机 Ollama / LM Studio (离线免 Key)',
        nameEn: '🦙 Local Ollama / LM Studio (No Key)',
        shortName: 'Local Ollama',
        endpoint: 'http://127.0.0.1:11434/v1/chat/completions',
        defaultModel: 'qwen2.5:7b',
        keyPlaceholder: 'Optional / 本机免填'
      },
      {
        id: 'deepseek',
        protocol: 'openai_compat',
        requiresKey: true,
        showEndpoint: false,
        nameZh: '🐋 DeepSeek (深度求索)',
        nameEn: '🐋 DeepSeek',
        shortName: 'DeepSeek',
        endpoint: 'https://api.deepseek.com/chat/completions',
        defaultModel: 'deepseek-chat',
        keyPlaceholder: 'sk-...'
      },
      {
        id: 'qwen',
        protocol: 'openai_compat',
        requiresKey: true,
        showEndpoint: false,
        nameZh: '🟠 通义千问 / 阿里百炼 (DashScope)',
        nameEn: '🟠 Qwen / Alibaba Bailian',
        shortName: 'Qwen',
        endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
        defaultModel: 'qwen-plus',
        keyPlaceholder: 'sk-...'
      },
      {
        id: 'kimi',
        protocol: 'openai_compat',
        requiresKey: true,
        showEndpoint: false,
        nameZh: '🌙 Kimi / 月之暗面 (Moonshot)',
        nameEn: '🌙 Kimi / Moonshot AI',
        shortName: 'Kimi',
        endpoint: 'https://api.moonshot.cn/v1/chat/completions',
        defaultModel: 'moonshot-v1-8k',
        keyPlaceholder: 'sk-...'
      },
      {
        id: 'zhipu',
        protocol: 'openai_compat',
        requiresKey: true,
        showEndpoint: false,
        nameZh: '🔷 智谱清言 (GLM-4-Flash)',
        nameEn: '🔷 Zhipu GLM',
        shortName: 'Zhipu GLM',
        endpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
        defaultModel: 'glm-4-flash',
        keyPlaceholder: 'GLM API Key...'
      },
      {
        id: 'doubao',
        protocol: 'openai_compat',
        requiresKey: true,
        showEndpoint: false,
        nameZh: '🔥 豆包 / 火山方舟 (Volcengine Ark)',
        nameEn: '🔥 Doubao / Volcengine Ark',
        shortName: 'Doubao Ark',
        endpoint: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
        defaultModel: 'doubao-1-5-lite-32k-250115',
        keyPlaceholder: 'Ark API Key...'
      },
      {
        id: 'siliconflow',
        protocol: 'openai_compat',
        requiresKey: true,
        showEndpoint: false,
        nameZh: '⚡ 硅基流动 (SiliconFlow)',
        nameEn: '⚡ SiliconFlow',
        shortName: 'SiliconFlow',
        endpoint: 'https://api.siliconflow.cn/v1/chat/completions',
        defaultModel: 'Qwen/Qwen2.5-7B-Instruct',
        keyPlaceholder: 'sk-...'
      },
      {
        id: 'custom',
        protocol: 'openai_compat',
        requiresKey: false,
        showEndpoint: true,
        nameZh: '⚙️ 自定义网关 (OneAPI / NewAPI / vLLM / 企业内网)',
        nameEn: '⚙️ Custom OpenAI-Compatible Gateway',
        shortName: 'Custom AI',
        endpoint: 'https://your-gateway.example.com/v1/chat/completions',
        defaultModel: 'gpt-4o-mini',
        keyPlaceholder: 'Bearer Key (Optional)...'
      }
    ],

    // Cross-origin high-risk payment/auth iframe host patterns automatically shielded under activeTab
    HIGH_RISK_IFRAME_HOSTS: [
      'js.stripe.com',
      'hooks.stripe.com',
      'checkout.stripe.com',
      'paypal.com',
      'braintreegateway.com',
      'adyen.com',
      'checkout.shopifycs.com',
      'pay.google.com',
      'alipay.com',
      'auth0.com',
      'clerk.accounts.dev'
    ],

    // 8 Studio-Grade Wallpaper & Framing Themes (All unlocked locally so clicking a theme NEVER hijacks/jumps out of the current tab!)
    THEMES: [
      {
        id: 'sonoma-aurora',
        name: 'Sonoma Aurora',
        pro: false,
        stops: ['#4f46e5', '#7c3aed', '#db2777'],
        angle: 135,
        cardBg: 'rgba(255,255,255,0.92)',
        darkFrame: false
      },
      {
        id: 'stripe-slate',
        name: 'Stripe Slate',
        pro: false,
        stops: ['#0f172a', '#1e293b', '#334155'],
        angle: 140,
        cardBg: 'rgba(15,23,42,0.92)',
        darkFrame: true
      },
      {
        id: 'mint-breeze',
        name: 'Emerald Breeze',
        pro: false,
        stops: ['#059669', '#0d9488', '#0284c7'],
        angle: 130,
        cardBg: 'rgba(255,255,255,0.92)',
        darkFrame: false
      },
      {
        id: 'linear-noir',
        name: 'Linear Noir',
        pro: false,
        stops: ['#09090b', '#18181b', '#27272a'],
        angle: 145,
        cardBg: 'rgba(9,9,11,0.95)',
        darkFrame: true
      },
      {
        id: 'sunset-amber',
        name: 'Sunset Amber',
        pro: false,
        stops: ['#ea580c', '#e11d48', '#9333ea'],
        angle: 125,
        cardBg: 'rgba(255,255,255,0.92)',
        darkFrame: false
      },
      {
        id: 'arctic-glass',
        name: 'Arctic Minimal',
        pro: false,
        stops: ['#e2e8f0', '#cbd5e1', '#94a3b8'],
        angle: 135,
        cardBg: 'rgba(255,255,255,0.96)',
        darkFrame: false
      },
      {
        id: 'cyber-cyan',
        name: 'Vercel Midnight',
        pro: false,
        stops: ['#020617', '#0f172a', '#0369a1'],
        angle: 150,
        cardBg: 'rgba(2,6,23,0.94)',
        darkFrame: true
      },
      {
        id: 'clean-raw',
        name: 'Pure Raw (No Frame)',
        pro: false,
        stops: null,
        angle: 0,
        cardBg: 'transparent',
        darkFrame: false
      }
    ],

    DEFAULT_SETTINGS: {
      uiLang: 'auto',             // 'auto' (follows browser/locale) | 'zh' (简体中文) | 'en' (English)
      redactionProfile: 'strict', // 'strict' (hide PII + Secrets + Enterprise Staff + Money) | 'flex' (show Money/MRR, hide PII + Secrets + Staff)
      redactEnterpriseStaff: true,
      redactQrBarcodes: true,
      captureMode: 'card',
      brushMode: false,
      themeId: 'sonoma-aurora',
      paddingSize: 'md',
      showMacHeader: true,
      showDomainTitle: false,
      shieldCrossOriginIframes: true,
      customWords: [],
      domainAllowlist: [],
      customBrandWatermark: ''
    }
  };

  root.SNAPSHIELD_CONFIG = SNAPSHIELD_CONFIG;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SNAPSHIELD_CONFIG;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
