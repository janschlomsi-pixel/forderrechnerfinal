/**
 * Google Apps Script - Foerder-Scanner Lead Webhook
 * 
 * SETUP-ANLEITUNG:
 * ================
 * 
 * 1. Gehe zu https://sheets.google.com und erstelle ein neues Sheet
 * 
 * 2. Benenne die Spalten in Zeile 1:
 *    A: Datum
 *    B: Vorname
 *    C: Nachname
 *    D: Email
 *    E: Telefon
 *    F: Alter
 *    G: Beruf
 *    H: Bruttoeinkommen
 *    I: Familienstand
 *    J: Kinder
 *    K: Vorsorge Status
 *    L: Ungenutzte Foerderung
 *    M: Gesamtverlust bis Rente
 *    N: Ausnutzungsgrad
 *    O: Top-Empfehlungen
 * 
 * 3. Gehe zu Erweiterungen > Apps Script
 * 
 * 4. Loesche den bestehenden Code und fuege DIESEN Code ein
 * 
 * 5. Klicke "Bereitstellen" > "Neue Bereitstellung"
 *    - Typ: Web-App
 *    - Ausfuehren als: Ich
 *    - Zugriff: Jeder
 * 
 * 6. Kopiere die generierte URL
 * 
 * 7. Fuege die URL in FoerderScanner.tsx ein:
 *    const GOOGLE_SHEETS_WEBHOOK_URL = 'DEINE_URL_HIER';
 * 
 * FERTIG! Leads werden jetzt automatisch ins Sheet geschrieben.
 */

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var data = JSON.parse(e.postData.contents);
    
    sheet.appendRow([
      data.datum || new Date().toLocaleString('de-DE'),
      data.vorname || '',
      data.nachname || '',
      data.email || '',
      data.telefon || '',
      data.alter || '',
      data.beruf || '',
      data.bruttoeinkommen || '',
      data.familienstand || '',
      data.kinder || 0,
      data.vorsorgeStatus || '',
      data.ungenutzeFoerderung || '',
      data.gesamtverlustBisRente || '',
      data.ausnutzungsgrad || '',
      data.topEmpfehlungen || '',
    ]);
    
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'ok' }))
      .setMimeType(ContentService.MimeType.JSON);
      
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Test-Funktion zum Pruefen
function doGet() {
  return ContentService
    .createTextOutput('Foerder-Scanner Webhook ist aktiv!')
    .setMimeType(ContentService.MimeType.TEXT);
}
