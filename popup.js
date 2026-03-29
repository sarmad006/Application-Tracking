const $ = (id) => document.getElementById(id);

function showNotif(msg, type = "success") {
  const el = $("notif");
  el.textContent = msg;
  el.className = type;
  setTimeout(() => { el.style.display = "none"; el.className = ""; }, 3500);
}

function loadStatus() {
  chrome.runtime.sendMessage({ type: "GET_STATUS" }, (data) => {
    const { scriptUrl, lastCaptured } = data || {};

    if (scriptUrl) {
      $("urlInput").value = scriptUrl;
      $("footerUrl").textContent = scriptUrl.replace("https://script.google.com/macros/s/", "…/");
      $("statusDot").classList.add("active");
      $("headerSub").textContent = "Tracking active";
    } else {
      $("statusDot").classList.remove("active");
      $("headerSub").textContent = "Paste your script URL to start";
    }

    if (lastCaptured) {
      $("lastTitle").textContent = lastCaptured.jobTitle || "Unknown";
      $("lastTitle").classList.remove("empty");
      $("lastDate").textContent = lastCaptured.datetime || "—";
      $("lastUrl").textContent = lastCaptured.url || "—";
      $("lastMeta").style.display = "grid";
    }
  });
}

$("saveUrlBtn").addEventListener("click", () => {
  const url = $("urlInput").value.trim();
  if (!url.startsWith("https://script.google.com/macros/s/")) {
    showNotif("That doesn't look like an Apps Script URL.", "error");
    return;
  }
  chrome.runtime.sendMessage({ type: "SAVE_URL", url }, (res) => {
    if (res?.success) {
      showNotif("URL saved! You're all set.", "success");
      loadStatus();
    }
  });
});

$("captureNowBtn").addEventListener("click", () => {
  $("captureNowBtn").textContent = "Capturing…";
  $("captureNowBtn").disabled = true;
  chrome.runtime.sendMessage({
    type: "MANUAL_CAPTURE",
    datetime: new Date().toLocaleString("en-IE", {
      year: "numeric", month: "short", day: "2-digit",
      hour: "2-digit", minute: "2-digit",
    }),
  }, (res) => {
    $("captureNowBtn").textContent = "Capture now";
    $("captureNowBtn").disabled = false;
    if (res?.success) { showNotif("Captured and saved!", "success"); loadStatus(); }
    else showNotif("Failed: " + (res?.error || "unknown error"), "error");
  });
});

$("refreshBtn").addEventListener("click", loadStatus);

$("resetBtn").addEventListener("click", () => {
  if (!confirm("This clears your saved URL and history. Your Google Sheet data stays safe. Continue?")) return;
  chrome.runtime.sendMessage({ type: "RESET" }, () => {
    $("urlInput").value = "";
    $("footerUrl").textContent = "";
    $("statusDot").classList.remove("active");
    $("lastTitle").textContent = "No applications tracked yet";
    $("lastTitle").classList.add("empty");
    $("lastMeta").style.display = "none";
    $("headerSub").textContent = "Paste your script URL to start";
    showNotif("Reset complete.", "info");
  });
});

loadStatus();
