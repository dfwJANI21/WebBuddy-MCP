chrome.action.onClicked.addListener(async (tab) => {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["inspect.js", "pick.js"],
    });
    await chrome.action.setBadgeText({ tabId: tab.id, text: "" });
  } catch {
    await chrome.action.setBadgeText({ tabId: tab.id, text: "N/A" });
  }
});
chrome.runtime.onMessage.addListener((data, sender, reply) => {
  if (!sender.tab) return;
  (async () => {
    let preview;
    if (data.crop)
      try {
        const tab = sender.tab;
        const check = async () => {
          if (
            (
              await chrome.tabs.query({ active: true, windowId: tab.windowId })
            )[0]?.id !== tab.id
          )
            throw Error();
        };
        await check();
        const url = await chrome.tabs.captureVisibleTab(tab.windowId, {
          format: "png",
        });
        await check();
        const img = await createImageBitmap(await (await fetch(url)).blob());
        const [x, y, right, bottom] = data.crop.map((v, i) =>
          Math.max(0, Math.min(v, data.viewport[i % 2])),
        );
        const w = right - x,
          h = bottom - y,
          k = Math.min(1, 900 / w, 600 / h);
        const canvas = new OffscreenCanvas(w * k, h * k);
        const a = img.width / data.viewport[0],
          b = img.height / data.viewport[1];
        canvas
          .getContext("2d")
          .drawImage(
            img,
            x * a,
            y * b,
            w * a,
            h * b,
            0,
            0,
            canvas.width,
            canvas.height,
          );
        const bytes = new Uint8Array(
          await (
            await canvas.convertToBlob({ type: "image/jpeg", quality: 0.82 })
          ).arrayBuffer(),
        );
        let str = "";
        for (const byte of bytes) str += String.fromCharCode(byte);
        data.jpeg = btoa(str);
        preview = "data:image/jpeg;base64," + data.jpeg;
      } catch {}
    const result = await chrome.runtime.sendNativeMessage(
      "local.webbuddy.inspect",
      data,
    );
    reply({ ...result, preview });
  })().catch(() => reply({ ok: false }));
  return true;
});
