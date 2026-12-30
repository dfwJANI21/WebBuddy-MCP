chrome.action.onClicked.addListener(async (tab) => {
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["pick.js"],
    });
    await chrome.action.setBadgeText({ tabId: tab.id, text: "" });
  } catch {
    await chrome.action.setBadgeText({ tabId: tab.id, text: "N/A" });
  }
});
chrome.runtime.onMessage.addListener((data, sender, reply) => {
  if (!sender.tab) return;
  chrome.runtime
    .sendNativeMessage("local.webbuddy.inspect", data)
    .then(reply, () => reply({ ok: false }));
  return true;
});
