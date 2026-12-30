/* ValuNode — Original Illustrated SVG Visuals & Particle Effects */
(function (root) {
  "use strict";

  function escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function buildScalloped(cx, cy, rOuter, rInner, lobes) {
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

  const RECEIPT_SEAL_PATH = buildScalloped(56, 56, 50, 43, 18);

  function renderSegmentedGaugeSVG(ratio, tier) {
    const segments = 12;
    const clamped = Math.max(0, Math.min(1, ratio));
    const litCount = Math.round(clamped * segments);
    const pctText = `${Math.round(ratio * 100)}%`;

    const colorMap = {
      high: "var(--tier-high)",
      mid: "var(--tier-mid)",
      low: "var(--tier-low)",
    };
    const activeFill = colorMap[tier] || "var(--primary)";

    const cx = 48;
    const cy = 48;
    const rOuter = 41;
    const rInner = 29;
    const gapDeg = 5;
    const stepDeg = 360 / segments;

    let paths = "";
    for (let i = 0; i < segments; i++) {
      const a0 = (-90 + i * stepDeg + gapDeg / 2) * (Math.PI / 180);
      const a1 = (-90 + (i + 1) * stepDeg - gapDeg / 2) * (Math.PI / 180);

      const x0o = cx + rOuter * Math.cos(a0);
      const y0o = cy + rOuter * Math.sin(a0);
      const x1o = cx + rOuter * Math.cos(a1);
      const y1o = cy + rOuter * Math.sin(a1);

      const x1i = cx + rInner * Math.cos(a1);
      const y1i = cy + rInner * Math.sin(a1);
      const x0i = cx + rInner * Math.cos(a0);
      const y0i = cy + rInner * Math.sin(a0);

      const d = [
        `M ${x0o.toFixed(2)} ${y0o.toFixed(2)}`,
        `A ${rOuter} ${rOuter} 0 0 1 ${x1o.toFixed(2)} ${y1o.toFixed(2)}`,
        `L ${x1i.toFixed(2)} ${y1i.toFixed(2)}`,
        `A ${rInner} ${rInner} 0 0 0 ${x0i.toFixed(2)} ${y0i.toFixed(2)}`,
        "Z",
      ].join(" ");

      const lit = i < litCount;
      paths += `<path class="gauge-seg ${lit ? "is-lit" : ""}" style="--seg-i:${i};" d="${d}" fill="${lit ? activeFill : "var(--border)"}" opacity="${lit ? "0.98" : "0.42"}"/>`;
    }

    return `
      <svg viewBox="0 0 96 96" width="90" height="90" aria-label="剩餘比例 ${pctText}">
        <circle cx="48" cy="48" r="24" fill="var(--input-bg)" stroke="var(--border)" stroke-width="1.2"/>
        ${paths}
        <text x="48" y="47" text-anchor="middle" fill="var(--foreground)" font-family="var(--font-mono)" font-size="14.5" font-weight="800">${pctText}</text>
        <text x="48" y="60" text-anchor="middle" fill="var(--muted-foreground)" font-size="8.5" font-weight="600">剩餘佔比</text>
      </svg>
    `;
  }

  function renderStampSVG(verdict, deltaText, dateText) {
    const cfg =
      verdict === "profit"
        ? { label: "溢 價", fill: "#E5483B", stroke: "#B83025", pillText: "#D93829" }
        : verdict === "discount"
          ? { label: "折 價", fill: "#2E9E5B", stroke: "#1E7842", pillText: "#1E7842" }
          : { label: "平 價", fill: "#D9861C", stroke: "#A8620B", pillText: "#A8620B" };

    return `
      <svg viewBox="0 0 112 112" width="96" height="96" style="overflow:visible;filter:drop-shadow(0 5px 12px rgba(0,0,0,0.22));">
        <path d="${RECEIPT_SEAL_PATH}" fill="${cfg.fill}" stroke="${cfg.stroke}" stroke-width="2.4"/>
        <circle cx="56" cy="56" r="37" fill="none" stroke="rgba(255,255,255,0.82)" stroke-width="1.3" stroke-dasharray="4 3"/>
        <text x="56" y="51" text-anchor="middle" fill="#FFFFFF" font-family="var(--font-sans)" font-size="21" font-weight="900" letter-spacing="1">${cfg.label}</text>
        <rect x="20" y="60" width="72" height="19" rx="9.5" fill="#FFFFFF"/>
        <text x="56" y="73" text-anchor="middle" fill="${cfg.pillText}" font-family="var(--font-mono)" font-size="9.5" font-weight="800">${escapeHTML(deltaText)}</text>
        <text x="56" y="88" text-anchor="middle" fill="rgba(255,255,255,0.86)" font-family="var(--font-mono)" font-size="6.8" font-weight="600">${escapeHTML(dateText)}</text>
      </svg>
    `;
  }

  function renderSparkDots(color) {
    const angles = [0, 42, 85, 130, 175, 222, 268, 315];
    const items = angles
      .map((ang, i) => `<i style="--ang:${ang}deg;--dist:${54 + (i % 3) * 12}px;"></i>`)
      .join("");
    return `<span class="sparks" style="color:${color};">${items}</span>`;
  }

  // Studio-illustrated 菲比啾比 peeking over the empty receipt skeleton
  function renderEmptySceneSVG() {
    const uri = (root.ValuNode && root.ValuNode.PHOEBE_ART && root.ValuNode.PHOEBE_ART.classic) || "";
    if (uri) {
      return `
        <div style="display:flex;justify-content:center;align-items:flex-end;margin:-4px 0 -4px;position:relative;z-index:2;pointer-events:none;">
          <img src="${uri}" alt="菲比啾比" width="128" height="131" style="display:block;filter:drop-shadow(0 6px 14px rgba(245,158,11,0.22));" />
        </div>
      `;
    }
    return "";
  }

  function renderWorkflowSVG() {
    return `
      <svg viewBox="0 0 640 100" width="100%" style="max-width:640px;height:auto;" fill="none" aria-label="估值流程示意">
        <!-- Conveyor track -->
        <line x1="116" y1="52" x2="524" y2="52" stroke="var(--border)" stroke-width="4" stroke-linecap="round"/>
        <line x1="116" y1="52" x2="524" y2="52" stroke="var(--primary)" stroke-width="2.2" class="wf-belt" opacity="0.88"/>

        <!-- Traveling golden coin packet -->
        <g class="wf-packet">
          <circle cx="118" cy="52" r="12" fill="#FFD452" stroke="#5A2D0C" stroke-width="2"/>
          <text x="118" y="56.5" text-anchor="middle" fill="#7A3505" font-family="var(--font-mono)" font-size="12" font-weight="900">$</text>
        </g>

        <!-- Station 1: Server Billing Rack -->
        <g transform="translate(22,20)">
          <rect width="96" height="64" rx="14" fill="var(--input-bg)" stroke="var(--border)" stroke-width="1.6"/>
          <rect x="14" y="14" width="68" height="14" rx="5" fill="var(--secondary)" stroke="var(--border)" stroke-width="1"/>
          <circle cx="24" cy="21" r="3" fill="var(--accent-mint)" class="wf-pulse"/>
          <rect x="34" y="19" width="38" height="4" rx="2" fill="var(--primary)" opacity="0.8"/>
          <rect x="14" y="34" width="68" height="14" rx="5" fill="var(--secondary)" stroke="var(--border)" stroke-width="1"/>
          <circle cx="24" cy="41" r="3" fill="var(--accent-gold)"/>
          <rect x="34" y="39" width="28" height="4" rx="2" fill="var(--muted-foreground)" opacity="0.45"/>
        </g>

        <!-- Station 2: Center Shiba Proration Engine -->
        <g transform="translate(256,12)">
          <rect width="128" height="78" rx="16" fill="var(--input-bg)" stroke="var(--primary)" stroke-width="1.8"/>
          <text x="64" y="34" text-anchor="middle" fill="var(--foreground)" font-family="var(--font-mono)" font-size="12.5" font-weight="800">FX × 剩餘天數</text>
          <rect x="18" y="46" width="92" height="14" rx="7" fill="var(--secondary)"/>
          <rect x="21" y="49" width="14" height="8" rx="3" fill="var(--primary)"/>
          <rect x="38" y="49" width="14" height="8" rx="3" fill="var(--primary)"/>
          <rect x="55" y="49" width="14" height="8" rx="3" fill="var(--primary-bright)"/>
          <rect x="72" y="49" width="14" height="8" rx="3" fill="var(--accent-gold)"/>
          <text x="64" y="72" text-anchor="middle" fill="var(--muted-foreground)" font-size="9.5" font-weight="600">精準折算剩餘殘值</text>
        </g>

        <!-- Station 3: Stamped Ticket Card -->
        <g transform="translate(522,20)">
          <rect width="96" height="64" rx="14" fill="var(--input-bg)" stroke="var(--border)" stroke-width="1.6"/>
          <rect x="14" y="15" width="42" height="7" rx="3.5" fill="var(--primary)" opacity="0.88"/>
          <rect x="14" y="29" width="52" height="4.5" rx="2.2" fill="var(--muted-foreground)" opacity="0.38"/>
          <line x1="8" y1="42" x2="88" y2="42" stroke="var(--border)" stroke-dasharray="4 3"/>
          <circle cx="72" cy="44" r="13" fill="#E5483B" stroke="#FFFFFF" stroke-width="1.5"/>
          <text x="72" y="48" text-anchor="middle" fill="#FFFFFF" font-family="var(--font-sans)" font-size="10.5" font-weight="900">印</text>
        </g>
      </svg>
    `;
  }

  function spawnSparkBurst(x, y, count = 10) {
    if (typeof document === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const colors = ["#f97316", "#fb923c", "#fbbf24", "#34d399", "#ff6b4e"];
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "spark-particle";
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = 34 + Math.random() * 48;
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.background = colors[i % colors.length];
      p.style.setProperty("--dx", `${(Math.cos(angle) * dist).toFixed(1)}px`);
      p.style.setProperty("--dy", `${(Math.sin(angle) * dist).toFixed(1)}px`);
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 700);
    }
  }

  root.ValuNode = Object.assign(root.ValuNode || {}, {
    escapeHTML,
    renderSegmentedGaugeSVG,
    renderStampSVG,
    renderSparkDots,
    renderEmptySceneSVG,
    renderWorkflowSVG,
    spawnSparkBurst,
  });
})(typeof globalThis !== "undefined" ? globalThis : window);
