/* VPS 剩餘價值計算器 — Traditional <-> Simplified Chinese Converter (Zero-Dependency) */
(function (root) {
  "use strict";

  // Idiomatic cross-strait phrase mappings applied before single-character mapping
  const PHRASE_MAP = [
    ["伺服器", "服务器"],
    ["記憶體", "内存"],
    ["硬碟", "硬盘"],
    ["頻寬", "带宽"],
    ["串流解鎖", "流媒体解锁"],
    ["自訂標籤", "自定义标签"],
    ["自訂匯率", "自定义汇率"],
    ["自訂", "自定义"],
    ["範例", "示例"],
    ["檢視", "查看"],
    ["直連", "直链"],
    ["連結", "链接"],
    ["剪貼簿", "剪贴板"],
    ["視窗", "弹窗"],
    ["圖示", "图标"],
    ["純文字", "纯文本"],
    ["私訊", "私信"],
    ["資訊", "信息"],
    ["資料", "数据"],
    ["預設", "默认"],
    ["網路", "网络"],
    ["新加坡幣", "新元"],
    ["日圓", "日元"],
    ["韓圓", "韩元"],
    ["加幣", "加元"],
    ["澳幣", "澳元"],
    ["新台幣", "新台币"],
    ["介面", "接口"],
    ["演算法", "算法"],
    ["核對", "核对"],
    ["貼文", "帖子"],
  ];

  // Complete 1-to-1 Traditional -> Simplified character table covering every UI & card char
  const TC = "並佔來個值備傳僅價優內兩刪剩剪動匯區參台啟單圓圖場報增壇央實寫寬寶將對展帳帶幣建彈後復態憶戶換擇擊敗數斷於時曆會極標機檢櫻歐殘淺減準溢滾瀏為無照爭狀產畫當發盧確碼祈種稱窗端算範簿籤約純終組結絕給網線編總續缺置聖與蓋薦製複見規視覽解訂計記註詳語說調請論議變讓負買費貼資賣質購超跨跳較載輸轉這連週過適選還郵醒鍵鎊鎖長閉開間關院除際隨隱離靜韓頁預頻題額顏願顯餘驗體點";
  const SC = "并占来个值备传仅价优内两删剩剪动汇区参台启单圆图场报增坛央实写宽宝将对展帐带币建弹后复态忆户换择击败数断于时历会极标机检樱欧残浅减准溢滚浏为无照争状产画当发卢确码祈种称窗端算范簿签约纯终组结绝给网线编总续缺置圣与盖荐制复见规视览解订计记注详语说调请论议变让负买费贴资卖质购超跨跳较载输转这连周过适选还邮醒键镑锁长闭开间关院除际随隐离静韩页预频题额颜愿显余验体点";

  const CHAR_MAP = Object.create(null);
  for (let i = 0; i < TC.length; i++) {
    CHAR_MAP[TC[i]] = SC[i];
  }

  let currentLang = "zh-Hans"; // Default: Simplified Chinese ("zh-Hans" | "zh-Hant")

  function toSimplified(input) {
    if (!input) return input;
    let text = String(input);
    for (let i = 0; i < PHRASE_MAP.length; i++) {
      const [from, to] = PHRASE_MAP[i];
      if (text.includes(from)) text = text.split(from).join(to);
    }
    let out = "";
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      out += CHAR_MAP[ch] || ch;
    }
    return out;
  }

  function t(text, langOverride) {
    const lang = langOverride || currentLang;
    if (lang === "zh-Hans" || lang === "sc") return toSimplified(text);
    return text;
  }

  function setLang(lang) {
    currentLang = lang === "zh-Hans" || lang === "sc" ? "zh-Hans" : "zh-Hant";
    return currentLang;
  }

  function getLang() {
    return currentLang;
  }

  // Snapshot original Traditional strings on static DOM nodes so switching back & forth is lossless
  const ORIGINAL_TEXT = new WeakMap();
  const ORIGINAL_ATTRS = new WeakMap();
  const TRANSLATABLE_ATTRS = ["placeholder", "title", "aria-label", "alt"];

  function applyLangToDOM(rootNode) {
    if (typeof document === "undefined") return;
    const container = rootNode || document.body;
    if (!container) return;

    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      const tag = parent.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA") continue;
      // Do not overwrite user-typed input/value or skip-i18n elements
      if (parent.closest("[data-no-i18n]")) continue;

      if (!ORIGINAL_TEXT.has(node)) {
        ORIGINAL_TEXT.set(node, node.nodeValue);
      }
      const orig = ORIGINAL_TEXT.get(node);
      if (orig && /[\u4e00-\u9fff]/.test(orig)) {
        node.nodeValue = t(orig);
      }
    }

    const els = container.querySelectorAll ? container.querySelectorAll("*") : [];
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      if (el.closest("[data-no-i18n]")) continue;
      let saved = ORIGINAL_ATTRS.get(el);
      for (let a = 0; a < TRANSLATABLE_ATTRS.length; a++) {
        const attr = TRANSLATABLE_ATTRS[a];
        if (!el.hasAttribute(attr)) continue;
        if (!saved) {
          saved = {};
          ORIGINAL_ATTRS.set(el, saved);
        }
        if (!(attr in saved)) {
          saved[attr] = el.getAttribute(attr);
        }
        const origVal = saved[attr];
        if (origVal && /[\u4e00-\u9fff]/.test(origVal)) {
          el.setAttribute(attr, t(origVal));
        }
      }
    }

    document.documentElement.lang = currentLang;
    document.title = t("VPS 剩餘價值計算器");
  }

  const api = {
    toSimplified,
    t,
    setLang,
    getLang,
    applyLangToDOM,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.ValuNode = Object.assign(root.ValuNode || {}, api);
})(typeof globalThis !== "undefined" ? globalThis : window);
