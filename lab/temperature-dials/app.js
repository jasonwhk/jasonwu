/* Temperature Conversion Rolling Dials (°C ⇄ °F)
 * - Vanilla HTML/CSS/JS (no deps)
 * - Scroll-snap wheel picker behavior
 */

(() => {
  const C_MIN = -50.0;
  const C_MAX = 204.5;
  const C_STEP = 0.5;

  const F_STEP = 1;
  const SCROLL_END_DEBOUNCE_MS = 120;
  const cDial = document.getElementById("cDial");
  const fDial = document.getElementById("fDial");
  const cList = document.getElementById("cList");
  const fList = document.getElementById("fList");
  const liveRegion = document.getElementById("liveRegion");

  if (!cDial || !fDial || !cList || !fList) return;

  // --- Math helpers ---
  function clamp(number, min, max) {
    return Math.min(max, Math.max(min, number));
  }

  function roundToStep(value, step) {
    const inv = 1 / step;
    return Math.round(value * inv) / inv;
  }

  function cToF(c) {
    return c * (9 / 5) + 32;
  }

  function fToC(f) {
    return (f - 32) * (5 / 9);
  }

  // Fahrenheit range derived from the Celsius minimum, with an explicit upper cap.
  const F_MIN = Math.floor(cToF(C_MIN));
  const F_MAX = 400;

  // --- Dial value arrays ---
  function buildValues(min, max, step) {
    const out = [];
    const count = Math.round((max - min) / step) + 1;
    for (let i = 0; i < count; i++) out.push(roundToStep(min + i * step, step));
    return out;
  }

  const cValues = buildValues(C_MIN, C_MAX, C_STEP);
  const fValues = buildValues(F_MIN, F_MAX, F_STEP);

  // --- Formatting ---
  const fmtC = (c) => `${c.toFixed(1)}°C`;
  const fmtF = (f) => `${Math.round(f)}°F`;

  // --- Index/value mapping ---
  function cValueToIndex(value) {
    const rounded = roundToStep(value, C_STEP);
    return clamp(Math.round((rounded - C_MIN) / C_STEP), 0, cValues.length - 1);
  }

  function fValueToIndex(value) {
    const rounded = roundToStep(value, F_STEP);
    return clamp(Math.round((rounded - F_MIN) / F_STEP), 0, fValues.length - 1);
  }

  // --- DOM building ---
  function buildDial(listEl, values, formatter) {
    const frag = document.createDocumentFragment();
    const items = [];

    for (let i = 0; i < values.length; i++) {
      const li = document.createElement("li");
      li.className = "dial-item";
      li.dataset.index = String(i);
      li.dataset.value = String(values[i]);
      li.textContent = formatter(values[i]);
      frag.appendChild(li);
      items.push(li);
    }

    listEl.appendChild(frag);
    return items;
  }

  const cItems = buildDial(cList, cValues, fmtC);
  const fItems = buildDial(fList, fValues, fmtF);

  // --- Scrolling geometry ---
  function getDialGeometry(dialEl) {
    const dialHeight = dialEl.clientHeight;
    const padEl = dialEl.querySelector(".dial-spacer");
    const pad = padEl ? padEl.offsetHeight : 0;
    const itemEl = dialEl.querySelector(".dial-item");
    const itemHeight = itemEl ? itemEl.offsetHeight : 1;
    return { dialHeight, pad, itemHeight };
  }

  function getCenteredIndex(dialEl, maxIndex) {
    const { dialHeight, pad, itemHeight } = getDialGeometry(dialEl);
    const centerY = dialEl.scrollTop + dialHeight / 2;
    const raw = (centerY - pad - itemHeight / 2) / itemHeight;
    return clamp(Math.round(raw), 0, maxIndex);
  }

  function scrollTopForIndex(dialEl, index) {
    const { dialHeight, pad, itemHeight } = getDialGeometry(dialEl);
    return pad + index * itemHeight + itemHeight / 2 - dialHeight / 2;
  }

  function scrollToIndex(dialEl, index, behavior = "auto") {
    dialEl.scrollTo({ top: scrollTopForIndex(dialEl, index), behavior });
  }

  // --- Selection styling ---
  function setSelected(items, prevIndex, nextIndex) {
    if (prevIndex != null && items[prevIndex]) items[prevIndex].classList.remove("is-selected");
    if (items[nextIndex]) items[nextIndex].classList.add("is-selected");
  }

  const cInput = document.getElementById("cInput");
  const fInput = document.getElementById("fInput");
  const hint = document.getElementById("hint");
  const highlight = document.querySelector(".center-highlight");
  const defaultHint = "Results show up to 4 decimal places. Dials show the nearest step.";
  const format = (value) => String(Number(value.toFixed(4)));
  let selectedC;
  let selectedF;
  let timer;

  function convert(source, value, typed = false) {
    clearTimeout(timer);
    const c = source === "c" ? value : fToC(value);
    const f = source === "f" ? value : cToF(value);
    const valid = Number.isFinite(c) && Number.isFinite(f);
    if (!typed || source !== "c") cInput.value = valid ? format(c) : "";
    if (!typed || source !== "f") fInput.value = valid ? format(f) : "";

    const field = source === "c" ? cInput : fInput;
    const invalid = !valid && field.value !== "";
    cInput.setAttribute("aria-invalid", invalid && source === "c");
    fInput.setAttribute("aria-invalid", invalid && source === "f");
    const inRange = valid && c >= C_MIN && c <= C_MAX;
    hint.textContent = !valid
      ? (invalid ? "Enter a valid temperature." : "Type a number or select a dial value.")
      : inRange ? defaultHint : "Outside the dial range. Use the values above.";
    liveRegion.textContent = valid
      ? (source === "c" ? fInput.value + " °F" : cInput.value + " °C")
      : hint.textContent;

    highlight.hidden = !inRange;
    const nextC = valid ? cValueToIndex(c) : selectedC;
    const nextF = valid ? fValueToIndex(f) : selectedF;
    setSelected(cItems, selectedC, inRange ? nextC : null);
    setSelected(fItems, selectedF, inRange ? nextF : null);
    selectedC = nextC;
    selectedF = nextF;
    centerDials();
  }

  function centerDials() {
    scrollToIndex(cDial, selectedC);
    scrollToIndex(fDial, selectedF);
  }

  function bind(source, field, dial, list, values) {
    field.addEventListener("input", () => {
      const raw = field.value.trim().replace(",", ".");
      const value = /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(raw) ? Number(raw) : NaN;
      convert(source, value, true);
    });

    list.addEventListener("click", (event) => {
      const item = event.target.closest(".dial-item");
      if (item) convert(source, Number(item.dataset.value));
    });

    dial.addEventListener("scroll", () => {
      const index = getCenteredIndex(dial, values.length - 1);
      const selected = source === "c" ? selectedC : selectedF;
      // Programmatic centering must never round a typed value back to a dial step.
      if (index === selected) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const settled = getCenteredIndex(dial, values.length - 1);
        if (settled !== selected) convert(source, values[settled]);
      }, SCROLL_END_DEBOUNCE_MS);
    }, { passive: true });
  }

  bind("c", cInput, cDial, cList, cValues);
  bind("f", fInput, fDial, fList, fValues);
  window.addEventListener("resize", centerDials);
  convert("c", 20);
})();
