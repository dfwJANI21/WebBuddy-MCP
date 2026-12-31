# WebBuddy data handling

## Browser picker

Clicking saves computed CSS, the origin, classes, IDs, layout, reduced motion preference and nested motion. Shift-click also saves a JPEG of the visible rectangle, including overlapping content. The browser temporarily captures the visible tab to crop locally. Avoid sensitive pages.

The live outline and CSS update locally. Only the original selection is sent to the native host. The latest pick replaces `selection.json`. Delete it to clear the saved data. MCP clients and AI providers can receive the saved details and images.

## Automated inspection

`inspect_page` visits a requested HTTPS URL or the exact WebBuddy demo address `http://127.0.0.1:47831/` in a fresh Chrome session. Use trusted pages only. Your signed-in profile is not shared. A width comparison visits the page twice. Hover and scroll can trigger site scripts and network requests.

The client receives visible crops, sampled styles and animation details, including timing and property names from exposed GSAP objects when available. These inspections do not replace the manual selection.
