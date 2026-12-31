# WebBuddy data handling

## Browser picker

Clicking saves computed CSS, the origin, classes, IDs, layout, reduced motion preference and nested motion. Shift-click also saves a JPEG of the visible rectangle, including overlapping content. The browser temporarily captures the visible tab to crop locally. Avoid sensitive pages.

The live outline and CSS update locally. Only the original selection is sent to the native host. The latest pick replaces `selection.json`. Delete it to clear the saved data. MCP clients and AI providers can receive the saved details and images.

## Automated inspection

`inspect_page` visits a requested HTTPS URL or the exact WebBuddy demo address `http://127.0.0.1:47831/` in a fresh Chrome session. Use trusted pages only. Your signed-in profile is not shared. A width comparison visits the page twice. Hover and scroll can trigger site scripts and network requests.

The client receives visible crops, sampled styles and animation details, including timing and property names from exposed GSAP objects when available. These inspections do not replace the manual selection.

## Additional reports

The design profile includes measured style frequencies, selected style variable values and asset counts. It excludes page copy and raw asset URLs. The motion trace captures the entire viewport, including content outside the selector. Visual comparison visits both URLs and sends visible crops and a difference image. Use pages you are comfortable sharing with your assistant. WebBuddy does not keep a history of these reports.

## Client installations

The CLI registers one client per installation. Cursor uses the user's global MCP settings. Codex and Claude Code use their registration commands. A managed update or uninstall keeps a local backup of the previous files. Uninstall backups can include selection.json and screenshots. Keep these backups private and clear unwanted selections separately. The Windows browser bridge points to the installation where you last ran setup.js.

The Claude Code plugin runs a separate server from its plugin cache and installs locked dependencies using npm on first launch. Its URL inspections use the same fresh-browser workflow. Use the managed installation for manual picks.
