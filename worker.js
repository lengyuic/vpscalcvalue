/**
 * ValuNode — Cloudflare Worker Entrypoint (Static Assets + Dynamic /card.svg)
 */
import ratesMod from "./js/rates.js";
import calcMod from "./js/calc.js";
import cardStudio from "./js/card-studio.js";

let cachedRates = { ...ratesMod.DEFAULT_RATES };
let lastFxFetch = 0;

async function getFreshRates() {
  const now = Date.now();
  if (now - lastFxFetch > 30 * 60 * 1000) {
    lastFxFetch = now;
    try {
      const res = await ratesMod.fetchLiveRates("auto");
      if (res && res.rates) cachedRates = res.rates;
    } catch (_) {
      // Fallback to cached / default baseline rates
    }
  }
  return cachedRates;
}

async function handleCardSvg(reqUrl) {
  const restored = calcMod.decodeStateFromQuery(reqUrl.search);
  if (!restored) {
    return new Response("Missing or invalid calculator query parameters (?v=1&i=...)", {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const params = reqUrl.searchParams;
  const state = {
    items: restored.items,
    targetCurrency: restored.targetCurrency || "CNY",
    saleMode: restored.saleMode || "bundle",
    priceInputMode: restored.priceInputMode || "total",
    resaleTotal: restored.resaleTotal || "",
    premiumInput: restored.premiumInput || "",
    premiumUnit: restored.premiumUnit || "amt",
    fxMode: "ref",
    useCustomRate: Boolean(restored.useCustomRate),
    customRate: restored.customRate || "",
  };

  const lockDateStr = params.get("date");
  const refDate = lockDateStr ? calcMod.parseExpiryDate(lockDateStr) : new Date();
  const rates = await getFreshRates();
  const calc = calcMod.calculateBundle(state, rates, refDate);

  if (calc.empty) {
    return new Response("Unable to compute remaining value from provided items.", {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const svg = cardStudio.generateCardSVG(calc, state, {
    themeId: params.get("theme") || "phoebe",
    note: params.get("note") || "",
    showSpecs: params.get("specs") !== "0",
    liveMode: !lockDateStr,
    lang: params.get("lang") === "tc" ? "zh-Hant" : "zh-Hans",
    refDate,
  });

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": lockDateStr ? "public, max-age=86400" : "public, max-age=1800",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export default {
  async fetch(request, env) {
    const reqUrl = new URL(request.url);

    if (reqUrl.pathname === "/card.svg") {
      return handleCardSvg(reqUrl);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not Found", { status: 404 });
  },
};
