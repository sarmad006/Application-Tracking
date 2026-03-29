async function getScriptUrl() {
  const { scriptUrl } = await chrome.storage.local.get("scriptUrl");
  return scriptUrl || null;
}

// ── Full-page capture via zoom-out trick ──────────────────────────────────────
// Zoom the page to 25% so the entire page fits in one viewport,
// capture it, then restore the original zoom.
async function getScreenshot(tabId) { 
  await chrome.debugger.attach({ tabId }, "1.3");

const result = await chrome.debugger.sendCommand(
  { tabId },
  "Page.captureScreenshot",
  { format: "png", captureBeyondViewport: true }
);

await chrome.debugger.detach({ tabId });

return "data:image/png;base64," + result.data;
}
async function captureScreenshot(tabId) {
  try {
    // Step 1 — save original zoom level
    const origZoom = await new Promise((resolve) => {
      chrome.tabs.getZoom(tabId, resolve);
    });

    // Step 2 — zoom out to 25% so full page fits in viewport
    await new Promise((resolve) => chrome.tabs.setZoom(tabId, 0.25, resolve));

    // Wait for zoom + repaint
    await new Promise((r) => setTimeout(r, 600));

    // Step 3 — scroll to absolute top-left to make sure nothing is cut off
    await chrome.scripting.executeScript({
      target: { tabId },
      func: () => window.scrollTo(0, 0),
    });
    await new Promise((r) => setTimeout(r, 200));

    // Step 4 — capture the visible tab (whole page is now visible at 25%)
    const dataUrl = await new Promise((resolve) => {
      chrome.tabs.captureVisibleTab(null, { format: "png", quality: 100 }, resolve);
    });

    // Step 5 — restore original zoom
    await new Promise((resolve) => chrome.tabs.setZoom(tabId, origZoom, resolve));

    return dataUrl || null;

  } catch (err) {
    console.warn("Zoom capture failed:", err);
    // Fallback — just capture whatever is visible
    return new Promise((resolve) => {
      chrome.tabs.captureVisibleTab(null, { format: "png", quality: 92 }, resolve);
    });
  }
}

async function sendToSheet(payload) {
  const scriptUrl = await getScriptUrl();
  if (!scriptUrl) throw new Error("No script URL configured.");

  const res = await fetch(scriptUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const text = await res.text();
  if (!res.ok) throw new Error(text || "Request failed");
  return text;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "APPLICATION_SUBMITTED") {
    const tabId = sender.tab?.id;
    (async () => {
      try {
        const screenshot = await getScreenshot(tabId);
        await sendToSheet({
          datetime: msg.datetime,
          jobTitle: msg.jobTitle,
          url: msg.url,
          screenshot: screenshot || "",
        });

        const entry = { datetime: msg.datetime, jobTitle: msg.jobTitle, url: msg.url };
        await chrome.storage.local.set({ lastCaptured: entry });
        sendResponse({ success: true });
      } catch (err) {
        console.error("Job Tracker:", err);
        sendResponse({ success: false, error: err.message });
      }
    })();
    return true;
  }

  if (msg.type === "MANUAL_CAPTURE") {
    (async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const screenshot = await getScreenshot(tab.id);
        await sendToSheet({
          datetime: msg.datetime,
          jobTitle: tab.title || "Manual Capture",
          url: tab.url,
          screenshot: screenshot || "",
        });
        const entry = { datetime: msg.datetime, jobTitle: tab.title || "Manual Capture", url: tab.url };
        await chrome.storage.local.set({ lastCaptured: entry });
        sendResponse({ success: true });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
    })();
    return true;
  }

  if (msg.type === "SAVE_URL") {
    chrome.storage.local.set({ scriptUrl: msg.url }, () => {
      sendResponse({ success: true });
    });
    return true;
  }

  if (msg.type === "GET_STATUS") {
    chrome.storage.local.get(["scriptUrl", "lastCaptured"], (data) => {
      sendResponse(data);
    });
    return true;
  }

  if (msg.type === "RESET") {
    chrome.storage.local.clear(() => sendResponse({ success: true }));
    return true;
  }
});
