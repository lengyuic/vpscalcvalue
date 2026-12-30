#!/usr/bin/env node
/**
 * ValuNode — Zero-Dependency Static + Dynamic /card.svg Server
 * Usage: node server.js (defaults to http://localhost:3000, override with PORT=8080)
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const ratesMod = require("./js/rates.js");
const calcMod = require("./js/calc.js");
const cardStudio = require("./js/card-studio.js");

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".png": "image/png",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
};

// Cached live FX rates (refreshed every 30 minutes)
let cachedRates = { ...ratesMod.DEFAULT_RATES };
let lastFxFetch = 0;

async function getFreshRates() {
  const now = Date.now();
  if (now - lastFxFetch > 30 * 60 * 1000 && typeof fetch === "function") {
    lastFxFetch = now;
    try {
      const res = await ratesMod.fetchLiveRates("auto");
      if (res && res.rates) cachedRates = res.rates;
    } catch (_) {
      // Keep previous / default rates
    }
  }
  return cachedRates;
}

async function handleDynamicCard(reqUrl, res) {
  const restored = calcMod.decodeStateFromQuery(reqUrl.search);
  if (!restored) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Missing or invalid calculator query parameters (?v=1&i=...)");
    return;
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
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Unable to compute remaining value from provided items.");
    return;
  }

  const svg = cardStudio.generateCardSVG(calc, state, {
    themeId: params.get("theme") || "phoebe",
    note: params.get("note") || "",
    showSpecs: params.get("specs") !== "0",
    liveMode: !lockDateStr,
    lang: params.get("lang") === "sc" ? "zh-Hans" : "zh-Hant",
    refDate,
  });

  res.writeHead(200, {
    "Content-Type": "image/svg+xml; charset=utf-8",
    "Cache-Control": lockDateStr ? "public, max-age=86400" : "public, max-age=1800",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(svg);
}

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const pathname = decodeURIComponent(reqUrl.pathname);

    if (pathname === "/card.svg") {
      await handleDynamicCard(reqUrl, res);
      return;
    }

    const relPath = pathname === "/" ? "/index.html" : pathname;
    const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, "");
    const filePath = path.join(ROOT, safePath);

    if (!filePath.startsWith(ROOT)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      res.end(content);
    });
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Internal Server Error");
  }
});

server.listen(PORT, () => {
  console.log(`VPS 剩餘價值計算器 server running at http://localhost:${PORT}`);
});
