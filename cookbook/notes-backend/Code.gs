/**
 * Acree Family Cookbook: notes approval list.
 * Receives notes from the cookbook page, files them in a Google Sheet,
 * emails the owner, and gives the page back only the rows ticked Approved.
 * A note may carry up to MAX_PHOTOS photos; the page learns the limit from doGet.
 * Deploy as a web app: Execute as "Me", Who has access "Anyone".
 */
const BOOK_NAME = 'Acree Family Cookbook notes';
const PHOTO_FOLDER = 'Acree Family Cookbook note photos';
const DAILY_LIMIT = 40;          // most notes accepted in one day
const MAX_TEXT = 1200;           // characters in a note
const MAX_PHOTO_B64 = 1400000;   // about 1 MB of photo
const MAX_PHOTOS = 4;            // photos kept per note
const RECIPES = [
  ['blueberry-banana-muffins', 'Blueberry banana muffins'],
  ['rosemary-grissini', 'Rosemary grissini'],
  ['fluffy-dinner-rolls', 'Fluffy dinner rolls'],
  ['perfect-yeast-doughnuts', 'Perfect yeast doughnuts'],
  ['roasted-butter-herb-turkey', 'Roasted butter herb turkey'],
  ['sweet-and-sour-chicken', 'Sweet and sour chicken'],
  ['potato-soup', 'Acree family potato soup']
];
// Notes columns: A Approved, B Date, C Recipe, D Name, E Kind, F Vote, G Note, H Photo, I Recipe id, J Photo ids (Drive file ids joined with commas)

function book_() {
  const props = PropertiesService.getScriptProperties();
  let ss = null;
  const id = props.getProperty('sheet');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (ss) return ss;
  ss = SpreadsheetApp.create(BOOK_NAME);
  props.setProperty('sheet', ss.getId());
  const notes = ss.getSheets()[0];
  notes.setName('Notes');
  notes.appendRow(['Approved', 'Date', 'Recipe', 'Name', 'Kind', 'Vote', 'Note', 'Photo', 'Recipe id', 'Photo id']);
  notes.setFrozenRows(1);
  notes.getRange('A1:J1').setFontWeight('bold');
  notes.setColumnWidth(7, 420);
  notes.getRange('G:G').setWrap(true);
  notes.hideColumns(9, 2);
  const rec = ss.insertSheet('Recipes');
  rec.appendRow(['Recipe id', 'Recipe', 'Status']);
  rec.setFrozenRows(1);
  rec.getRange('A1:C1').setFontWeight('bold');
  RECIPES.forEach(function (r) { rec.appendRow([r[0], r[1], 'testing']); });
  rec.getRange('C2:C200').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(['testing', 'family-approved'], true).build());
  rec.setColumnWidth(2, 260);
  return ss;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function clean_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s;   // never let a note run as a spreadsheet formula
  return s;
}
function day_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v || '').slice(0, 10);
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.website) return out_({ ok: true });                       // filled only by bots
    const recipe = String(d.recipe || '');
    if (!/^[a-z0-9-]{1,60}$/.test(recipe)) return out_({ ok: false, error: 'Unknown recipe.' });
    const by = clean_(d.by, 40), text = clean_(d.text, MAX_TEXT);
    if (!by || !text) return out_({ ok: false, error: 'A name and a note are both needed.' });
    const kind = d.kind === 'suggestion' ? 'Suggestion' : 'How it turned out';
    const vote = d.vote === 'up' ? 'Make again' : d.vote === 'down' ? 'Needs work' : '';
    const photos = (Array.isArray(d.photos) && d.photos.length ? d.photos : [d.photo])
      .filter(function (p) { return typeof p === 'string' && p; }).slice(0, MAX_PHOTOS);
    if (photos.some(function (p) { return p.length > MAX_PHOTO_B64; }))
      return out_({ ok: false, error: 'One of the photos is too large.' });

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const ss = book_(), notes = ss.getSheetByName('Notes'), rec = ss.getSheetByName('Recipes');
      const today = day_(new Date());
      const rows = notes.getLastRow() > 1 ? notes.getRange(2, 2, notes.getLastRow() - 1, 1).getValues() : [];
      if (rows.filter(function (r) { return day_(r[0]) === today; }).length >= DAILY_LIMIT)
        return out_({ ok: false, error: 'Too many notes today. Please try again tomorrow.' });

      let title = '';
      const list = rec.getLastRow() > 1 ? rec.getRange(2, 1, rec.getLastRow() - 1, 2).getValues() : [];
      list.forEach(function (r) { if (r[0] === recipe) title = r[1]; });
      if (!title) { title = clean_(d.title, 80) || recipe; rec.appendRow([recipe, title, 'testing']); }

      const ids = [], urls = [];
      if (photos.length) {
        const props = PropertiesService.getScriptProperties();
        let folder = null;
        const fid = props.getProperty('folder');
        if (fid) { try { folder = DriveApp.getFolderById(fid); } catch (err) { folder = null; } }
        if (!folder) { folder = DriveApp.createFolder(PHOTO_FOLDER); props.setProperty('folder', folder.getId()); }
        photos.forEach(function (p, i) {
          const blob = Utilities.newBlob(Utilities.base64Decode(p), 'image/jpeg', recipe + '-' + today + '-' + Date.now() + '-' + (i + 1) + '.jpg');
          const file = folder.createFile(blob);
          ids.push(file.getId());
          urls.push(file.getUrl());
        });
      }
      const photoCell = urls.length === 1 ? '=HYPERLINK("' + urls[0] + '","View photo")' : '';
      notes.appendRow([false, today, title, by, kind, vote, text, photoCell, recipe, ids.join(',')]);
      const row = notes.getLastRow();
      notes.getRange(row, 1).insertCheckboxes();
      if (urls.length > 1) {                                      // several photos: one link per line in column H
        try {
          const labels = urls.map(function (u, i) { return 'Photo ' + (i + 1); });
          const rt = SpreadsheetApp.newRichTextValue().setText(labels.join('\n'));
          let pos = 0;
          labels.forEach(function (l, i) { rt.setLinkUrl(pos, pos + l.length, urls[i]); pos += l.length + 1; });
          notes.getRange(row, 8).setRichTextValue(rt.build()).setWrap(true);
        } catch (err) {                                           // the note is already saved; fall back to plain links
          try { notes.getRange(row, 8).setValue(urls.join('\n')); } catch (err2) { /* ids are still in column J */ }
        }
      }

      try {
        MailApp.sendEmail(Session.getEffectiveUser().getEmail(),
          'Cookbook note waiting: ' + title,
          by + ' left a note on ' + title + ' (' + kind + (vote ? ', ' + vote : '') + '):\n\n' + text +
          (ids.length ? '\n\n' + (ids.length === 1 ? 'A photo is attached to the row.' : ids.length + ' photos are attached to the row.') : '') +
          '\n\nTick the Approved box on its row to publish it:\n' + ss.getUrl());
      } catch (err) { /* the note is saved even if the email fails */ }
    } finally { lock.releaseLock(); }
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: 'The note could not be saved.' });
  }
}

