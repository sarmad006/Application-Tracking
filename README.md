# Job Application Tracker v2 — Setup Guide
## No OAuth. No Google Cloud. Just a URL.

---

## Step 1 — Create your Google Sheet

1. Go to [sheets.google.com](https://sheets.google.com) and create a **blank spreadsheet**
2. Name it anything, e.g. **"Job Applications 2025"**
3. Leave it open

---

## Step 2 — Set up the Apps Script

1. In your spreadsheet, click **Extensions → Apps Script**
2. Delete all the default code in the editor
3. Open `AppsScript.gs` from this folder and **paste the entire contents**
4. Click **Save** (💾 icon or Ctrl+S)
5. Click **Deploy → New deployment**
6. Click the gear icon ⚙ next to "Type" and select **Web app**
7. Fill in:
   - **Description**: Job Tracker
   - **Execute as**: Me
   - **Who has access**: Anyone  ← important!
8. Click **Deploy**
9. Click **Authorize access** → choose your Google account → Allow
10. Copy the **Web app URL** — it looks like:
    ```
    https://script.google.com/macros/s/AKfycb.../exec
    ```

---

## Step 3 — Install the Chrome Extension

1. Open Chrome → go to `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked** → select the `job-tracker-v2` folder
4. Click the extension icon in the toolbar (pin it for easy access)

---

## Step 4 — Paste the URL

1. Click the extension icon
2. Paste your **Web app URL** from Step 2 into the input field
3. Click **Save**
4. The dot turns green — you're live ✓

---

## How it works

```
You click Apply/Submit on a job page
        ↓
Extension detects the button click
        ↓
Takes a screenshot of the page
        ↓
Sends: date, job title, URL, screenshot → your Apps Script URL
        ↓
Apps Script writes a new row to your Google Sheet
+ saves the screenshot to Google Drive
+ embeds it in the sheet with =IMAGE()
```

---

## Your Google Sheet columns

| Date & Time | Job Title | URL | Screenshot | Status |
|---|---|---|---|---|
| 12 Apr 2025, 14:30 | Senior Designer | https://... | [image 200px] | Applied |

---

## Tips

- **Missed a submission?** Click **Capture now** in the popup to manually save the current tab
- **Re-deploying** after editing the script: always use **Deploy → Manage deployments → Edit** and create a new version — otherwise the URL stays the same
- **Screenshots** are saved to a "Job Screenshots" folder in your Google Drive automatically
- **"Who has access: Anyone"** only means anyone with the exact URL can POST to it — it's not publicly listed anywhere

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "That doesn't look like an Apps Script URL" | Make sure URL starts with `https://script.google.com/macros/s/` |
| Row added but no screenshot | Script may have timed out — screenshot still uploads on retry |
| Nothing happens on submit | Use "Capture now" manually; some sites use non-standard buttons |
| Old URL stopped working | Re-deploy the script and paste the new URL into the extension |
