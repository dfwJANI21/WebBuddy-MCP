# WebBuddy

A buddy for every web developer. Select a rendered element and ask Codex or Claude Code to name the design technique and explain the evidence. Windows preview for Chrome and Edge.


## Setup

Use Node.js 22+ and Git. From this folder run **npm ci** and **node setup.js**. The second command registers a native messaging host under your Windows account. Keep this folder in place or rerun setup and update client paths after moving it.


Open chrome://extensions or edge://extensions, enable Developer mode, choose Load unpacked and select the extension folder. Pin WebBuddy. Reload the extension here after changes.


## Connect your assistant

In PowerShell run the line for your client from the project folder. Restart the client afterwards.

    codex mcp add webbuddy -- node (Resolve-Path server.js).Path
    claude mcp add --scope user webbuddy -- node (Resolve-Path server.js).Path


## Try the demo

Run **node demo.js** and open http://127.0.0.1:47831. Use Alt+Shift+B or the extension icon, then click Autumn. Escape cancels. Ask “Use WebBuddy to explain the typography and motion of my selection. Which details are measured and which are inferred?”


## Inspect a component

Click for computed CSS and a motion summary. Shift-click to include a screenshot of the visible area. Press Escape to dismiss the result.

With Google Chrome installed, ask your MCP client to use **inspect_page** with a public HTTPS URL and an optional CSS selector. It opens a fresh Chrome session and returns two screenshots of the visible portion of the first match, plus measurements. Set width (320 to 2400 pixels) and waitMs (0 to 10000 milliseconds) to adjust the viewport and initial delay.

## Limits

Inspects the top document on normal web pages. Browser settings, closed shadow roots and embedded frame contents are unavailable. WebBuddy reports up to 24 animations with six keyframes each. It samples up to 150 elements over roughly 0.8 seconds and returns detailed styles for the first 17. Canvas rendering, delayed motion and interaction effects may be missed. CSS reflects computed values. Hover or click handlers on the page can still run.


See [privacy and retention](PRIVACY.md). If you see Connection failed, run node setup.js from this directory, reload the unpacked extension and retry. N/A usually means the browser blocked injection.


## Remove

Remove the extension in your browser. Run codex mcp remove webbuddy and claude mcp remove webbuddy -s user for configured clients. In Registry Editor remove only the local.webbuddy.inspect subkey under HKCU\Software\Google\Chrome\NativeMessagingHosts and HKCU\Software\Microsoft\Edge\NativeMessagingHosts if its value points to this folder. Delete selection.json.
