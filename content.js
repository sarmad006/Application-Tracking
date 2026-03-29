const SUBMIT_KEYWORDS = [
  "submit application", "apply now", "apply", "submit",
  "send application", "complete application", "submit my application",
  "apply for this job", "apply for this position", "submit resume",
];

function isSubmitButton(el) {
  const text = (el.innerText || el.value || el.getAttribute("aria-label") || "")
    .toLowerCase().trim();
  return SUBMIT_KEYWORDS.some((kw) => text.includes(kw));
}

function detectJobTitle() {
  const candidates = [
    () => document.querySelector('meta[property="og:title"]')?.content,
    () => document.querySelector('[data-qa="job-title"]')?.innerText,
    () => document.querySelector('[class*="job-title"]')?.innerText,
    () => document.querySelector('[class*="jobTitle"]')?.innerText,
    () => document.querySelector('[class*="posting-title"]')?.innerText,
    () => document.querySelector("h1")?.innerText,
    () => document.title,
  ];
  for (const fn of candidates) {
    try {
      const val = fn();
      if (val && val.trim().length > 0 && val.trim().length < 120) return val.trim();
    } catch (_) {}
  }
  return "Unknown Position";
}

function showBanner(success, jobTitle) {
  const existing = document.getElementById("jat-banner");
  if (existing) existing.remove();

  const banner = document.createElement("div");
  banner.id = "jat-banner";
  banner.style.cssText = `
    position: fixed; top: 16px; right: 16px; z-index: 2147483647;
    background: ${success ? "#0f6e56" : "#993c1d"};
    color: #fff; font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    font-size: 13px; padding: 12px 16px; border-radius: 10px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.18); max-width: 300px;
    line-height: 1.4; opacity: 1; transition: opacity 0.4s;
  `;
  banner.innerHTML = success
    ? `<strong style="display:block;margin-bottom:3px;">✓ Application tracked!</strong>${jobTitle}`
    : `<strong style="display:block;margin-bottom:3px;">⚠ Tracking failed</strong>Check the extension — is your script URL set?`;
  document.body.appendChild(banner);
  setTimeout(() => { banner.style.opacity = "0"; setTimeout(() => banner.remove(), 400); }, 4000);
}

let submitted = false;
let submittedUrl = "";

async function handleSubmit() {
  if (submitted && submittedUrl === window.location.href) return;
  await new Promise((r) => setTimeout(r, 300));
  submitted = true;
  submittedUrl = window.location.href;

  const payload = {
    type: "APPLICATION_SUBMITTED",
    url: window.location.href,
    jobTitle: detectJobTitle(),
    datetime: new Date().toLocaleString("en-IE", {
      year: "numeric", month: "short", day: "2-digit",
      hour: "2-digit", minute: "2-digit",
    }),
  };

  try {
    const res = await chrome.runtime.sendMessage(payload);
    showBanner(res?.success, payload.jobTitle);
  } catch {
    showBanner(false);
  }

  setTimeout(() => { submitted = false; submittedUrl = ""; }, 10000);
}

function attachListeners() {
  document.addEventListener("click", (e) => {
    const target = e.target.closest("button, input[type=submit], a");
    if (target && isSubmitButton(target)) handleSubmit();
  }, true);

  document.addEventListener("submit", (e) => {
    const btn = e.target.querySelector("button[type=submit], input[type=submit]");
    if (!btn || isSubmitButton(btn)) handleSubmit();
  }, true);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", attachListeners);
} else {
  attachListeners();
}
