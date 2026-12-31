// The pencil button: click it, click any element, write a comment. It is saved in .pencil/todo.md.
(() => {
  document.currentScript.remove();
  const ICON = '<svg width="44" height="44" viewBox="3 2 26.5 26.5"><path fill="#fff" transform="translate(4.5 5) scale(1.12)" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/><path fill="#ffd43b" d="M9.5 4.0Q9.5 9.5 15.0 9.5Q9.5 9.5 9.5 15.0Q9.5 9.5 4.0 9.5Q9.5 9.5 9.5 4.0zM24.5 20Q24.5 24 28.5 24Q24.5 24 24.5 28Q24.5 24 20.5 24Q24.5 24 24.5 20zM17 2.5Q17 5 19.5 5Q17 5 17 7.5Q17 5 14.5 5Q17 5 17 2.5z"/></svg>';
  // A shadow root keeps the site's styles out of the pencil, and the pencil's out of the site.
  const host = document.createElement("div");
  host.id = "pencil-root";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
    :host { all: initial }
    * { box-sizing: border-box; font: 14px system-ui, sans-serif }
    #pencil, #box, #toast, #cover, #frame { position: fixed; z-index: 2147483647 }
    #pencil { right: 20px; bottom: 20px; width: 60px; height: 60px; padding: 0; display: grid; place-items: center; border: 2px solid #fff;
              border-radius: 50%; background: #1b1b1f; box-shadow: 0 4px 16px #0006; cursor: pointer; transition: transform .15s }
    #pencil:hover { transform: scale(1.1) }
    #cover { inset: 0; cursor: crosshair }
    #frame { border: 2px solid #e5484d; border-radius: 4px; pointer-events: none }
    #box { width: 340px; padding: 12px; border-radius: 10px; background: #fff; color: #222; box-shadow: 0 4px 20px #0005 }
    #where { font-size: 12px; opacity: .6; overflow-wrap: anywhere }
    textarea { width: 100%; margin: 8px 0; padding: 8px; border: 1px solid #bbb; border-radius: 6px; background: #fff; color: #222; resize: vertical }
    #row { display: flex; gap: 6px; align-items: center }
    select, #row button { padding: 5px 10px; border: 1px solid #bbb; border-radius: 6px; background: #fff; color: #222; cursor: pointer }
    #cancel { margin-left: auto }
    #row #save { background: #222; border-color: #222; color: #fff }
    #error { color: #c62828; margin-top: 8px } #error:empty { display: none }
    #toast { left: 50%; bottom: 24px; transform: translateX(-50%); padding: 8px 14px; border-radius: 8px; background: #222; color: #fff }
  </style><button id="pencil" title="Comment on an element" aria-label="Comment on an element">${ICON}</button>`;

  const put = (id, html = "") => { root.getElementById(id)?.remove(); const el = document.createElement("div"); el.id = id; el.innerHTML = html; return root.appendChild(el); };
  const under = (e) => document.elementsFromPoint(e.clientX, e.clientY).find((el) => el !== host);

  function describe(el) {  // page, CSS path from the nearest id, and text, so that the element can be found in the code
    const path = [];
    for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
      if (n.id) { path.unshift("#" + n.id); break; }
      path.unshift(n.tagName.toLowerCase());
    }
    const text = (el.ariaLabel || el.innerText || el.value || el.placeholder || el.alt || "").trim().split("\n")[0].slice(0, 50);
    return `${location.pathname} ${path.join(" > ") || "page"}${text ? ` "${text}"` : ""}`;
  }

  function ask(el, x, y) {
    const where = describe(el);
    const box = put("box", `<div id="where"></div><textarea rows="3" placeholder="What should change?"></textarea>
      <div id="row"><select aria-label="Priority"><option value="high">High</option><option value="medium" selected>Medium</option><option value="low">Low</option></select>
      <button id="cancel">Cancel</button><button id="save">Save</button></div><div id="error"></div>`);
    const $ = (s) => box.querySelector(s), ta = $("textarea");
    $("#where").textContent = where;
    box.style.left = Math.max(8, Math.min(x, innerWidth - 352)) + "px";
    box.style.top = Math.max(8, Math.min(y + 10, innerHeight - box.offsetHeight - 8)) + "px";
    $("#cancel").onclick = () => box.remove();
    $("#save").onclick = async () => {
      if (!ta.value.trim()) return ta.focus();
      try {
        const r = await fetch("/__pencil/todo", { method: "POST", headers: { "X-Pencil": "1" }, body: JSON.stringify({ text: ta.value, priority: $("select").value, where }) });
        if (!r.ok) throw new Error(await r.text());
        box.remove();
        const toast = put("toast");
        toast.textContent = `Saved as todo ${await r.text()}`;
        setTimeout(() => toast.remove(), 2500);
      } catch (e) { $("#error").textContent = `Not saved: ${e.message}`; }
    };
    box.onkeydown = (e) => {
      if (e.key === "Escape") box.remove();
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) $("#save").click();
    };
    ta.focus();
  }

  for (const type of ["keydown", "keyup", "keypress"]) host.addEventListener(type, (e) => e.stopPropagation());  // no site shortcuts while typing
  root.getElementById("pencil").onclick = () => {
    const frame = put("frame"), cover = put("cover");  // the cover takes the click, so the site never reacts to it
    const stop = () => { frame.remove(); cover.remove(); removeEventListener("keydown", esc, true); };
    const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); stop(); } };
    addEventListener("keydown", esc, true);
    cover.onmousemove = (e) => {
      const r = under(e)?.getBoundingClientRect();
      if (r) Object.assign(frame.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    };
    cover.onclick = (e) => { const el = under(e); stop(); if (el) ask(el, e.clientX, e.clientY); };
  };
  // After loading, so that frameworks that take over the page (e.g. React) don't find an element they didn't expect.
  const show = () => setTimeout(() => document.documentElement.append(host));
  document.readyState === "complete" ? show() : addEventListener("load", show);
})();
