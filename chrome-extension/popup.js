const $ = (id) => document.getElementById(id);

function showState(name) {
  ["idle", "loading", "error", "result"].forEach((s) => {
    $(`state-${s}`).classList.toggle("hidden", s !== name);
  });
}

function makeCopyBtn(text) {
  const btn = document.createElement("button");
  btn.className = "copy-btn";
  btn.title = "Copy";
  btn.textContent = "⎘";
  btn.addEventListener("click", () => {
    navigator.clipboard.writeText(text).then(() => {
      btn.textContent = "✓";
      btn.classList.add("copied");
      setTimeout(() => { btn.textContent = "⎘"; btn.classList.remove("copied"); }, 1500);
    });
  });
  return btn;
}

function renderResult(result, screenshot) {
  showState("result");

  // Screenshot thumb
  if (screenshot) {
    $("screenshot-thumb").src = screenshot;
    $("screenshot-row").classList.remove("hidden");
  }
  if (result.pageType) {
    $("page-type-badge").textContent = result.pageType;
  }

  // Question text
  if (result.questionText) {
    $("question-text").textContent = result.questionText;
    $("question-box").classList.remove("hidden");
  }

  // Answers
  const list = $("answers-list");
  list.innerHTML = "";

  const hasMulti = result.questions && result.questions.length > 0;
  const hasOptions = result.options && result.options.length > 0;

  if (hasMulti) {
    result.questions.forEach((q, i) => {
      const row = document.createElement("div");
      row.className = "answer-row";

      const num = document.createElement("div");
      num.className = "answer-num";
      num.textContent = i + 1;

      const content = document.createElement("div");
      content.className = "answer-content";

      const qEl = document.createElement("div");
      qEl.className = "answer-q";
      qEl.textContent = q.questionText;

      const aEl = document.createElement("div");
      aEl.className = "answer-a";
      aEl.textContent = q.answer;

      content.appendChild(qEl);
      content.appendChild(aEl);
      row.appendChild(num);
      row.appendChild(content);
      row.appendChild(makeCopyBtn(q.answer));
      list.appendChild(row);
    });
  } else if (hasOptions) {
    result.options.forEach((opt, i) => {
      const row = document.createElement("div");
      row.className = "answer-row" + (opt.isCorrect ? " correct" : "");

      const num = document.createElement("div");
      num.className = "answer-num";
      num.textContent = opt.label;

      const content = document.createElement("div");
      content.className = "answer-content";
      const aEl = document.createElement("div");
      aEl.className = "answer-a";
      aEl.textContent = opt.text + (opt.isCorrect ? " ✓" : "");
      content.appendChild(aEl);

      row.appendChild(num);
      row.appendChild(content);
      if (opt.isCorrect) row.appendChild(makeCopyBtn(`${opt.label}: ${opt.text}`));
      list.appendChild(row);
    });
  } else {
    const row = document.createElement("div");
    row.className = "answer-row correct";

    const num = document.createElement("div");
    num.className = "answer-num";
    num.textContent = "✓";

    const content = document.createElement("div");
    content.className = "answer-content";
    const aEl = document.createElement("div");
    aEl.className = "answer-a";
    aEl.textContent = result.answer;
    content.appendChild(aEl);

    row.appendChild(num);
    row.appendChild(content);
    row.appendChild(makeCopyBtn(result.answer));
    list.appendChild(row);
  }

  // Explanation
  $("explanation-text").textContent = result.explanation;

  const confBadge = $("confidence-badge");
  confBadge.textContent = result.confidence;
  confBadge.className = `badge ${result.confidence}`;

  // Copy all
  $("copy-all-btn").addEventListener("click", () => {
    let text = "";
    if (hasMulti) {
      text = result.questions.map((q, i) => `${i + 1}. ${q.questionText}\n   → ${q.answer}`).join("\n");
    } else if (hasOptions) {
      const correct = result.options.find((o) => o.isCorrect);
      text = correct ? `${correct.label}: ${correct.text}` : result.answer;
    } else {
      text = result.answer;
    }
    navigator.clipboard.writeText(text).then(() => {
      const btn = $("copy-all-btn");
      btn.textContent = "Copied!";
      setTimeout(() => { btn.textContent = "Copy All Answers"; }, 1500);
    });
  });

  // Open app
  $("open-app-btn").addEventListener("click", async () => {
    const { apiUrl } = await chrome.storage.sync.get({ apiUrl: "" });
    const url = apiUrl || "https://43e24f94-f4cf-4cb1-aa11-f2deef8ff9d6-00-3cli6758cn9ml.riker.replit.dev";
    chrome.tabs.create({ url });
  });
}

async function init() {
  showState("idle");

  const { lastResult, lastScreenshot, lastError } = await chrome.storage.local.get([
    "lastResult",
    "lastScreenshot",
    "lastError",
  ]);

  if (lastError && !lastResult) {
    $("error-message").textContent = lastError;
    showState("error");
    return;
  }

  if (lastResult) {
    renderResult(lastResult, lastScreenshot);
    return;
  }
}

init();
