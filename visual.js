import { PNG } from "pngjs";
export function comparePixels(reference, candidate, tolerance = 16) {
  const [a, b] = [reference, candidate].map((p) => PNG.sync.read(p));
  const width = Math.max(a.width, b.width),
    height = Math.max(a.height, b.height);
  const diff = new PNG({ width, height });
  let changed = 0,
    total = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const inA = x < a.width && y < a.height,
        inB = x < b.width && y < b.height;
      if (!inA && !inB) continue;
      total++;
      const i = 4 * (y * a.width + x),
        j = 4 * (y * b.width + x),
        k = 4 * (y * width + x);
      const different =
        !inA ||
        !inB ||
        [0, 1, 2].some(
          (c) => Math.abs(a.data[i + c] - b.data[j + c]) > tolerance,
        );
      if (different) changed++;
      const gray = inB
        ? Math.round((b.data[j] + b.data[j + 1] + b.data[j + 2]) / 5)
        : 0;
      diff.data.set(
        different ? [255, 52, 91, 255] : [gray, gray, gray, 255],
        k,
      );
    }
  return {
    changed,
    total,
    percent: +((changed * 100) / total).toFixed(3),
    tolerance,
    overlay: PNG.sync.write(diff),
  };
}
