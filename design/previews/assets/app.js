/* MallWisp static preview helpers: shell, navigation, preview states.
   Static preview only: no backend, mock data in the pages. */
(function () {
  "use strict";

  const STEPS = [
    { label: "Describe", href: "02-assistant.html" },
    { label: "Review", href: "03-list.html" },
    { label: "Discover", href: "04-discover.html" },
    { label: "Start point", href: "07-start.html" },
    { label: "Route", href: "08-route.html" },
    { label: "Navigate", href: "09-navigate.html" },
    { label: "Done", href: "12-done.html" },
  ];

  const body = document.body;
  const step = Number(body.dataset.step || 0);

  /* ---------- Header ---------- */
  const hdr = document.getElementById("app-header");
  if (hdr) {
    const items = STEPS.map((s, i) => {
      const n = i + 1;
      if (n < step) return `<li class="is-done"><a href="${s.href}">${s.label}</a></li>`;
      if (n === step) return `<li class="is-current"><span aria-current="step">${s.label}</span></li>`;
      return `<li><span>${s.label}</span></li>`;
    }).join("");
    const progress = step > 0
      ? `<ol class="progress" aria-label="Journey progress">${items}</ol>
         <span class="progress__compact">Step ${step} of 7 · ${STEPS[step - 1].label}</span>`
      : `<span style="flex:1"></span>`;
    const startOver = step > 0
      ? `<button class="btn btn--ghost btn--sm" type="button" data-start-over><span class="btn__face"><i data-lucide="rotate-ccw"></i>Start over</span></button>`
      : "";
    hdr.outerHTML = `
      <header class="hdr gutter">
        <a class="brand" href="01-welcome.html" aria-label="MallWisp home">
          <span class="brand__mark" aria-hidden="true"><span>Bix<br>mark</span></span>
          <span class="brand__word">MallWisp</span>
        </a>
        ${progress}
        ${startOver}
      </header>`;
  }

  /* ---------- Footer ---------- */
  const ftr = document.getElementById("app-footer");
  if (ftr) {
    ftr.outerHTML = `
      <footer class="ftr gutter">
        <span class="brand"><span class="brand__mark" aria-hidden="true"><span>Bix<br>mark</span></span><span class="brand__word">MallWisp</span></span>
        <div class="ftr__labels">
          <span class="badge">Prototype data, not affiliated with any real mall or brand</span>
          <span class="badge">Demo prices</span>
          <span class="badge">Schematic map, not an official floor plan</span>
        </div>
      </footer>`;
  }

  /* ---------- Confirm dialog ---------- */
  function confirmDialog({ title, message, ok, cancel = "Cancel", onOk }) {
    const d = document.createElement("dialog");
    d.className = "dialog";
    d.innerHTML = `
      <div class="dialog__base"><div class="dialog__face" role="document">
        <h2 class="h2">${title}</h2>
        <p class="body-sm" style="font-size:1rem">${message}</p>
        <div class="row" style="justify-content:flex-end">
          <button class="btn btn--ghost" type="button" data-x><span class="btn__face">${cancel}</span></button>
          <button class="btn btn--primary" type="button" data-ok><span class="btn__face">${ok}</span></button>
        </div>
      </div></div>`;
    document.body.appendChild(d);
    d.querySelector("[data-x]").onclick = () => { d.close(); d.remove(); };
    d.querySelector("[data-ok]").onclick = () => { d.close(); d.remove(); onOk && onOk(); };
    d.addEventListener("cancel", () => d.remove());
    d.showModal();
  }
  window.mwConfirm = confirmDialog;

  document.addEventListener("click", (e) => {
    const so = e.target.closest("[data-start-over]");
    if (so) {
      confirmDialog({
        title: "Start over?",
        message: "This clears your shopping list, choices and journey progress on this device.",
        ok: "Start over",
        onOk: () => (location.href = "01-welcome.html"),
      });
      return;
    }
    const go = e.target.closest("[data-go]");
    if (go) { location.href = go.dataset.go; return; }

    const sheetBtn = e.target.closest("[data-sheet-open]");
    if (sheetBtn) { document.getElementById(sheetBtn.dataset.sheetOpen).showModal(); return; }
    const closeBtn = e.target.closest("[data-sheet-close]");
    if (closeBtn) { closeBtn.closest("dialog").close(); return; }

    const tab = e.target.closest(".tab");
    if (tab && tab.closest("[role=tablist]")) {
      const list = tab.closest("[role=tablist]");
      list.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
      if (tab.dataset.panel) {
        document.querySelectorAll(`[data-tabgroup="${list.dataset.group}"]`).forEach((p) => (p.hidden = p.id !== tab.dataset.panel));
      }
      return;
    }

    const chip = e.target.closest(".chip[aria-pressed]");
    if (chip) { chip.setAttribute("aria-pressed", String(chip.getAttribute("aria-pressed") !== "true")); return; }

    const tipT = e.target.closest(".tip__trigger");
    document.querySelectorAll(".tip.is-open").forEach((t) => { if (!tipT || t !== tipT.parentElement) t.classList.remove("is-open"); });
    if (tipT) { tipT.parentElement.classList.toggle("is-open"); return; }

    const choose = e.target.closest("[data-choose]");
    if (choose) {
      const card = choose.closest(".card");
      const on = !choose.classList.contains("is-selected");
      choose.classList.toggle("is-selected", on);
      const face = choose.querySelector(".btn__face");
      if (!choose.dataset.orig) choose.dataset.orig = face.innerHTML;
      face.innerHTML = on ? `<i data-lucide="check"></i>${choose.dataset.orig.includes("this store") ? "Destination chosen" : "Chosen"}` : choose.dataset.orig;
      if (card) card.classList.toggle("is-selected", on);
      icons();
      document.dispatchEvent(new CustomEvent("mw:choose"));
    }
  });

  /* ---------- Preview states toolbar ---------- */
  const statesAttr = body.dataset.states || "normal:Normal";
  const states = statesAttr.split(",").map((s) => { const [k, l] = s.split(":"); return { key: k.trim(), label: (l || k).trim() }; });
  const params = new URLSearchParams(location.search);

  /* Design options (layout alternatives on the same page) */
  const options = (body.dataset.options || "").split(",").filter(Boolean).map((s) => { const [k, l] = s.split(":"); return { key: k.trim(), label: (l || k).trim() }; });

  function refreshVisibility() {
    const st = body.dataset.state, op = body.dataset.option;
    document.querySelectorAll("[data-when], [data-opt]").forEach((el) => {
      const okState = !el.dataset.when || el.dataset.when.split(/\s+/).includes(st);
      const okOpt = !el.dataset.opt || !op || el.dataset.opt.split(/\s+/).includes(op);
      el.hidden = !(okState && okOpt);
    });
  }
  function applyState(key) {
    body.dataset.state = key;
    refreshVisibility();
    document.querySelectorAll(".pv__states button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.state === key)));
    document.dispatchEvent(new CustomEvent("mw:state", { detail: key }));
  }
  function applyOption(key) {
    body.dataset.option = key;
    refreshVisibility();
    document.querySelectorAll(".pv__opts button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.optkey === key)));
    const u = new URL(location.href); u.searchParams.set("opt", key); history.replaceState(null, "", u);
    document.dispatchEvent(new CustomEvent("mw:option", { detail: key }));
  }
  window.mwSetState = applyState;
  window.mwSetOption = applyOption;

  /* Optional extra axes, independent of the design option.
     body data-axes="name|Toolbar label|1:Label,2:Label;name2|Label|..." sets body[data-ax-name="1"] and ?name=1 */
  const axes = (body.dataset.axes || "").split(";").filter(Boolean).map((a) => {
    const [name, label, list] = a.split("|");
    return { name: name.trim(), label: (label || name).trim(), items: (list || "").split(",").filter(Boolean).map((s) => { const [k, l] = s.split(":"); return { key: k.trim(), label: (l || k).trim() }; }) };
  });
  function applyAxis(name, key) {
    body.setAttribute("data-ax-" + name, key);
    document.querySelectorAll(`.pv__axis[data-axis="${name}"] button`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.axkey === key)));
    const u = new URL(location.href); u.searchParams.set(name, key); history.replaceState(null, "", u);
  }

  const pv = document.createElement("aside");
  pv.className = "pv";
  pv.setAttribute("aria-label", "Preview controls (not part of the website)");
  pv.innerHTML = `
    <div class="pv__head"><strong>Preview · ${document.title.replace(/^MallWisp · /, "")}</strong>
      <button class="pv__toggle" type="button" aria-expanded="true">Hide</button></div>
    <div class="pv__body">
      ${options.length ? `<strong style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#cfc9dd">Design option</strong>
      <div class="pv__states pv__opts">${options.map((o) => `<button type="button" data-optkey="${o.key}">${o.key} · ${o.label}</button>`).join("")}</div>
      ${axes.map((a) => `<strong style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#cfc9dd">${a.label}</strong>
      <div class="pv__states pv__axis" data-axis="${a.name}">${a.items.map((o) => `<button type="button" data-axname="${a.name}" data-axkey="${o.key}">${o.key} · ${o.label}</button>`).join("")}</div>`).join("")}
      <strong style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#cfc9dd">State</strong>` : ""}
      <div class="pv__states">${states.map((s) => `<button type="button" data-state="${s.key}">${s.label}</button>`).join("")}</div>
      <div class="pv__links"><a href="index.html">All screens</a><a href="components.html">Components</a><a href="palette.html">Palette</a><a href="../wireframes/screen-inventory.md">Inventory</a></div>
    </div>`;
  document.body.appendChild(pv);
  if (window.innerWidth < 600) {
    pv.classList.add("is-collapsed");
    const t = pv.querySelector(".pv__toggle");
    t.textContent = "Show";
    t.setAttribute("aria-expanded", "false");
  }
  pv.querySelector(".pv__toggle").onclick = (e) => {
    const c = pv.classList.toggle("is-collapsed");
    e.target.textContent = c ? "Show" : "Hide";
    e.target.setAttribute("aria-expanded", String(!c));
  };
  pv.querySelector(".pv__body").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.state) applyState(b.dataset.state);
    else if (b.dataset.optkey) applyOption(b.dataset.optkey);
    else if (b.dataset.axkey) applyAxis(b.dataset.axname, b.dataset.axkey);
  });

  /* ---------- Icons ---------- */
  function icons() { if (window.lucide) window.lucide.createIcons({ attrs: { "stroke-width": 2 } }); }
  window.mwIcons = icons;

  if (options.length) {
    const o = options.some((x) => x.key === params.get("opt")) ? params.get("opt") : options[0].key;
    body.dataset.option = o;
  }
  const initial = states.some((s) => s.key === params.get("state")) ? params.get("state") : states[0].key;
  applyState(initial);
  if (options.length) applyOption(body.dataset.option);
  axes.forEach((a) => { if (a.items.length) applyAxis(a.name, a.items.some((x) => x.key === params.get(a.name)) ? params.get(a.name) : a.items[0].key); });
  icons();
})();
