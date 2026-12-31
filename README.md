# WebBuddy showcase

From the folder that contains showcase.js, run `node showcase.js` with Node.js 22 or newer. Visit http://127.0.0.1:47832/ and stop the server with Ctrl+C. No npm dependencies are required.

For static hosting, use the site directory as the root. The installation commands and documentation point to the public WebBuddy repository.

The travel page is a self-contained example. Its inspector reads the live DOM. The tool examples are measured samples from the WebBuddy demo. To repeat the prompts, start the demo separately with `node demo.js` in the WebBuddy repository.

The picker video uses the extension inspection scripts in Chrome and simulates the save callback. The typography video uses the demo controls. To regenerate the comparison images, run `node docs/capture.js` in the repository and copy docs/images into site/media.

## Credits

The lake photograph comes from Unsplash and is linked in the footer. DM Sans, Instrument Serif and IBM Plex Mono include licenses under media/. The entrance and moving row use design-taste-frontend motion components.
