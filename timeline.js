// Each glyph represents one sampled instant, not an evenly timed video frame.
export function timelineTracks(points) {
  const series = new Map();
  function track(name, i, value) {
    if (!Number.isFinite(value)) return;
    if (!series.has(name)) series.set(name, Array(points.length).fill(null));
    series.get(name)[i] = value;
  }
  points.forEach((p, i) => {
    for (const key of ["scrollY", "x", "y", "opacity"])
      track(key, i, Number(p[key]));
    for (const a of p.animations) track(a.name + " #" + a.id, i, a.progress);
  });
  return Array.from(series, ([name, values]) => {
    const numbers = values.filter((v) => v !== null);
    const min = Math.min(...numbers),
      max = Math.max(...numbers);
    const plot = values
      .map((v) =>
        v === null
          ? "·"
          : "▁▂▃▄▅▆▇█"[Math.round((7 * (v - min)) / (max - min || 1))],
      )
      .join("");
    return { name, min, max, plot };
  })
    .filter((s) => s.min !== s.max || s.plot.includes("·"))
    .slice(0, 32);
}
