(() => {
  if (globalThis.cancelBuddy) globalThis.cancelBuddy();
  const host = document.createElement("div");
  host.style.cssText =
    "all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML =
    "<style>div{position:absolute;outline:2px solid #8655ff;background:#8055ff16}aside{position:absolute;bottom:28px;left:50%;transform:translateX(-50%);background:#201932;color:white;padding:13px 22px;border-radius:22px;font:600 14px system-ui;box-shadow:0 5px 30px #0003}b{color:#c5ff83}</style><div></div><aside><b>WebBuddy</b>　Click for CSS · Shift-click to share visible crop · Esc to cancel</aside>";
  document.documentElement.append(host);
  const box = root.querySelector("div"),
    label = root.querySelector("aside");
  const control = new AbortController();
  on("pagehide", stop);
  function stop() {
    control.abort();
    host.remove();
    delete globalThis.cancelBuddy;
  }
  globalThis.cancelBuddy = stop;
  function on(type, fn) {
    window.addEventListener(type, fn, {
      capture: true,
      signal: control.signal,
    });
  }
  on("keydown", (e) => {
    if (e.key === "Escape") stop();
  });
  on("pointermove", (e) => {
    const el = e.composedPath()[0],
      r = el.getBoundingClientRect();
    Object.assign(box.style, {
      left: r.left + "px",
      top: r.top + "px",
      width: r.width + "px",
      height: r.height + "px",
    });
    label.textContent =
      "WebBuddy  /  " +
      el.localName +
      "  ·  " +
      Math.round(r.width) +
      " × " +
      Math.round(r.height) +
      "  ·  " +
      getComputedStyle(el).fontSize +
      "  ·  Shift-click shares screenshot · Esc";
  });
  on("click", async (e) => {
    if (!e.isTrusted) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    control.abort();
    box.remove();
    const el = e.composedPath()[0];
    host.remove();
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
    const data = await globalThis.inspectBuddy(el);
    const r = el.getBoundingClientRect();
    if (e.shiftKey) data.crop = [r.x, r.y, r.right, r.bottom];
    const result = await chrome.runtime.sendMessage(data).catch(() => null);
    if (globalThis.cancelBuddy !== stop) return;
    document.documentElement.append(host);
    label.style.cssText =
      "pointer-events:auto;max-height:60vh;overflow:auto;width:min(600px,85vw);bottom:12px";
    label.textContent =
      (result?.ok ? "Saved" : "Save failed") +
      " · " +
      data.motion.length +
      " animations · " +
      data.changes.length +
      " changes · Esc to close";
    if (result?.preview) {
      const img = document.createElement("img");
      img.src = result.preview;
      img.style.cssText =
        "display:block;max-width:100%;max-height:26vh;margin:10px auto";
      label.append(img);
    } else if (e.shiftKey) label.append(" · Screenshot unavailable");
    const pre = document.createElement("pre");
    pre.style.whiteSpace = "pre-wrap";
    pre.textContent = data.css;
    label.append(pre);
    window.addEventListener("keydown", function close(e) {
      if (e.key === "Escape" || !host.isConnected) {
        window.removeEventListener("keydown", close);
        if (host.isConnected) stop();
      }
    });
  });
})();
