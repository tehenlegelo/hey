const DEFAULT_API_URL = "https://hello-bot--gdvf5212.replit.app";

async function getSettings() {
  const { apiUrl, accessKey } = await chrome.storage.sync.get({
    apiUrl: DEFAULT_API_URL,
    accessKey: "",
  });
  return { apiUrl: apiUrl.replace(/\/$/, ""), accessKey: accessKey.trim() };
}

async function setBadge(text, color) {
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color });
}

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "capture-and-analyze") return;

  await setBadge("...", "#6B7280");

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab");

    const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
    const base64 = dataUrl.split(",")[1];

    const { apiUrl, accessKey } = await getSettings();

    if (!accessKey) {
      throw new Error("No access key set — open Settings and add your key");
    }

    const res = await fetch(`${apiUrl}/api/screen/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${accessKey}`,
      },
      body: JSON.stringify({ imageBase64: base64 }),
    });

    if (res.status === 401) throw new Error("Access key invalid or expired — check Settings");
    if (!res.ok) throw new Error(`API error ${res.status}`);
    const result = await res.json();

    await chrome.storage.local.set({
      lastResult: result,
      lastScreenshot: dataUrl,
      lastCaptureTime: Date.now(),
      lastError: null,
    });

    await setBadge("✓", "#10B981");

    const questionCount = result.questions?.length ?? 0;
    const notifMessage =
      questionCount > 1
        ? `${questionCount} answers found — click the icon to see them`
        : result.answer?.slice(0, 100) ?? "Analysis complete";

    chrome.notifications.create("screen-ai-result", {
      type: "basic",
      iconUrl: "icon48.png",
      title: "Screen AI — Done",
      message: notifMessage,
      priority: 2,
    });

    setTimeout(() => setBadge("", "#10B981"), 8000);
  } catch (err) {
    const msg = err?.message ?? "Unknown error";
    await chrome.storage.local.set({ lastError: msg, lastResult: null });
    await setBadge("!", "#EF4444");

    chrome.notifications.create("screen-ai-error", {
      type: "basic",
      iconUrl: "icon48.png",
      title: "Screen AI — Error",
      message: msg,
    });

    setTimeout(() => setBadge("", "#EF4444"), 8000);
  }
});

chrome.notifications.onClicked.addListener((id) => {
  if (id === "screen-ai-result" || id === "screen-ai-error") {
    chrome.action.openPopup?.().catch(() => {});
  }
});
