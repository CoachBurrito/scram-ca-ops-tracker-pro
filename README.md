# SCRAM CA — Daily Ops Tracker (Pro)
Branding, config, validation by office/category, Google Sheets sync, and an Admin dashboard that reads from the Sheet.

## Setup
1) Deploy this folder.  
2) Open `config.js` and paste your Apps Script `WEBAPP_URL`.  
3) Optional: set an `ADMIN_KEY` (Script properties) and enter it in the Admin page.

### Apps Script (paste into a new project, then Deploy → Web app)
```javascript
const SHEET_NAME = 'Sheet1';
const ADMIN_KEY = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY') || '';

function doPost(e){
  const data = JSON.parse(e.postData.contents);
  const row = [
    data.date, data.user, data.office, data.agency || '',
    data.start, data.end, data.durationMs, data.category,
    data.client || '', data.location || '', data.notes || '',
    data.createdAt || new Date().toISOString(), data.id || ''
  ];
  const sheet = getSheet_();
  sheet.appendRow(row);
  return ContentService.createTextOutput('OK').setMimeType(ContentService.MimeType.TEXT);
}

function doGet(e){
  const params = e.parameter || {};
  if(ADMIN_KEY && params.key !== ADMIN_KEY){
    return ContentService.createTextOutput('Forbidden').setMimeType(ContentService.MimeType.TEXT);
  }
  const from = params.from || '0000-01-01';
  const to = params.to || '9999-12-31';
  const office = params.office || '';
  const sheet = getSheet_();
  const values = sheet.getDataRange().getValues();
  const header = values.shift();
  const idx = Object.fromEntries(header.map((h,i)=>[h,i]));
  const out = [];
  for(const v of values){
    const date = v[idx.date];
    if(date < from || date > to) continue;
    if(office && v[idx.office] !== office) continue;
    out.push({
      date: v[idx.date], user: v[idx.user], office: v[idx.office], agency: v[idx.agency],
      start: v[idx.start], end: v[idx.end], durationMs: Number(v[idx.durationMs]||0),
      category: v[idx.category], client: v[idx.client], location: v[idx.location],
      notes: v[idx.notes], createdAt: v[idx.createdAt], id: v[idx.id]
    });
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function getSheet_(){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if(!sh){ sh = ss.insertSheet(SHEET_NAME); }
  const header = ["date","user","office","agency","start","end","durationMs","category","client","location","notes","createdAt","id"];
  if(sh.getLastRow() === 0){
    sh.appendRow(header);
  }
  return sh;
}
```