function doGet(e) {
  try {
    const ss = book_(), notes = ss.getSheetByName('Notes'), rec = ss.getSheetByName('Recipes');
    const rows = notes.getLastRow() > 1 ? notes.getRange(2, 1, notes.getLastRow() - 1, 10).getValues() : [];
    const approved = rows.filter(function (r) { return r[0] === true; });

    const want = e && e.parameter && e.parameter.photo;
    if (want) {                                                   // one photo, only if its note is approved
      if (!approved.some(function (r) { return String(r[9] || '').split(',').indexOf(want) >= 0; })) return out_({ ok: false });
      const b = DriveApp.getFileById(want).getBlob();
      return out_({ ok: true, data: 'data:image/jpeg;base64,' + Utilities.base64Encode(b.getBytes()) });
    }

    const res = { ok: true, max_photos: MAX_PHOTOS, notes: {}, votes: {}, status: {} };
    approved.forEach(function (r) {
      const id = r[8], pids = String(r[9] || '').split(',').filter(function (x) { return x; });
      (res.notes[id] = res.notes[id] || []).push({
        date: day_(r[1]), by: String(r[3]), kind: String(r[4]), vote: String(r[5]), text: String(r[6]), photos: pids, photo: pids[0] || '' });
      const v = res.votes[id] = res.votes[id] || { up: 0, down: 0 };
      if (r[5] === 'Make again') v.up++; else if (r[5] === 'Needs work') v.down++;
    });
    Object.keys(res.notes).forEach(function (k) { res.notes[k].reverse(); });
    const list = rec.getLastRow() > 1 ? rec.getRange(2, 1, rec.getLastRow() - 1, 3).getValues() : [];
    list.forEach(function (r) { if (r[0]) res.status[r[0]] = String(r[2] || ''); });
    return out_(res);
  } catch (err) {
    return out_({ ok: false });
  }
}
