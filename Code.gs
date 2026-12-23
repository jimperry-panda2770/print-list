/**
 * Print List: the Google side.
 * Paste this whole file into Extensions > Apps Script in your Google Sheet,
 * run "setup" once, then deploy it as a web app. See SETUP.md.
 *
 * You never need to edit this file. Names, codes and colors live in the Sheet.
 */

var LIMITS = {
  maxQuantity: 20,        // most copies in one request
  maxOpenPerChild: 30,    // most unfinished requests per child
  maxNote: 140,
  maxName: 80,
  minCode: 6,             // shorter codes are refused
  failsAllowed: 10,       // wrong codes allowed...
  failWindowSec: 15 * 60, // ...before sign-in pauses for this long
  rememberDays: 90,       // "keep me signed in", child
  rememberDaysParent: 30, // "keep me signed in", parent
  shortHours: 2,          // when "keep me signed in" is off
  finishedShown: 50
};

var REQUEST_COLUMNS = ['ID', 'Added', 'Person', 'Print number', 'Name', 'Link', 'Quantity',
  'Color', 'Note', 'Status', 'Printed', 'Parent note', 'Updated'];
var STATUS = { REQUESTED: 'Requested', QUEUED: 'Queued', DONE: 'Done', DECLINED: 'Declined' };

var DEFAULT_COLORS = [
  ['Any color', '', true], ['As shown', '', true],
  ['Black', '#1c1c1c', true], ['White', '#ffffff', true], ['Gray', '#8a8f94', true],
  ['Red', '#c92a2a', true], ['Orange', '#f07416', true], ['Yellow', '#f5c800', true],
  ['Green', '#2b8a3e', true], ['Blue', '#1f5fd0', true], ['Purple', '#7540b8', true],
  ['Pink', '#f07fb0', true], ['Brown', '#7a4a2a', true]
];

/* ---------- One-time setup ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Print List')
    .addItem('Sign everyone out', 'signEveryoneOut')
    .addToUi();
}

/** Run once. Safe to run again: it never overwrites existing tabs. */
function setup() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var props = PropertiesService.getScriptProperties();
  props.setProperty('SHEET_ID', book.getId());
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', newSecret_());

  if (!book.getSheetByName('People')) {
    var people = book.insertSheet('People');
    people.getRange('A:C').setNumberFormat('@'); // plain text keeps leading zeros
    people.getRange(1, 1, 5, 4).setValues([
      ['Name', 'Code', 'Role', 'Active'],
      ['Child 1', randomDigits_(6), 'Child', true],
      ['Child 2', randomDigits_(6), 'Child', true],
      ['Child 3', randomDigits_(6), 'Child', true],
      ['Parent', randomDigits_(8), 'Parent', true]
    ]);
    people.getRange('C2:C50').setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(['Child', 'Parent'], true).build());
    people.getRange('D2:D50').insertCheckboxes();
    people.getRange('D2:D5').setValue(true);
    people.setFrozenRows(1);
  }
  if (!book.getSheetByName('Colors')) {
    var colors = book.insertSheet('Colors');
    colors.getRange('A:B').setNumberFormat('@');
    colors.getRange(1, 1, 1, 3).setValues([['Color', 'Swatch', 'Available']]);
    colors.getRange(2, 1, DEFAULT_COLORS.length, 3).setValues(DEFAULT_COLORS);
    colors.getRange('C2:C50').insertCheckboxes();
    colors.getRange(2, 3, DEFAULT_COLORS.length, 1).setValue(true);
    colors.setFrozenRows(1);
  }
  if (!book.getSheetByName('Requests')) {
    var requests = book.insertSheet('Requests');
    // Plain text so a typed name can never become a formula or a date.
    ['A:A', 'C:F', 'H:J', 'L:L'].forEach(function (a1) { requests.getRange(a1).setNumberFormat('@'); });
    requests.getRange(1, 1, 1, REQUEST_COLUMNS.length).setValues([REQUEST_COLUMNS]);
    requests.setFrozenRows(1);
  }
  book.toast('Setup finished. Open the People tab to set names and codes.', 'Print List', 10);
}

/** Changes the signing key, so every device has to enter its code again. */
function signEveryoneOut() {
  PropertiesService.getScriptProperties().setProperty('SECRET', newSecret_());
  SpreadsheetApp.getActiveSpreadsheet().toast('Everyone will need to enter their code again.', 'Print List', 8);
}

/* ---------- Web entry points ---------- */

