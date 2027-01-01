# WebBuddy MCP

Ask Codex, Cursor or Claude Code what changed between two designs, how a heading moves, or which styles repeat across a page. WebBuddy measures the page in Chrome and returns evidence your assistant can use.

| Before · Serif | After · Sans |
| --- | --- |
| ![Autumn Winter in the demo's serif setting](docs/images/serif.png) | ![The same demo with condensed SVG lettering and a tagline](docs/images/sans.png) |

Switching the demo from Serif to Sans changed **34.506% of pixels** in these 1200 × 820 captures. The same page, viewport and reduced motion preference were used for both. [See the changed pixels in pink](docs/images/difference.png) or run `node docs/capture.js` from the repository to repeat the comparison. Fonts and rendering can vary by machine.

## What can I ask?

| Task | MCP tool | Example |
| --- | --- | --- |
| Understand a layout | `design_dna` | Which type sizes, colors and spacing values repeat in this section? |
| Inspect one component | `inspect_page` | What changes when I hover over the main button? |
| Track movement | `motion_trace` | Show five frames as the header scrolls through 600px. |
| Compare two implementations | `compare_pages` | Compare the hero on these two URLs and highlight the changes. |
| Explain a browser selection | `get_selection` | What technique did the designer use for the element I picked? |

## One-command install on Windows

Install [Node.js 22+](https://nodejs.org/en/download), Google Chrome and Cursor or your preferred coding CLI. Run **one** command in PowerShell. The installer runs code from this repository's main branch.

**Codex**

```powershell
npm.cmd exec --yes --package=https://codeload.github.com/dfwJANI21/WebBuddy-MCP/tar.gz/refs/heads/main -- webbuddy install codex
```

**Claude Code**

```powershell
npm.cmd exec --yes --package=https://codeload.github.com/dfwJANI21/WebBuddy-MCP/tar.gz/refs/heads/main -- webbuddy install claude
```

Restart your client and open a new chat. Try the [connection test](#3-test-url-inspection). The installer registers the server and installs the WebBuddy skill under the selected client's configuration directory. It leaves existing registrations and skills alone.

**Cursor**

```powershell
npm.cmd exec --yes --package=https://codeload.github.com/dfwJANI21/WebBuddy-MCP/tar.gz/refs/heads/main -- webbuddy install cursor
```

Restart Cursor and enable WebBuddy in its MCP settings. This updates the global `~/.cursor/mcp.json` and adds `~/.cursor/skills/webbuddy`. No Cursor terminal command is required.

### Claude Code plugin

Choose the plugin or the Claude CLI registration above. Installing both gives Claude two copies of the same tools.

Run the following commands separately in Claude Code.

```text
/plugin marketplace add dfwJANI21/WebBuddy-MCP
/plugin install webbuddy@webbuddy-tools
```

Restart Claude Code and open `/mcp`. The plugin provides all five tools and the WebBuddy skill. The first launch uses npm to install dependencies from the included lockfile in the plugin cache. Manage updates and removal through `/plugin`. For the Windows browser picker, use a managed CLI installation instead.

### CLI maintenance

For the GitHub installer, replace the last two words of the command for your client with the action and client below. For example, change `install cursor` to `doctor cursor`.

| Action | What it does |
| --- | --- |
| `install` | Registers the server and installs its skill if neither already exists. |
| `doctor` | Checks Node, registration and managed files. Verify real browsing with the test below. |
| `update` | Replaces a managed installation with the version you invoke and backs up the previous one. |
| `uninstall` | Disconnects a managed server and moves its files and skill into a local backup. |

For a shorter local command, install the CLI from GitHub once and run it from PowerShell.

```powershell
npm.cmd install --global https://codeload.github.com/dfwJANI21/WebBuddy-MCP/tar.gz/refs/heads/main
webbuddy.cmd --version
webbuddy.cmd doctor cursor
```

Use `webbuddy.cmd install cursor`, `webbuddy.cmd update cursor` or `webbuddy.cmd uninstall cursor`. Substitute `claude` or `codex` as needed. Refresh the global CLI first to update to a newer release. The global CLI is separate from the server registration.

Previous manual registrations and installations without a management marker are left alone. Keep backup folders private. They can contain a previously selected screenshot. The optional extension and Windows native host are separate. See [removal instructions](#update-or-remove).

## Manual setup

Use these steps instead if you want to develop WebBuddy or manage the checkout yourself.

## 1. Install on Windows

Install [Node.js 22+](https://nodejs.org/en/download), [Git for Windows](https://git-scm.com/download/win) and either the Codex CLI or Claude Code. Open **PowerShell** in the folder where you want to keep WebBuddy.

```powershell
git clone https://github.com/dfwJANI21/WebBuddy-MCP.git
cd WebBuddy-MCP
npm.cmd ci
```

Keep this folder in place. Your assistant will start the MCP server from here automatically.

## 2. Connect your assistant

Run **one block** below in the same PowerShell window, inside `WebBuddy-MCP`. The first command registers the server. The second shows the saved configuration.

### Codex

```powershell
codex mcp add webbuddy -- node (Resolve-Path .\server.js).Path
codex mcp get webbuddy
```

### Claude Code

```powershell
claude mcp add --transport stdio --scope user webbuddy -- node (Resolve-Path .\server.js).Path
claude mcp get webbuddy
```

Check that the output points to your copy of `server.js`. **Restart your assistant and open a new chat** to load all five tools. You can close PowerShell.

## 3. Test URL inspection

With Google Chrome installed, paste this into your assistant's chat.

> Use WebBuddy's inspect_page tool on https://www.deadwater.fr/ with the CSS selector `section-hero h2`. Report the font family, size, weight and line height.

A successful call returns measurements and two screenshots. Your assistant may summarize the images. WebBuddy opens a fresh Chrome session without your current tabs or sign-ins. No extension is needed for this test.

Try comparing the same heading at 390 and 1440 pixels. The optional `width` accepts 320–2400 pixels and `waitMs` accepts 0–10000 milliseconds.

## Compare layouts and inspect motion

Run `node demo.js` from the project folder and keep the terminal open. Try these prompts in a new chat after restarting the MCP client.

> Use WebBuddy inspect_page on http://127.0.0.1:47831/ with selector main p, width 1440 and compareWidth 390. Show the changes in font size, line height and spacing.

> Inspect the same demo with selector #replay and action hover. What background change did you measure?

> Inspect the demo heading h1 with reducedMotion set to true. Repeat with it set to false. Which animations remain?

On a longer page, try `action: "scroll"` with a visible hero or sticky header. WebBuddy moves the window in steps. Check the measured scroll positions to see how far it actually moved.

| inspect_page input | Behavior |
| --- | --- |
| action | observe (default), hover or scroll |
| scrollBy | Signed vertical distance in pixels, −4000 to 4000, default 600 |
| durationMs | Sample window from 200 to 8000 ms, default 822 |
| compareWidth | Run a second fresh page at 320–2400 pixels and report changed baseline styles |
| reducedMotion | Set true to request reduced motion before the page loads |

The first crop precedes the action. A second crop follows if the target is still visible. Comparison crops follow the first pair. The viewport height stays at 900 pixels. Changes can include unrelated animations.

For pages exposing GSAP globally, compare `gsapStart` and `gsap` for tween timing, targets and ScrollTrigger progress. Private bundles and completed timelines may be invisible. The extension runs in an isolated context, so use automated inspection for GSAP metadata.

## Optional browser picker

Use this for a local development site or an element in your current browser tab.

1. From the **WebBuddy-MCP** folder in PowerShell, run `node .\setup.js`. This creates `host.cmd` and `host.json` and registers the browser bridge for your Windows account.
2. Enter `chrome://extensions` or `edge://extensions` in the address bar.
3. Enable **Developer mode**, click **Load unpacked** and select the **extension** subfolder printed by setup. Pin WebBuddy to your toolbar.
4. Open a webpage. To try the included demo, run `node .\demo.js` and open [the local demo](http://127.0.0.1:47831/). Keep that terminal open during the demo. Press Ctrl+C when finished.
5. Click the WebBuddy icon or press **Alt+Shift+B**. Hover over an element and click to save its styles and motion. **Shift-click** also saves a visible screenshot crop. Press **Esc** to dismiss the picker.
6. The live outline follows the selection. Expand **CSS & motion** for live styles and the saved motion sample. When you see **Saved**, ask your assistant the following question.

> Use WebBuddy's get_selection tool. Explain the typography and motion of my last pick, then show the CSS. Which details were measured and which were inferred?

Each pick replaces `selection.json` in the project folder. Screenshots can include overlapping content. Avoid sensitive pages and read [how data is stored and shared](PRIVACY.md).

## Troubleshooting

| Problem | What to do |
| --- | --- |
| Command not recognized | Check `node -v`, `npm.cmd -v`, `git --version` and either `codex --version` or `claude --version`. Install the missing tool and reopen PowerShell. |
| Cannot find server.js | Run `Test-Path .\server.js` in the cloned folder. It should return `True` before you register the server. |
| Only get_selection appears | Update WebBuddy below, restart the assistant and open a new chat. |
| Chrome executable missing | Install Google Chrome for URL inspection. Edge supports the manual picker. |
| Selector times out | Omit the selector to inspect the whole page first. Pick a visible element in the main document. |
| URL rejected | Use HTTPS without embedded credentials. The exact demo URL above also works. For other HTTP localhost pages, use the picker. |
| No selection or connection failed | Run `node .\setup.js` again, reload the extension, refresh the page and pick again. |
| Toolbar shows N/A | Try a regular webpage. Browser settings and other restricted pages block the picker. |

## Update or remove

For a manual install, run these commands from the cloned folder, reload the extension if installed and restart your assistant.

```powershell
git pull --ff-only
npm.cmd ci
```

To disconnect, use the command for your client.

- Codex — `codex mcp remove webbuddy`
- Claude Code — `claude mcp remove --scope user webbuddy`

For managed installs, follow [CLI maintenance](#cli-maintenance). Older installations may require manual disconnection and moving the original managed folders before reinstalling.

If you moved the folder, disconnect and repeat step 2. For the picker, rerun setup and load the extension from its new location.

To uninstall the picker, remove the extension and delete `selection.json` to clear the last pick. In Registry Editor, remove only the `local.webbuddy.inspect` subkey under each path below after confirming its default value points to this installation's `host.json`.

- `HKCU\Software\Google\Chrome\NativeMessagingHosts`
- `HKCU\Software\Microsoft\Edge\NativeMessagingHosts`

## Inspection limits

WebBuddy samples up to 150 elements over roughly 0.8 seconds by default, reports detailed styles for the first 17 and records up to 24 animations with six keyframes each. The raw log stops at 100 changes. The movingLayers summary covers the full window. Computed values may differ from authored CSS. Canvas effects, delayed motion and interactions can be missed. Page hover and click handlers may still run. Closed shadow roots and embedded frame contents are outside the inspection scope.

### Reading the new reports

- **Design DNA** inspects up to 1,500 DOM elements and lists up to 16 common values per style category. Counts reflect occurrences, including individual margin and padding sides. CSS variables come from the selected root. Rendered font choices can differ from CSS stacks.
- **Motion trace** records 3–8 full viewport frames over a requested 400–8,000 ms. Timing is approximate. A track like `▁▅█` shows values normalized to that track's range. A dot marks a missing value. All surrounding page content can appear in the frames.
- **Visual comparison** accepts `url`, `otherUrl`, `selector` and optional `otherSelector`. It aligns visible crops at the upper left and marks pixels pink when any RGB channel changes by more than `tolerance` (default 16). Unmatched edges count as changes. It attempts to pause browser animations at their start. JavaScript, video and varying content may still affect the result.

Run `npm.cmd test` for unit and MCP tests and `npm.cmd run test:browser` for Chrome tests.

### Chrome DevTools evidence

For a CSS selector, `inspect_page` uses Chrome's DevTools Protocol in its own browser session. Look in `devtools` for matched CSS declarations, inline styles, rendered font information and CSS keyframes. For two widths the second report is in `comparison.devtools`. No DevTools window or new extension permissions are needed.

A matching rule may have been overridden. Compare it with the computed style. For example, a declared size of 2rem may compute to 32px. Fonts are most useful on elements with direct text. For animations on children, inspect the animated element itself. Unsupported targets still receive the normal browser measurements when available.
