// The pencil button, in the browser: click it, click any element, write a comment.
// The proxy saves the comment in .pencil/todo.md.
(() => {
  const ICON = `<svg width="60" height="60" viewBox="0 0 60 60"><path fill="#6b4300" transform="translate(15.79 15.79) scale(1.577)" d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/><path fill="#fff" d="M21.6 12.05Q23.32 19.88 31.15 21.6Q23.32 23.32 21.6 31.15Q19.88 23.32 12.05 21.6Q19.88 19.88 21.6 12.05zM35.71 7.9Q36.53 11.65 40.28 12.47Q36.53 13.29 35.71 17.04Q34.89 13.29 31.14 12.47Q34.89 11.65 35.71 7.9zM12.47 31.14Q13.29 34.89 17.04 35.71Q13.29 36.53 12.47 40.28Q11.65 36.53 7.9 35.71Q11.65 34.89 12.47 31.14z"/></svg>`;

  const STYLE = `
    :host { all: initial }
    * { box-sizing: border-box; font: 14px system-ui, sans-serif }

    #pencil, #box, #toast, #cover, #frame { position: fixed; z-index: 2147483647 }

    #pencil {
      right: 40px; bottom: 40px; width: 60px; height: 60px; padding: 0;
      display: grid; place-items: center;
      border: 0; border-radius: 50%; background: #ffc933; box-shadow: 0 4px 16px #0006;
      cursor: pointer; transition: transform .15s;
    }
    #pencil:hover { transform: scale(1.1) }

    #cover { inset: 0; cursor: crosshair }
    #frame { border: 2px solid #e5484d; border-radius: 4px; pointer-events: none }

    #box { width: 340px; padding: 12px; border-radius: 10px; background: #fff; color: #222; box-shadow: 0 4px 20px #0005 }
    #where { font-size: 12px; opacity: .6; overflow-wrap: anywhere }
    textarea {
      width: 100%; margin: 8px 0; padding: 8px; resize: vertical;
      border: 1px solid #bbb; border-radius: 6px; background: #fff; color: #222;
    }
    #row { display: flex; gap: 6px; align-items: center }
    select, #row button {
      padding: 5px 10px; cursor: pointer;
      border: 1px solid #bbb; border-radius: 6px; background: #fff; color: #222;
    }
    #cancel { margin-left: auto }
    #row #save { background: #222; border-color: #222; color: #fff }
    #error { color: #c62828; margin-top: 8px }
    #error:empty { display: none }

    #toast {
      left: 50%; top: 24px; transform: translateX(-50%);
      padding: 8px 14px; border-radius: 8px; background: #222; color: #fff;
    }
  `;

  const COMMENT_BOX = `
    <div id="where"></div>
    <textarea rows="3" placeholder="What should change?"></textarea>
    <div id="row">
      <select aria-label="Priority">
        <option value="high">High</option>
        <option value="medium" selected>Medium</option>
        <option value="low">Low</option>
      </select>
      <button id="cancel">Cancel</button>
      <button id="save">Save</button>
    </div>
    <div id="error"></div>
  `;

  document.currentScript.remove();

  // A shadow root keeps the site's styles out of the pencil, and the pencil's out of the site.
  const host = document.createElement("div");
  host.id = "pencil-root";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>${STYLE}</style>
    <button id="pencil" title="Comment on an element" aria-label="Comment on an element">${ICON}</button>
  `;
  root.getElementById("pencil").onclick = pickElement;

  // The site's keyboard shortcuts must not react while the user types a comment.
  for (const type of ["keydown", "keyup", "keypress"]) {
    host.addEventListener(type, (event) => event.stopPropagation());
  }

  // After loading, so that frameworks that take over the page (e.g. React) don't find an element they didn't expect.
  if (document.readyState === "complete") showButton();
  else addEventListener("load", showButton);

  function showButton() {
    setTimeout(() => document.documentElement.append(host));
  }

  // Step 1: the user chooses an element. A red frame follows the mouse.
  function pickElement() {
    const frame = addToPencil("frame");
    const cover = addToPencil("cover"); // takes the click, so the site never reacts to it
    addEventListener("keydown", stopOnEscape, true);

    cover.onmousemove = (event) => {
      const element = elementUnderMouse(event);
      if (!element) return;
      const { left, top, width, height } = element.getBoundingClientRect();
      Object.assign(frame.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    };

    cover.onclick = (event) => {
      const element = elementUnderMouse(event);
      stop();
      if (element) showCommentBox(element, event.clientX, event.clientY);
    };

    function stopOnEscape(event) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      stop();
    }

    function stop() {
      frame.remove();
      cover.remove();
      removeEventListener("keydown", stopOnEscape, true);
    }
  }

  // Step 2: the user writes the comment.
  function showCommentBox(element, mouseX, mouseY) {
    const where = describeElement(element);
    const box = addToPencil("box", COMMENT_BOX);
    const textarea = box.querySelector("textarea");
    const saveButton = box.querySelector("#save");
    box.querySelector("#where").textContent = where;

    // Next to the mouse, but always inside the window.
    const maxLeft = innerWidth - box.offsetWidth - 12;
    const maxTop = innerHeight - box.offsetHeight - 8;
    box.style.left = `${Math.max(8, Math.min(mouseX, maxLeft))}px`;
    box.style.top = `${Math.max(8, Math.min(mouseY + 10, maxTop))}px`;

    box.querySelector("#cancel").onclick = () => box.remove();

    saveButton.onclick = async () => {
      if (!textarea.value.trim()) return textarea.focus();
      saveButton.disabled = true; // so that pressing Enter twice doesn't save it twice
      try {
        const id = await saveComment(textarea.value, box.querySelector("select").value, where);
        box.remove();
        showToast(`Saved as TODO #${id}`);
      } catch (error) {
        box.querySelector("#error").textContent = `Not saved: ${error.message}`;
        saveButton.disabled = false;
      }
    };

    box.onkeydown = (event) => {
      if (event.key === "Escape") box.remove();
      // Enter saves, Shift+Enter starts a new line. While composing (e.g. Japanese), Enter only confirms the word.
      if (event.key === "Enter" && event.target === textarea && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        saveButton.click();
      }
    };

    textarea.focus();
  }

  // Step 3: the proxy saves it, and answers with the ID of the todo.
  async function saveComment(text, priority, where) {
    const response = await fetch("/__pencil/todo", {
      method: "POST",
      headers: { "X-Pencil": "1" },
      body: JSON.stringify({ text, priority, where }),
    });
    const answer = await response.text();
    if (!response.ok) throw new Error(answer);
    return answer;
  }

  function showToast(message) {
    const toast = addToPencil("toast");
    toast.textContent = message;
    setTimeout(() => toast.remove(), 2500);
  }

  // Page, CSS path from the nearest id, and text, so that the element can be found in the code.
  // For example: Page: /pricing · Element: #plans > div > h2 "Choose a plan"
  function describeElement(element) {
    const path = [];
    let current = element;
    while (current && current !== document.body && current !== document.documentElement) {
      if (current.id) {
        path.unshift(`#${current.id}`);
        break;
      }
      path.unshift(current.tagName.toLowerCase());
      current = current.parentElement;
    }

    const fullText = element.ariaLabel || element.innerText || element.value || element.placeholder || element.alt || "";
    const text = fullText.trim().split("\n")[0].slice(0, 50);
    return `Page: ${location.pathname} · Element: ${path.join(" > ") || "whole page"}${text ? ` "${text}"` : ""}`;
  }

  function elementUnderMouse(event) {
    return document.elementsFromPoint(event.clientX, event.clientY).find((element) => element !== host);
  }

  // Adds a part of the pencil (frame, box...), replacing the one already there.
  function addToPencil(id, html = "") {
    root.getElementById(id)?.remove();
    const part = document.createElement("div");
    part.id = id;
    part.innerHTML = html;
    return root.appendChild(part);
  }
})();
