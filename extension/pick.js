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
  const live = new AbortController();
  let timer;
  function stop() {
    live.abort();
    clearInterval(timer);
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
    root.prepend(box);
    box.style.background = "transparent";
    box.style.boxShadow = "0 0 0 9999px #15112b66";
    label.style.cssText =
      "pointer-events:auto;max-height:60vh;overflow:auto;width:min(600px,85vw);bottom:12px";
    label.replaceChildren();
    const status = document.createElement("strong");
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent =
      (result?.ok ? "Saved" : "Save failed") +
      " · CSS & motion · " +
      data.motion.length +
      " animations · " +
      data.changes.length +
      " changes";
    summary.style.cssText = "cursor:pointer;margin-top:8px;color:#c5ff83";
    details.append(summary);
    label.append(status, details);
    const pre = document.createElement("pre");
    pre.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere";
    const update = async () => {
      if (!el.isConnected || !host.isConnected) {
        stop();
        return;
      }
      const rect = el.getBoundingClientRect();
      Object.assign(box.style, {
        left: rect.x + "px",
        top: rect.y + "px",
        width: rect.width + "px",
        height: rect.height + "px",
      });
      const style = getComputedStyle(el);
      status.textContent =
        "Live · " +
        el.localName +
        " · " +
        Math.round(rect.width) +
        " × " +
        Math.round(rect.height) +
        " · " +
        style.fontSize +
        " · opacity " +
        Number(style.opacity).toFixed(2) +
        " · Esc";
      if (details.open) {
        const styles = await globalThis.inspectBuddy(el, { stylesOnly: true });
        const css =
          ".selection {\n" +
          Object.entries(styles)
            .map(([k, v]) => "  " + k + ": " + v + ";")
            .join("\n") +
          "\n}";
        if (pre.textContent !== css) pre.textContent = css;
      }
      label.style.top = rect.top > innerHeight / 2 ? "12px" : "auto";
      label.style.bottom = rect.top > innerHeight / 2 ? "auto" : "12px";
    };
    timer = setInterval(update, 100);
    update();
    if (result?.preview) {
      const img = document.createElement("img");
      img.src = result.preview;
      img.style.cssText =
        "display:block;max-width:100%;max-height:26vh;margin:10px auto";
      details.append(img);
    } else if (e.shiftKey) label.append(" · Screenshot unavailable");
    const heading = document.createElement("p");
    heading.textContent = "Live CSS · saved motion sample below";
    const log = document.createElement("pre");
    log.style.cssText = pre.style.cssText;
    log.textContent =
      data.motion
        .map((m) => m.name + " · " + m.timing?.duration + "ms")
        .concat(
          data.changes
            .slice(0, 12)
            .map(
              (c) =>
                c.ms +
                "ms · " +
                data.layers[c.index] +
                " · " +
                c.property +
                " → " +
                c.to,
            ),
        )
        .join("\n") || "No changes sampled";
    details.append(heading, pre, log);
    window.addEventListener(
      "keydown",
      (e) => {
        if (e.key === "Escape") stop();
      },
      { signal: live.signal },
    );
    window.addEventListener("pagehide", stop, { signal: live.signal });
  });
})();
