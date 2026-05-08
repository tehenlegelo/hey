const DEFAULT_API_URL = "https://43e24f94-f4cf-4cb1-aa11-f2deef8ff9d6-00-3cli6758cn9ml.riker.replit.dev";

async function getApiUrl() {
  const { apiUrl } = await chrome.storage.sync.get({ apiUrl: DEFAULT_API_URL });
  return apiUrl.replace(/\/$/, "");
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

    const apiUrl = await getApiUrl();
    const res = await fetch(`${apiUrl}/api/screen/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: base64 }),
    });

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
      message: msg.includes("API") ? "Could not reach Screen AI. Check your URL in Settings." : msg,
    });

    setTimeout(() => setBadge("", "#EF4444"), 8000);
  }
});

chrome.notifications.onClicked.addListener((id) => {
  if (id === "screen-ai-result" || id === "screen-ai-error") {
    chrome.action.openPopup?.().catch(() => {});
  }
});
