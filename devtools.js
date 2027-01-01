// Keep the report small. Exclude generated content, custom data and asset URLs.
function declarations(style) {
  const props = style?.cssProperties ?? [];
  const authored = props.some((p) => p.range);
  return props
    .filter(
      (p) =>
        (!authored || p.range) &&
        !p.disabled &&
        !p.implicit &&
        p.parsedOk !== false &&
        /^(?:font|line-height|letter-spacing|color|background-color|border|padding|margin|gap|display|flex|grid|align|justify|width|height|position|opacity|transform|translate|scale|rotate|transition|animation|filter|clip-path|offset|top|left|right|bottom)(?:-|$)/.test(
          p.name,
        ) &&
        !/url\s*\(/i.test(p.value),
    )
    .slice(0, 24)
    .map((p) => [p.name, p.value.slice(0, 160)]);
}

export async function devtoolsSnapshot(page, selector) {
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("DOM.enable");
    await session.send("CSS.enable");
    const { root } = await session.send("DOM.getDocument", { depth: 0 });
    const { nodeId } = await session.send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector,
    });
    if (!nodeId) return { available: false };
    const {
      inlineStyle,
      matchedCSSRules = [],
      cssKeyframesRules = [],
    } = await session.send("CSS.getMatchedStylesForNode", { nodeId });
    const rules = matchedCSSRules
      .filter(({ rule }) => rule.origin === "regular")
      .slice(-14)
      .map(({ rule }) => ({
        selector: rule.selectorList.text.slice(0, 180),
        declarations: declarations(rule.style),
      }))
      .filter((r) => r.declarations.length);
    const keyframes = cssKeyframesRules.slice(0, 8).map((rule) => ({
      name: rule.animationName.text.slice(0, 120),
      frames: rule.keyframes.slice(0, 12).map((frame) => ({
        offset: frame.keyText.text.slice(0, 50),
        declarations: declarations(frame.style),
      })),
    }));
    const { fonts } = await session
      .send("CSS.getPlatformFontsForNode", { nodeId })
      .catch(() => ({ fonts: [] }));
    return {
      available: true,
      rules,
      inline: declarations(inlineStyle),
      keyframes,
      fonts: fonts.slice(0, 8),
    };
  } finally {
    await session.detach().catch(() => {});
  }
}