function doGet() {
  return json_({ ok: true, message: 'Print List is running.' });
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents || '';
    if (raw.length > 5000) fail_('bad', 'That request is too long.');
    var body;
    try { body = JSON.parse(raw); } catch (err) { fail_('bad', 'That request could not be read.'); }
    if (!body || typeof body !== 'object') fail_('bad', 'That request could not be read.');
    return json_(handle_(body));
  } catch (err) {
    if (err && err.printList) return json_({ ok: false, code: err.code, message: err.message });
    console.error(err && err.stack || err); // details stay in your script log
    return json_({ ok: false, code: 'server', message: 'Something went wrong in the Google Sheet script. Try again.' });
  }
}

function handle_(body) {
  if (body.action === 'login') return withLock_(function () { return login_(body); });

  var actions = { list: null, add: add_, edit: edit_, cancel: cancel_, status: status_, printed: printed_ };
  if (!Object.prototype.hasOwnProperty.call(actions, body.action)) fail_('bad', 'Unknown action.');

  var me = whoIs_(body.token);
  if (body.action === 'list') return view_(me);
  return withLock_(function () {
    var extra = actions[body.action](me, body) || {};
    var out = view_(me);
    Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
    return out;
  });
}

/* ---------- Sign-in ---------- */

function login_(body) {
  var role = body.role === 'Parent' ? 'Parent' : 'Child';
  var cache = CacheService.getScriptCache();
  var key = 'fails_' + role; // counted separately, so kids can't lock a parent out
  var fails = Number(cache.get(key) || 0);
  if (fails >= LIMITS.failsAllowed) fail_('locked', 'Too many wrong codes. Wait 15 minutes, then try again.');

  var code = normalCode_(body.code);
  var found = code.length < LIMITS.minCode ? [] : people_().filter(function (p) {
    return p.role === role && p.code.length >= LIMITS.minCode && same_(p.code, code);
  });
  if (found.length > 1) fail_('setup', 'Two people have the same code. A parent needs to change one in the Sheet.');
  if (!found.length) {
    cache.put(key, String(fails + 1), LIMITS.failWindowSec);
    fail_('code', role === 'Parent' ? 'That PIN did not match. Check it and try again.'
      : 'That code did not match. Check it and try again.');
  }

  var person = found[0];
  var hours = body.remember === true
    ? 24 * (role === 'Parent' ? LIMITS.rememberDaysParent : LIMITS.rememberDays) : LIMITS.shortHours;
  var payload = Utilities.base64EncodeWebSafe(JSON.stringify({
    n: person.name, r: person.role, x: Date.now() + hours * 3600000, f: fingerprint_(person)
  }), Utilities.Charset.UTF_8);
  var out = view_(person);
  out.token = payload + '.' + sign_(payload);
  return out;
}

/** Checks the signed token and that the person's code is unchanged and still active. */
function whoIs_(token) {
  var parts = String(token || '').split('.');
  var again = 'Please enter your code again.';
  if (parts.length !== 2 || !same_(sign_(parts[0]), parts[1])) fail_('auth', again);
  var t;
  try {
    t = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString('UTF-8'));
  } catch (err) { fail_('auth', again); }
  if (!(t.x > Date.now())) fail_('auth', again);
  var person = people_().filter(function (p) { return p.name === t.n && p.role === t.r; })[0];
  if (!person || !same_(fingerprint_(person), String(t.f))) fail_('auth', again);
  return person;
}

function people_() {
  return rows_('People', 4).map(function (r) {
    return {
      name: clean_(r[0], 40), code: normalCode_(r[1]),
      role: String(r[2]).trim() === 'Parent' ? 'Parent' : 'Child', active: r[3] === true
    };
  }).filter(function (p) { return p.name && p.code && p.active; });
}

function normalCode_(v) { return String(v == null ? '' : v).replace(/\s+/g, '').toUpperCase().slice(0, 64); }
function fingerprint_(p) { return sign_('person|' + p.role + '|' + p.name + '|' + p.code).slice(0, 22); }

function sign_(text) {
  var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!secret) fail_('setup', 'Setup is not finished. Run "setup" in the script first.');
  return Utilities.base64EncodeWebSafe(
    Utilities.computeHmacSha256Signature(text, secret, Utilities.Charset.UTF_8));
}

