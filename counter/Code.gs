/**
 * SQuEACs Lab model view counter.
 * Records 3D model views from the lab website into this Google Sheet.
 *
 * Setup (once):
 *   1. In the Sheet: Extensions > Apps Script. Paste this file over the default code. Save.
 *   2. Run the "setup" function once (choose it in the toolbar, click Run, approve access).
 *   3. Deploy > New deployment > type "Web app".
 *        Execute as: Me      Who has access: Anyone
 *      Click Deploy and copy the Web app URL (ends in /exec).
 *   4. Paste that URL into COUNTER_URL in the website's script.js.
 *
 * The site sends: { event: "view" | "rotate" | "label" | "play", model: "tadpole-cns", label: "6 Optic Tectum",
 *                  tz: "America/Phoenix" }
 * tz is the browser's time zone setting. It is turned into a rough place (a country, or for the US a
 * state or time zone) on the Locations tab. Google never gives this script the visitor's IP address,
 * and no IP addresses or personal data are stored.
 *
 * Updating the code later: paste the new code, save, run "setup" once, then Deploy > Manage deployments >
 * edit (pencil) > Version: New version > Deploy. The web app URL stays the same.
 */

const ALLOWED_EVENTS = ["page", "view", "rotate", "label", "play"];
const TZ = "America/Phoenix";

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("This script isn't attached to a Google Sheet. Open your sheet, then use Extensions > Apps Script and paste the code there.");

  let log = ss.getSheetByName("Log");
  if (!log) log = ss.insertSheet("Log");
  if (log.getLastRow() === 0) {
    log.appendRow(["Timestamp", "Month", "Event", "Model", "Label"]);
    log.setFrozenRows(1);
  }
  if (!log.getRange("F1").getValue()) log.getRange("F1:G1").setValues([["Time zone", "Place"]]);
  log.getRange("A1:G1").setFontWeight("bold");

  let sum = ss.getSheetByName("Summary");
  if (!sum) sum = ss.insertSheet("Summary", 0);
  sum.clear();
  sum.getRange("A1").setValue("Totals by model and event").setFontWeight("bold");
  sum.getRange("A2").setFormula(
    '=IFERROR(QUERY(Log!A:E,"select D, C, count(A) where C <> \'label\' and C <> \'page\' and A is not null group by D, C pivot B label D \'Model\', C \'Event\'",1),"No views yet")'
  );
  sum.getRange("H1").setValue("All-time totals").setFontWeight("bold");
  sum.getRange("H2").setFormula(
    '=IFERROR(QUERY(Log!A:E,"select D, C, count(A) where A is not null and C <> \'page\' group by D, C label D \'Model\', C \'Event\', count(A) \'Count\'",1),"No views yet")'
  );
  sum.getRange("H12").setValue("Site visits").setFontWeight("bold");
  sum.getRange("H13").setFormula('=COUNTIF(Log!C:C,"page")');

  let labels = ss.getSheetByName("Labels");
  if (!labels) labels = ss.insertSheet("Labels");
  labels.clear();
  labels.getRange("A1").setValue("Structures selected, most popular first").setFontWeight("bold");
  labels.getRange("A2").setFormula(
    '=IFERROR(QUERY(Log!A:E,"select D, E, count(A) where C = \'label\' group by D, E order by count(A) desc label D \'Model\', E \'Structure\', count(A) \'Selections\'",1),"No selections yet")'
  );

  let loc = ss.getSheetByName("Locations");
  if (!loc) loc = ss.insertSheet("Locations");
  loc.clear();
  loc.getRange("A1").setValue("Site visits by place, most first").setFontWeight("bold");
  loc.getRange("A2").setFormula(
    '=IFERROR(QUERY(Log!A:G,"select G, count(A) where C = \'page\' and G <> \'\' group by G order by count(A) desc label G \'Place\', count(A) \'Visits\'",1),"No visits with a place yet")'
  );
  loc.getRange("D1").setValue("Site visits by place and month").setFontWeight("bold");
  loc.getRange("D2").setFormula(
    '=IFERROR(QUERY(Log!A:G,"select G, count(A) where C = \'page\' and G <> \'\' group by G pivot B label G \'Place\'",1),"No visits with a place yet")'
  );
  loc.getRange("A1").setNote(
    "Place comes from each visitor's time zone setting, not their IP address. US states sharing a time zone " +
    "are grouped (e.g. \"US: Central time\"); Arizona, Hawaii, Alaska, Indiana, Michigan, Kentucky, " +
    "North Dakota, and Idaho can show on their own. Visits before Dec 2026 have no place."
  );

  const extra = ss.getSheetByName("Sheet1");
  if (extra && extra.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(extra);
  console.log("Done! Go back to your Google Sheet: you should now see Summary, Log, and Labels tabs along the bottom.");
}

// Finds the Log tab, creating all the tabs first if setup was never run.
function logSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss.getSheetByName("Log") || !ss.getSheetByName("Locations")) setup();
  return ss.getSheetByName("Log");
}

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const event = String(data.event || "");
    if (ALLOWED_EVENTS.indexOf(event) === -1) return out("ignored");

    // Keep stored values short and plain.
    const clean = v => String(v || "").replace(/[^\w\s,().'-]/g, "").slice(0, 80);
    const tz = String(data.tz || "").replace(/[^\w\/+-]/g, "").slice(0, 40);
    const now = new Date();
    const lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try {
      logSheet().appendRow([
        now,
        Utilities.formatDate(now, TZ, "yyyy-MM"),
        event,
        clean(data.model),
        clean(data.label),
        tz,
        placeFromTimeZone(tz)
      ]);
    } finally {
      lock.releaseLock();
    }
    return out("ok");
  } catch (err) {
    return out("error");
  }
}

