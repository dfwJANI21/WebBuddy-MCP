globalThis.inspectBuddy = async function (
  el,
  { durationMs = 822, scrollBy = 0, stylesOnly = false } = {},
) {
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
  if (stylesOnly) return describe(el).styles;
  const nodes = [el];
  for (const child of el.querySelectorAll("*")) {
    if (nodes.length === 150) break;
    nodes.push(child);
  }
  const data = {
    ...describe(el),
    viewport: [innerWidth, innerHeight],
    origin: location.origin,
    reducedMotion: globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")
      .matches,
  };
  data.css =
    ".selection {\n" +
    Object.entries(data.styles)
      .map(([k, v]) => "  " + k + ": " + v + ";")
      .join("\n") +
    "\n}";
  data.children = nodes.slice(1, 17).map(describe);
  data.layers = nodes.map((n) => id(n).slice(0, 100));
  data.motion = [];
  const seen = new Set();
  function recordAnimations() {
    const fresh = el
      .getAnimations({ subtree: true })
      .filter((a) => !seen.has(a))
      .slice(0, 24 - data.motion.length)
      .map((a) => {
        seen.add(a);
        return a;
      })
      .map((a) => ({
        target: nodes.indexOf(a.effect?.target),
        name: a.animationName || a.transitionProperty || "Web Animation",
        state: a.playState,
        timing: {
          ...a.effect?.getTiming(),
          iterations:
            a.effect?.getTiming().iterations === Infinity
              ? "infinite"
              : a.effect?.getTiming().iterations,
        },
        frames: a.effect
          ?.getKeyframes()
          .slice(0, 6)
          .map((f) => JSON.stringify(f).slice(0, 500)),
      }));

    data.motion.push(...fresh);
  }
  // A page may bundle GSAP privately. Only describe publicly accessible objects.
  function readGsap() {
    const g = globalThis.gsap;
    if (!g?.globalTimeline?.getChildren) return { status: "not exposed" };
    const tweens = [],
      triggers = [];
    for (const tween of g.globalTimeline
      .getChildren(true, true, false)
      .slice(0, 2000)) {
      const targets = tween
        .targets()
        .map((n) => nodes.indexOf(n))
        .filter((i) => i >= 0)
        .slice(0, 30);
      if (!targets.length) continue;
      tweens.push({
        targets,
        startInParentSec: tween.startTime(),
        durationSec: tween.duration(),
        delaySec: tween.delay(),
        repeat: tween.repeat(),
        yoyo: tween.yoyo(),
        progress: tween.progress(),
        ease:
          typeof tween.vars.ease === "string"
            ? tween.vars.ease.slice(0, 80)
            : "custom or default",
        properties: Object.keys(tween.vars)
          .filter(
            (k) =>
              ![
                "parent",
                "duration",
                "ease",
                "delay",
                "overwrite",
                "repeat",
                "yoyo",
                "lazy",
              ].includes(k),
          )
          .slice(0, 20)
          .map((k) => k.slice(0, 64)),
      });
      if (tweens.length === 30) break;
    }
    const plugin =
      globalThis.ScrollTrigger || g.core?.globals?.()?.ScrollTrigger;
    for (const t of plugin?.getAll?.() || []) {
      if (
        !nodes.includes(t.trigger) &&
        !nodes.includes(t.pin) &&
        !t.animation?.targets?.().some((n) => nodes.includes(n))
      )
        continue;
      triggers.push({
        target: nodes.indexOf(t.trigger),
        start: t.start,
        end: t.end,
        progress: t.progress,
        pinned: !!t.pin,
        scrub: t.vars?.scrub ?? false,
      });
      if (triggers.length === 24) break;
    }
    return { status: "exposed", version: g.version, tweens, triggers };
  }
  function gsapSnapshot() {
    try {
      return readGsap();
    } catch {
      return { status: "unavailable" };
    }
  }
  data.gsapStart = gsapSnapshot();
  const properties =
    "transform opacity translate rotate scale filter clip-path background-position color background-color x documentY width height".split(
      " ",
    );
  const summary = new Map();
  data.changes = [];
  data.samples = [];
  const steps = Math.max(2, Math.min(60, Math.ceil(durationMs / 137)));
  const initialY = globalThis.scrollY || 0;

  const start = performance.now(),
    last = [];
  for (let i = 0; i <= steps; i++) {
    if (i) {
      if (scrollBy)
        globalThis.scrollTo({
          top: initialY + (scrollBy * i) / steps,
          behavior: "instant",
        });
      await new Promise((resolve) => setTimeout(resolve, durationMs / steps));
    }
    recordAnimations();
    data.samples.push({
      ms: Math.round(performance.now() - start),
      scrollY: globalThis.scrollY || 0,
    });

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
        s.color,
        s.backgroundColor,
        r.x,
        r.y + (globalThis.scrollY || 0),
        r.width,
        r.height,
      ];
      if (i)
        current.forEach((v, j) => {
          if (v === last[index][j]) return;
          const item = summary.get(index) ?? {
            index,
            firstMs: data.samples[i].ms,
            properties: new Set(),
          };
          item.lastMs = data.samples[i].ms;
          item.properties.add(properties[j]);
          summary.set(index, item);
          if (data.changes.length < 100)
            data.changes.push({
              index,
              ms: Math.round(performance.now() - start),
              property: properties[j],
              from: String(last[index][j]).slice(0, 120),
              to: String(v).slice(0, 120),
            });
        });
      last[index] = current;
    });
  }

  data.movingLayers = Array.from(summary.values(), (item) => ({
    ...item,
    properties: [...item.properties],
  }));
  data.gsap = gsapSnapshot();
  data.changeLimitReached = data.changes.length === 100;
  return data;
};