function same_(a, b) {
  a = String(a); b = String(b);
  var diff = a.length ^ b.length;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

/* ---------- Actions ---------- */

function add_(me, body) {
  var id = String(body.id || '');
  if (!/^[A-Za-z0-9-]{16,40}$/.test(id)) fail_('bad', 'That request could not be read.');
  var all = requests_();
  // A retry after a dropped connection must not add the same thing twice.
  if (all.some(function (r) { return r.id === id; })) return {};

  var number = String(body.number || '');
  if (!/^[1-9]\d{0,9}$/.test(number)) fail_('field', 'That does not look like a MakerWorld link.');
  var name = clean_(body.name, LIMITS.maxName) || 'Model ' + number;
  var quantity = quantity_(body.quantity, 1);
  var color = color_(body.color);
  var note = clean_(body.note, LIMITS.maxNote);

  var open = all.filter(function (r) {
    return r.person === me.name && (r.status === STATUS.REQUESTED || r.status === STATUS.QUEUED);
  });
  var twin = open.filter(function (r) { return r.number === number && r.color === color; })[0];
  if (twin && body.ifListed !== 'new') {
    if (body.ifListed !== 'more') return { listed: publicItem_(twin) };
    if (me.role !== 'Parent' && twin.status !== STATUS.REQUESTED) fail_('stale', 'That one was already approved. Add it as a new request instead.');
    twin.quantity = quantity_(twin.quantity + quantity, 1);
    save_(twin);
    return {};
  }
  if (me.role !== 'Parent' && open.length >= LIMITS.maxOpenPerChild) {
    fail_('full', 'You have ' + LIMITS.maxOpenPerChild + ' requests waiting. Cancel one before you add another.');
  }

  var slug = String(body.slug || '').toLowerCase();
  if (slug.length > 120 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) slug = '';
  var now = new Date();
  sheet_('Requests').appendRow(toRow_({
    id: id, added: now, person: me.name, number: number, name: name,
    // Rebuilt from the number, so the list can only ever link to MakerWorld.
    link: 'https://makerworld.com/en/models/' + number + (slug ? '-' + slug : ''),
    quantity: quantity, color: color, note: note,
    status: me.role === 'Parent' ? STATUS.QUEUED : STATUS.REQUESTED,
    printed: 0, parentNote: '', updated: now
  }));
}

function edit_(me, body) {
  var r = mine_(me, body);
  if (me.role !== 'Parent' && r.status !== STATUS.REQUESTED) fail_('stale', 'A parent already looked at that one, so it can no longer be changed.');
  r.quantity = quantity_(body.quantity, Math.max(1, r.printed));
  if (body.color !== r.color) r.color = color_(body.color);
  r.note = clean_(body.note, LIMITS.maxNote);
  if (clean_(body.name, LIMITS.maxName)) r.name = clean_(body.name, LIMITS.maxName);
  if (r.status === STATUS.QUEUED && r.printed >= r.quantity) r.status = STATUS.DONE;
  else if (r.status === STATUS.DONE && r.printed < r.quantity) r.status = STATUS.QUEUED;
  save_(r);
}

function cancel_(me, body) {
  var r = mine_(me, body);
  if (me.role !== 'Parent' && r.status !== STATUS.REQUESTED) fail_('stale', 'A parent already looked at that one, so it can no longer be canceled.');
  sheet_('Requests').deleteRow(r.row);
}

function status_(me, body) {
  parentOnly_(me);
  var r = mine_(me, body);
  if ([STATUS.REQUESTED, STATUS.QUEUED, STATUS.DECLINED].indexOf(body.status) < 0) fail_('bad', 'Unknown status.');
  if (r.status === STATUS.DONE && body.status === STATUS.QUEUED) r.printed = 0; // "Print again"
  r.status = body.status;
  r.parentNote = body.status === STATUS.DECLINED ? clean_(body.parentNote, LIMITS.maxNote) : '';
  save_(r);
}

function printed_(me, body) {
  parentOnly_(me);
  var r = mine_(me, body);
  if (r.status !== STATUS.QUEUED && r.status !== STATUS.DONE) fail_('stale', 'That one is not in the queue anymore.');
  var n = Number(body.printed);
  if (Math.floor(n) !== n || n < 0 || n > r.quantity) fail_('field', 'That printed count is out of range.');
  r.printed = n;
  r.status = n >= r.quantity ? STATUS.DONE : STATUS.QUEUED;
  save_(r);
}

/* ---------- Reading and checking ---------- */

/** What this person may see: a parent sees everything, a child sees only their own. */
function view_(me) {
  var all = requests_().filter(function (r) { return me.role === 'Parent' || r.person === me.name; });
  var open = all.filter(function (r) { return r.status === STATUS.REQUESTED || r.status === STATUS.QUEUED; });
  var closed = all.filter(function (r) { return r.status === STATUS.DONE || r.status === STATUS.DECLINED; })
    .sort(function (a, b) { return b.updated - a.updated; }).slice(0, LIMITS.finishedShown);
  return {
    ok: true, me: { name: me.name, role: me.role },
    items: open.concat(closed).map(publicItem_), colors: colors_(),
    limits: { maxQuantity: LIMITS.maxQuantity, maxNote: LIMITS.maxNote, maxName: LIMITS.maxName }
  };
}

function publicItem_(r) {
  return {
    id: r.id, added: r.added ? r.added.toISOString() : '', person: r.person, number: r.number, name: r.name,
    link: r.link, quantity: r.quantity, color: r.color, note: r.note, status: r.status,
    printed: r.printed, parentNote: r.parentNote, updated: r.updated ? r.updated.toISOString() : ''
  };
}

function requests_() {
  return rows_('Requests', REQUEST_COLUMNS.length).map(function (v, i) {
    return {
      row: i + 2, id: String(v[0]), added: date_(v[1]), person: String(v[2]), number: String(v[3]),
      name: String(v[4]), link: String(v[5]), quantity: Number(v[6]) || 1, color: String(v[7]),
      note: String(v[8]), status: String(v[9]), printed: Number(v[10]) || 0,
      parentNote: String(v[11]), updated: date_(v[12])
    };
  }).filter(function (r) { return r.id; });
}

function mine_(me, body) {
  var r = requests_().filter(function (x) { return x.id === String(body.id); })[0];
  // Same answer for "gone" and "not yours", so nothing leaks between children.
  if (!r || (me.role !== 'Parent' && r.person !== me.name)) fail_('gone', 'That request is no longer on the list.');
  return r;
}

function parentOnly_(me) { if (me.role !== 'Parent') fail_('denied', 'Only a parent can do that.'); }

function quantity_(v, least) {
  var n = Number(v);
  if (Math.floor(n) !== n || n < least || n > LIMITS.maxQuantity) {
    fail_('field', 'Choose a quantity from ' + least + ' to ' + LIMITS.maxQuantity + '.');
  }
  return n;
}

function colors_() {
  return rows_('Colors', 3).filter(function (r) { return String(r[0]).trim() && r[2] === true; })
    .map(function (r) {
      var hex = String(r[1]).trim();
      return { name: clean_(r[0], 30), hex: /^#[0-9a-f]{6}$/i.test(hex) ? hex : '' };
    });
}

function color_(v) {
  var match = colors_().filter(function (c) { return c.name === v; })[0];
  if (!match) fail_('field', 'That color is not available right now. Pick another one.');
  return match.name;
}

/** One line of plain text: no control or text-direction characters, and a length limit. */
function clean_(v, max) {
  return String(v == null ? '' : v)
    .replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u2028-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, max);
}

/* ---------- Sheet helpers ---------- */

function toRow_(r) {
  return [r.id, r.added, r.person, r.number, r.name, r.link, r.quantity, r.color, r.note,
    r.status, r.printed, r.parentNote, r.updated].map(cell_);
}
/** Text that starts like a formula is stored as text. */
function cell_(v) { return typeof v === 'string' && /^[=+\-@']/.test(v) ? "'" + v : v; }

function save_(r) {
  r.updated = new Date();
  sheet_('Requests').getRange(r.row, 1, 1, REQUEST_COLUMNS.length).setValues([toRow_(r)]);
}

function sheet_(name) {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  var sheet = id && SpreadsheetApp.openById(id).getSheetByName(name);
  if (!sheet) fail_('setup', 'Setup is not finished. The "' + name + '" tab is missing from the Sheet.');
  return sheet;
}

function rows_(name, width) {
  var sheet = sheet_(name);
  var last = sheet.getLastRow();
  return last < 2 ? [] : sheet.getRange(2, 1, last - 1, width).getValues();
}

function date_(v) {
  var d = v instanceof Date ? v : new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

function withLock_(work) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) fail_('busy', 'Someone else is saving right now. Try again.');
  try {
    var out = work();
    SpreadsheetApp.flush();
    return out;
  } finally { lock.releaseLock(); }
}

function newSecret_() { return Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid(); }
function randomDigits_(n) {
  var hex = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var out = '';
  for (var i = 0; out.length < n && i + 4 <= hex.length; i += 4) out += parseInt(hex.substr(i, 4), 16) % 10;
  return out;
}
function fail_(code, message) { var e = new Error(message); e.printList = true; e.code = code; throw e; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
