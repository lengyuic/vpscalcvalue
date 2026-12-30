/* ValuNode — Zero-Dependency Rolling Odometer Digit Component */
(function (root) {
  "use strict";

  class RollingNumber {
    constructor(el, options = {}) {
      this.el = el;
      this.prefix = options.prefix || "";
      this.suffix = options.suffix || "";
      this.value = "";
      this.slots = [];
      this.initDOM();
    }

    initDOM() {
      this.el.classList.add("roller");
      this.el.innerHTML = "";

      this.prefixEl = document.createElement("span");
      this.prefixEl.className = "roller-prefix";
      this.prefixEl.textContent = this.prefix;
      this.el.appendChild(this.prefixEl);

      this.digitsWrap = document.createElement("span");
      this.digitsWrap.style.display = "inline-flex";
      this.digitsWrap.style.alignItems = "baseline";
      this.el.appendChild(this.digitsWrap);

      this.suffixEl = document.createElement("span");
      this.suffixEl.className = "roller-suffix";
      this.suffixEl.textContent = this.suffix;
      this.el.appendChild(this.suffixEl);
    }

    createDigitSlot(digitChar, isDec) {
      const slot = document.createElement("span");
      slot.className = `roller-slot${isDec ? " is-dec" : ""}`;
      slot.style.width = "0.62em";

      const reel = document.createElement("span");
      reel.className = "roller-reel";
      for (let i = 0; i <= 9; i++) {
        const s = document.createElement("span");
        s.textContent = String(i);
        reel.appendChild(s);
      }
      slot.appendChild(reel);

      const d = Number(digitChar) || 0;
      reel.style.transition = "none";
      reel.style.transform = `translateY(${-d * 1.16}em)`;
      return { type: "digit", el: slot, reel, digit: d, isDec };
    }

    createCharSlot(ch, isDec) {
      const span = document.createElement("span");
      span.className = `roller-char${isDec ? " is-dec" : ""}`;
      span.textContent = ch;
      return { type: "char", el: span, char: ch, isDec };
    }

    set(nextText, opts = {}) {
      if (opts.prefix !== undefined) {
        this.prefix = opts.prefix;
        this.prefixEl.textContent = this.prefix;
      }
      if (opts.suffix !== undefined) {
        this.suffix = opts.suffix;
        this.suffixEl.textContent = this.suffix;
      }

      const str = String(nextText);
      const animate = opts.animate !== false;
      const dotIdx = str.indexOf(".");

      const sameStructure =
        this.slots.length === str.length &&
        this.slots.every((s, idx) => {
          const ch = str[idx];
          const isDigit = ch >= "0" && ch <= "9";
          return (s.type === "digit") === isDigit && (s.type === "digit" || s.char === ch);
        });

      if (!sameStructure) {
        this.digitsWrap.innerHTML = "";
        this.slots = [];
        for (let i = 0; i < str.length; i++) {
          const ch = str[i];
          const isDec = dotIdx !== -1 && i >= dotIdx;
          const isDigit = ch >= "0" && ch <= "9";
          const entry = isDigit
            ? this.createDigitSlot(animate ? "0" : ch, isDec)
            : this.createCharSlot(ch, isDec);
          this.slots.push(entry);
          this.digitsWrap.appendChild(entry.el);
        }
        if (animate) {
          void this.digitsWrap.offsetWidth;
        }
      }

      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        const entry = this.slots[i];
        if (entry.type === "digit") {
          const d = Number(ch) || 0;
          entry.digit = d;
          entry.reel.style.transition = animate
            ? `transform ${0.46 + (i % 4) * 0.05}s cubic-bezier(0.22, 1.24, 0.36, 1)`
            : "none";
          entry.reel.style.transform = `translateY(${-d * 1.16}em)`;
        }
      }
      this.value = str;
    }
  }

  root.ValuNode = Object.assign(root.ValuNode || {}, { RollingNumber });
})(typeof globalThis !== "undefined" ? globalThis : window);
