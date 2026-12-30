/* ValuNode — Exchange Rates & Currency Formatting */
(function (root) {
  "use strict";

  const CURRENCIES = {
    USD: { code: "USD", name: "美元", symbol: "$", decimals: 2 },
    CNY: { code: "CNY", name: "人民幣", symbol: "¥", decimals: 2 },
    TWD: { code: "TWD", name: "新台幣", symbol: "NT$", decimals: 2 },
    HKD: { code: "HKD", name: "港幣", symbol: "HK$", decimals: 2 },
    EUR: { code: "EUR", name: "歐元", symbol: "€", decimals: 2 },
    GBP: { code: "GBP", name: "英鎊", symbol: "£", decimals: 2 },
    JPY: { code: "JPY", name: "日圓", symbol: "¥", decimals: 0 },
    SGD: { code: "SGD", name: "新加坡幣", symbol: "S$", decimals: 2 },
    KRW: { code: "KRW", name: "韓圓", symbol: "₩", decimals: 0 },
    CAD: { code: "CAD", name: "加幣", symbol: "C$", decimals: 2 },
    AUD: { code: "AUD", name: "澳幣", symbol: "A$", decimals: 2 },
    RUB: { code: "RUB", name: "盧布", symbol: "₽", decimals: 2 },
  };

  // Offline baseline rates (1 USD -> X) used immediately before live fetch resolves
  const DEFAULT_RATES = {
    USD: 1,
    CNY: 7.245,
    TWD: 32.55,
    HKD: 7.785,
    EUR: 0.922,
    GBP: 0.788,
    JPY: 152.4,
    SGD: 1.342,
    KRW: 1395.0,
    CAD: 1.392,
    AUD: 1.535,
    RUB: 96.5,
  };

  const FX_PROVIDERS = [
    { id: "auto", label: "自動選擇（推薦）", url: null },
    { id: "erapi", label: "ExchangeRate-API", url: "https://open.er-api.com/v6/latest/USD" },
    { id: "jsdelivr", label: "jsDelivr Currency API", url: "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json" },
    { id: "frankfurter", label: "Frankfurter（歐洲央行）", url: "https://api.frankfurter.app/latest?from=USD" },
  ];

  const FX_MODES = {
    ref: { label: "參考匯率", desc: "市場中間價，適合估值參考", factor: 1.0 },
    sell: { label: "購匯匯率", desc: "上浮約 0.28%，貼近購匯成本", factor: 1.0028 },
    buy: { label: "結匯匯率", desc: "下調約 0.28%，貼近結匯到手", factor: 0.9972 },
  };

  async function fetchLiveRates(providerId = "auto") {
    const candidates =
      providerId === "auto"
        ? FX_PROVIDERS.filter((p) => p.url)
        : FX_PROVIDERS.filter((p) => p.id === providerId && p.url);

    for (const p of candidates) {
      try {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;
        const res = await fetch(p.url, ctrl ? { signal: ctrl.signal } : undefined);
        if (timer) clearTimeout(timer);
        if (!res.ok) continue;
        const data = await res.json();
        const merged = { ...DEFAULT_RATES, USD: 1 };

        if (p.id === "jsdelivr" && data.usd) {
          Object.keys(CURRENCIES).forEach((c) => {
            const val = data.usd[c.toLowerCase()];
            if (typeof val === "number" && val > 0) merged[c] = val;
          });
        } else if (data.rates) {
          Object.keys(CURRENCIES).forEach((c) => {
            const val = data.rates[c];
            if (typeof val === "number" && val > 0) merged[c] = val;
          });
        }

        return {
          rates: merged,
          source: p.label,
          live: true,
          updatedAt: new Date().toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit" }),
        };
      } catch (_) {
        // Fallback to next provider
      }
    }

    return {
      rates: { ...DEFAULT_RATES },
      source: "內建基準匯率（離線）",
      live: false,
      updatedAt: "內建參考",
    };
  }

  function getRate(from, to, rates, mode = "ref", customRate = null) {
    if (from === to) return 1;
    if (customRate && Number(customRate) > 0) return Number(customRate);
    const f = (rates && rates[from]) || DEFAULT_RATES[from] || 1;
    const t = (rates && rates[to]) || DEFAULT_RATES[to] || 1;
    const base = t / f;
    const spread = (FX_MODES[mode] || FX_MODES.ref).factor;
    return base * spread;
  }

  function formatMoney(amount, currency = "CNY", signed = false) {
    const meta = CURRENCIES[currency] || CURRENCIES.CNY;
    const num = Number.isFinite(amount) ? amount : 0;
    const abs = Math.abs(num);
    const formatted = abs.toLocaleString("en-US", {
      minimumFractionDigits: meta.decimals,
      maximumFractionDigits: meta.decimals,
    });
    const sign = num < -0.0001 ? "-" : signed && num > 0.0001 ? "+" : "";
    return `${sign}${meta.symbol}${formatted}`;
  }

  function splitMoneyParts(amount, decimals = 2) {
    const num = Number.isFinite(amount) ? amount : 0;
    const sign = num < -0.0001 ? "-" : "";
    const abs = Math.abs(num);
    const text = abs.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return { sign, text };
  }

  const api = {
    CURRENCIES,
    DEFAULT_RATES,
    FX_PROVIDERS,
    FX_MODES,
    fetchLiveRates,
    getRate,
    formatMoney,
    splitMoneyParts,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.ValuNode = Object.assign(root.ValuNode || {}, api);
})(typeof globalThis !== "undefined" ? globalThis : window);
