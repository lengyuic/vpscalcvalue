/* ValuNode — 8-Theme Studio-Illustrated 菲比啾比 (Phoebe Chubby) Ticket SVG Trade Card Studio */
(function (root) {
  "use strict";

  const ratesMod =
    typeof module !== "undefined" && module.exports
      ? require("./rates.js")
      : root.ValuNode;
  const calcMod =
    typeof module !== "undefined" && module.exports
      ? require("./calc.js")
      : root.ValuNode;
  const artMod =
    typeof module !== "undefined" && module.exports
      ? require("./phoebe-assets.js")
      : root.ValuNode;
  const i18nMod =
    typeof module !== "undefined" && module.exports
      ? require("./i18n.js")
      : root.ValuNode;

  function tr(text, lang) {
    return i18nMod && i18nMod.t ? i18nMod.t(text, lang) : text;
  }

  const FONT_SANS = "'PingFang TC', 'PingFang SC', 'Noto Sans TC', 'Microsoft JhengHei', 'Microsoft YaHei', system-ui, -apple-system, sans-serif";
  const FONT_MONO = "'JetBrains Mono', 'SF Mono', ui-monospace, Menlo, Consolas, monospace";

  // Authentic ticket stub silhouette with left & right semicircular tear notches at y=282
  const TICKET_PATH =
    "M 26,0 L 694,0 Q 720,0 720,26 L 720,270 A 12,12 0 0,0 720,294 L 720,394 Q 720,420 694,420 L 26,420 Q 0,420 0,394 L 0,294 A 12,12 0 0,0 0,270 L 0,26 Q 0,0 26,0 Z";

  function buildScallopedPath(cx, cy, rOuter, rInner, lobes) {
    let d = "";
    const step = (Math.PI * 2) / lobes;
    for (let i = 0; i < lobes; i++) {
      const a0 = i * step;
      const aMid = a0 + step * 0.5;
      const a1 = (i + 1) * step;
      const x0 = cx + rInner * Math.cos(a0);
      const y0 = cy + rInner * Math.sin(a0);
      const xm = cx + rOuter * Math.cos(aMid);
      const ym = cy + rOuter * Math.sin(aMid);
      const x1 = cx + rInner * Math.cos(a1);
      const y1 = cy + rInner * Math.sin(a1);
      if (i === 0) d += `M ${x0.toFixed(2)},${y0.toFixed(2)} `;
      d += `Q ${xm.toFixed(2)},${ym.toFixed(2)} ${x1.toFixed(2)},${y1.toFixed(2)} `;
    }
    return d + "Z";
  }

  const SCALLOPED_STAMP_PATH = buildScallopedPath(622, 346, 54, 46, 20);

  const CARD_THEMES = [
    { id: "phoebe", name: "聖光啾比", dot: "#F59E0B", bgPreview: "linear-gradient(135deg,#FFFBF0,#FDE8B0)", dark: false },
    { id: "rinascita", name: "黎那暮光", dot: "#FF7833", bgPreview: "linear-gradient(135deg,#FFF5EB,#FFD4B0)", dark: false },
    { id: "obsidian", name: "星穹墨夜", dot: "#F6AD55", bgPreview: "linear-gradient(135deg,#131627,#26243E)", dark: true },
    { id: "aurora", name: "隱海極光", dot: "#2DD4BF", bgPreview: "linear-gradient(135deg,#0B1A2C,#123A46)", dark: true },
    { id: "sakura", name: "櫻花祈願", dot: "#EC4899", bgPreview: "linear-gradient(135deg,#FFF5F8,#FFD6E7)", dark: false },
    { id: "terminal", name: "終端啾比", dot: "#22C55E", bgPreview: "linear-gradient(135deg,#08110C,#10291B)", dark: true },
    { id: "matcha", name: "抹茶修院", dot: "#4D8B55", bgPreview: "linear-gradient(135deg,#F6FAF2,#DCECD6)", dark: false },
    { id: "glacier", name: "晴空教堂", dot: "#0EA5E9", bgPreview: "linear-gradient(135deg,#F0F9FF,#CFEBFF)", dark: false },
  ];

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function approxWidth(str, fontSize = 12) {
    let units = 0;
    for (const ch of String(str)) {
      units += /[^\x00-\xff]/.test(ch) ? 1.04 : 0.6;
    }
    return units * fontSize;
  }

  function truncateByWidth(str, maxPx, fontSize) {
    const s = String(str || "");
    if (approxWidth(s, fontSize) <= maxPx) return s;
    let out = "";
    for (const ch of s) {
      if (approxWidth(out + ch + "…", fontSize) > maxPx) break;
      out += ch;
    }
    return out + "…";
  }

  function renderBrandMark(accent, accent2, ink, staticExport) {
    const inner = `
      <rect x="-15" y="-15" width="30" height="30" rx="9" fill="${accent}"/>
      <path d="M 0,-10 L 2.8,-2.8 L 10,0 L 2.8,2.8 L 0,10 L -2.8,2.8 L -10,0 L -2.8,-2.8 Z" fill="${accent2}" stroke="${ink}" stroke-width="1.3" stroke-linejoin="round"/>
    `;
    return staticExport
      ? `<g transform="translate(49,39)">${inner}</g>`
      : `<g transform="translate(49,39)"><g class="vn-wiggle">${inner}</g></g>`;
  }

  // Render high-craft transparent 菲比啾比 artwork smoothly integrated above/on the progress pill
  function renderPhoebeArt(artKey, opts = {}) {
    const artMap = (artMod && artMod.PHOEBE_ART) || {};
    const uri = artMap[artKey] || artMap.classic || "";
    if (!uri) return "";

    const x = opts.x ?? 452;
    const y = opts.y ?? 14;
    const w = opts.w ?? 206;
    const h = opts.h ?? 206;
    const staticExport = opts.staticExport === true;
    const animClass = staticExport ? "" : (opts.animClass || "vn-breathe");

    return `
      <g${animClass ? ` class="${animClass}"` : ""} style="transform-origin:${(x + w / 2).toFixed(1)}px ${(y + h).toFixed(1)}px;">
        <image x="${x}" y="${y}" width="${w}" height="${h}" href="${uri}" xlink:href="${uri}" preserveAspectRatio="xMidYMax meet"/>
      </g>`;
  }

  function buildThemeSpec(themeId, staticExport) {
    const specs = {
      phoebe: {
        prefix: "p1",
        label: "聖光啾比",
        font: FONT_SANS,
        baseFill: "#FFFBF2",
        outerBorder: "#EAD4A6",
        brandAccent: "#F59E0B",
        brandAccent2: "#FFF9E6",
        brandInk: "#5A320C",
        brandFill: "#4A2B1D",
        defs: `
          <linearGradient id="p1_price" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFB733"/><stop offset="100%" stop-color="#E66414"/>
          </linearGradient>
          <pattern id="p1_gingham" width="24" height="24" patternUnits="userSpaceOnUse">
            <rect width="24" height="24" fill="#FFF4CC"/>
            <rect width="12" height="24" fill="#FFE696" fill-opacity="0.52"/>
            <rect width="24" height="12" fill="#FFE696" fill-opacity="0.52"/>
          </pattern>`,
        backdrop: `
          <g>
            <path d="M 424,0 L 720,0 L 720,282 L 424,282 Q 400,258 420,234 Q 396,208 418,182 Q 394,156 416,130 Q 396,104 418,78 Q 400,52 424,26 Q 408,10 424,0 Z" fill="url(#p1_gingham)"/>
            <g transform="translate(556, 128)"><g class="${staticExport ? "" : "vn-aura-pulse"}">
              <circle cx="0" cy="0" r="98" fill="#FFF9E6" fill-opacity="0.52" stroke="#F6C453" stroke-width="2" stroke-dasharray="10 6"/>
            </g></g>
            <g transform="translate(450, 44)"><g class="${staticExport ? "" : "vn-spark"}">
              <path d="M -3.5,-3.5 L 0,-15 L 3.5,-3.5 L 15,0 L 3.5,3.5 L 0,15 L -3.5,3.5 L -15,0 Z" fill="#FFD452" stroke="#5A320C" stroke-width="1.5"/>
            </g></g>
            <g transform="translate(674, 46) rotate(12)"><g class="${staticExport ? "" : "vn-heart"}">
              <path d="M -11,-3.5 C -11,-10 -3,-12 0,-5.5 C 3,-12 11,-10 11,-3.5 C 11,4.5 0,11 0,11 C 0,11 -11,4.5 -11,-3.5 Z" fill="#FF7C8B" stroke="#5A320C" stroke-width="1.8"/>
            </g></g>
          </g>`,
        // classic.png has her hands resting flat at the bottom — place right on top of the progress pill!
        mascotOverPill: true,
        mascot: renderPhoebeArt("classic", { x: 452, y: 12, w: 204, h: 208, staticExport }),
        meterBg: "#FFFFFF", meterStroke: "#4A2B1D", meterStrokeW: "2.8",
        segFill: "#F59E0B", segEmpty: "#F5E6C8", meterText: "#4A2B1D",
        badgeBg: "#E8F5FE", badgeStroke: "#5AA9E6", badgeDot: "#2563EB", badgeText: "#1E40AF",
        snapBg: "#FFF0C2", snapStroke: "#E8B95B", snapDot: "#F59E0B", snapText: "#7A4815",
        titleFill: "#3B2316", mutedFill: "#8A6D55", strongFill: "#4A2B1D",
        priceFill: "url(#p1_price)", priceStroke: "#4A2B1D", priceStrokeW: "3",
        pillBg: "#FFF2C7", pillStroke: "#E8B95B", pillText: "#7A4815",
        traitBg: "#E6F3FF", traitStroke: "#7CB4EB", traitText: "#1D4E89",
        perfStroke: "#CBB084", dividerStroke: "#ECDEC6",
        iconStroke: "#C4742C", tagStroke: "#E07A16", resaleFill: "#E14B3C", footerFill: "#9B7E64",
        stampProfit: { fill: "#E54E42", stroke: "#BF3429", dash: "#FFE3DE", text: "#FFFFFF", pillBg: "#FFFFFF", pillText: "#CF3A2E" },
        stampDiscount: { fill: "#2FA15B", stroke: "#1E7B42", dash: "#DCFCE7", text: "#FFFFFF", pillBg: "#FFFFFF", pillText: "#1E7B42" },
        stampFlat: { fill: "#E08E26", stroke: "#B86E14", dash: "#FEF3C7", text: "#FFFFFF", pillBg: "#FFFFFF", pillText: "#A6600C" },
      },

      rinascita: {
        prefix: "p2",
        label: "黎那暮光",
        font: FONT_SANS,
        baseFill: "url(#p2_bg)",
        outerBorder: "#F7CBA0",
        brandAccent: "#FF6B2C",
        brandAccent2: "#FFF4E6",
        brandInk: "#5A240B",
        brandFill: "#C94A08",
        defs: `
          <linearGradient id="p2_bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFFDF9"/><stop offset="52%" stop-color="#FFF1E2"/><stop offset="100%" stop-color="#FFDFC4"/>
          </linearGradient>
          <linearGradient id="p2_price" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FF9A2E"/><stop offset="100%" stop-color="#EA4810"/>
          </linearGradient>
          <radialGradient id="p2_sun" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#FFB457" stop-opacity="0.72"/><stop offset="55%" stop-color="#FF7A29" stop-opacity="0.22"/><stop offset="100%" stop-color="#FF6B1A" stop-opacity="0"/>
          </radialGradient>`,
        backdrop: `
          <g>
            <g transform="translate(558,128)"><g class="${staticExport ? "" : "vn-aura-pulse"}"><circle cx="0" cy="0" r="142" fill="url(#p2_sun)"/></g></g>
            <g transform="translate(450,52)"><g class="${staticExport ? "" : "vn-float-slow"}"><circle cx="0" cy="0" r="10" fill="#FFB35C" fill-opacity="0.45"/></g></g>
            <g transform="translate(672,50)"><g class="${staticExport ? "" : "vn-spark"}"><path d="M -3.5,-3.5 L 0,-15 L 3.5,-3.5 L 15,0 L 3.5,3.5 L 0,15 L -3.5,3.5 L -15,0 Z" fill="#FFFFFF" fill-opacity="0.92"/></g></g>
          </g>`,
        mascotOverPill: false,
        mascot: renderPhoebeArt("starry", { x: 454, y: 12, w: 204, h: 204, staticExport }),
        meterBg: "#FFFFFF", meterStroke: "#E58B4B", meterStrokeW: "2.5",
        segFill: "url(#p2_price)", segEmpty: "#FDE8D4", meterText: "#C94A08",
        badgeBg: "#FFF0E0", badgeStroke: "#FF9B52", badgeDot: "#FF6B1A", badgeText: "#B84306",
        snapBg: "#FFE8D1", snapStroke: "#E58B4B", snapDot: "#B84306", snapText: "#8C3205",
        titleFill: "#3D1E0B", mutedFill: "#946547", strongFill: "#4D230B",
        priceFill: "url(#p2_price)", priceStroke: "", priceStrokeW: "",
        pillBg: "#FFF1E2", pillStroke: "#F7B783", pillText: "#A64008",
        traitBg: "#FFE5CF", traitStroke: "#F29D5C", traitText: "#9E3906",
        perfStroke: "#E5B78E", dividerStroke: "#F3D9C0",
        iconStroke: "#E86A1E", tagStroke: "#FF6B1A", resaleFill: "#E84B1C", footerFill: "#A3785C",
        stampProfit: { fill: "#FF5B2E", stroke: "#D93B14", dash: "#FFE3D6", text: "#FFFFFF", pillBg: "#FFF6F0", pillText: "#D93B14" },
        stampDiscount: { fill: "#2FA364", stroke: "#1E7D4A", dash: "#DCFCE7", text: "#FFFFFF", pillBg: "#F2FDF6", pillText: "#1E7D4A" },
        stampFlat: { fill: "#E89122", stroke: "#B86B0C", dash: "#FEF3C7", text: "#FFFFFF", pillBg: "#FFFBEB", pillText: "#B86B0C" },
      },

      obsidian: {
        prefix: "p3",
        label: "星穹墨夜",
        font: FONT_SANS,
        baseFill: "url(#p3_bg)",
        outerBorder: "#3A3F5C",
        brandAccent: "#F6AD55",
        brandAccent2: "#161926",
        brandInk: "#161926",
        brandFill: "#FBE2B4",
        defs: `
          <linearGradient id="p3_bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#11131E"/><stop offset="56%" stop-color="#191D2E"/><stop offset="100%" stop-color="#252338"/>
          </linearGradient>
          <linearGradient id="p3_gold" x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stop-color="#FFE5AD"/><stop offset="52%" stop-color="#F6A144"/><stop offset="100%" stop-color="#E07222"/>
          </linearGradient>
          <radialGradient id="p3_glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#F6AD55" stop-opacity="0.38"/><stop offset="55%" stop-color="#805AD5" stop-opacity="0.18"/><stop offset="100%" stop-color="#11131E" stop-opacity="0"/>
          </radialGradient>`,
        backdrop: `
          <g>
            <g transform="translate(556,126)"><g class="${staticExport ? "" : "vn-aura-pulse"}"><circle cx="0" cy="0" r="144" fill="url(#p3_glow)"/></g></g>
            <g transform="translate(668, 44)"><g class="${staticExport ? "" : "vn-float-slow"}">
              <path d="M 8,-14 A 15,15 0 1,0 14,10 A 11.5,11.5 0 1,1 8,-14 Z" fill="#FFE09E"/>
            </g></g>
            <circle cx="444" cy="46" r="2.4" fill="#FFE09E" class="${staticExport ? "" : "vn-twinkle-1"}"/>
            <circle cx="470" cy="96" r="1.8" fill="#B794F4" class="${staticExport ? "" : "vn-twinkle-2"}"/>
            <circle cx="684" cy="112" r="2.2" fill="#FFE09E" class="${staticExport ? "" : "vn-twinkle-2"}"/>
            <g transform="translate(450, 72)"><g class="${staticExport ? "" : "vn-spark"}"><path d="M -2.5,-2.5 L 0,-11 L 2.5,-2.5 L 11,0 L 2.5,2.5 L 0,11 L -2.5,2.5 L -11,0 Z" fill="#FFE09E"/></g></g>
          </g>`,
        mascotOverPill: false,
        mascot: renderPhoebeArt("starry", { x: 454, y: 12, w: 204, h: 204, staticExport }),
        meterBg: "#11131E", meterStroke: "#4E5475", meterStrokeW: "2.2",
        segFill: "url(#p3_gold)", segEmpty: "#282C42", meterText: "#FFE0A3",
        badgeBg: "rgba(246,173,85,0.16)", badgeStroke: "rgba(246,173,85,0.5)", badgeDot: "#F6AD55", badgeText: "#FFE0A3",
        snapBg: "rgba(183,148,244,0.15)", snapStroke: "rgba(183,148,244,0.45)", snapDot: "#B794F4", snapText: "#E9D8FD",
        titleFill: "#F8F4EE", mutedFill: "#9CA3BE", strongFill: "#F8E5C8",
        priceFill: "url(#p3_gold)", priceStroke: "", priceStrokeW: "",
        pillBg: "rgba(255,255,255,0.07)", pillStroke: "rgba(255,255,255,0.18)", pillText: "#E2E8F0",
        traitBg: "rgba(246,173,85,0.16)", traitStroke: "rgba(246,173,85,0.42)", traitText: "#FBD38D",
        perfStroke: "#3C425E", dividerStroke: "#2E334D",
        iconStroke: "#F6AD55", tagStroke: "#F6AD55", resaleFill: "#FF7B61", footerFill: "#8890AD",
        stampProfit: { fill: "#E5533C", stroke: "#FF8A75", dash: "#FFE3DE", text: "#FFFFFF", pillBg: "#181C2B", pillText: "#FF8A75" },
        stampDiscount: { fill: "#10B981", stroke: "#6EE7B7", dash: "#D1FAE5", text: "#FFFFFF", pillBg: "#181C2B", pillText: "#6EE7B7" },
        stampFlat: { fill: "#D97706", stroke: "#FCD34D", dash: "#FEF3C7", text: "#FFFFFF", pillBg: "#181C2B", pillText: "#FCD34D" },
      },

      aurora: {
        prefix: "p4",
        label: "隱海極光",
        font: FONT_SANS,
        baseFill: "url(#p4_bg)",
        outerBorder: "#1E5162",
        brandAccent: "#2DD4BF",
        brandAccent2: "#0B192C",
        brandInk: "#091826",
        brandFill: "#99F6E4",
        defs: `
          <linearGradient id="p4_bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#091524"/><stop offset="55%" stop-color="#0F263B"/><stop offset="100%" stop-color="#113942"/>
          </linearGradient>
          <linearGradient id="p4_price" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0%" stop-color="#5EEAD4"/><stop offset="55%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#A78BFA"/>
          </linearGradient>
          <linearGradient id="p4_wave" x1="0" y1="0" x2="1" y2="0.5">
            <stop offset="0%" stop-color="#2DD4BF" stop-opacity="0.45"/><stop offset="55%" stop-color="#38BDF8" stop-opacity="0.32"/><stop offset="100%" stop-color="#818CF8" stop-opacity="0.1"/>
          </linearGradient>`,
        backdrop: `
          <g>
            <g class="${staticExport ? "" : "vn-aurora-wave"}">
              <path d="M 380,10 Q 490,78 590,34 T 740,70 L 740,0 L 380,0 Z" fill="url(#p4_wave)"/>
              <path d="M 410,95 Q 520,40 620,86 T 740,56 L 740,145 Q 610,120 410,145 Z" fill="url(#p4_wave)" opacity="0.55"/>
            </g>
            <circle cx="446" cy="64" r="2.2" fill="#99F6E4" class="${staticExport ? "" : "vn-twinkle-1"}"/>
            <circle cx="672" cy="46" r="2.5" fill="#7DD3FC" class="${staticExport ? "" : "vn-twinkle-2"}"/>
            <circle cx="688" cy="112" r="1.8" fill="#C4B5FD" class="${staticExport ? "" : "vn-twinkle-1"}"/>
          </g>`,
        mascotOverPill: false,
        mascot: renderPhoebeArt("glasses", { x: 462, y: 12, w: 188, h: 204, staticExport }),
        meterBg: "#0A1B2B", meterStroke: "#2DD4BF", meterStrokeW: "2.2",
        segFill: "url(#p4_price)", segEmpty: "#183449", meterText: "#5EEAD4",
        badgeBg: "rgba(45,212,191,0.16)", badgeStroke: "rgba(45,212,191,0.5)", badgeDot: "#2DD4BF", badgeText: "#99F6E4",
        snapBg: "rgba(56,189,248,0.16)", snapStroke: "rgba(56,189,248,0.45)", snapDot: "#38BDF8", snapText: "#BAE6FD",
        titleFill: "#F0FDFA", mutedFill: "#89B3C4", strongFill: "#CCFBF1",
        priceFill: "url(#p4_price)", priceStroke: "", priceStrokeW: "",
        pillBg: "rgba(255,255,255,0.07)", pillStroke: "rgba(125,211,252,0.28)", pillText: "#E0F2FE",
        traitBg: "rgba(45,212,191,0.16)", traitStroke: "rgba(45,212,191,0.45)", traitText: "#5EEAD4",
        perfStroke: "#1E4B5E", dividerStroke: "#1C4054",
        iconStroke: "#38BDF8", tagStroke: "#2DD4BF", resaleFill: "#FB7185", footerFill: "#7AA4B8",
        stampProfit: { fill: "#F43F5E", stroke: "#FDA4AF", dash: "#FFE4E6", text: "#FFFFFF", pillBg: "#0F263B", pillText: "#FDA4AF" },
        stampDiscount: { fill: "#10B981", stroke: "#6EE7B7", dash: "#D1FAE5", text: "#FFFFFF", pillBg: "#0F263B", pillText: "#6EE7B7" },
        stampFlat: { fill: "#0EA5E9", stroke: "#7DD3FC", dash: "#E0F2FE", text: "#FFFFFF", pillBg: "#0F263B", pillText: "#7DD3FC" },
      },

      sakura: {
        prefix: "p5",
        label: "櫻花祈願",
        font: FONT_SANS,
        baseFill: "url(#p5_bg)",
        outerBorder: "#F5BFD2",
        brandAccent: "#EC4899",
        brandAccent2: "#FFF0F5",
        brandInk: "#5C1334",
        brandFill: "#BE185D",
        defs: `
          <linearGradient id="p5_bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFFBFD"/><stop offset="55%" stop-color="#FFF0F6"/><stop offset="100%" stop-color="#FFE0EC"/>
          </linearGradient>
          <linearGradient id="p5_price" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#F43F5E"/><stop offset="100%" stop-color="#DB2777"/>
          </linearGradient>`,
        backdrop: `
          <g>
            <circle cx="556" cy="128" r="118" fill="#FFCCE0" fill-opacity="0.38"/>
            <g transform="translate(448,50)"><g class="${staticExport ? "" : "vn-petal-1"}"><ellipse cx="0" cy="0" rx="10" ry="5.5" fill="#F9A8D4" transform="rotate(-24)"/></g></g>
            <g transform="translate(670,58)"><g class="${staticExport ? "" : "vn-petal-2"}"><ellipse cx="0" cy="0" rx="9" ry="5" fill="#F472B6" opacity="0.72" transform="rotate(32)"/></g></g>
            <g transform="translate(432,148)"><g class="${staticExport ? "" : "vn-petal-2"}"><ellipse cx="0" cy="0" rx="8" ry="4.5" fill="#FBCFE8" transform="rotate(18)"/></g></g>
            <g transform="translate(684,158)"><g class="${staticExport ? "" : "vn-petal-1"}"><ellipse cx="0" cy="0" rx="9" ry="5" fill="#F9A8D4" opacity="0.82" transform="rotate(-38)"/></g></g>
          </g>`,
        mascotOverPill: false,
        mascot: renderPhoebeArt("sakura", { x: 462, y: 12, w: 188, h: 204, staticExport }),
        meterBg: "#FFFFFF", meterStroke: "#E87EA1", meterStrokeW: "2.4",
        segFill: "url(#p5_price)", segEmpty: "#FCE1EC", meterText: "#BE185D",
        badgeBg: "#FFE6F0", badgeStroke: "#F48FB1", badgeDot: "#EC4899", badgeText: "#9D174D",
        snapBg: "#FFF1F5", snapStroke: "#F5B5CC", snapDot: "#DB2777", snapText: "#831843",
        titleFill: "#4A152C", mutedFill: "#9B647B", strongFill: "#6B2141",
        priceFill: "url(#p5_price)", priceStroke: "", priceStrokeW: "",
        pillBg: "#FFF0F5", pillStroke: "#F5B5CC", pillText: "#9D174D",
        traitBg: "#FFE2EE", traitStroke: "#F08CB2", traitText: "#BE185D",
        perfStroke: "#E8AFC4", dividerStroke: "#F6D4E1",
        iconStroke: "#DB2777", tagStroke: "#EC4899", resaleFill: "#E11D48", footerFill: "#A36F84",
        stampProfit: { fill: "#E11D48", stroke: "#BE123C", dash: "#FFE4E6", text: "#FFFFFF", pillBg: "#FFF5F7", pillText: "#BE123C" },
        stampDiscount: { fill: "#16A34A", stroke: "#15803D", dash: "#DCFCE7", text: "#FFFFFF", pillBg: "#F0FDF4", pillText: "#15803D" },
        stampFlat: { fill: "#D97706", stroke: "#B45309", dash: "#FEF3C7", text: "#FFFFFF", pillBg: "#FFFBEB", pillText: "#B45309" },
      },

      terminal: {
        prefix: "p6",
        label: "終端啾比",
        font: FONT_MONO,
        baseFill: "url(#p6_bg)",
        outerBorder: "#1E4D31",
        brandAccent: "#22C55E",
        brandAccent2: "#08140C",
        brandInk: "#05120A",
        brandFill: "#4ADE80",
        defs: `
          <linearGradient id="p6_bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#07100B"/><stop offset="60%" stop-color="#0C1B12"/><stop offset="100%" stop-color="#11281B"/>
          </linearGradient>
          <pattern id="p6_grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#22C55E" stroke-opacity="0.09" stroke-width="1"/>
          </pattern>`,
        backdrop: `
          <g>
            <rect x="0" y="0" width="720" height="420" fill="url(#p6_grid)"/>
            <rect x="420" y="18" width="272" height="202" rx="14" fill="#06120A" stroke="#1E5232" stroke-width="1.5"/>
            <circle cx="436" cy="33" r="3.5" fill="#EF4444"/><circle cx="448" cy="33" r="3.5" fill="#F59E0B"/><circle cx="460" cy="33" r="3.5" fill="#22C55E"/>
            <text x="474" y="37" fill="#4ADE80" font-family="${FONT_MONO}" font-size="10.5" opacity="0.75">phoebe --chubby</text>
            ${staticExport ? "" : `<rect x="422" y="44" width="268" height="14" fill="#22C55E" opacity="0.08" class="vn-scanline"/>`}
          </g>`,
        mascotOverPill: false,
        mascot: renderPhoebeArt("glasses", { x: 472, y: 40, w: 170, h: 174, staticExport }),
        meterBg: "#06120A", meterStroke: "#22C55E", meterStrokeW: "2.2",
        segFill: "#22C55E", segEmpty: "#14301E", meterText: "#4ADE80",
        badgeBg: "rgba(34,197,94,0.16)", badgeStroke: "rgba(34,197,94,0.5)", badgeDot: "#22C55E", badgeText: "#86EFAC",
        snapBg: "rgba(250,204,21,0.14)", snapStroke: "rgba(250,204,21,0.45)", snapDot: "#FACC15", snapText: "#FEF08A",
        titleFill: "#ECFDF5", mutedFill: "#6E9E80", strongFill: "#BBF7D0",
        priceFill: "#4ADE80", priceStroke: "", priceStrokeW: "",
        pillBg: "rgba(34,197,94,0.11)", pillStroke: "rgba(34,197,94,0.35)", pillText: "#BBF7D0",
        traitBg: "rgba(34,197,94,0.2)", traitStroke: "rgba(74,222,128,0.5)", traitText: "#4ADE80",
        perfStroke: "#1C4F31", dividerStroke: "#163D26",
        iconStroke: "#4ADE80", tagStroke: "#22C55E", resaleFill: "#FACC15", footerFill: "#5F8F71",
        stampProfit: { fill: "#EF4444", stroke: "#FCA5A5", dash: "#FEE2E2", text: "#FFFFFF", pillBg: "#07100B", pillText: "#FCA5A5" },
        stampDiscount: { fill: "#22C55E", stroke: "#86EFAC", dash: "#DCFCE7", text: "#052E16", pillBg: "#07100B", pillText: "#4ADE80" },
        stampFlat: { fill: "#EAB308", stroke: "#FEF08A", dash: "#FEF9C3", text: "#1C1917", pillBg: "#07100B", pillText: "#FEF08A" },
      },

      matcha: {
        prefix: "p7",
        label: "抹茶修院",
        font: FONT_SANS,
        baseFill: "url(#p7_bg)",
        outerBorder: "#C5DABF",
        brandAccent: "#4D8B55",
        brandAccent2: "#F5FAF1",
        brandInk: "#17331C",
        brandFill: "#2F5D34",
        defs: `
          <linearGradient id="p7_bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FAFDF7"/><stop offset="58%" stop-color="#F1F7EC"/><stop offset="100%" stop-color="#E1EEDB"/>
          </linearGradient>
          <linearGradient id="p7_price" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#3F8F4F"/><stop offset="100%" stop-color="#215B32"/>
          </linearGradient>`,
        backdrop: `
          <g>
            <circle cx="556" cy="128" r="116" fill="#CDE5C4" fill-opacity="0.48"/>
            <g transform="translate(450, 56) rotate(-20)"><g class="${staticExport ? "" : "vn-float-slow"}">
              <path d="M 0,-14 C 12,-6 12,10 0,16 C -12,10 -12,-6 0,-14 Z" fill="#82B87A" opacity="0.65"/>
            </g></g>
            <g transform="translate(672, 60) rotate(24)"><g class="${staticExport ? "" : "vn-float-slow"}">
              <path d="M 0,-12 C 10,-4 10,8 0,14 C -10,8 -10,-4 0,-12 Z" fill="#68A362" opacity="0.55"/>
            </g></g>
          </g>`,
        mascotOverPill: false,
        mascot: renderPhoebeArt("sakura", { x: 462, y: 12, w: 188, h: 204, staticExport }),
        meterBg: "#FFFFFF", meterStroke: "#6D9C6A", meterStrokeW: "2.4",
        segFill: "url(#p7_price)", segEmpty: "#E2EFE0", meterText: "#27542D",
        badgeBg: "#E6F4E2", badgeStroke: "#89BA82", badgeDot: "#3F8F4F", badgeText: "#25542C",
        snapBg: "#F3F1DC", snapStroke: "#C9BF85", snapDot: "#B5932A", snapText: "#6E5611",
        titleFill: "#1E3622", mutedFill: "#648068", strongFill: "#25452A",
        priceFill: "url(#p7_price)", priceStroke: "", priceStrokeW: "",
        pillBg: "#EEF6EA", pillStroke: "#B8D4B2", pillText: "#2D5933",
        traitBg: "#DFEFDA", traitStroke: "#8FC088", traitText: "#224E28",
        perfStroke: "#B2C9AD", dividerStroke: "#D4E4CF",
        iconStroke: "#4D8B55", tagStroke: "#3F8F4F", resaleFill: "#D95338", footerFill: "#708C74",
        stampProfit: { fill: "#D94F3D", stroke: "#B53828", dash: "#FFE4E0", text: "#FFFFFF", pillBg: "#FFF9F7", pillText: "#B53828" },
        stampDiscount: { fill: "#388E4C", stroke: "#256935", dash: "#DCFCE7", text: "#FFFFFF", pillBg: "#F4FBF6", pillText: "#256935" },
        stampFlat: { fill: "#C98924", stroke: "#9C6712", dash: "#FEF3C7", text: "#FFFFFF", pillBg: "#FFFDF5", pillText: "#9C6712" },
      },

      glacier: {
        prefix: "p8",
        label: "晴空教堂",
        font: FONT_SANS,
        baseFill: "url(#p8_bg)",
        outerBorder: "#B8DDF5",
        brandAccent: "#0EA5E9",
        brandAccent2: "#F0F9FF",
        brandInk: "#0A2A42",
        brandFill: "#0369A1",
        defs: `
          <linearGradient id="p8_bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FAFDFF"/><stop offset="56%" stop-color="#EDF7FF"/><stop offset="100%" stop-color="#D7EEFF"/>
          </linearGradient>
          <linearGradient id="p8_price" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0EA5E9"/><stop offset="100%" stop-color="#2563EB"/>
          </linearGradient>`,
        backdrop: `
          <g>
            <g class="${staticExport ? "" : "vn-cloud-l"}" opacity="0.9">
              <ellipse cx="470" cy="60" rx="34" ry="15" fill="#FFFFFF"/>
              <circle cx="458" cy="52" r="14" fill="#FFFFFF"/><circle cx="478" cy="50" r="16" fill="#FFFFFF"/>
            </g>
            <g class="${staticExport ? "" : "vn-cloud-r"}" opacity="0.84">
              <ellipse cx="662" cy="74" rx="30" ry="13" fill="#FFFFFF"/>
              <circle cx="652" cy="66" r="13" fill="#FFFFFF"/><circle cx="670" cy="68" r="12" fill="#FFFFFF"/>
            </g>
            <g transform="translate(662, 34)"><g class="${staticExport ? "" : "vn-spark"}">
              <path d="M -3,-3 L 0,-12 L 3,-3 L 12,0 L 3,3 L 0,12 L -3,3 L -12,0 Z" fill="#38BDF8"/>
            </g></g>
          </g>`,
        mascotOverPill: true,
        mascot: renderPhoebeArt("classic", { x: 452, y: 12, w: 204, h: 208, staticExport }),
        meterBg: "#FFFFFF", meterStroke: "#38BDF8", meterStrokeW: "2.4",
        segFill: "url(#p8_price)", segEmpty: "#DCF0FD", meterText: "#0369A1",
        badgeBg: "#E0F2FE", badgeStroke: "#7DD3FC", badgeDot: "#0EA5E9", badgeText: "#0369A1",
        snapBg: "#EFF6FF", snapStroke: "#93C5FD", snapDot: "#2563EB", snapText: "#1D4ED8",
        titleFill: "#0F2942", mutedFill: "#5C809E", strongFill: "#133B5C",
        priceFill: "url(#p8_price)", priceStroke: "", priceStrokeW: "",
        pillBg: "#EBF6FF", pillStroke: "#A7D5F7", pillText: "#0369A1",
        traitBg: "#DBF0FE", traitStroke: "#6AC2F7", traitText: "#075985",
        perfStroke: "#9CC9E8", dividerStroke: "#C7E2F5",
        iconStroke: "#0284C7", tagStroke: "#0EA5E9", resaleFill: "#E11D48", footerFill: "#6A8DAB",
        stampProfit: { fill: "#E11D48", stroke: "#BE123C", dash: "#FFE4E6", text: "#FFFFFF", pillBg: "#FFFFFF", pillText: "#BE123C" },
        stampDiscount: { fill: "#10B981", stroke: "#059669", dash: "#D1FAE5", text: "#FFFFFF", pillBg: "#FFFFFF", pillText: "#059669" },
        stampFlat: { fill: "#0284C7", stroke: "#0369A1", dash: "#E0F2FE", text: "#FFFFFF", pillBg: "#FFFFFF", pillText: "#0369A1" },
      },
    };

    return specs[themeId] || specs.phoebe;
  }

  function renderProgressSegments(spec, ratio, staticExport) {
    const count = 10;
    const filled = Math.round(Math.max(0, Math.min(1, ratio)) * count);
    let out = "";
    for (let i = 0; i < count; i++) {
      const x = 434 + i * 16.5;
      const isLit = i < filled;
      const anim = !staticExport && isLit ? ` class="vn-seg" style="animation-delay:${(0.16 + i * 0.045).toFixed(3)}s;transform-origin:${(x + 6).toFixed(1)}px 233px"` : "";
      out += `<rect${anim} x="${x.toFixed(1)}" y="223" width="12" height="20" rx="5" fill="${isLit ? spec.segFill : spec.segEmpty}"/>`;
    }
    return out;
  }

  function renderScallopedStamp(spec, calc, deltaStr, staticExport) {
    let palette;
    let label;
    let subText;

    if (calc.verdict !== "none" && deltaStr) {
      palette =
        calc.verdict === "profit"
          ? spec.stampProfit
          : calc.verdict === "discount"
            ? spec.stampDiscount
            : spec.stampFlat;
      label = calc.verdict === "profit" ? "溢 價" : calc.verdict === "discount" ? "折 價" : "平 價";
      subText = deltaStr;
    } else {
      // Valuation-only status seal so the ticket stub corner stays balanced and decorative
      palette =
        calc.tier === "high"
          ? spec.stampDiscount
          : calc.tier === "mid"
            ? spec.stampFlat
            : spec.stampProfit;
      label = calc.tier === "high" ? "剩餘充足" : calc.tier === "mid" ? "剩餘適中" : "即將到期";
      subText = `${calc.avgPercent.toFixed(1)}%`;
    }

    const labelSize = label.length >= 4 ? 15.5 : 21;
    const pillW = Math.max(66, Math.min(96, approxWidth(subText, 11) + 18));
    const inner = `
      <g transform="rotate(-12 622 346)">
        <path d="${SCALLOPED_STAMP_PATH}" fill="${palette.fill}" stroke="${palette.stroke}" stroke-width="2.4"/>
        <circle cx="622" cy="346" r="39" fill="none" stroke="${palette.dash}" stroke-width="1.3" stroke-dasharray="4 3" opacity="0.88"/>
        <text x="622" y="340" text-anchor="middle" font-family="${FONT_SANS}" font-size="${labelSize}" font-weight="900" fill="${palette.text}" letter-spacing="0.5">${label}</text>
        <rect x="${(622 - pillW / 2).toFixed(1)}" y="352" width="${pillW.toFixed(1)}" height="21" rx="10.5" fill="${palette.pillBg}"/>
        <text x="622" y="366.5" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="800" fill="${palette.pillText}">${esc(subText)}</text>
      </g>`;
    return staticExport
      ? inner
      : `<g class="vn-stamp-slam" style="transform-origin:622px 346px">${inner}</g>`;
  }

  function buildSpecsTokens(item) {
    const out = [];
    if (item.specs?.cpu) out.push({ t: `${item.specs.cpu}C`, isTrait: false });
    if (item.specs?.ram) out.push({ t: item.specs.ram, isTrait: false });
    if (item.specs?.disk) out.push({ t: item.specs.disk, isTrait: false });
    if (item.specs?.bw) out.push({ t: item.specs.bw, isTrait: false });
    if (item.specs?.traffic) out.push({ t: item.specs.traffic, isTrait: false });
    (item.traits || []).forEach((tr) => out.push({ t: tr, isTrait: true }));
    return out;
  }

  function generateCardSVG(calc, state, opts = {}) {
    const staticExport = opts.staticExport === true;
    const spec = buildThemeSpec(opts.themeId || "phoebe", staticExport);
    const showSpecs = opts.showSpecs !== false;
    const liveMode = opts.liveMode !== false;
    const note = (opts.note || "").trim();
    const refDate = opts.refDate instanceof Date ? opts.refDate : new Date();
    const todayDot = calcMod.formatDateISO(refDate).replace(/-/g, ".");
    const currency = state.targetCurrency || "CNY";
    const currName = (ratesMod.CURRENCIES[currency] && ratesMod.CURRENCIES[currency].name) || currency;

    const first = calc.validItems[0];
    const isMulti = calc.validItems.length > 1;
    const rawTitle = isMulti
      ? `${first.item.name || "VPS 打包組合"} 等 ${calc.validItems.length} 台`
      : first.item.name || "VPS 伺服器剩餘價值";

    const titleSize = rawTitle.length > 18 ? 19 : 22;
    const displayTitle = truncateByWidth(rawTitle, 360, titleSize);

    const mainVal = ratesMod.formatMoney(calc.totalRemainingTarget, currency);
    const priceSize = mainVal.length > 10 ? 40 : mainVal.length > 8 ? 46 : 52;
    const origVal = ratesMod.formatMoney(calc.totalOriginalTarget, currency);
    const dailyVal = `${ratesMod.formatMoney(calc.totalDailyTarget, currency)}/天`;
    const expStr = calcMod.formatDateISO(calc.primaryExpiry);
    const clampedRatio = Math.max(0, Math.min(1, calc.avgRatio));
    const meterText = `${calc.avgPercent.toFixed(1)}%`;
    const meterFontSize = meterText.length > 5 ? 14 : 15.5;

    const pillSVGs = [];
    if (showSpecs) {
      const items = isMulti
        ? calc.validItems.slice(0, 4).map((r, i) => ({ t: `${truncateByWidth(r.item.name || `VPS#${i + 1}`, 76, 11.5)} · ${Math.round(r.remainingDays)}d`, isTrait: i % 2 === 1 }))
        : buildSpecsTokens(first.item);

      let pillX = 34;
      items.forEach((item, idx) => {
        const w = Math.max(40, approxWidth(item.t, 12) + 18);
        if (pillX + w > 400) return;
        const bg = item.isTrait ? spec.traitBg : spec.pillBg;
        const st = item.isTrait ? spec.traitStroke : spec.pillStroke;
        const tx = item.isTrait ? spec.traitText : spec.pillText;
        const anim = staticExport ? "" : ` class="vn-rise" style="animation-delay:${(0.16 + idx * 0.045).toFixed(2)}s"`;
        pillSVGs.push(
          `<g${anim}>` +
            `<rect x="${pillX.toFixed(1)}" y="241" width="${w.toFixed(1)}" height="24" rx="12" fill="${bg}" stroke="${st}" stroke-width="1.2"/>` +
            `<text x="${(pillX + w / 2).toFixed(1)}" y="257" text-anchor="middle" font-family="${spec.font}" font-size="11.8" font-weight="700" fill="${tx}">${esc(item.t)}</text>` +
          `</g>`
        );
        pillX += w + 7;
      });
    }

    const badgeBg = liveMode ? spec.badgeBg : spec.snapBg;
    const badgeStroke = liveMode ? spec.badgeStroke : spec.snapStroke;
    const badgeDot = liveMode ? spec.badgeDot : spec.snapDot;
    const badgeTextColor = liveMode ? spec.badgeText : spec.snapText;
    const badgeLabel = liveMode ? "動態估值" : "鎖定快照";

    const thirdLabel = calc.resalePrice !== null ? "轉讓報價" : "購買原價";
    const thirdVal = calc.resalePrice !== null ? ratesMod.formatMoney(calc.resalePrice, currency) : origVal;
    const thirdSize = thirdVal.length > 9 ? "18.5" : "21.5";

    const deltaStr = calc.premium !== null ? ratesMod.formatMoney(calc.premium, currency, true) : "";
    const stampSVG = renderScallopedStamp(spec, calc, deltaStr, staticExport);

    const priceUnderlay = spec.priceStroke
      ? `<text x="0" y="20" font-family="${FONT_MONO}" font-size="${priceSize}" font-weight="900" letter-spacing="-1.6" fill="${spec.priceStroke}" stroke="${spec.priceStroke}" stroke-width="${spec.priceStrokeW}" stroke-linejoin="round">${esc(mainVal)}</text>`
      : "";

    const footerLeft = note ? truncateByWidth(note, 400, 12) : "VPS 剩餘價值計算器 · 菲比啾比動態估值";

    const motionCSS = staticExport
      ? ""
      : `
        @keyframes vn-breathe { 0%, 100% { transform: translateY(0) scale(1,1); } 50% { transform: translateY(-4px) scale(1.014,0.988); } }
        @keyframes vn-heart { 0%, 100% { transform: translateY(0) scale(1); } 25% { transform: translateY(-4px) scale(1.14); } 55% { transform: translateY(0) scale(0.98); } }
        @keyframes vn-spark { 0%, 100% { transform: scale(0.76) rotate(-10deg); opacity: 0.72; } 50% { transform: scale(1.16) rotate(12deg); opacity: 1; } }
        @keyframes vn-wiggle { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(6deg); } }
        @keyframes vn-aura-pulse { 0%, 100% { transform: scale(0.96); opacity: 0.85; } 50% { transform: scale(1.05); opacity: 1; } }
        @keyframes vn-float-slow { 0%, 100% { transform: translate(0,0) rotate(-3deg); } 50% { transform: translate(2px,-6px) rotate(4deg); } }
        @keyframes vn-twinkle-1 { 0%, 100% { opacity: 0.95; } 50% { opacity: 0.25; } }
        @keyframes vn-twinkle-2 { 0%, 100% { opacity: 0.28; } 50% { opacity: 0.96; } }
        @keyframes vn-cloud-l { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(10px); } }
        @keyframes vn-cloud-r { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(-10px); } }
        @keyframes vn-aurora-wave { 0%, 100% { transform: translate(0,0); opacity: 0.86; } 50% { transform: translate(-8px,-5px); opacity: 1; } }
        @keyframes vn-petal-1 { 0%, 100% { transform: translate(0,0) rotate(-8deg); } 50% { transform: translate(-5px,6px) rotate(14deg); } }
        @keyframes vn-petal-2 { 0%, 100% { transform: translate(0,0) rotate(8deg); } 50% { transform: translate(-6px,7px) rotate(-12deg); } }
        @keyframes vn-scanline { 0% { transform: translateY(0); } 100% { transform: translateY(156px); } }
        @keyframes vn-seg-in { 0% { opacity: 0; transform: scaleY(0.15); } 65% { opacity: 1; transform: scaleY(1.12); } 100% { opacity: 1; transform: scaleY(1); } }
        @keyframes vn-stamp-slam { 0% { opacity: 0; transform: scale(1.48); } 55% { opacity: 1; transform: scale(0.92); } 78% { transform: scale(1.04); } 100% { opacity: 1; transform: scale(1); } }
        @keyframes vn-live-ring { 0% { transform: scale(0.8); opacity: 0.9; } 80%, 100% { transform: scale(2.6); opacity: 0; } }
        @keyframes vn-rise { 0% { opacity: 0; transform: translateY(9px); } 100% { opacity: 1; transform: translateY(0); } }
        @keyframes vn-price-pop { 0% { opacity: 0; transform: translateY(8px) scale(0.92); } 65% { opacity: 1; transform: translateY(-2px) scale(1.03); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes vn-sheen { 0%, 62% { transform: translateX(-240px); opacity: 0; } 68% { opacity: 0.42; } 88% { opacity: 0.42; } 96%, 100% { transform: translateX(960px); opacity: 0; } }
        @keyframes vn-dash-march { from { stroke-dashoffset: 24; } to { stroke-dashoffset: 0; } }
        .vn-breathe { animation: vn-breathe 3.6s ease-in-out infinite; }
        .vn-heart { animation: vn-heart 2.4s ease-in-out infinite; }
        .vn-spark { animation: vn-spark 2.2s ease-in-out infinite; }
        .vn-wiggle { animation: vn-wiggle 3.2s ease-in-out infinite; }
        .vn-aura-pulse { animation: vn-aura-pulse 4.6s ease-in-out infinite; }
        .vn-float-slow { animation: vn-float-slow 4.2s ease-in-out infinite; }
        .vn-twinkle-1 { animation: vn-twinkle-1 2.4s ease-in-out infinite; }
        .vn-twinkle-2 { animation: vn-twinkle-2 2.9s ease-in-out infinite; }
        .vn-cloud-l { animation: vn-cloud-l 8s ease-in-out infinite; }
        .vn-cloud-r { animation: vn-cloud-r 9s ease-in-out infinite; }
        .vn-aurora-wave { animation: vn-aurora-wave 6.5s ease-in-out infinite; }
        .vn-petal-1 { animation: vn-petal-1 4.2s ease-in-out infinite; }
        .vn-petal-2 { animation: vn-petal-2 4.8s ease-in-out -1s infinite; }
        .vn-scanline { animation: vn-scanline 3.6s linear infinite; }
        .vn-seg { animation: vn-seg-in 0.46s cubic-bezier(0.22,1,0.36,1) both; }
        .vn-stamp-slam { animation: vn-stamp-slam 0.62s cubic-bezier(0.22,1,0.36,1) 0.44s both; }
        .vn-live-ring { animation: vn-live-ring 2s ease-out infinite; }
        .vn-rise { animation: vn-rise 0.5s cubic-bezier(0.22,1,0.36,1) both; }
        .vn-price-pop { animation: vn-price-pop 0.56s cubic-bezier(0.22,1,0.36,1) 0.1s both; }
        .vn-sheen { animation: vn-sheen 6.5s ease-in-out infinite; }
        .vn-dash-march { animation: vn-dash-march 2.4s linear infinite; }
      `;

    const sheenDefs = staticExport
      ? ""
      : `<linearGradient id="${spec.prefix}_sheen" x1="0" y1="0" x2="1" y2="0.25">
           <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0"/>
           <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.28"/>
           <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
         </linearGradient>`;

    const liveRing =
      liveMode && !staticExport
        ? `<g transform="translate(274,39)"><circle class="vn-live-ring" cx="0" cy="0" r="4.2" fill="none" stroke="${badgeDot}" stroke-width="1.6"/></g>`
        : "";

    const meterGroup = `
      <g>
        <rect x="414" y="210" width="268" height="46" rx="23" fill="${spec.meterBg}" stroke="${spec.meterStroke}" stroke-width="${spec.meterStrokeW}"/>
        ${renderProgressSegments(spec, clampedRatio, staticExport)}
        <text x="668" y="239" text-anchor="end" font-family="${FONT_MONO}" font-size="${meterFontSize}" font-weight="800" fill="${spec.meterText}">${esc(meterText)}</text>
      </g>`;

    const mascotAndMeter = spec.mascotOverPill
      ? `${meterGroup}\n    ${spec.mascot}`
      : `${spec.mascot}\n    ${meterGroup}`;

    const svgOut = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 720 420" width="720" height="420" role="img" aria-label="VPS 剩餘價值計算器 菲比啾比 ${spec.label} 交易卡片 - ${esc(rawTitle)}">
  <title>VPS 剩餘價值計算器 · ${esc(rawTitle)} · ${esc(mainVal)}</title>
  <defs>
    <clipPath id="${spec.prefix}_ticket_clip"><path d="${TICKET_PATH}"/></clipPath>
    ${spec.defs}
    ${sheenDefs}
    ${motionCSS ? `<style>${motionCSS}</style>` : ""}
  </defs>

  <g clip-path="url(#${spec.prefix}_ticket_clip)">
    <rect x="0" y="0" width="720" height="420" fill="${spec.baseFill}"/>
    ${spec.backdrop}
    ${mascotAndMeter}

    <!-- Header: Brand + Live/Snapshot Badge -->
    <g${staticExport ? "" : ` class="vn-rise" style="animation-delay:0s"`}>
      ${renderBrandMark(spec.brandAccent, spec.brandAccent2, spec.brandInk, staticExport)}
      <text x="72" y="46" font-family="${FONT_SANS}" font-size="18.5" font-weight="900" letter-spacing="-0.2" fill="${spec.brandFill}">VPS 剩餘價值計算器</text>
      <rect x="258" y="25" width="96" height="28" rx="14" fill="${badgeBg}" stroke="${badgeStroke}" stroke-width="1.4"/>
      ${liveRing}
      <circle cx="274" cy="39" r="4.2" fill="${badgeDot}"/>
      <text x="286" y="43.5" font-family="${FONT_SANS}" font-size="12.5" font-weight="700" fill="${badgeTextColor}">${badgeLabel}</text>
    </g>

    <!-- Server Name & Hero Remaining Value -->
    <text${staticExport ? "" : ` class="vn-rise" style="animation-delay:0.06s"`} x="34" y="92" font-family="${spec.font}" font-size="${titleSize}" font-weight="800" fill="${spec.titleFill}">${esc(displayTitle)}</text>
    <text${staticExport ? "" : ` class="vn-rise" style="animation-delay:0.08s"`} x="34" y="121" font-family="${FONT_SANS}" font-size="13.5" font-weight="600" fill="${spec.mutedFill}">剩餘價值（${esc(currName)}）</text>
    <g transform="translate(34,174)">
      <g${staticExport ? "" : ` class="vn-price-pop"`}>
        ${priceUnderlay}
        <text x="0" y="20" font-family="${FONT_MONO}" font-size="${priceSize}" font-weight="900" letter-spacing="-1.6" fill="${spec.priceFill}">${esc(mainVal)}</text>
      </g>
    </g>
    <text${staticExport ? "" : ` class="vn-rise" style="animation-delay:0.14s"`} x="34" y="226" font-family="${FONT_SANS}" font-size="14" font-weight="600" fill="${spec.mutedFill}">原價 <tspan font-family="${FONT_MONO}" font-weight="800" fill="${spec.strongFill}">${esc(origVal)}</tspan>  ·  日均 <tspan font-family="${FONT_MONO}" font-weight="800" fill="${spec.strongFill}">${esc(dailyVal)}</tspan></text>

    <!-- Spec & Trait Pills -->
    <g>${pillSVGs.join("")}</g>

    <!-- Perforated Ticket Tear Line -->
    <line${staticExport ? "" : ` class="vn-dash-march"`} x1="16" y1="282" x2="704" y2="282" stroke="${spec.perfStroke}" stroke-width="2" stroke-dasharray="6 6" stroke-linecap="round"/>

    <!-- Bottom 3-Column Metrics -->
    <g${staticExport ? "" : ` class="vn-rise" style="animation-delay:0.22s"`}>
      <rect x="34" y="306" width="14" height="14" rx="3" fill="none" stroke="${spec.iconStroke}" stroke-width="1.6"/>
      <line x1="34" y1="311" x2="48" y2="311" stroke="${spec.iconStroke}" stroke-width="1.4"/>
      <line x1="38" y1="304" x2="38" y2="308" stroke="${spec.iconStroke}" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="44" y1="304" x2="44" y2="308" stroke="${spec.iconStroke}" stroke-width="1.5" stroke-linecap="round"/>
      <text x="54" y="318" font-family="${FONT_SANS}" font-size="12.5" font-weight="600" fill="${spec.mutedFill}">到期日期</text>
      <text x="34" y="350" font-family="${FONT_MONO}" font-size="20.5" font-weight="800" fill="${spec.titleFill}">${esc(expStr)}</text>

      <line x1="194" y1="308" x2="194" y2="354" stroke="${spec.dividerStroke}" stroke-width="1.2"/>

      <circle cx="220" cy="313" r="7" fill="none" stroke="${spec.iconStroke}" stroke-width="1.6"/>
      <polyline points="220,309 220,313 223,315" fill="none" stroke="${spec.iconStroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="233" y="318" font-family="${FONT_SANS}" font-size="12.5" font-weight="600" fill="${spec.mutedFill}">剩餘 / 總時長</text>
      <text x="213" y="350" font-family="${FONT_MONO}" font-size="20.5" font-weight="800" fill="${spec.titleFill}">${Math.round(calc.remainingDaysSum)} <tspan font-family="${FONT_SANS}" font-size="15" font-weight="600" fill="${spec.mutedFill}">/ ${calc.totalDaysSum} 天</tspan></text>

      <line x1="382" y1="308" x2="382" y2="354" stroke="${spec.dividerStroke}" stroke-width="1.2"/>

      <path d="M 402,310 L 408,306 L 415,313 L 409,320 L 402,314 Z" fill="none" stroke="${spec.tagStroke}" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="406.5" cy="311" r="1.2" fill="${spec.tagStroke}"/>
      <text x="421" y="318" font-family="${FONT_SANS}" font-size="12.5" font-weight="600" fill="${spec.mutedFill}">${thirdLabel}</text>
      <text x="401" y="350" font-family="${FONT_MONO}" font-size="${thirdSize}" font-weight="800" fill="${spec.resaleFill}">${esc(thirdVal)}</text>
    </g>

    <!-- Bottom Footer -->
    <line x1="34" y1="373" x2="546" y2="373" stroke="${spec.dividerStroke}" stroke-width="1"/>
    <text x="34" y="397" font-family="${FONT_SANS}" font-size="12" font-weight="600" fill="${spec.footerFill}">${esc(footerLeft)}</text>
    <text x="546" y="397" text-anchor="end" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="${spec.footerFill}">${todayDot}</text>

    ${stampSVG}
    ${staticExport ? "" : `<g class="vn-sheen" pointer-events="none"><rect x="0" y="-20" width="140" height="460" fill="url(#${spec.prefix}_sheen)" transform="skewX(-18)"/></g>`}
  </g>

  <path d="${TICKET_PATH}" fill="none" stroke="${spec.outerBorder}" stroke-width="2"/>
</svg>`;
    return tr(svgOut, opts.lang);
  }

  function buildCardUrl(origin, state, opts = {}) {
    const baseQuery = calcMod.encodeStateToQuery(state);
    const extras = [
      ["theme", opts.themeId || "phoebe"],
      opts.note ? ["note", opts.note] : null,
      opts.showSpecs === false ? ["specs", "0"] : null,
      opts.liveMode === false ? ["date", calcMod.formatDateISO(new Date())] : null,
      opts.lang === "zh-Hans" || opts.lang === "sc" ? ["lang", "sc"] : null,
    ].filter(Boolean);
    const extraStr = calcMod.serializeQueryParams(extras);
    const path = `/card.svg?${baseQuery}${extraStr ? `&${extraStr}` : ""}`;
    return origin ? `${origin}${path}` : path;
  }

  function buildListingPost(calc, state, format = "markdown", note = "", embedUrl = "", liveMode = true, lang = null) {
    const currency = state.targetCurrency || "CNY";
    const isMulti = calc.validItems.length > 1;
    const first = calc.validItems[0];
    const title = isMulti
      ? `【出】${first.item.name || "VPS 打包"} 等 ${calc.validItems.length} 台`
      : `【出】${first.item.name || "優質 VPS"}`;

    const rem = ratesMod.formatMoney(calc.totalRemainingTarget, currency);
    const orig = ratesMod.formatMoney(calc.totalOriginalTarget, currency);
    const hasResale = calc.resalePrice !== null;
    const resale = hasResale ? ratesMod.formatMoney(calc.resalePrice, currency) : "";
    const delta =
      hasResale && calc.premium !== null
        ? `${ratesMod.formatMoney(calc.premium, currency, true)} (${calc.premiumPct >= 0 ? "+" : ""}${calc.premiumPct.toFixed(2)}%)`
        : "";
    const traits = (first.item.traits || []).join(" / ") || "無";
    const specs =
      [
        first.item.specs?.cpu ? `${first.item.specs.cpu}核` : "",
        first.item.specs?.ram,
        first.item.specs?.disk,
        first.item.specs?.bw,
        first.item.specs?.traffic,
      ]
        .filter(Boolean)
        .join(" · ") || "詳見帳單";

    const cardLabel = liveMode ? "VPS 剩餘價值動態卡片" : "VPS 剩餘價值快照卡片";
    const expStr = calcMod.formatDateISO(calc.primaryExpiry);

    if (format === "bbcode") {
      const imgLine = embedUrl ? `[img]${embedUrl}[/img]\n\n` : "";
      return tr(`${imgLine}[b]${title}[/b]

[list]
[*]配置規格：${specs}
[*]線路標籤：${traits}
[*]購買原價：${orig}（${first.cycle.label}）
[*]到期日期：${expStr}（剩 ${Math.round(calc.remainingDaysSum)} / ${calc.totalDaysSum} 天）
[*]剩餘價值：[b]${rem}[/b]（佔原價 ${calc.avgPercent.toFixed(2)}%）${hasResale ? `\n[*]轉讓報價：[color=#f97316][b]${resale}[/b][/color]（溢折價：${delta}）` : ""}
[/list]${note ? `\n備註：${note}\n` : ""}
由 VPS 剩餘價值計算器生成`, lang);
    }

    if (format === "html") {
      const imgLine = embedUrl ? `<p><img src="${esc(embedUrl)}" alt="${cardLabel}" width="720" height="420" /></p>\n` : "";
      return tr(`${imgLine}<h3>${esc(title)}</h3>
<ul>
  <li><strong>配置規格</strong>：${esc(specs)}</li>
  <li><strong>線路標籤</strong>：${esc(traits)}</li>
  <li><strong>購買原價</strong>：${esc(orig)}（${esc(first.cycle.label)}）</li>
  <li><strong>到期日期</strong>：${esc(expStr)}（剩 ${Math.round(calc.remainingDaysSum)} / ${calc.totalDaysSum} 天）</li>
  <li><strong>剩餘價值</strong>：<strong>${esc(rem)}</strong>（佔原價 ${calc.avgPercent.toFixed(2)}%）</li>${hasResale ? `\n  <li><strong>轉讓報價</strong>：<strong>${esc(resale)}</strong>（溢折價：${esc(delta)}）</li>` : ""}
</ul>${note ? `\n<blockquote>${esc(note)}</blockquote>` : ""}
<p><em>由 VPS 剩餘價值計算器生成</em></p>`, lang);
    }

    if (format === "text") {
      return tr(`${title}
——————————————
配置規格：${specs}
線路標籤：${traits}
購買原價：${orig}（${first.cycle.label}）
到期日期：${expStr}（剩 ${Math.round(calc.remainingDaysSum)} / ${calc.totalDaysSum} 天）
剩餘價值：${rem}（${calc.avgPercent.toFixed(2)}%）${hasResale ? `\n轉讓報價：${resale}（溢折價：${delta}）` : ""}${note ? `\n備註：${note}` : ""}${embedUrl ? `\n卡片連結：${embedUrl}` : ""}
——————————————
由 VPS 剩餘價值計算器生成`, lang);
    }

    const mdImg = embedUrl ? `![${cardLabel}](${embedUrl})\n\n` : "";
    return tr(`${mdImg}### ${title}

- **配置規格**：${specs}
- **線路標籤**：${traits}
- **購買原價**：${orig}（${first.cycle.label}）
- **到期日期**：${expStr}（剩 ${Math.round(calc.remainingDaysSum)} / ${calc.totalDaysSum} 天）
- **剩餘價值**：**${rem}**（佔原價 ${calc.avgPercent.toFixed(2)}%）${hasResale ? `\n- **轉讓報價**：**${resale}**（溢折價：${delta}）` : ""}
${note ? `\n> ${note}\n` : ""}
*由 VPS 剩餘價值計算器生成*`, lang);
  }

  function svgToPngBlob(svgMarkup, scale = 2) {
    return new Promise((resolve, reject) => {
      const svgBlob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 720 * scale;
          canvas.height = 420 * scale;
          const ctx = canvas.getContext("2d");
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0, 720, 420);
          URL.revokeObjectURL(url);
          canvas.toBlob((blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Canvas export failed"));
          }, "image/png");
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = (err) => {
        URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });
  }

  const api = {
    CARD_THEMES,
    generateCardSVG,
    buildCardUrl,
    buildListingPost,
    svgToPngBlob,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.ValuNode = Object.assign(root.ValuNode || {}, api);
})(typeof globalThis !== "undefined" ? globalThis : window);
