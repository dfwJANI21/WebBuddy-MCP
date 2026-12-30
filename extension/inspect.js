globalThis.inspectBuddy = async function (el) {
  const nodes = [el, ...Array.from(el.querySelectorAll("*")).slice(0, 149)];
  const fields =
    "display position width height margin padding gap flex-direction align-items justify-content grid-template-columns overflow font-family font-size font-weight font-style line-height letter-spacing text-align text-transform color background-color border border-radius box-shadow transform transform-origin opacity filter clip-path mix-blend-mode transition animation object-fit z-index".split(
      " ",
    );
  const id = (n) =>
    n.localName +
    (n.id ? "#" + CSS.escape(n.id) : "") +
    Array.from(n.classList)
      .slice(0, 4)
      .map((c) => "." + CSS.escape(c))
      .join("");
  const describe = (n) => {
    const s = getComputedStyle(n),
      r = n.getBoundingClientRect();
    const styles = Object.fromEntries(
      fields.map((k) => [k, s.getPropertyValue(k).slice(0, 160)]),
    );
    return {
      tag: n.localName,
      selector: id(n).slice(0, 200),
      bounds: [r.x, r.y],
      width: r.width,
      height: r.height,
      styles,
    };
  };
  const data = {
    ...describe(el),
    viewport: [innerWidth, innerHeight],
    origin: location.origin,
  };
  data.css =
    ".selection {\n" +
    Object.entries(data.styles)
      .map(([k, v]) => "  " + k + ": " + v + ";")
      .join("\n") +
    "\n}";
  data.children = nodes.slice(1, 17).map(describe);
  data.layers = nodes.map((n) => id(n).slice(0, 100));
  data.motion = el
    .getAnimations({ subtree: true })
    .slice(0, 24)
    .map((a) => ({
      target: nodes.indexOf(a.effect?.target),
      name: a.animationName || a.transitionProperty || "Web Animation",
      state: a.playState,
      timing: a.effect?.getTiming(),
      frames: a.effect
        ?.getKeyframes()
        .slice(0, 6)
        .map((f) => JSON.stringify(f).slice(0, 500)),
    }));
  data.changes = [];
  const start = performance.now(),
    last = [];
  for (let i = 0; i < 7; i++) {
    if (i) await new Promise((resolve) => setTimeout(resolve, 137));
    nodes.forEach((n, index) => {
      const s = getComputedStyle(n),
        r = n.getBoundingClientRect();
      const current = [
        s.transform,
        s.opacity,
        s.translate,
        s.rotate,
        s.scale,
        s.filter,
        s.clipPath,
        s.backgroundPosition,
        r.x,
        r.y,
        r.width,
        r.height,
      ];
      if (i && data.changes.length < 100)
        current.forEach((v, j) => {
          if (v !== last[index][j])
            data.changes.push({
              index,
              ms: Math.round(performance.now() - start),
              property:
                "transform opacity translate rotate scale filter clip-path background-position x y width height".split(
                  " ",
                )[j],
              from: String(last[index][j]).slice(0, 120),
              to: String(v).slice(0, 120),
            });
        });
      last[index] = current;
    });
  }
  return data;
};
