const DEFAULT_API_URL = "https://43e24f94-f4cf-4cb1-aa11-f2deef8ff9d6-00-3cli6758cn9ml.riker.replit.dev";

const input = document.getElementById("api-url");
const saveBtn = document.getElementById("save-btn");
const testBtn = document.getElementById("test-btn");
const status = document.getElementById("status");

function setStatus(msg, isError = false) {
  status.textContent = msg;
  status.className = isError ? "error" : "";
  if (msg) setTimeout(() => { status.textContent = ""; }, 3000);
}

chrome.storage.sync.get({ apiUrl: DEFAULT_API_URL }, ({ apiUrl }) => {
  input.value = apiUrl;
});

saveBtn.addEventListener("click", () => {
  const url = input.value.trim().replace(/\/$/, "");
  if (!url.startsWith("http")) {
    setStatus("URL must start with http:// or https://", true);
    return;
  }
  chrome.storage.sync.set({ apiUrl: url }, () => {
    setStatus("Saved!");
  });
});

testBtn.addEventListener("click", async () => {
  const url = input.value.trim().replace(/\/$/, "");
  setStatus("Testing…");
  try {
    const res = await fetch(`${url}/api/screen/history`, { method: "GET" });
    if (res.ok) {
      setStatus("✓ Connected successfully!");
    } else {
      setStatus(`✕ Server returned ${res.status}`, true);
    }
  } catch {
    setStatus("✕ Could not reach the URL", true);
  }
});
