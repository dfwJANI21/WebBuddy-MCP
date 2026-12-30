(() => {
  if (globalThis.cancelBuddy) globalThis.cancelBuddy();
  const host = document.createElement("div");
  host.style.cssText =
    "all:initial!important;position:fixed!important;inset:0!important;pointer-events:none!important;z-index:2147483647!important";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML =
    "<style>div{position:absolute;outline:2px solid #8655ff;background:#8055ff16}aside{position:absolute;bottom:28px;left:50%;transform:translateX(-50%);background:#201932;color:white;padding:13px 22px;border-radius:22px;font:600 14px system-ui;box-shadow:0 5px 30px #0003}b{color:#c5ff83}</style><div></div><aside><b>WebBuddy</b>　Pick an element · Esc to cancel</aside>";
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
      "  ·  Esc";
  });
  on("click", async (e) => {
    if (!e.isTrusted) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    control.abort();
    box.remove();
    const el = e.composedPath()[0],
      r = el.getBoundingClientRect(),
      s = getComputedStyle(el);
    const fields =
      "fontFamily fontStyle fontStretch fontVariationSettings fontSize fontWeight lineHeight letterSpacing textTransform color backgroundColor display gridTemplateColumns gridTemplateRows alignItems justifyContent flexDirection position margin padding gap borderRadius borderWidth borderStyle borderColor boxShadow transform transformOrigin perspective objectFit objectPosition transition mixBlendMode".split(
        " ",
      );
    const data = {
      tag: el.localName,
      viewport: [innerWidth, innerHeight],
      bounds: [r.x, r.y],
      width: r.width,
      height: r.height,
      styles: Object.fromEntries(
        fields.map((k) => [k, String(s[k] ?? "").slice(0, 180)]),
      ),
      parent: el.parentElement
        ? {
            display: getComputedStyle(el.parentElement).display,
            overflow: getComputedStyle(el.parentElement).overflow,
          }
        : null,
      motion: el
        .getAnimations()
        .slice(0, 6)
        .map((a) => ({
          name: a.animationName?.slice(0, 120),
          state: a.playState,
          delayMs: a.effect?.getTiming().delay,
          direction: a.effect?.getTiming().direction,
          durationMs: a.effect?.getComputedTiming().duration,
          easing: a.effect?.getTiming().easing,
          frames: a.effect
            ?.getKeyframes?.()
            .slice(0, 5)
            .map((f) => ({
              easing: f.easing?.slice(0, 120),
              opacity: f.opacity,
              transform: f.transform?.slice(0, 120),
              offset: f.computedOffset,
            })),
        })),
    };
    label.textContent = "Saving selection…";
    const result = await chrome.runtime.sendMessage(data).catch(() => null);
    label.textContent = result?.ok
      ? "Saved · Ask your AI “What is my WebBuddy selection called?”"
      : "Connection failed · Run node setup.js and reload the extension";
    setTimeout(() => {
      if (globalThis.cancelBuddy === stop) stop();
    }, 4500);
  });
})();