// Visiting the web app URL in a browser shows a quick text summary.
function doGet() {
  const rows = logSheet().getDataRange().getValues().slice(1);
  const counts = {};
  rows.forEach(r => {
    if (r[2] === "page") return;
    const k = `${r[3]} · ${r[2]}`;
    counts[k] = (counts[k] || 0) + 1;
  });
  const visits = rows.filter(r => r[2] === "page").length;
  const lines = Object.keys(counts).sort().map(k => `${k}: ${counts[k]}`);
  const places = {};
  rows.forEach(r => { if (r[2] === "page" && r[6]) places[r[6]] = (places[r[6]] || 0) + 1; });
  const placeLines = Object.keys(places).sort((a, b) => places[b] - places[a]).map(k => `${k}: ${places[k]}`);
  return out(["SQuEACs Lab model counts", `Site visits: ${visits}`, ...lines,
    "", "Site visits by place", ...placeLines].join("\n"));
}

// Time zones that point to one US state or territory.
const US_PLACES = {
  "America/Phoenix": "Arizona", "Pacific/Honolulu": "Hawaii", "America/Boise": "Idaho",
  "America/Detroit": "Michigan", "America/Menominee": "Michigan", "America/Louisville": "Kentucky",
  "America/Puerto_Rico": "Puerto Rico", "America/St_Thomas": "US Virgin Islands",
  "Pacific/Guam": "Guam", "Pacific/Saipan": "Northern Mariana Islands", "Pacific/Pago_Pago": "American Samoa"
};
// Time zones shared by several US states.
const US_ZONES = {
  "America/New_York": "Eastern time", "America/Chicago": "Central time",
  "America/Denver": "Mountain time", "America/Los_Angeles": "Pacific time"
};
// Countries for common time zones elsewhere (others show as region and city).
const COUNTRIES = {
  Toronto: "Canada", Montreal: "Canada", Vancouver: "Canada", Edmonton: "Canada", Winnipeg: "Canada",
  Halifax: "Canada", St_Johns: "Canada", Regina: "Canada", Moncton: "Canada", Whitehorse: "Canada",
  Mexico_City: "Mexico", Monterrey: "Mexico", Cancun: "Mexico", Tijuana: "Mexico", Merida: "Mexico",
  Chihuahua: "Mexico", Hermosillo: "Mexico", Mazatlan: "Mexico", Matamoros: "Mexico",
  Sao_Paulo: "Brazil", Buenos_Aires: "Argentina", Bogota: "Colombia", Lima: "Peru", Santiago: "Chile",
  London: "United Kingdom", Dublin: "Ireland", Paris: "France", Berlin: "Germany", Madrid: "Spain",
  Rome: "Italy", Amsterdam: "Netherlands", Brussels: "Belgium", Zurich: "Switzerland", Vienna: "Austria",
  Stockholm: "Sweden", Oslo: "Norway", Copenhagen: "Denmark", Helsinki: "Finland", Warsaw: "Poland",
  Prague: "Czechia", Lisbon: "Portugal", Athens: "Greece", Kyiv: "Ukraine", Kiev: "Ukraine",
  Calcutta: "India", Kolkata: "India", Shanghai: "China", Hong_Kong: "Hong Kong", Tokyo: "Japan",
  Seoul: "South Korea", Singapore: "Singapore", Manila: "Philippines", Jakarta: "Indonesia",
  Bangkok: "Thailand", Taipei: "Taiwan", Dubai: "United Arab Emirates", Johannesburg: "South Africa",
  Lagos: "Nigeria", Nairobi: "Kenya", Cairo: "Egypt", Auckland: "New Zealand",
  Sydney: "Australia", Melbourne: "Australia", Brisbane: "Australia", Perth: "Australia",
  Adelaide: "Australia", Hobart: "Australia", Darwin: "Australia"
};

// Turns a time zone like "America/Indiana/Indianapolis" into a rough place like "US: Indiana".
function placeFromTimeZone(tz) {
  if (!tz) return "";
  if (US_PLACES[tz]) return "US: " + US_PLACES[tz];
  if (US_ZONES[tz]) return "US: " + US_ZONES[tz];
  if (/^America\/Indiana\//.test(tz)) return "US: Indiana";
  if (/^America\/Kentucky\//.test(tz)) return "US: Kentucky";
  if (/^America\/North_Dakota\//.test(tz)) return "US: North Dakota";
  if (/^America\/(Anchorage|Juneau|Sitka|Nome|Yakutat|Metlakatla|Adak)$/.test(tz)) return "US: Alaska";
  const parts = tz.split("/");
  const city = parts[parts.length - 1];
  if (COUNTRIES[city]) return COUNTRIES[city];
  if (parts.length < 2) return tz;
  return parts[0] + " (" + city.replace(/_/g, " ") + ")";
}

function out(text) {
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.TEXT);
}
