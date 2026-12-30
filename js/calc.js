/* ValuNode — Core VPS Remaining Value Calculator & URL State Codec */
(function (root) {
  "use strict";

  const ratesMod =
    typeof module !== "undefined" && module.exports
      ? require("./rates.js")
      : root.ValuNode;

  const CYCLES = [
    { id: "monthly", label: "月付", days: 30, months: 1, main: true },
    { id: "quarterly", label: "季付", days: 91, months: 3, main: true },
    { id: "semiannual", label: "半年", days: 182, months: 6, main: true },
    { id: "annual", label: "年付", days: 365, months: 12, main: true },
    { id: "biennial", label: "兩年", days: 730, months: 24, main: false },
    { id: "triennial", label: "三年", days: 1095, months: 36, main: false },
    { id: "quadrennial", label: "四年", days: 1461, months: 48, main: false },
    { id: "quinquennial", label: "五年", days: 1826, months: 60, main: false },
  ];

  const PRESET_TRAITS = [
    "CN2 GIA",
    "9929",
    "4837",
    "原生 IP",
    "三網優化",
    "串流解鎖",
    "IPv6",
    "傳家寶",
    "絕版",
    "帶原郵",
  ];

  const NAME_SUGGESTIONS = [
    "搬瓦工 CN2 GIA",
    "DMIT Pro",
    "RackNerd 特價年付",
    "ClawCloud 優化",
    "Oracle ARM",
  ];

  const WEEKDAYS = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];

  function getCycleById(id) {
    return CYCLES.find((c) => c.id === id) || CYCLES[3];
  }

  function formatDateISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function addDays(date, days) {
    const copy = new Date(date.getTime());
    copy.setDate(copy.getDate() + days);
    return copy;
  }

  function subtractMonths(date, months) {
    const copy = new Date(date.getTime());
    copy.setMonth(copy.getMonth() - months);
    return copy;
  }

  function parseExpiryDate(dateStr, timeStr = "", useTime = false) {
    if (!dateStr) return null;
    const parts = String(dateStr).split("-").map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    let hh = 23;
    let mm = 59;
    if (useTime && timeStr && /^\d{1,2}:\d{2}$/.test(timeStr)) {
      [hh, mm] = timeStr.split(":").map(Number);
    }
    return new Date(parts[0], parts[1] - 1, parts[2], hh, mm, 59, 0);
  }

  function getRelativeDateLabel(expiryDate, refDate = null) {
    if (!expiryDate) return "";
    const now = refDate instanceof Date ? refDate : new Date();
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startTarget = new Date(expiryDate.getFullYear(), expiryDate.getMonth(), expiryDate.getDate());
    const diffDays = Math.round((startTarget - startToday) / 86400000);
    const wd = WEEKDAYS[expiryDate.getDay()];
    if (diffDays > 0) return `${wd} · ${diffDays} 天後`;
    if (diffDays === 0) return `${wd} · 今天到期`;
    return `${wd} · 已過期 ${Math.abs(diffDays)} 天`;
  }

  function calculateItem(item, targetCurrency, rates, fxMode = "ref", customRate = null, refDateOverride = null) {
    const price = parseFloat(item.price);
    if (!Number.isFinite(price) || price <= 0) {
      return { valid: false, missing: "購買價格", item };
    }

    const cycle = getCycleById(item.cycle);
    const now =
      refDateOverride instanceof Date && !Number.isNaN(refDateOverride.getTime())
        ? refDateOverride
        : new Date();

    let totalDays = cycle.days;
    let remainingDays = 0;
    let expiryDate = null;

    if (item.inputMode === "days") {
      const d = parseFloat(item.remainingDays);
      if (!Number.isFinite(d) || d < 0) {
        return { valid: false, missing: "剩餘天數", item };
      }
      remainingDays = d;
      totalDays = cycle.days;
      expiryDate = addDays(now, Math.round(remainingDays));
    } else {
      expiryDate = parseExpiryDate(item.expiryDate, item.expiryTime, item.useTime);
      if (!expiryDate) {
        return { valid: false, missing: "到期日期", item };
      }
      const startDate = subtractMonths(expiryDate, cycle.months);
      const exactSpanDays = (expiryDate.getTime() - startDate.getTime()) / 86400000;
      totalDays = exactSpanDays > 0 ? Math.round(exactSpanDays) : cycle.days;

      if (item.useTime) {
        const msLeft = expiryDate.getTime() - now.getTime();
        remainingDays = Math.max(0, msLeft / 86400000);
      } else {
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const targetStart = new Date(expiryDate.getFullYear(), expiryDate.getMonth(), expiryDate.getDate()).getTime();
        remainingDays = Math.max(0, (targetStart - todayStart) / 86400000);
      }
    }

    // Do not artificially cap ratio at 1 so multi-cycle prepaid VPS values remain exact
    const ratio = totalDays > 0 ? remainingDays / totalDays : 0;
    const elapsedDays = Math.max(0, totalDays - remainingDays);
    const extraDays = Math.max(0, remainingDays - totalDays);

    const fx = ratesMod.getRate(
      item.currency,
      targetCurrency,
      rates,
      fxMode,
      item.currency !== targetCurrency ? customRate : null
    );
    const originalTarget = price * fx;
    const remainingOriginal = price * ratio;
    const remainingTarget = originalTarget * ratio;
    const dailyCostTarget = totalDays > 0 ? originalTarget / totalDays : 0;

    return {
      valid: true,
      item,
      cycle,
      price,
      fx,
      ratio,
      percent: ratio * 100,
      totalDays,
      elapsedDays,
      extraDays,
      isMultiCycle: ratio > 1.005,
      remainingDays,
      expiryDate,
      expiryISO: formatDateISO(expiryDate),
      originalTarget,
      remainingOriginal,
      remainingTarget,
      dailyCostTarget,
    };
  }

  function calculateBundle(state, rates, refDateOverride = null) {
    const results = state.items.map((it) =>
      calculateItem(
        it,
        state.targetCurrency,
        rates,
        state.fxMode,
        state.useCustomRate ? state.customRate : null,
        refDateOverride
      )
    );
    const validItems = results.filter((r) => r.valid);
    const missingItems = results.filter((r) => !r.valid);

    if (validItems.length === 0) {
      return { empty: true, results, validItems, missingItems };
    }

    const totalOriginalTarget = validItems.reduce((s, r) => s + r.originalTarget, 0);
    const totalRemainingTarget = validItems.reduce((s, r) => s + r.remainingTarget, 0);
    const totalDailyTarget = validItems.reduce((s, r) => s + r.dailyCostTarget, 0);
    const avgRatio = totalOriginalTarget > 0 ? totalRemainingTarget / totalOriginalTarget : 0;
    const totalDaysSum = validItems.reduce((s, r) => s + r.totalDays, 0);
    const remainingDaysSum = validItems.reduce((s, r) => s + r.remainingDays, 0);

    const sortedDates = validItems.map((r) => r.expiryDate).sort((a, b) => a - b);
    const primaryExpiry = sortedDates[sortedDates.length - 1];

    let resalePrice = null;
    let premium = null;
    let premiumPct = null;

    if (state.saleMode === "each" && state.items.length > 1) {
      const perPrices = state.items.map((it) => parseFloat(it.resalePrice));
      if (perPrices.some((p) => Number.isFinite(p) && p >= 0)) {
        resalePrice = perPrices.reduce((s, p) => s + (Number.isFinite(p) && p >= 0 ? p : 0), 0);
      }
    } else if (state.priceInputMode === "premium") {
      const pv = parseFloat(state.premiumInput);
      if (Number.isFinite(pv)) {
        resalePrice =
          state.premiumUnit === "pct"
            ? totalRemainingTarget * (1 + pv / 100)
            : totalRemainingTarget + pv;
      }
    } else {
      const rv = parseFloat(state.resaleTotal);
      if (Number.isFinite(rv) && rv >= 0) {
        resalePrice = rv;
      }
    }

    if (resalePrice !== null) {
      premium = resalePrice - totalRemainingTarget;
      premiumPct = totalRemainingTarget > 0 ? (premium / totalRemainingTarget) * 100 : 0;
    }

    let verdict = "none";
    if (premium !== null) {
      if (premium > 0.01) verdict = "profit";      // 溢價
      else if (premium < -0.01) verdict = "discount"; // 折價
      else verdict = "flat";                       // 平價
    }

    const tier = avgRatio >= 0.55 ? "high" : avgRatio >= 0.2 ? "mid" : "low";

    return {
      empty: false,
      results,
      validItems,
      missingItems,
      totalOriginalTarget,
      totalRemainingTarget,
      totalDailyTarget,
      avgRatio,
      avgPercent: avgRatio * 100,
      totalDaysSum,
      remainingDaysSum,
      elapsedDaysSum: Math.max(0, totalDaysSum - remainingDaysSum),
      extraDaysSum: Math.max(0, remainingDaysSum - totalDaysSum),
      isMultiCycle: avgRatio > 1.005,
      primaryExpiry,
      resalePrice,
      premium,
      premiumPct,
      verdict,
      tier,
    };
  }

  function encodeQueryComponent(value) {
    return encodeURIComponent(String(value)).replace(/[!'()*]/g, (ch) =>
      `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
    );
  }

  function serializeQueryParams(entries) {
    return entries
      .filter(([, value]) => value !== undefined && value !== null)
      .map(([key, value]) => `${encodeQueryComponent(key)}=${encodeQueryComponent(value)}`)
      .join("&");
  }

  function encodeStateToQuery(state) {
    const entries = [
      ["v", "1"],
      ["t", state.targetCurrency],
    ];
    state.items.forEach((it) => {
      const encoded = [
        it.price || "",
        it.currency,
        it.cycle,
        it.expiryDate || "",
        (it.name || "").replace(/,/g, " "),
        it.resalePrice || "",
        it.specs?.cpu || "",
        it.specs?.ram || "",
        it.specs?.disk || "",
        it.specs?.bw || "",
        it.specs?.traffic || "",
        (it.traits || []).join("|"),
      ].join(",");
      entries.push(["i", encoded]);
    });
    if (state.saleMode === "each" && state.items.length > 1) {
      entries.push(["sm", "each"]);
    }
    if (state.priceInputMode === "total" && state.resaleTotal !== "") {
      entries.push(["r", state.resaleTotal]);
    } else if (state.priceInputMode === "premium" && state.premiumInput !== "") {
      entries.push(["p", `${state.premiumInput}:${state.premiumUnit}`]);
    }
    if (state.useCustomRate && state.customRate) {
      entries.push(["fx", state.customRate]);
    }
    return serializeQueryParams(entries);
  }

  function decodeStateFromQuery(search) {
    if (!search || !search.includes("v=1")) return null;
    try {
      const params = new URLSearchParams(search);
      const itemsRaw = params.getAll("i");
      if (!itemsRaw.length) return null;
      const items = itemsRaw.map((str, idx) => {
        const [
          price,
          currency,
          cycle,
          expiryDate,
          name,
          resalePrice,
          cpu,
          ram,
          disk,
          bw,
          traffic,
          traits,
        ] = str.split(",");
        return {
          id: `vps-q-${idx + 1}`,
          name: name || "",
          cycle: cycle || "annual",
          price: price || "",
          currency: currency || "USD",
          inputMode: "date",
          expiryDate: expiryDate || "",
          expiryTime: "23:59",
          useTime: false,
          remainingDays: "",
          resalePrice: resalePrice || "",
          collapsed: false,
          specsOpen: false,
          specs: {
            cpu: cpu || "",
            ram: ram || "",
            disk: disk || "",
            bw: bw || "",
            traffic: traffic || "",
          },
          traits: traits ? traits.split("|").filter(Boolean) : [],
        };
      });

      const out = { items };
      const t = params.get("t");
      if (t) out.targetCurrency = t;
      const sm = params.get("sm");
      if (sm === "each") out.saleMode = "each";
      const r = params.get("r");
      if (r !== null) {
        out.priceInputMode = "total";
        out.resaleTotal = r;
      }
      const p = params.get("p");
      if (p) {
        const [val, unit] = p.split(":");
        out.priceInputMode = "premium";
        out.premiumInput = val;
        out.premiumUnit = unit === "pct" ? "pct" : "amt";
      }
      const fx = params.get("fx");
      if (fx) {
        out.useCustomRate = true;
        out.customRate = fx;
      }
      return out;
    } catch (_) {
      return null;
    }
  }

  const api = {
    CYCLES,
    PRESET_TRAITS,
    NAME_SUGGESTIONS,
    getCycleById,
    formatDateISO,
    addDays,
    subtractMonths,
    parseExpiryDate,
    getRelativeDateLabel,
    calculateItem,
    calculateBundle,
    encodeQueryComponent,
    serializeQueryParams,
    encodeStateToQuery,
    decodeStateFromQuery,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.ValuNode = Object.assign(root.ValuNode || {}, api);
})(typeof globalThis !== "undefined" ? globalThis : window);
