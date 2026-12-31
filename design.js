// Runs inside the inspected document. Keep text, form values and asset URLs out of the profile.
export function designDNA(root) {
  const groups = new Map();
  function add(group, value) {
    if (!value || ["none", "normal", "0px", "rgba(0, 0, 0, 0)"].includes(value))
      return;
    if (!groups.has(group)) groups.set(group, new Map());
    const map = groups.get(group);
    const key = value.slice(0, 180);
    map.set(key, (map.get(key) || 0) + 1);
  }
  const assets = {
    img: 0,
    svg: 0,
    video: 0,
    canvas: 0,
    picture: 0,
    backgroundImages: 0,
  };
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
  let inspected = 0,
    visible = 0,
    node = root;
  for (; node && inspected < 1500; node = walker.nextNode()) {
    inspected++;
    const s = getComputedStyle(node);
    if (
      !node.getClientRects().length ||
      s.visibility === "hidden" ||
      s.display === "none"
    )
      continue;
    visible++;
    if (Object.hasOwn(assets, node.localName)) assets[node.localName]++;
    if (s.backgroundImage.includes("url(")) assets.backgroundImages++;
    if (
      s.backgroundImage.includes("gradient(") &&
      !s.backgroundImage.includes("url(")
    )
      add("gradients", s.backgroundImage);
    if (
      [...node.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())
    ) {
      add(
        "typography",
        [
          node.localName,
          s.fontFamily,
          s.fontWeight,
          s.fontSize,
          s.lineHeight,
          s.letterSpacing,
        ].join(" | "),
      );
      add("ink", s.color);
    }
    add("surfaces", s.backgroundColor);
    add("radius", s.borderRadius);
    add("shadows", s.boxShadow);
    add("layouts", s.display);
    add("columns", s.gridTemplateColumns);
    for (const side of ["Top", "Bottom", "Left", "Right"]) {
      add("padding", s["padding" + side]);
      add("margin", s["margin" + side]);
    }
    add("gap", s.gap);
  }
  const tokens = Object.entries(Object.fromEntries(groups)).map(
    ([group, map]) => [
      group,
      [...map]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 16)
        .map(([value, count]) => ({ value, count })),
    ],
  );
  const cssVariables = {};
  const style = getComputedStyle(root);
  for (const key of style) {
    if (!key.startsWith("--")) continue;
    const value = style.getPropertyValue(key).trim();
    if (
      /^(?:#[a-f\d]{3,8}|(?:rgb|hsl|oklch)a?\([\d.,% /-]+\)|-?[\d.]+(?:px|r?em|%|s|ms))$/i.test(
        value,
      )
    )
      cssVariables[key.slice(0, 80)] = value;
    if (Object.keys(cssVariables).length >= 48) break;
  }
  return {
    inspected,
    visible,
    truncated: !!node,
    assets,
    cssVariables,
    typographyKey:
      "tag | CSS family stack | weight | size | line height | tracking",
    ...Object.fromEntries(tokens),
  };
}
