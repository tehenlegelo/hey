const DEFAULT_API_URL = "https://hello-bot--gdvf5212.replit.app";

const urlInput = document.getElementById("api-url");
const keyInput = document.getElementById("access-key");
const toggleBtn = document.getElementById("toggle-key");
const saveBtn = document.getElementById("save-btn");
const testBtn = document.getElementById("test-btn");
const status = document.getElementById("status");
const keyStatus = document.getElementById("key-status");

function setStatus(msg, isError = false) {
  status.textContent = msg;
  status.className = isError ? "error" : "";
  if (msg) setTimeout(() => { status.textContent = ""; }, 3000);
}

function setKeyStatus(msg, isValid) {
  keyStatus.innerHTML = "";
  if (!msg) return;
  const span = document.createElement("span");
  span.className = `key-status ${isValid ? "valid" : "invalid"}`;
  span.textContent = (isValid ? "✓ " : "✕ ") + msg;
  keyStatus.appendChild(span);
}

// Load saved settings
chrome.storage.sync.get({ apiUrl: DEFAULT_API_URL, accessKey: "" }, ({ apiUrl, accessKey }) => {
  urlInput.value = apiUrl;
  keyInput.value = accessKey;
  if (accessKey) setKeyStatus("Key saved", true);
});

// Toggle key visibility
toggleBtn.addEventListener("click", () => {
  keyInput.type = keyInput.type === "password" ? "text" : "password";
  toggleBtn.textContent = keyInput.type === "password" ? "👁" : "🙈";
});

// Save
saveBtn.addEventListener("click", () => {
  const url = urlInput.value.trim().replace(/\/$/, "");
  const key = keyInput.value.trim();

  if (!url.startsWith("http")) {
    setStatus("URL must start with http:// or https://", true);
    return;
  }

  chrome.storage.sync.set({ apiUrl: url, accessKey: key }, () => {
    setStatus("Saved!");
    setKeyStatus(key ? "Key saved" : "No key set — requests will be rejected", !!key);
  });
});

// Test connection
testBtn.addEventListener("click", async () => {
  const url = urlInput.value.trim().replace(/\/$/, "");
  const key = keyInput.value.trim();
  setStatus("Testing…");
  setKeyStatus("");

  try {
    const res = await fetch(`${url}/api/auth/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key }),
    });

    if (!res.ok) {
      setStatus(`✕ Server returned ${res.status}`, true);
      return;
    }

    const data = await res.json();
    if (data.valid) {
      setStatus("✓ Connected & key valid!");
      setKeyStatus(`Key is valid${data.type === "master" ? " (master)" : " (temporary)"}`, true);
    } else {
      setStatus("⚠ Server reachable but key is invalid", true);
      setKeyStatus(data.reason === "expired" ? "Key has expired" : "Key not recognised", false);
    }
  } catch {
    setStatus("✕ Could not reach the URL", true);
  }
});
