// ============================================================
//  Job Application Tracker — Google Apps Script
//  Paste this entire file into script.google.com
// ============================================================

const SHEET_NAME = "Applications";

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);

    // Header row
    const headers = ["Date & Time", "Job Title", "URL", "Screenshot", "Status"];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);

    // Style the header
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setBackground("#1D9E75");
    headerRange.setFontColor("#ffffff");
    headerRange.setFontWeight("bold");

    // Column widths
    sheet.setColumnWidth(1, 160); // Date
    sheet.setColumnWidth(2, 220); // Job Title
    sheet.setColumnWidth(3, 300); // URL
    sheet.setColumnWidth(4, 260); // Screenshot
    sheet.setColumnWidth(5, 100); // Status

    // Freeze header
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    const sheet = getOrCreateSheet();
    const lastRow = Math.max(sheet.getLastRow() + 1, 2);

    // Insert the row data
    sheet.getRange(lastRow, 1).setValue(data.datetime || new Date().toLocaleString());
    sheet.getRange(lastRow, 2).setValue(data.jobTitle || "Unknown Position");
    sheet.getRange(lastRow, 3).setValue(data.url || "");
    sheet.getRange(lastRow, 5).setValue("Applied");

    // Hyperlink on URL cell
    if (data.url) {
      sheet.getRange(lastRow, 3).setFormula(
        `=HYPERLINK("${data.url.replace(/"/g, '""')}","${(data.url).replace(/"/g, '""')}")`
      );
    }

    // Screenshot — embed as image if base64 provided
    if (data.screenshot && data.screenshot.startsWith("data:image")) {
      try {
        const base64 = data.screenshot.split(",")[1];
        const blob = Utilities.newBlob(
          Utilities.base64Decode(base64),
          "image/png",
          `screenshot_${Date.now()}.png`
        );

        // Save to Drive in a "Job Screenshots" folder
        let folder;
        const folders = DriveApp.getFoldersByName("Job Screenshots");
        if (folders.hasNext()) {
          folder = folders.next();
        } else {
          folder = DriveApp.createFolder("Job Screenshots");
        }

        const file = folder.createFile(blob);
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

        const imageUrl = `https://drive.google.com/uc?export=view&id=${file.getId()}`;
        sheet.getRange(lastRow, 4).setFormula(`=IMAGE("${imageUrl}")`);

        // Tall row so screenshot is visible
        sheet.setRowHeight(lastRow, 200);
      } catch (imgErr) {
        sheet.getRange(lastRow, 4).setValue("Screenshot upload failed");
      }
    } else {
      sheet.getRange(lastRow, 4).setValue("No screenshot");
      sheet.setRowHeight(lastRow, 40);
    }

    // Alternate row shading
    if (lastRow % 2 === 0) {
      sheet.getRange(lastRow, 1, 1, 5).setBackground("#f8faf9");
    }

    return ContentService
      .createTextOutput(JSON.stringify({ status: "ok", row: lastRow }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Needed so the web app responds to GET (health check)
function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ status: "Job Tracker script is running" }))
    .setMimeType(ContentService.MimeType.JSON);
}
