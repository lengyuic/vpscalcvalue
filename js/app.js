/* ValuNode — Main Interactive UI Controller */
(function () {
  "use strict";

  const VN = window.ValuNode;
  const {
    CURRENCIES,
    DEFAULT_RATES,
    FX_PROVIDERS,
    FX_MODES,
    fetchLiveRates,
    getRate,
    formatMoney,
    splitMoneyParts,
    CYCLES,
    PRESET_TRAITS,
    formatDateISO,
    addDays,
    parseExpiryDate,
    getRelativeDateLabel,
    calculateBundle,
    encodeStateToQuery,
    decodeStateFromQuery,
    RollingNumber,
    escapeHTML,
    renderSegmentedGaugeSVG,
    renderStampSVG,
    renderSparkDots,
    renderEmptySceneSVG,
    spawnSparkBurst,
    CARD_THEMES,
    generateCardSVG,
    buildCardUrl,
    buildListingPost,
    svgToPngBlob,
    t,
    setLang,
    getLang,
    applyLangToDOM,
  } = VN;

  const TIPS_EMPTY = [
    { t: "一鍵體驗動態效果", d: "點擊下方「填入範例看看」，感受滾動數字與菲比啾比交易卡" },
    { t: "支援多台打包估值", d: "點擊左上角「+ 新增一台」，同時計算多台機器剩餘總值" },
    { t: "支援精確時分模式", d: "開啟到期日旁的「時分」開關，月付短週期機器也能精算到小時" },
  ];

  const TIPS_CALC = [
    { t: "8 套菲比啾比卡片", d: "點擊下方「生成交易卡片」，一鍵匯出高清 PNG 或論壇交易帖" },
    { t: "自由切換結算幣種", d: "可在右上角隨時切換 CNY / TWD / USD，或點匯率自訂匯率" },
    { t: "URL 即時保存狀態", d: "所有參數會即時編碼至網址列，可直接複製連結分享給買家查驗" },
  ];

  let nextId = 1;
  const makeItem = (overrides = {}) => ({
    id: `vps-${nextId++}`,
    name: "",
    cycle: "annual",
    price: "",
    currency: "USD",
    inputMode: "date",
    expiryDate: formatDateISO(addDays(new Date(), 212)),
    expiryTime: "23:59",
    useTime: false,
    remainingDays: "212",
    resalePrice: "",
    collapsed: false,
    specsOpen: true,
    specs: { cpu: "", ram: "", disk: "", bw: "", traffic: "" },
    traits: [],
    ...overrides,
  });

  const state = {
    items: [makeItem()],
    targetCurrency: "CNY",
    saleMode: "bundle",
    priceInputMode: "total",
    resaleTotal: "",
    premiumInput: "",
    premiumUnit: "amt",
    fxMode: "ref",
    fxProvider: "auto",
    useCustomRate: false,
    customRate: "",
    rates: { ...DEFAULT_RATES },
    rateSource: "內建基準匯率",
    rateLive: false,
    rateUpdatedAt: "參考值",
    tipIndex: 0,
    cardTheme: "phoebe",
    cardNote: "",
    cardLive: true,
    cardSpecs: true,
    postFormat: "markdown",
    wasEmpty: true,
    lastVerdict: null,
  };

  let openCalId = null;
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();
  let heroRoller = null;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function safeGetStorage(key) {
    try { return window.localStorage ? window.localStorage.getItem(key) : null; } catch { return null; }
  }
  function safeSetStorage(key, val) {
    try { if (window.localStorage) window.localStorage.setItem(key, val); } catch {}
  }

  function showToast(msg, icon = "✓") {
    const stack = $("#toastStack");
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<span style="color:var(--primary);font-weight:800;">${escapeHTML(icon)}</span><span>${escapeHTML(t(msg))}</span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add("is-leaving");
      setTimeout(() => el.remove(), 250);
    }, 2400);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      showToast(successMsg);
    } catch {
      showToast("複製失敗，請手動選取複製", "!");
    }
  }

  function currencyOptionsHTML(selected, compact = false) {
    return Object.values(CURRENCIES)
      .map(
        (c) =>
          `<option value="${c.code}" ${c.code === selected ? "selected" : ""}>${compact ? `${c.code} ${c.symbol}` : `${c.code} · ${c.name}`}</option>`
      )
      .join("");
  }

  function syncURL() {
    try {
      if (!/^https?:$/i.test(window.location.protocol)) return;
      const hasData = state.items.some((i) => i.price);
      const q = hasData ? `?${encodeStateToQuery(state)}` : window.location.pathname;
      window.history.replaceState(null, "", q);
    } catch {}
  }

  /* --- Theme Toggle with View Transitions Circular Reveal --- */
  function updateThemeIcon() {
    const dark = document.documentElement.classList.contains("dark");
    $("#themeIcon").innerHTML = dark
      ? `<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>`
      : `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`;
  }

  function toggleTheme(e) {
    const x = e.clientX ?? window.innerWidth - 40;
    const y = e.clientY ?? 30;
    const maxR = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    const apply = () => {
      document.documentElement.classList.toggle("dark");
      updateThemeIcon();
      safeSetStorage("vn_theme", document.documentElement.classList.contains("dark") ? "dark" : "light");
    };

    if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      apply();
      return;
    }

    const transition = document.startViewTransition(apply);
    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxR}px at ${x}px ${y}px)`] },
        { duration: 460, easing: "cubic-bezier(0.22, 1, 0.36, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
  }

  /* --- FX Pill & Popover (with built-in Custom FX override) --- */
  function updateFxUI() {
    const firstCurr = state.items[0]?.currency || "USD";
    const target = state.targetCurrency;
    const rate = getRate(firstCurr, target, state.rates, state.fxMode, state.useCustomRate ? state.customRate : null);
    const rateStr = rate >= 10 ? rate.toFixed(2) : rate.toFixed(4);

    $("#headerFxText").textContent = `1 ${firstCurr} = ${rateStr} ${target}`;

    $$("[data-fx-hint]").forEach((el) => {
      const item = state.items.find((x) => x.id === el.dataset.fxHint);
      if (!item) return;
      const r = getRate(item.currency, target, state.rates, state.fxMode, state.useCustomRate ? state.customRate : null);
      const fs = CURRENCIES[item.currency]?.symbol || "";
      const ts = CURRENCIES[target]?.symbol || "";
      el.textContent = item.currency === target ? "同幣種 1:1" : `${fs}1 = ${ts}${r >= 10 ? r.toFixed(2) : r.toFixed(4)}`;
    });

    renderFxPopover();
  }

  function renderFxPopover() {
    const pop = $("#fxPopover");
    const modeBtns = Object.entries(FX_MODES)
      .map(
        ([k, v]) =>
          `<button type="button" class="seg-btn ${state.fxMode === k && !state.useCustomRate ? "is-active" : ""}" data-fxmode="${k}" style="font-size:12px;padding:5px 8px;">${v.label}</button>`
      )
      .join("");
    const provOpts = FX_PROVIDERS.map(
      (p) => `<option value="${p.id}" ${p.id === state.fxProvider ? "selected" : ""}>${p.label}</option>`
    ).join("");

    const samplePairs = ["USD", "TWD", "HKD", "EUR", "GBP", "JPY"]
      .filter((c) => c !== state.targetCurrency)
      .slice(0, 5)
      .map((c) => {
        const r = getRate(c, state.targetCurrency, state.rates, state.fxMode);
        return `<div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px dashed var(--border);">
          <span style="color:var(--muted-foreground);">${c} → ${state.targetCurrency}</span>
          <span class="mono" style="font-weight:600;">${r >= 10 ? r.toFixed(2) : r.toFixed(4)}</span>
        </div>`;
      })
      .join("");

    pop.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <strong style="font-size:13.5px;">即時匯率中心</strong>
        <button type="button" class="text-btn" id="refreshFxBtn" style="padding:2px 6px;">↻ 更新</button>
      </div>
      <div class="seg-group" style="width:100%;margin-bottom:10px;">${modeBtns}</div>
      <div class="field" style="margin-bottom:10px;">
        <select class="select-box" id="fxProviderSelect" style="height:34px;font-size:12px;">${provOpts}</select>
      </div>
      <div class="field" style="margin-bottom:10px;">
        <div class="input-group">
          <input type="number" step="0.0001" min="0" id="popCustomFxInput" class="input-box mono" style="height:34px;font-size:12px;" value="${escapeHTML(state.customRate)}" placeholder="自訂匯率（選填）" />
          ${state.useCustomRate ? `<button type="button" class="btn-ghost" id="popClearFxBtn" style="height:34px;padding:0 10px;font-size:11.5px;">恢復</button>` : ""}
        </div>
      </div>
      <div style="margin-bottom:8px;">${samplePairs}</div>
      <div style="font-size:11px;color:var(--muted-foreground);display:flex;justify-content:space-between;">
        <span>${escapeHTML(state.useCustomRate ? "已啟用自訂匯率" : state.rateSource)}</span>
        <span>${escapeHTML(state.rateUpdatedAt)}</span>
      </div>
    `;

    $$("[data-fxmode]", pop).forEach((btn) => {
      btn.addEventListener("click", () => {
        state.fxMode = btn.dataset.fxmode;
        state.useCustomRate = false;
        state.customRate = "";
        updateFxUI();
        updateReceipt();
        syncURL();
      });
    });

    $("#fxProviderSelect", pop)?.addEventListener("change", (e) => {
      state.fxProvider = e.target.value;
      loadRates(true);
    });

    $("#popCustomFxInput", pop)?.addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      state.customRate = e.target.value;
      state.useCustomRate = Number.isFinite(v) && v > 0;
      const firstCurr = state.items[0]?.currency || "USD";
      const rate = getRate(firstCurr, state.targetCurrency, state.rates, state.fxMode, state.useCustomRate ? state.customRate : null);
      $("#headerFxText").textContent = `1 ${firstCurr} = ${rate >= 10 ? rate.toFixed(2) : rate.toFixed(4)} ${state.targetCurrency}`;
      updateReceipt();
      syncURL();
    });

    $("#popClearFxBtn", pop)?.addEventListener("click", () => {
      state.useCustomRate = false;
      state.customRate = "";
      updateFxUI();
      updateReceipt();
      syncURL();
      showToast("已恢復自動即時匯率");
    });

    $("#refreshFxBtn", pop)?.addEventListener("click", (e) => {
      const btn = e.currentTarget;
      btn.classList.add("spin-once");
      setTimeout(() => btn.classList.remove("spin-once"), 600);
      loadRates(true);
    });

    applyLangToDOM(pop);
  }

  async function loadRates(notify = false) {
    const res = await fetchLiveRates(state.fxProvider);
    state.rates = res.rates;
    state.rateSource = res.source;
    state.rateLive = res.live;
    state.rateUpdatedAt = res.updatedAt;
    updateFxUI();
    updateReceipt();
    if (notify) {
      showToast(res.live ? `已更新即時匯率（${res.source}）` : "無法連線匯率介面，已切換為內建基準匯率", res.live ? "✓" : "•");
    }
  }

  /* --- Floating Calendar Popover --- */
  function buildCalendarHTML(item) {
    const selected = parseExpiryDate(item.expiryDate);
    const firstDay = new Date(calYear, calMonth, 1);
    const startDow = firstDay.getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const prevMonthDays = new Date(calYear, calMonth, 0).getDate();
    const todayISO = formatDateISO(new Date());
    const dows = ["日", "一", "二", "三", "四", "五", "六"];

    let cells = dows.map((d) => `<div class="cal-dow">${d}</div>`).join("");
    for (let i = startDow - 1; i >= 0; i--) {
      cells += `<button type="button" class="cal-day is-out" disabled>${prevMonthDays - i}</button>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = formatDateISO(new Date(calYear, calMonth, d));
      const cls = [
        "cal-day",
        iso === todayISO ? "is-today" : "",
        selected && formatDateISO(selected) === iso ? "is-sel" : "",
      ]
        .filter(Boolean)
        .join(" ");
      cells += `<button type="button" class="${cls}" data-pickdate="${iso}" data-id="${item.id}">${d}</button>`;
    }

    return `
      <div class="cal-head">
        <button type="button" class="icon-btn" style="width:28px;height:28px;" data-calnav="-1" data-id="${item.id}">‹</button>
        <span>${calYear} 年 ${calMonth + 1} 月</span>
        <button type="button" class="icon-btn" style="width:28px;height:28px;" data-calnav="1" data-id="${item.id}">›</button>
      </div>
      <div class="cal-grid">${cells}</div>
      <div style="display:flex;gap:6px;margin-top:10px;justify-content:center;">
        <button type="button" class="chip" data-caljump="30" data-id="${item.id}">+1 月</button>
        <button type="button" class="chip" data-caljump="91" data-id="${item.id}">+1 季</button>
        <button type="button" class="chip" data-caljump="365" data-id="${item.id}">+1 年</button>
      </div>
    `;
  }

  /* --- Render Server Form List --- */
  function renderFormList() {
    const list = $("#vpsList");
    const multi = state.items.length > 1;
    $("#serverCountBadge").textContent = multi ? `${state.items.length} 台打包` : "1 台";
    $("#collapseAllBtn").style.display = multi ? "inline-flex" : "none";

    list.innerHTML = state.items
      .map((item, idx) => {
        const cycleObj = CYCLES.find((c) => c.id === item.cycle) || CYCLES[3];
        const extraCycle = !cycleObj.main;
        const expLabel = getRelativeDateLabel(parseExpiryDate(item.expiryDate, item.expiryTime, item.useTime));
        const summary = [
          item.name || `VPS #${idx + 1}`,
          cycleObj.label,
          item.price ? `${CURRENCIES[item.currency]?.symbol || ""}${item.price}` : "未填價格",
        ].join(" · ");

        const cycleBtns = CYCLES.filter((c) => c.main)
          .map(
            (c) =>
              `<button type="button" class="seg-btn ${item.cycle === c.id ? "is-active" : ""}" data-cycle="${c.id}" data-id="${item.id}">${c.label}</button>`
          )
          .join("");

        const moreOpts = CYCLES.filter((c) => !c.main)
          .map((c) => `<option value="${c.id}" ${item.cycle === c.id ? "selected" : ""}>${c.label}</option>`)
          .join("");

        const traitBtns = PRESET_TRAITS.map(
          (tr) =>
            `<button type="button" class="chip ${item.traits.includes(tr) ? "is-active" : ""}" data-trait="${escapeHTML(tr)}" data-id="${item.id}">${escapeHTML(tr)}</button>`
        ).join("");

        const customTraits = item.traits.filter((t) => !PRESET_TRAITS.includes(t));
        const customTraitChips = customTraits
          .map(
            (tr) =>
              `<button type="button" class="chip is-active" data-trait="${escapeHTML(tr)}" data-id="${item.id}">${escapeHTML(tr)} ×</button>`
          )
          .join("");

        return `
          <article class="vps-item ${item.collapsed ? "is-collapsed" : ""}" data-card-id="${item.id}">
            ${multi ? `
              <div class="vps-item-head" data-toggle-collapse="${item.id}">
                <div class="vps-item-title">
                  <span class="vps-index">${idx + 1}</span>
                  <span>${escapeHTML(item.name || `VPS #${idx + 1}`)}</span>
                  <span class="vps-item-summary">${escapeHTML(item.collapsed ? summary : cycleObj.label)}</span>
                </div>
                <div class="vps-item-actions">
                  <button type="button" class="text-btn muted" data-dup="${item.id}" title="複製這台">複製</button>
                  <button type="button" class="text-btn danger" data-del="${item.id}" title="刪除這台">刪除</button>
                  <svg class="chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
                </div>
              </div>
            ` : ""}
            <div class="collapsible">
              <div class="collapsible-inner">
                <div class="vps-item-body">
                  <!-- Name -->
                  <div class="field">
                    <div class="field-label-row">
                      <label class="field-label" for="name-${item.id}">備註名稱 <span class="field-opt">選填</span></label>
                    </div>
                    <input id="name-${item.id}" type="text" class="input-box" data-field="name" data-id="${item.id}" value="${escapeHTML(item.name)}" placeholder="例如 搬瓦工 CN2 GIA" />
                  </div>

                  <!-- Billing Cycle -->
                  <div class="field">
                    <span class="field-label">計費週期</span>
                    <div style="display:flex;gap:8px;align-items:center;">
                      <div class="seg-group" style="flex:1;">${cycleBtns}</div>
                      <select class="select-box" data-morecycle="${item.id}" aria-label="更多週期" style="width:94px;height:39px;font-size:12.5px;border-color:${extraCycle ? "var(--primary)" : "var(--input)"};">
                        <option value="">更多</option>
                        ${moreOpts}
                      </select>
                    </div>
                  </div>

                  <!-- Price + Expiry Row -->
                  <div class="field-row-2">
                    <div class="field">
                      <div class="field-label-row">
                        <label class="field-label" for="price-${item.id}">購買價格</label>
                        <span class="field-hint" data-fx-hint="${item.id}"></span>
                      </div>
                      <div class="input-group">
                        <input id="price-${item.id}" type="number" step="any" min="0" class="input-box mono" data-field="price" data-id="${item.id}" value="${escapeHTML(item.price)}" placeholder="例如 49.99" />
                        <select class="select-box" data-field="currency" data-id="${item.id}" style="width:118px;">
                          ${currencyOptionsHTML(item.currency)}
                        </select>
                      </div>
                    </div>

                    <div class="field date-anchor">
                      <div class="field-label-row">
                        <label class="field-label" for="exp-${item.id}">${item.inputMode === "days" ? "剩餘天數" : "到期日期"}</label>
                        <div style="display:flex;align-items:center;gap:8px;">
                          ${item.inputMode === "date" ? `
                            <label class="mini-switch" title="精確到時分">
                              <input type="checkbox" data-usetime="${item.id}" ${item.useTime ? "checked" : ""}/>
                              <span class="switch-track"></span>
                              <span>時分</span>
                            </label>
                          ` : ""}
                          <button type="button" class="text-btn" style="padding:0 3px;font-size:11.5px;" data-inputmode="${item.id}">
                            ${item.inputMode === "days" ? "⇄ 按日期填" : "⇄ 按天數填"}
                          </button>
                        </div>
                      </div>
                      ${item.inputMode === "days" ? `
                        <input id="exp-${item.id}" type="number" min="0" step="1" class="input-box mono" data-field="remainingDays" data-id="${item.id}" value="${escapeHTML(item.remainingDays)}" placeholder="例如 212" />
                      ` : `
                        <div class="input-group">
                          <input id="exp-${item.id}" type="date" class="input-box mono" data-field="expiryDate" data-id="${item.id}" value="${escapeHTML(item.expiryDate)}" />
                          ${item.useTime ? `<input type="time" class="input-box mono" data-field="expiryTime" data-id="${item.id}" value="${escapeHTML(item.expiryTime)}" style="width:104px;" />` : ""}
                          <button type="button" class="icon-btn" style="width:41px;height:41px;flex-shrink:0;" data-opencal="${item.id}" aria-label="開啟日曆">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                          </button>
                        </div>
                        <div class="cal-popover float-panel ${openCalId === item.id ? "is-open" : ""}" data-calpop="${item.id}">
                          ${openCalId === item.id ? buildCalendarHTML(item) : ""}
                        </div>
                      `}
                      <div class="field-hint" data-rel-hint="${item.id}">${item.inputMode === "date" ? expLabel : `約佔 ${cycleObj.label} ${(Math.min(1, (parseFloat(item.remainingDays) || 0) / cycleObj.days) * 100).toFixed(1)}%`}</div>
                    </div>
                  </div>

                  <!-- Expandable Specs & Traits -->
                  <div class="${item.specsOpen ? "" : "is-collapsed"}">
                    <button type="button" class="specs-toggle" data-togglespecs="${item.id}">
                      <span>機器配置 <span class="field-opt">選填 · 用於卡片與交易帖 (${item.traits.length}/6 標籤)</span></span>
                      <svg class="chevron" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>
                    </button>
                    <div class="collapsible">
                      <div class="collapsible-inner">
                        <div class="specs-grid">
                          <div class="spec-field"><label>CPU</label><input class="input-box mono" data-spec="cpu" data-id="${item.id}" value="${escapeHTML(item.specs.cpu)}" placeholder="1 核"/></div>
                          <div class="spec-field"><label>記憶體</label><input class="input-box mono" data-spec="ram" data-id="${item.id}" value="${escapeHTML(item.specs.ram)}" placeholder="1GB"/></div>
                          <div class="spec-field"><label>硬碟</label><input class="input-box mono" data-spec="disk" data-id="${item.id}" value="${escapeHTML(item.specs.disk)}" placeholder="20GB"/></div>
                          <div class="spec-field"><label>頻寬</label><input class="input-box mono" data-spec="bw" data-id="${item.id}" value="${escapeHTML(item.specs.bw)}" placeholder="2.5G"/></div>
                          <div class="spec-field"><label>流量</label><input class="input-box mono" data-spec="traffic" data-id="${item.id}" value="${escapeHTML(item.specs.traffic)}" placeholder="1TB"/></div>
                        </div>
                        <div class="trait-row">
                          ${traitBtns}
                          ${customTraitChips}
                          <button type="button" class="chip" data-addtrait="${item.id}">+ 自訂標籤</button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join("");

    bindFormEvents();
    updateFxUI();
    applyLangToDOM(list);
  }

  function bindFormEvents() {
    const list = $("#vpsList");

    $$("[data-field]", list).forEach((el) => {
      const evt = el.tagName === "SELECT" || el.type === "date" || el.type === "time" ? "change" : "input";
      el.addEventListener(evt, (e) => {
        const item = state.items.find((x) => x.id === el.dataset.id);
        if (!item) return;
        item[el.dataset.field] = e.target.value;

        if (el.dataset.field === "expiryDate" || el.dataset.field === "expiryTime" || el.dataset.field === "remainingDays") {
          const hint = $(`[data-rel-hint="${item.id}"]`, list);
          if (hint) {
            hint.textContent =
              item.inputMode === "date"
                ? getRelativeDateLabel(parseExpiryDate(item.expiryDate, item.expiryTime, item.useTime))
                : `依 ${item.remainingDays || 0} 天估算`;
          }
        }
        if (el.dataset.field === "currency") updateFxUI();
        updateReceipt();
        syncURL();
      });
    });

    $$("[data-spec]", list).forEach((el) => {
      el.addEventListener("input", (e) => {
        const item = state.items.find((x) => x.id === el.dataset.id);
        if (!item) return;
        item.specs[el.dataset.spec] = e.target.value;
        syncURL();
      });
    });

    $$("[data-cycle]", list).forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.items.find((x) => x.id === btn.dataset.id);
        if (!item) return;
        item.cycle = btn.dataset.cycle;
        renderFormList();
        updateReceipt();
        syncURL();
      });
    });

    $$("[data-morecycle]", list).forEach((sel) => {
      sel.addEventListener("change", () => {
        if (!sel.value) return;
        const item = state.items.find((x) => x.id === sel.dataset.morecycle);
        if (!item) return;
        item.cycle = sel.value;
        renderFormList();
        updateReceipt();
        syncURL();
      });
    });

    $$("[data-usetime]", list).forEach((chk) => {
      chk.addEventListener("change", () => {
        const item = state.items.find((x) => x.id === chk.dataset.usetime);
        if (!item) return;
        item.useTime = chk.checked;
        renderFormList();
        updateReceipt();
      });
    });

    $$("[data-inputmode]", list).forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.items.find((x) => x.id === btn.dataset.inputmode);
        if (!item) return;
        item.inputMode = item.inputMode === "date" ? "days" : "date";
        openCalId = null;
        renderFormList();
        updateReceipt();
      });
    });

    $$("[data-togglespecs]", list).forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.items.find((x) => x.id === btn.dataset.togglespecs);
        if (!item) return;
        item.specsOpen = !item.specsOpen;
        renderFormList();
      });
    });

    $$("[data-trait]", list).forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.items.find((x) => x.id === btn.dataset.id);
        if (!item) return;
        const tr = btn.dataset.trait;
        if (item.traits.includes(tr)) {
          item.traits = item.traits.filter((t) => t !== tr);
        } else {
          if (item.traits.length >= 6) return showToast("最多選擇 6 個配置標籤", "!");
          item.traits.push(tr);
        }
        renderFormList();
        syncURL();
      });
    });

    $$("[data-addtrait]", list).forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.items.find((x) => x.id === btn.dataset.addtrait);
        if (!item) return;
        if (item.traits.length >= 6) return showToast("最多選擇 6 個配置標籤", "!");
        const val = window.prompt("輸入自訂標籤（例如：家寬 IP、可改郵）");
        if (val && val.trim()) {
          item.traits.push(val.trim().slice(0, 12));
          renderFormList();
          syncURL();
        }
      });
    });

    $$("[data-toggle-collapse]", list).forEach((head) => {
      head.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        const item = state.items.find((x) => x.id === head.dataset.toggleCollapse);
        if (!item) return;
        item.collapsed = !item.collapsed;
        renderFormList();
      });
    });

    $$("[data-dup]", list).forEach((btn) => {
      btn.addEventListener("click", () => {
        const src = state.items.find((x) => x.id === btn.dataset.dup);
        if (!src) return;
        state.items.push({
          ...src,
          id: `vps-${nextId++}`,
          name: src.name ? `${src.name} (副本)` : "",
          specs: { ...src.specs },
          traits: [...src.traits],
          collapsed: false,
        });
        renderFormList();
        updateReceipt();
        showToast("已複製一台機器配置");
      });
    });

    $$("[data-del]", list).forEach((btn) => {
      btn.addEventListener("click", () => {
        if (state.items.length <= 1) return;
        state.items = state.items.filter((x) => x.id !== btn.dataset.del);
        renderFormList();
        updateReceipt();
        syncURL();
      });
    });

    $$("[data-opencal]", list).forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.dataset.opencal;
        if (openCalId === id) {
          openCalId = null;
        } else {
          openCalId = id;
          const item = state.items.find((x) => x.id === id);
          const dt = parseExpiryDate(item?.expiryDate) || new Date();
          calYear = dt.getFullYear();
          calMonth = dt.getMonth();
        }
        renderFormList();
      });
    });

    $$("[data-calnav]", list).forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        calMonth += Number(btn.dataset.calnav);
        if (calMonth < 0) { calMonth = 11; calYear -= 1; }
        if (calMonth > 11) { calMonth = 0; calYear += 1; }
        renderFormList();
      });
    });

    $$("[data-pickdate]", list).forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const item = state.items.find((x) => x.id === btn.dataset.id);
        if (!item) return;
        item.expiryDate = btn.dataset.pickdate;
        openCalId = null;
        renderFormList();
        updateReceipt();
        syncURL();
      });
    });

    $$("[data-caljump]", list).forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const item = state.items.find((x) => x.id === btn.dataset.id);
        if (!item) return;
        const target = addDays(new Date(), Number(btn.dataset.caljump));
        item.expiryDate = formatDateISO(target);
        openCalId = null;
        renderFormList();
        updateReceipt();
        syncURL();
      });
    });
  }

  /* --- Render Tip Box & Receipt --- */
  function renderTipBox(tips) {
    const idx = state.tipIndex % tips.length;
    const tip = tips[idx];
    const dots = tips
      .map((_, i) => `<button type="button" class="tip-dot ${i === idx ? "is-active" : ""}" data-tipidx="${i}" aria-label="提示 ${i + 1}"></button>`)
      .join("");
    return `
      <div class="tip-box">
        <div class="tip-content">
          <span style="color:var(--primary);font-size:14px;">✦</span>
          <div><strong>${escapeHTML(tip.t)}</strong><span>${escapeHTML(tip.d)}</span></div>
        </div>
        <div class="tip-dots">${dots}</div>
      </div>
    `;
  }

  function syncLeftResaleUI() {
    const isPrem = state.priceInputMode === "premium";
    const sym = CURRENCIES[state.targetCurrency]?.symbol || "¥";
    const pAmt = $("#pUnitAmt");
    if (pAmt) pAmt.textContent = sym;
    $("#resaleInputWrap")?.classList.toggle("has-unit", isPrem);
    $("#premiumUnitWrap").style.display = isPrem ? "block" : "none";
    $("#togglePriceInputMode").textContent = isPrem ? "⇄ 按售價填" : "⇄ 按溢價填";
    $("#resaleLabel").innerHTML = isPrem
      ? `溢價${state.premiumUnit === "pct" ? "比例 (%)" : `金額 (${sym})`} <span class="field-opt">正數溢價、負數折價</span>`
      : `轉賣售價 <span class="field-opt">選填 · 填入即可算溢折價</span>`;
    $$("[data-punit]").forEach((b) => b.classList.toggle("is-active", b.dataset.punit === state.premiumUnit));
    applyLangToDOM($("#leftResaleBar"));
  }

  function updateReceipt() {
    const card = $("#receiptCard");
    const calc = calculateBundle(state, state.rates);

    syncLeftResaleUI();

    const formulaHint = $("#resaleFormulaHint");
    if (formulaHint) {
      formulaHint.textContent = t(
        calc.empty
          ? "填入購買價格與到期日後自動計算溢折價"
          : state.priceInputMode === "premium" && state.premiumInput !== "" && calc.resalePrice !== null
            ? (() => {
                const premAmt = calc.resalePrice - calc.totalRemainingTarget;
                return `總價 ${formatMoney(calc.resalePrice, state.targetCurrency)} = 剩餘 ${formatMoney(calc.totalRemainingTarget, state.targetCurrency)} ${premAmt >= 0 ? "+" : ""}${formatMoney(premAmt, state.targetCurrency)}`;
              })()
            : calc.resalePrice !== null
              ? `較剩餘價值 ${formatMoney(calc.premium, state.targetCurrency, true)}（${calc.premiumPct >= 0 ? "+" : ""}${calc.premiumPct.toFixed(2)}%）`
              : "留空僅計算剩餘價值"
      );
    }

    if (calc.empty) {
      state.wasEmpty = true;
      state.lastVerdict = null;
      heroRoller = null;
      card.innerHTML = `
        <div class="receipt-header">
          <span class="receipt-label">即時估值</span>
          <span class="status-tag mid">等待輸入</span>
        </div>
        ${renderEmptySceneSVG()}
        <div class="empty-paper">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
            <div style="display:flex;flex-direction:column;gap:8px;width:68%;">
              <div class="skel-line" style="height:18px;width:85%;"></div>
              <div class="skel-line" style="width:62%;"></div>
            </div>
            <div class="ep-stamp-mini" style="width:48px;height:48px;border:2px solid var(--primary);border-radius:50%;display:grid;place-items:center;color:var(--primary);font-family:var(--font-stamp);font-size:12.5px;font-weight:700;">待估值</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <div class="skel-line" style="width:100%;height:7px;"></div>
            <div style="display:flex;gap:10px;">
              <div class="skel-line" style="flex:1;height:12px;"></div>
              <div class="skel-line" style="flex:1;height:12px;"></div>
            </div>
          </div>
        </div>
        ${renderTipBox(TIPS_EMPTY)}
        <div class="action-row">
          <button type="button" class="btn-primary" id="fillDemoBtn">
            <span>✦</span>
            <span>填入範例看看</span>
          </button>
          <button type="button" class="btn-ghost" id="resetBtn">重置</button>
        </div>
      `;
      bindReceiptActions(card);
      applyLangToDOM(card);
      return;
    }

    const isFreshDeal = state.wasEmpty;
    state.wasEmpty = false;

    const tierLabel = calc.isMultiCycle
      ? `跨 ${calc.avgRatio.toFixed(1)} 週期`
      : calc.tier === "high"
        ? "剩餘充足"
        : calc.tier === "mid"
          ? "剩餘適中"
          : "即將到期";

    const meta = CURRENCIES[state.targetCurrency] || CURRENCIES.CNY;
    const parts = splitMoneyParts(calc.totalRemainingTarget, meta.decimals);
    const verdictChanged = calc.verdict !== state.lastVerdict;
    state.lastVerdict = calc.verdict;

    const needsFullRebuild = !$("#heroRollerEl", card) || isFreshDeal;
    if (needsFullRebuild) {
      card.innerHTML = `
        <div class="receipt-edge ${isFreshDeal ? "printing" : ""}" id="receiptEdge"></div>
        <div class="receipt-header">
          <span class="receipt-label">即時估值</span>
          <span class="status-tag ${calc.tier}" id="tierTag">${tierLabel}</span>
        </div>
        <div class="receipt-hero">
          <div style="min-width:0;">
            <div class="hero-amount mono" id="heroRollerEl"></div>
            <div class="hero-sub" id="heroSubEl"></div>
          </div>
          <div class="ring-gauge-wrap" id="ringGaugeWrap" title="點擊彈跳一下">
            ${renderSegmentedGaugeSVG(calc.avgRatio, calc.tier)}
          </div>
        </div>

        <div class="usage-bar-track">
          <div class="liquid-bar-fill" id="usageBarEl" style="width:0%;"></div>
        </div>
        <div class="usage-meta">
          <span id="elapsedMetaEl"></span>
          <span id="remainMetaEl"></span>
        </div>

        <div class="breakdown-grid">
          <div class="breakdown-cell"><div class="k">購買原價</div><div class="v" id="bdOrig"></div></div>
          <div class="breakdown-cell"><div class="k">到期日期</div><div class="v" id="bdExp"></div></div>
          <div class="breakdown-cell"><div class="k">日均成本</div><div class="v" id="bdDaily"></div></div>
          <div class="breakdown-cell"><div class="k">剩餘 / 總時長</div><div class="v" id="bdDays"></div></div>
        </div>

        <div class="receipt-vps-list" id="receiptVpsList" style="display:none;"></div>
        <div class="ticket-divider"></div>
        <div class="resale-result-slot" id="resaleResultSlot"></div>

        <div id="missingPromptWrap"></div>
        <div id="tipBoxWrap"></div>

        <div class="action-row">
          <button type="button" class="btn-primary" id="openCardBtn">
            <span>◈</span>
            <span id="openCardLabel">生成交易卡片</span>
          </button>
          <button type="button" class="btn-ghost" id="resetBtn">重置</button>
        </div>
      `;

      heroRoller = new RollingNumber($("#heroRollerEl", card), {
        prefix: `${parts.sign}${meta.symbol}`,
      });

      if (isFreshDeal) {
        card.removeAttribute("data-deal");
        void card.offsetWidth;
        card.setAttribute("data-deal", "1");
      }

      bindReceiptActions(card);
      $("#ringGaugeWrap", card)?.addEventListener("click", (ev) => {
        const g = ev.currentTarget;
        g.classList.remove("is-bounced");
        void g.offsetWidth;
        g.classList.add("is-bounced");
        spawnSparkBurst(ev.clientX, ev.clientY, 10);
      });
    } else {
      card.classList.remove("flash");
      void card.offsetWidth;
      card.classList.add("flash");
    }

    heroRoller.set(parts.text, { prefix: `${parts.sign}${meta.symbol}`, animate: true });

    const first = calc.validItems[0];
    const origHint =
      calc.validItems.length === 1 && first.item.currency !== state.targetCurrency
        ? ` · 原幣 ${formatMoney(first.remainingOriginal, first.item.currency)}`
        : "";
    $("#heroSubEl", card).textContent = `佔原價 ${calc.avgPercent.toFixed(2)}%${origHint}`;

    const tag = $("#tierTag", card);
    tag.className = `status-tag ${calc.tier}`;
    tag.textContent = tierLabel;

    requestAnimationFrame(() => {
      const gaugeWrap = $("#ringGaugeWrap", card);
      if (gaugeWrap) gaugeWrap.innerHTML = renderSegmentedGaugeSVG(calc.avgRatio, calc.tier);
      const bar = $("#usageBarEl", card);
      if (bar) {
        bar.style.width = `${Math.max(2, Math.min(100, calc.avgPercent)).toFixed(1)}%`;
      }
    });

    $("#elapsedMetaEl", card).textContent =
      calc.extraDaysSum > 0.5
        ? `含預付超期 +${Math.round(calc.extraDaysSum)} 天`
        : `已用 ${Math.round(calc.elapsedDaysSum)} 天`;
    $("#remainMetaEl", card).textContent = `剩餘 ${Math.round(calc.remainingDaysSum)} 天`;

    $("#bdOrig", card).textContent = formatMoney(calc.totalOriginalTarget, state.targetCurrency);
    $("#bdExp", card).textContent = formatDateISO(calc.primaryExpiry);
    $("#bdDaily", card).textContent = `${formatMoney(calc.totalDailyTarget, state.targetCurrency)} / 天`;
    $("#bdDays", card).textContent = `${Math.round(calc.remainingDaysSum)} / ${calc.totalDaysSum} 天`;

    const vList = $("#receiptVpsList", card);
    if (calc.results.length > 1) {
      vList.style.display = "flex";
      vList.innerHTML = calc.results
        .map((r, i) =>
          r.valid
            ? `<div class="receipt-vps-row">
                <span>${escapeHTML(r.item.name || `VPS #${i + 1}`)} <small style="color:var(--muted-foreground);">剩 ${Math.round(r.remainingDays)}/${r.totalDays}天</small></span>
                <strong class="mono">${formatMoney(r.remainingTarget, state.targetCurrency)}</strong>
                <span class="receipt-vps-bar" style="width:${Math.min(100, r.percent).toFixed(1)}%;"></span>
              </div>`
            : `<div class="receipt-vps-row" style="opacity:0.65;">
                <span>${escapeHTML(r.item.name || `VPS #${i + 1}`)}</span>
                <span style="color:var(--flat);">待填${r.missing}</span>
              </div>`
        )
        .join("");
    } else {
      vList.style.display = "none";
    }

    const slot = $("#resaleResultSlot", card);
    if (calc.resalePrice !== null) {
      const deltaCls =
        calc.verdict === "profit" ? "is-profit" : calc.verdict === "discount" ? "is-discount" : "is-flat";
      const deltaWord = calc.verdict === "profit" ? "溢價" : calc.verdict === "discount" ? "折價" : "平價";
      const sparkColor =
        calc.verdict === "profit"
          ? "var(--stamp-red)"
          : calc.verdict === "discount"
            ? "var(--stamp-green)"
            : "var(--stamp-amber)";
      const todayDot = formatDateISO(new Date()).replace(/-/g, ".");
      const shouldSlam = isFreshDeal || verdictChanged;

      slot.innerHTML = `
        <div class="stamp-float stamp-wrap ${shouldSlam ? "stamp-in" : ""}" id="receiptStamp" title="點擊重蓋印章" style="transform:rotate(-13deg);">
          ${renderStampSVG(calc.verdict, formatMoney(calc.premium, state.targetCurrency, true), todayDot)}
          ${renderSparkDots(sparkColor)}
        </div>
        <div class="summary-row">
          <span class="label">轉賣售價</span>
          <span class="val">${formatMoney(calc.resalePrice, state.targetCurrency)}</span>
        </div>
        <div class="summary-row">
          <span class="label">剩餘價值</span>
          <span class="val">${formatMoney(calc.totalRemainingTarget, state.targetCurrency)}</span>
        </div>
        <div class="resale-delta ${deltaCls}">
          <span style="font-size:13px;font-weight:700;">${deltaWord}</span>
          <span class="val">${formatMoney(calc.premium, state.targetCurrency, true)} <small style="font-size:12px;">${calc.premiumPct >= 0 ? "+" : ""}${calc.premiumPct.toFixed(2)}%</small></span>
        </div>
      `;

      const stampEl = $("#receiptStamp", slot);
      const triggerStamp = () => {
        stampEl.classList.remove("stamp-in");
        const sp = $(".sparks", stampEl);
        sp?.classList.remove("burst");
        void stampEl.offsetWidth;
        stampEl.classList.add("stamp-in");
        sp?.classList.add("burst");
        const r = stampEl.getBoundingClientRect();
        spawnSparkBurst(r.left + r.width / 2, r.top + r.height / 2, 10);
      };
      if (shouldSlam) requestAnimationFrame(() => $(".sparks", stampEl)?.classList.add("burst"));
      stampEl.addEventListener("click", triggerStamp);
    } else {
      const monthlyCost = calc.totalDailyTarget * 30;
      slot.innerHTML = `
        <div class="summary-strip">
          <div class="summary-row">
            <span class="label">折合月均成本</span>
            <span class="val">${formatMoney(monthlyCost, state.targetCurrency)} / 月</span>
          </div>
          <div class="summary-row">
            <span class="label">參考交易區間（90% – 115%）</span>
            <span class="val" style="color:var(--primary);">${formatMoney(calc.totalRemainingTarget * 0.9, state.targetCurrency)} – ${formatMoney(calc.totalRemainingTarget * 1.15, state.targetCurrency)}</span>
          </div>
        </div>
      `;
    }

    const mw = $("#missingPromptWrap", card);
    if (calc.missingItems.length > 0) {
      const firstMiss = calc.missingItems[0];
      const missIdx = state.items.indexOf(firstMiss.item) + 1;
      mw.innerHTML = `
        <div class="missing-bar">
          <span>第 ${missIdx} 台還缺${firstMiss.missing}</span>
          <button type="button" class="text-btn" data-jump-id="${firstMiss.item.id}" style="padding:0;font-size:12px;">去填寫 →</button>
        </div>
      `;
      $("[data-jump-id]", mw)?.addEventListener("click", () => {
        firstMiss.item.collapsed = false;
        renderFormList();
        const refreshed = $(`[data-card-id="${firstMiss.item.id}"]`);
        refreshed?.scrollIntoView({ behavior: "smooth", block: "center" });
        refreshed?.classList.add("shake-focus");
        setTimeout(() => refreshed?.classList.remove("shake-focus"), 950);
      });
    } else {
      mw.innerHTML = "";
    }

    $("#openCardLabel", card).textContent =
      calc.validItems.length > 1 ? `生成 ${calc.validItems.length} 台交易卡` : "生成交易卡片";

    $("#tipBoxWrap", card).innerHTML = renderTipBox(TIPS_CALC);
    $$("[data-tipidx]", card).forEach((d) => {
      d.addEventListener("click", () => {
        state.tipIndex = Number(d.dataset.tipidx);
        $("#tipBoxWrap", card).innerHTML = renderTipBox(TIPS_CALC);
        applyLangToDOM($("#tipBoxWrap", card));
      });
    });
    applyLangToDOM(card);
  }

  function bindReceiptActions(card) {
    $("#fillDemoBtn", card)?.addEventListener("click", (ev) => {
      spawnSparkBurst(ev.clientX || window.innerWidth * 0.72, ev.clientY || 460, 14);
      state.items = [
        makeItem({
          name: "搬瓦工 CN2 GIA",
          cycle: "annual",
          price: "49.99",
          currency: "USD",
          expiryDate: formatDateISO(addDays(new Date(), 212)),
          specs: { cpu: "1", ram: "1GB", disk: "20GB", bw: "2.5G", traffic: "1TB" },
          traits: ["CN2 GIA", "三網優化", "傳家寶"],
        }),
      ];
      state.priceInputMode = "total";
      state.resaleTotal = "349";
      state.premiumInput = "";
      $("#resaleValueInput").value = "349";
      renderFormList();
      updateReceipt();
      syncURL();
      showToast("已填入搬瓦工 CN2 GIA 範例");
    });

    $("#resetBtn", card)?.addEventListener("click", () => {
      state.items = [makeItem()];
      state.priceInputMode = "total";
      state.resaleTotal = "";
      state.premiumInput = "";
      $("#resaleValueInput").value = "";
      state.useCustomRate = false;
      state.customRate = "";
      renderFormList();
      updateReceipt();
      syncURL();
      showToast("已重置全部參數", "↺");
    });

    $("#openCardBtn", card)?.addEventListener("click", () => openCardModal());

    $$("[data-tipidx]", card).forEach((d) => {
      d.addEventListener("click", () => {
        state.tipIndex = Number(d.dataset.tipidx);
        updateReceipt();
      });
    });
  }

  /* --- Trade Card & Forum Post Studio Modal --- */
  function getLiveCardUrl() {
    const origin =
      /^https?:$/i.test(window.location.protocol) && window.location.origin && window.location.origin !== "null"
        ? window.location.origin
        : "";
    return buildCardUrl(origin, state, {
      themeId: state.cardTheme,
      note: state.cardNote,
      liveMode: state.cardLive,
      showSpecs: state.cardSpecs,
      lang: getLang(),
    });
  }

  function renderCardPreview(opts = {}) {
    const calc = calculateBundle(state, state.rates);
    if (calc.empty) return "";
    const lang = getLang();
    const svg = generateCardSVG(calc, state, {
      themeId: state.cardTheme,
      note: state.cardNote,
      liveMode: state.cardLive,
      showSpecs: state.cardSpecs,
      staticExport: opts.staticExport === true,
      lang,
    });
    if (!opts.staticExport) {
      $("#cardTilt").innerHTML = svg;

      const hint = $("#cardLiveHint");
      if (hint) {
        hint.innerHTML = t(
          state.cardLive
            ? `使用 <code>/card.svg</code> 動態直連發帖（部署動態伺服器後每天自動依當日重算剩餘天數與金額）`
            : `已鎖定今日日期（${formatDateISO(new Date())}）生成靜態快照，數值不會隨時間變動`
        );
      }

      const embedUrl = getLiveCardUrl();
      $("#postTextarea").value = buildListingPost(
        calc,
        state,
        state.postFormat,
        state.cardNote,
        embedUrl,
        state.cardLive,
        lang
      );
    }
    return svg;
  }

  function renderCardSwatches() {
    const box = $("#themeSwatches");
    box.innerHTML = CARD_THEMES.map(
      (tItem) =>
        `<button type="button" class="theme-swatch ${state.cardTheme === tItem.id ? "is-active" : ""}" data-theme="${tItem.id}">
          <span class="swatch-dot" style="background:${tItem.bgPreview};--swatch-accent:${tItem.dot};"></span>
          <span>${t(tItem.name)}</span>
        </button>`
    ).join("");
    $$("[data-theme]", box).forEach((btn) => {
      btn.addEventListener("click", () => {
        state.cardTheme = btn.dataset.theme;
        renderCardSwatches();
        renderCardPreview();
      });
    });
  }

  function openCardModal() {
    const calc = calculateBundle(state, state.rates);
    if (calc.empty) return showToast("請先填寫購買價格與到期日期", "!");
    $("#cardModal").classList.add("is-open");
    renderCardSwatches();
    renderCardPreview();
  }

  function closeCardModal() {
    $("#cardModal").classList.remove("is-open");
  }

  function switchLanguage(nextLang, notify = false) {
    const active = setLang(nextLang);
    safeSetStorage("vn_lang", active);
    $$("[data-lang]", $("#langToggle")).forEach((b) =>
      b.classList.toggle("is-active", b.dataset.lang === active)
    );
    applyLangToDOM(document.body);
    renderFormList();
    updateReceipt();
    if ($("#cardModal").classList.contains("is-open")) {
      renderCardSwatches();
      renderCardPreview();
    }
    if (notify) {
      showToast(active === "zh-Hans" ? "已切换为简体中文" : "已切換為繁體中文");
    }
  }

  function wireStaticControls() {
    $("#themeToggle").addEventListener("click", toggleTheme);

    $$("[data-lang]", $("#langToggle")).forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.dataset.lang === getLang()) return;
        switchLanguage(btn.dataset.lang, true);
      });
    });

    const fxBtn = $("#fxPillBtn");
    const fxPop = $("#fxPopover");
    fxBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = fxPop.classList.toggle("is-open");
      fxBtn.setAttribute("aria-expanded", String(open));
    });

    document.addEventListener("click", (e) => {
      if (!e.target.closest(".fx-anchor")) {
        fxPop.classList.remove("is-open");
        fxBtn.setAttribute("aria-expanded", "false");
      }
      if (openCalId && !e.target.closest(".date-anchor")) {
        openCalId = null;
        renderFormList();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeCardModal();
        fxPop.classList.remove("is-open");
        if (openCalId) {
          openCalId = null;
          renderFormList();
        }
      }
    });

    $("#addServerBtn").addEventListener("click", () => {
      state.items.push(makeItem({ specsOpen: false }));
      renderFormList();
      updateReceipt();
      syncURL();
      showToast(`已新增第 ${state.items.length} 台伺服器`);
    });

    $("#collapseAllBtn").addEventListener("click", () => {
      const anyOpen = state.items.some((i) => !i.collapsed);
      state.items.forEach((i) => (i.collapsed = anyOpen));
      $("#collapseAllBtn").textContent = anyOpen ? "全部展開" : "全部收起";
      renderFormList();
    });

    const targetSel = $("#targetCurrencySelect");
    targetSel.innerHTML = currencyOptionsHTML(state.targetCurrency, true);
    targetSel.addEventListener("change", (e) => {
      state.targetCurrency = e.target.value;
      renderFormList();
      updateFxUI();
      updateReceipt();
      syncURL();
    });

    // Left-panel compact resale & premium controls
    $("#togglePriceInputMode").addEventListener("click", () => {
      state.priceInputMode = state.priceInputMode === "total" ? "premium" : "total";
      const inp = $("#resaleValueInput");
      inp.value = state.priceInputMode === "total" ? state.resaleTotal : state.premiumInput;
      inp.placeholder = state.priceInputMode === "total" ? "例如 349（留空僅計算剩餘價值）" : "正數溢價、負數折價（例如 50 或 -10）";
      updateReceipt();
      syncURL();
    });

    $$("[data-punit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.premiumUnit = btn.dataset.punit;
        updateReceipt();
        syncURL();
      });
    });

    $("#resaleValueInput").addEventListener("input", (e) => {
      if (state.priceInputMode === "total") state.resaleTotal = e.target.value;
      else state.premiumInput = e.target.value;
      updateReceipt();
      syncURL();
    });

    const receiptCard = $("#receiptCard");
    receiptCard.addEventListener("pointermove", (e) => {
      const rect = receiptCard.getBoundingClientRect();
      receiptCard.style.setProperty("--mx", `${((e.clientX - rect.left) / rect.width) * 100}%`);
      receiptCard.style.setProperty("--my", `${((e.clientY - rect.top) / rect.height) * 100}%`);
    });

    $("#closeCardModal").addEventListener("click", closeCardModal);
    $("#cardModal").addEventListener("click", (e) => {
      if (e.target.id === "cardModal") closeCardModal();
    });

    $$("[data-mtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.mtab;
        $$("[data-mtab]").forEach((b) => b.classList.toggle("is-active", b === btn));
        $("#modalCardPane").style.display = tab === "card" ? "grid" : "none";
        $("#modalPostPane").style.display = tab === "post" ? "block" : "none";
      });
    });

    const stage = $("#cardStage");
    const tilt = $("#cardTilt");
    stage.addEventListener("pointermove", (e) => {
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.transform = `rotateY(${(px * 9).toFixed(2)}deg) rotateX(${(-py * 7).toFixed(2)}deg)`;
    });
    stage.addEventListener("pointerleave", () => {
      tilt.style.transform = "rotateY(0deg) rotateX(0deg)";
    });

    $("#replayCardBtn").addEventListener("click", () => {
      renderCardPreview();
      showToast("已重播卡片動效");
    });

    $("#cardNoteInput").addEventListener("input", (e) => {
      state.cardNote = e.target.value;
      renderCardPreview();
    });

    $("#cardLiveToggle").addEventListener("change", (e) => {
      state.cardLive = e.target.checked;
      renderCardPreview();
    });

    $("#cardSpecsToggle").addEventListener("change", (e) => {
      state.cardSpecs = e.target.checked;
      renderCardPreview();
    });

    $("#downloadPngBtn").addEventListener("click", async () => {
      try {
        const svg = renderCardPreview({ staticExport: true });
        const blob = await svgToPngBlob(svg, 2);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `vps-value-${formatDateISO(new Date())}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast("已下載高清 2× PNG 交易卡片");
      } catch {
        showToast("PNG 匯出失敗，請改用下載 SVG", "!");
      }
    });

    $("#downloadSvgBtn").addEventListener("click", () => {
      const svg = renderCardPreview();
      const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vps-value-${formatDateISO(new Date())}.svg`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("已下載動態 SVG 向量卡片");
    });

    $("#copyPngBtn").addEventListener("click", async () => {
      try {
        if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
          throw new Error("Clipboard image unsupported");
        }
        const svg = renderCardPreview({ staticExport: true });
        const blob = await svgToPngBlob(svg, 2);
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        showToast("已複製高清卡片圖片到剪貼簿");
      } catch {
        showToast("此瀏覽器不支援直接複製圖片，請點擊下載 PNG", "!");
      }
    });

    $("#copyMdEmbedBtn").addEventListener("click", () => {
      const url = getLiveCardUrl();
      copyText(`![VPS 剩餘價值卡片](${url})`, "已複製 Markdown 圖片語法");
    });

    $("#copyBbEmbedBtn").addEventListener("click", () => {
      const url = getLiveCardUrl();
      copyText(`[img]${url}[/img]`, "已複製 BBCode 圖片語法");
    });

    $("#copyHtmlEmbedBtn").addEventListener("click", () => {
      const url = getLiveCardUrl();
      copyText(`<img src="${url}" alt="VPS 剩餘價值卡片" width="720" />`, "已複製 HTML 圖片語法");
    });

    $("#copyCardUrlBtn").addEventListener("click", () => {
      copyText(getLiveCardUrl(), "已複製動態卡片直連");
    });

    $("#copyShareUrlBtn").addEventListener("click", () => {
      const base = /^https?:$/i.test(window.location.protocol)
        ? `${window.location.origin}${window.location.pathname}`
        : "";
      copyText(`${base}?${encodeStateToQuery(state)}`, "已複製計算器分享連結");
    });

    $$("[data-postfmt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.postFormat = btn.dataset.postfmt;
        $$("[data-postfmt]").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderCardPreview();
      });
    });

    $("#copyPostBtn").addEventListener("click", () => {
      copyText($("#postTextarea").value, "已複製交易帖內容");
    });
  }

  function restoreFromURL() {
    const restored = decodeStateFromQuery(window.location.search);
    if (!restored) return;
    state.items = restored.items;
    if (restored.targetCurrency && CURRENCIES[restored.targetCurrency]) {
      state.targetCurrency = restored.targetCurrency;
    }
    if (restored.priceInputMode) state.priceInputMode = restored.priceInputMode;
    if (restored.resaleTotal !== undefined) state.resaleTotal = restored.resaleTotal;
    if (restored.premiumInput !== undefined) state.premiumInput = restored.premiumInput;
    if (restored.premiumUnit) state.premiumUnit = restored.premiumUnit;
    if (restored.useCustomRate) {
      state.useCustomRate = true;
      state.customRate = restored.customRate;
    }
    $("#targetCurrencySelect").value = state.targetCurrency;
    $("#resaleValueInput").value =
      state.priceInputMode === "premium" ? state.premiumInput : state.resaleTotal;
  }

  function init() {
    const savedTheme = safeGetStorage("vn_theme");
    if (savedTheme === "light") document.documentElement.classList.remove("dark");
    else document.documentElement.classList.add("dark");
    updateThemeIcon();

    const savedLang = safeGetStorage("vn_lang");
    if (savedLang === "zh-Hans") setLang("zh-Hans");
    $$("[data-lang]", $("#langToggle")).forEach((b) =>
      b.classList.toggle("is-active", b.dataset.lang === getLang())
    );

    wireStaticControls();
    restoreFromURL();
    applyLangToDOM(document.body);
    renderFormList();
    updateReceipt();

    setTimeout(() => document.documentElement.removeAttribute("data-intro"), 900);
    loadRates(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
