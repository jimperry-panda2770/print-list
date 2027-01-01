'use strict';
(() => {
  // The version and update notes are in version.js. Feedback, updates, Help search and read aloud are in kit.js.
  const APP = self.APP;
  if (window.top !== window.self) { document.body.textContent = 'Open Print List in its own tab.'; return; }

  /* ---------- Small helpers ---------- */
  const $ = (id) => document.getElementById(id);
  // All text goes in as text, never as HTML, so nothing typed by anyone can run as code.
  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...kids.flat().filter((x) => x != null && x !== false));
    return el;
  }
  const btn = (text, onclick, cls = '', more = {}) => h('button', { type: 'button', class: 'btn ' + cls, onclick, ...more }, text);
  const box = {
    get(area, k) { try { return JSON.parse(area.getItem('printlist.' + k)); } catch { return null; } },
    set(area, k, v) { try { v == null ? area.removeItem('printlist.' + k) : area.setItem('printlist.' + k, JSON.stringify(v)); } catch { /* storage is off */ } },
  };
  function newId() {
    const b = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  }

  // The small message at the bottom. kind: 'good' something was saved, 'bad' a problem that stays until closed, or nothing
  let noticeTimer;
  const lift = (n) => { if (!n.showPopover || !n.firstChild) return; try { if (n.matches(':popover-open')) n.hidePopover(); n.showPopover(); } catch { /* still shows, just under a form */ } };
  for (const k of ['role', 'aria-live']) $('notice').removeAttribute(k); // hear() reads it out instead, so it isn't read twice
  $('notice').setAttribute('popover', 'manual');
  function quiet() {
    clearTimeout(noticeTimer);
    const n = $('notice');
    try { if (n.hidePopover && n.matches(':popover-open')) n.hidePopover(); } catch { /* not open */ }
    n.replaceChildren(); n.className = 'notice';
  }
  function say(text, kind) {
    quiet();
    const n = $('notice');
    n.className = 'notice' + (kind ? ' ' + kind : '');
    n.append(...[kind === 'good' ? icon('Printed') : kind === 'bad' ? icon('Late') : null, h('span', {}, text), kind === 'bad' ? btn('Close', () => { quiet(); const t = document.querySelector('h1'); if (t) t.focus(); }) : null].filter(Boolean));
    lift(n); // above any form that is open
    hear(text);
    if (kind !== 'bad') noticeTimer = setTimeout(quiet, kind === 'good' ? 4000 : 8000);
  }

  // Spoken by a screen reader only
  const heard = h('div', { class: 'sr', role: 'status' });
  document.body.append(heard);
  function hear(text) { heard.textContent = ''; setTimeout(() => { heard.textContent = text; }, 60); }

  const SVG = { review: 'M4 5h16v11H4zM8 20h8M9 10l2 2l4-4', approved: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M8 12l3 3l5-6', queue: 'M4 6h16M4 12h16M4 18h10', add: 'M12 5v14M5 12h14', more: 'M5 12h.1M12 12h.1M19 12h.1',
    mine: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3', calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', finished: 'M4 12l6 6L20 6', costs: 'M12 3v18M16.5 7.5c-1-1.3-2.5-1.8-4.5-1.8c-2.6 0-4.3 1.2-4.3 3c0 4.2 9 2.3 9 6.6c0 1.9-1.8 3.1-4.6 3.1c-2.2 0-4-.7-5-2.2', invoices: 'M6 3h12v18l-3-2l-3 2l-3-2l-3 2zM9 8h6M9 12h6',
    refresh: 'M20 5v5h-5M20 10a8.2 8.2 0 1 0 .3 4', Search: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L21 21', look: 'M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.6-2.2c-.5-1.5.4-2.8 2-2.8h2.2c2 0 3.2-1.4 3.2-3.5c0-5.300-4-9.500-9-9.500M7.5 11.5h.1M10.5 7.5h.1M15.5 8h.1', dots: 'M12 5h.1M12 12h.1M12 19h.1', Help: 'M12 2.8a9.2 9.2 0 1 0 0 18.4a9.2 9.2 0 1 0 0-18.4M9.3 9.4a2.8 2.8 0 1 1 4.1 2.5c-.9.5-1.4 1-1.4 2M12 17v.1', Feedback: 'M4 4h16v12h-9l-5 4v-4h-2z',
    Settings: 'M10.1 5.1L10.3 2.3L13.7 2.3L13.9 5.1L15.5 5.7L17.7 4.0L20.0 6.3L18.3 8.5L18.9 10.1L21.7 10.3L21.7 13.7L18.9 13.9L18.3 15.5L20.0 17.7L17.7 20.0L15.5 18.3L13.9 18.9L13.7 21.7L10.3 21.7L10.1 18.9L8.5 18.3L6.3 20.0L4.0 17.7L5.7 15.5L5.1 13.9L2.3 13.7L2.3 10.3L5.1 10.1L5.7 8.5L4.0 6.3L6.3 4.0L8.5 5.7zM12 8.9a3.1 3.1 0 1 0 0 6.2a3.1 3.1 0 1 0 0-6.2', 'Sign out': 'M10 4h-5v16h5M10 12h11M17 8l4 4l-4 4',
    Queued: 'M4 6h16M4 12h16M4 18h16', Scheduled: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3 3', Printing: 'M8 3h8v6l-4 5l-4-5zM4 20h16',
    Up: 'M6 15l6-6 6 6', Down: 'M6 9l6 6 6-6', Printed: 'M4 12l6 6L20 6', Failed: 'M5 5l14 14M19 5L5 19', Late: 'M12 4v10M12 19v.5', Clash: 'M4 8h11M9 16h11M12 4v16', Quiet: 'M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5z' };
  function icon(name) {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ico'); s.setAttribute('aria-hidden', 'true');
    s.setAttribute('data-safe', ''); p.setAttribute('d', SVG[name]); s.append(p);
    return s;
  }

  /* ---------- The picture for feedback ---------- */
  // The app's own words that never change. Only these show in the picture, and only these name a pop-up in feedback. Everything else is covered.
  // A new heading or button is covered until it's added here. Never add a name, a model, an amount, a date or anything a person typed.
  const FIXED = new Set(['Loading your list', 'The list did not load', 'Setup is not finished', 'Sign in', 'Who is this?', 'Your code', 'Admin PIN', 'Show', 'Hide', 'Help', 'Put it on your phone', 'Try again', 'Sign out', 'Sign out?', 'Stay signed in',
    'Add', 'Requests', 'Review', 'Approved', 'Queue', 'Calendar', 'Finished', 'Costs', 'Invoices', 'Search', 'Settings', 'More', 'My requests', 'To review', 'Print queue', 'Quick list', 'All feedback', 'My feedback', 'Colors and text size', 'Add a print', 'Add a request', 'New invoice',
    'For you to do', 'What\u2019s new', 'Vote on ideas', 'More of our apps', 'About this app', 'Refresh the list', 'Finish setting up', 'Continue setup', 'Hide this', 'Canceled by clients', 'OK, got it', 'Print requests', 'New reply', 'Show me how', 'Later',
    'Approve', 'Approve all', 'Preview', 'Queued', 'Scheduled', 'Printing', 'Printed', 'Failed', 'Change', 'Back to review', 'Print it again', 'Replace what you started?', 'Keep it', 'Replace it', 'How many came out?', 'The missing copies', 'Save', 'Mark as printed', 'Mark printed', 'Mark all printed', 'Mark batch printed', 'Print failed', 'Batch failed', 'Start printing', 'Copy number', 'Copy', 'Choose printer', 'Change printer', 'Schedule', 'Change time', 'Change order', 'Print next', 'Printers that work', 'Add estimate', 'Change estimate', 'Change status', 'Back to Approved', 'Cancel', 'Cancel request', 'Delete', 'No thanks', 'Fix name', 'License', 'What fits next', 'Could start sooner', 'Move',
    'To review', 'Waiting for review', 'Canceled', 'Declined', 'Not this time', 'Failed, will try again', 'It\u2019s printing', 'It\u2019s printed', 'Print failed, needs queuing again', 'Needs cost', 'Time conflict', 'In quiet time', 'Past its date', 'New', 'Sent', 'Planned', 'Done', 'Not now',
    'For', 'Quantity', 'Color', 'Print number', 'Print time', 'Printed before', 'Your cost', 'Invoice', 'Also wanted by', 'Printer', 'When', 'Quiet time', 'Can also use', 'Batch', 'Copies', 'Client', 'Created', 'Total due', 'Paid', 'Cost',
    'Filter', 'Clear filters', 'Status', 'Month', 'List', 'This month', 'Printer times', 'Search older prints', 'Name or number', 'Search my requests', 'Reply', 'Send feedback', 'Tick all', 'Undo', 'Clear', 'Just marked printed',
    'Find a print on MakerWorld', 'MakerWorld link', 'Paste link', 'Who is it for?', 'Name', 'How many?', 'Note (optional)', 'Add to Approved', 'Send request',
    'Enter cost', 'Reopen', 'Breakdown', 'Download (CSV)', 'Create invoice', 'Open', 'Mark paid', 'Mark unpaid', 'Void', 'Packing slip', 'Print or save as PDF', 'Back to invoices', 'Prints', 'Discount ($)', 'Extra charge ($)', 'How will they get it?', 'Printed from', 'Printed through',
    'Your sign-in', 'Printers', 'Clients', 'What you use', 'Scheduling', 'Rates', 'Memberships', 'Company', 'Run as a business', 'Edit', 'Edit rates', 'Edit company', 'Edit setup', 'Turn on', 'Turn off', 'New code', 'Retire', 'Bring back', 'Remove', 'Retired', 'Turned off', 'Mark unavailable', 'Available again', 'Change time off', 'Cancel time off', 'Add a printer', 'Add a client', 'Add a membership', 'Make', 'Model', 'Print type', 'Most copies', 'Right now', 'Price', 'Expected hours', 'Average watts', 'Contact', 'Billing', 'Google', 'PIN',
    'Color theme', 'Light or dark', 'Text size', 'Contrast', 'Approve these requests?', 'Add a printer first', 'Already on your list', 'Edit membership', 'Their code', 'Company and payments', 'Which printer?', 'More options', 'Estimated print time', 'Close', 'Save', 'Save changes', 'Save printer', 'Save client', 'Save rates', 'Save order', 'Save status', 'Save estimate', 'Add to queue', 'Finalize cost', 'Save for later', 'Skip', 'Next', 'Back', 'Finish later', 'Keep it', 'Keep the old one', 'Make a new code', 'Delete this feedback?', 'Your device', 'Install now',
    'Are these complete, or still printing?', 'Is this complete, or still printing?', 'Finished', 'Still printing', 'It failed', 'All finished', 'Your printers', 'Your rates', 'Your clients', 'What do you want to use?', 'Good start', 'You\u2019re ready', 'Walkthrough', 'Run setup', 'Print guide', 'How to queue a print']);
  // Marks what may show, by comparing whole texts. A choice that can be ticked stays covered, because a tick can be private.
  function markFixed(root) { for (const el of root.querySelectorAll('button, .btn, h1, h2, h3, h4, label:not(:has(input)), legend, summary > h2, .slim > strong, dt, .badge, .legend .chip, .spot > span:last-child, .line > span')) if (FIXED.has(el.textContent.trim())) el.setAttribute('data-safe', ''); }

  /* ---------- Saving: working.js covers the screen so nothing else can be tapped until it finishes ---------- */
  const cover = {
    on(text) { quiet(); Working.show(text, true); }, say(text) { Working.show(text, true); }, off() { if (Working.on) Working.off(); },
    done(text) { quiet(); Working.done(text); }
  };

  // A form the person is filling in, not counting the saving message
  const formOpen = () => document.querySelector('dialog[open]:not(.working)');

  /* ---------- MakerWorld links ---------- */
  // Accepts a link, share text that contains a link, or just the print number.
  function readLink(input) {
    const text = String(input || '').trim();
    if (/^#?[1-9]\d{3,9}$/.test(text)) return { number: text.replace('#', ''), slug: '', name: '' };
    for (const part of text.match(/(?:https?:\/\/)?(?:www\.)?makerworld\.com\/[^\s<>"']+/gi) || []) {
      let url;
      try { url = new URL(/^https?:/i.test(part) ? part : 'https://' + part); } catch { continue; }
      if (!/^(www\.)?makerworld\.com$/i.test(url.hostname)) continue;
      const m = url.pathname.match(/^\/(?:[a-z]{2}(?:-[a-z]{2,4})?\/)?models\/([1-9]\d{0,9})(?:-([^/]*))?\/?$/i);
      if (!m) continue;
      let slug = m[2] || '';
      try { slug = decodeURIComponent(slug); } catch { /* keep as is */ }
      const words = slug.replace(/[-_]+/g, ' ').trim();
      return { number: m[1], slug: /^[a-z0-9]+(-[a-z0-9]+)*$/i.test(slug) ? slug : '', name: words.replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase()).slice(0, 80) };
    }
    return null;
  }
  // Some MakerWorld links hold only a number. Text shared along with the link may still have the title in it.
  function titleIn(text) {
    const t = String(text || '').replace(/https?:\/\/\S+|(?:www\.)?makerworld\.com\S*/gi, ' ').replace(/\s+/g, ' ').trim();
    const quoted = t.match(/[“"「]([^”"」]{3,80})[”"」]/);
    const name = (quoted ? quoted[1] : t.replace(/\s*[-|–]\s*(free 3d print model\b.*|maker\s?world.*)$/i, '').replace(/^(hey,? )?(check out|look at|see|i found|sharing)\b( this| the)?( (awesome|cool|great|amazing))?( 3d)?( print(able)?)?( model)?( (on|from|in) maker\s?world)?\s*[:!,-]*\s*/i, '').replace(/\s+(on|from|in) maker\s?world\b.*$/i, '')).replace(/^[\s:,.!-]+|[\s:,-]+$/g, '');
    return name.length >= 3 && name.length <= 80 && /\p{L}/u.test(name) && !/^(maker\s?world|bambu( lab| handy)?|model|share|link|3d models?)$/i.test(name) ? name : '';
  }
  const plainName = (n) => /^Model \d+$/.test(n || '');
  const linkFor = (f) => 'https://makerworld.com/en/models/' + f.number + (f.slug ? '-' + f.slug : '');
  const safeLink = (u) => (/^https:\/\/makerworld\.com\//.test(u) ? u : 'https://makerworld.com/');
  const preview = (url, name) => h('a', { class: 'btn', href: safeLink(url), target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Preview ' + name + ' on MakerWorld (opens separately)' }, 'Preview');

  /* ---------- State ---------- */
  const REST = 30; // days without opening the app before it asks people to sign in again
  if (Kit.unused(REST)) { box.set(localStorage, 'token', null); box.set(sessionStorage, 'token', null); }
  let token = box.get(sessionStorage, 'token') || box.get(localStorage, 'token');
  let data = null, tab = null, paper = null, draftInvoice = null, busy = false, lastJson = '', lastProblem = '';
  let draft = box.get(sessionStorage, 'draft') || null;
  const saveDraft = (d) => { draft = d; box.set(sessionStorage, 'draft', d); };

  const shared = new URLSearchParams(location.search);
  const sharedText = ['url', 'text', 'title'].map((k) => shared.get(k)).filter(Boolean).join(' ').slice(0, 2000);
  if (location.search) history.replaceState(history.state, '', location.pathname);
  let shareMissed = false;
  if (sharedText) {
    const f = readLink(sharedText);
    if (f) { const name = f.name || titleIn(shared.get('title')) || titleIn(shared.get('text')); saveDraft({ id: newId(), link: linkFor(f), name, guess: name }); tab = 'add'; } else { shareMissed = true; tab = 'add'; }
  }


  /* ---------- Talking to the Google Sheet ---------- */
  async function api(action, body = {}) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 30000);
    let out;
    const sent = navigator.onLine !== false; // offline from the start means nothing was sent
    try {
      const res = await fetch(API_URL, {
        method: 'POST', redirect: 'follow', credentials: 'omit', signal: stop.signal,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token, ...body }),
      });
      out = await res.json();
    } catch {
      throw Object.assign(new Error(navigator.onLine === false
        ? 'You are offline. Connect to the internet, then try again.'
        : 'The list did not answer. Check your connection and try again.'), { code: 'network', sent });
    } finally { clearTimeout(timer); }
    if (!out.ok) {
      if (out.code === 'auth') { signOut(out.message); }
      throw Object.assign(new Error(out.message), { code: out.code });
    }
    return out;
  }
  function take(out) {
    if (out.version > 7) { if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistration().then((r) => r && r.update()).catch(() => {}); throw Object.assign(new Error('This page is out of date. Tap Update now when it appears, or close the app and open it again.'), { code: 'old' }); }
    if (out.version !== 7) throw Object.assign(new Error('The website is newer than your Google script. Paste in the new script, then deploy it as a new version.'), { code: 'old' });
    const first = (c) => (c.name === 'As shown' ? 0 : c.name === 'Any color' ? 1 : 2);
    data = { me: out.me, canStop: out.canStop === true, googleReady: out.googleReady === true, use: out.use, feedback: out.feedback, down: out.down || null, older: out.older, items: out.items, printers: out.printers, printTypes: out.printTypes, limits: out.limits,
      today: out.today, settings: out.settings, licenses: out.licenses, memberships: out.memberships, clients: out.clients, invoices: out.invoices,
      colors: out.colors.slice().sort((a, b) => first(a) - first(b)) };
    lastJson = JSON.stringify(data); self.ROLE = data.me.role === 'Admin' ? 'admin' : 'user';
    const own = box.get(localStorage, lookKey()), on = LOOK.get();
    if (!own) { if (box.get(localStorage, 'lookFor') !== lookKey() && box.get(localStorage, 'lookFor')) LOOK.set({ look: 'workshop', mode: 'auto', text: 'normal', contrast: 'normal' }); } else if (['look', 'mode', 'text', 'contrast'].some((k) => own[k] && own[k] !== on[k])) LOOK.set(own);
    box.set(localStorage, 'lookFor', lookKey());
  }
  function signOut(message) {
    self.ROLE = ''; GoogleIn.forget();
    Q = { text: '', older: null }; ticked.clear(); justDone = []; token = null; data = null; paper = null; draftInvoice = null; lastJson = ''; tab = draft ? 'add' : null;
    box.set(localStorage, 'token', null); box.set(sessionStorage, 'token', null);
    Working.off();
    document.querySelectorAll('dialog').forEach((d) => d.close());
    signIn(message);
  }

  // Runs one save at a time, with the screen covered. Returns the reply, or null after showing the problem.
  let saves = 0; // so a list that was asked for before a save can't overwrite the newer one
  async function act(button, action, body, done) {
    if (busy) return null;
    busy = true; saves++;
    button.setAttribute('aria-disabled', 'true');
    cover.on('Saving…');
    try {
      const out = await api(action, body);
      take(out);
      if (done) { show(); cover.done(done); } else cover.off();
      return out;
    } catch (e) {
      if (e.code === 'auth') return null;
      lastProblem = e.message;
      if (e.code === 'network') {
        if (e.sent) {
          // The request may have arrived even though the answer didn't, so look before anyone tries again.
          cover.say('Connection dropped. Checking your list…');
          const fresh = await reload();
          lastProblem = 'The connection dropped, so this may or may not have saved. ' + (fresh
            ? (formOpen() ? 'Your list was just reloaded. Close this form and check it before you try again.' : tab === 'add' ? 'Check your requests before you send it again.' : 'Your list was just reloaded, so check it before you try again.')
            : 'When you’re back online, check your list before you try again.');
        } else lastProblem = 'You are offline, so nothing was saved. Connect to the internet, then try again.';
      }
      cover.off();
      if (!formOpen()) say(lastProblem, 'bad'); // a form shows the problem itself
      if (e.code === 'stale' || e.code === 'gone') reload();
      return null;
    } finally {
      cover.off();
      busy = false;
      button.removeAttribute('aria-disabled');
    }
  }
  // Gets the newest list and redraws it, unless someone is typing. Returns true if it worked.
  async function reload() {
    const at = saves, before = lastJson;
    const out = await api('list').catch(() => null);
    if (!out || at !== saves || !token) return false;
    try { take(out); } catch { return false; }
    const typing = tab === 'add' || draftInvoice || /^(by-|q$)/.test((document.activeElement || {}).id || '') || formOpen();
    if (before !== lastJson) { drawNav(); markFixed(document.body); if (!typing) show(); }
    return true;
  }
  async function refresh(silent) {
    if (!token || busy) return;
    const worked = await reload();
    if (silent) return worked;
    if (token) worked ? say('List is up to date.') : say('The list did not answer. Check your connection and try again.', 'bad');
  }

  /* ---------- Screens ---------- */
  function screen(title, ...kids) {
    document.title = title + ' – Print List';
    const h1 = h('h1', { tabindex: '-1' }, title);
    $('main').replaceChildren(h1, ...kids.filter(Boolean));
    return h1;
  }

  function signIn(message) {
    $('nav').hidden = true; topOnly(); document.body.classList.remove('in');
    const problem = h('p', { class: 'problem', role: 'alert', hidden: !message }, message || '');
    const code = h('input', { id: 'code', type: 'password', autocomplete: 'current-password', autocapitalize: 'none', spellcheck: 'false', required: true, 'aria-describedby': 'code-err' });
    const err = h('p', { class: 'err', id: 'code-err' });
    const codeLabel = h('label', { for: 'code' }, 'Your code');
    const keep = h('input', { type: 'checkbox', id: 'keep' });
    keep.checked = true;
    const role = () => (form.querySelector('[name=role]:checked').value);
    const onRole = () => { codeLabel.textContent = role() === 'Admin' ? 'Admin PIN' : 'Your code'; keep.checked = role() !== 'Admin'; };
    const pick = (value, text, on) => {
      const i = h('input', { type: 'radio', name: 'role', value, onchange: onRole }); i.checked = on;
      return h('label', { class: 'choice' }, i, h('span', { class: 'face' }, text));
    };
    const see = btn('Show', () => {
      const hidden = code.type === 'password';
      code.type = hidden ? 'text' : 'password';
      see.textContent = hidden ? 'Hide' : 'Show';
      see.setAttribute('aria-label', hidden ? 'Hide what I typed' : 'Show what I typed');
    }, '', { 'aria-label': 'Show what I typed' });
    const go = h('button', { type: 'submit', class: 'btn main' }, 'Sign in');
    const enter = async (action, what, bad) => {
      if (busy) return;
      problem.hidden = true; busy = true; go.setAttribute('aria-disabled', 'true'); cover.on('Signing in…');
      try {
        const out = await api(action, { token: undefined, ...what, remember: keep.checked });
        token = out.token;
        box.set(keep.checked ? localStorage : sessionStorage, 'token', token);
        take(out); show(true); Working.done('You’re signed in.', welcome);
      } catch (ex) {
        cover.off();
        if (ex.code === 'code' && bad) bad(ex.message); else { problem.textContent = ex.message; problem.hidden = false; }
      } finally { cover.off(); busy = false; go.removeAttribute('aria-disabled'); }
    };
    const google = h('div', { class: 'gbtn', 'data-private': true });
    const form = h('form', { novalidate: true, onsubmit: async (e) => {
      e.preventDefault();
      if (busy) return;
      err.textContent = ''; code.removeAttribute('aria-invalid'); problem.hidden = true;
      if (!code.value.trim()) { err.textContent = 'Type your code first.'; code.setAttribute('aria-invalid', 'true'); code.focus(); return; }
      enter('login', { code: code.value, role: role() }, (why) => { err.textContent = why; code.setAttribute('aria-invalid', 'true'); code.select(); code.focus(); });
    } },
      h('fieldset', {}, h('legend', {}, 'Who is this?'), h('div', { class: 'choices' }, pick('Client', 'Client', true), pick('Admin', 'Admin', false))),
      h('div', { class: 'field' }, codeLabel, h('div', { class: 'row' }, code, see), err),
      h('label', { class: 'check' }, keep, 'Keep me signed in on this device'),
      h('div', { class: 'row' }, go, btn('Help', helpSheet, '', { 'data-key': 'help' }), installed() ? null : btn('Put it on your phone', installDialog, '', { 'data-key': 'install' })));
    screen('Sign in', problem, draft && !message ? h('p', { class: 'found' }, 'Your link is saved. Sign in to add it.') : null, google, h('p', { class: 'or' }, 'or use a code'), form).focus();
    markFixed(document.body); Back.need(depth());
    GoogleIn.show(google, GOOGLE_CLIENT, (credential) => enter('google', { credential }));
  }

  // Calendar, costs and invoices can be switched off in Settings
  const use = (k) => !data.use || data.use[k] !== false;
  const tabs = () => TABS[data.me.role].filter(([k]) => !['calendar', 'costs', 'invoices'].includes(k) || use(k));
  const TABS = {
    Client: [['add', 'Add'], ['mine', 'My requests'], ['calendar', 'Calendar']],
    Admin: [['review', 'Review'], ['approved', 'Approved'], ['queue', 'Queue'], ['calendar', 'Calendar'], ['finished', 'Finished'], ['costs', 'Costs'], ['invoices', 'Invoices'], ['search', 'Search'], ['add', 'Add']],
  };
  // Copies already queued, printing or printed. Failed ones have to be queued again.
  const count = (i, ...st) => i.prints.reduce((n, p) => n + (st.includes(p.status) ? p.copies : 0), 0);
  const committed = (i) => count(i, 'Queued', 'Scheduled', 'Printing', 'Printed');
  const left = (i) => Math.max(0, i.quantity - committed(i));
  const groupOf = (i, p) => i.prints.filter((x) => x.group === p.group && x.status !== 'Failed');
  const money = (n) => '$' + (Math.round((n + 1e-9) * 100) / 100).toFixed(2);
  const day = (d) => { const m = String(d || '').match(/^(\d+)-(\d+)-(\d+)$/); return m ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : ''; };
  const licenseOf = (i) => data.licenses[i.number] || { kind: 'Unlicensed', designer: '', membership: '' };
  const LICENSE_TEXT = { Unlicensed: 'Unlicensed: no charge', Open: 'Open: selling allowed', Licensed: 'Licensed' };
  function lapsed(l) {
    const m = l.membership && data.memberships.find((x) => x.id === l.membership);
    return m && m.ends && m.ends < data.today ? 'Membership ended ' + day(m.ends) : '';
  }
  const licenseText = (i) => { const l = licenseOf(i), w = lapsed(l); return LICENSE_TEXT[l.kind] + (l.designer ? ', by ' + l.designer : '') + (w ? '. ' + w : ''); };
  const licenseButton = (i) => use('invoices') && btn('License', () => licenseDialog(i), '', { 'aria-label': 'License, ' + i.name, 'data-key': 'lic-' + i.id });
  // Printed prints with no finalized cost, one entry per group of batches
  function needCost() {
    const out = [];
    for (const i of data.items) for (const p of i.prints) {
      if (p.status !== 'Printed' || (p.cost && p.cost.final) || p.invoice) continue;
      const had = out.find((x) => x.p.group === p.group);
      if (had) had.list.push(p); else out.push({ i, p, list: [p] });
    }
    return out;
  }
  const allPrints = () => data.items.filter((i) => i.status === 'Approved').flatMap((i) => i.prints.filter((p) => p.status !== 'Failed').map((p) => ({ i, p })));
  const inTab = {
    review: (i) => i.status === 'Requested', approved: (i) => i.status === 'Approved' && left(i) > 0,
    finished: (i) => i.status === 'Done' || i.status === 'Declined', mine: () => true,
  };
  const opened = new Set(); // "More" sections that are open
  // The bar at the bottom has the everyday screens. Everything else is under More.
  const BAR = { Admin: ['review', 'approved', 'queue', 'add'], Client: ['add', 'mine', 'calendar'] };
  const waitingOn = (key) => (key === 'costs' ? needCost().length : key === 'queue' ? new Set(allPrints().filter((x) => x.p.status !== 'Printed').map((x) => x.p.group)).size
    : key === 'review' ? data.items.filter(inTab.review).length + newFeedback().length : key === 'approved' ? data.items.filter(inTab.approved).length : key === 'feedback' ? fresh() : 0);
  function openTab(key) {
    tab = key; paper = null; draftInvoice = null; F = {}; if (data.me.role !== 'Admin') Q = { text: '', older: null }; filterOpen = false; chosen = ''; show(true);
  }
  const tool = (name, fn, on, key) => h('button', { type: 'button', class: 'tool', 'aria-label': name, title: name, 'aria-current': on ? 'page' : null, 'data-key': key, onclick: fn }, icon(name));
  // The speech bubble. The kit opens the form on top of whatever is on the screen.
  const talkTool = () => h('button', { type: 'button', class: 'tool', 'aria-label': 'Feedback', title: 'Feedback', 'data-key': 'nav-feedback', 'data-k': 'feedback' }, icon('Feedback'));
  // Before anyone is signed in, the top has only Feedback
  const topOnly = () => $('who').replaceChildren(h('div', { class: 'tools' }, talkTool()));
  function drawNav() {
    const nav = $('nav'), admin = data.me.role === 'Admin', bar = tabs().filter(([k]) => BAR[data.me.role].includes(k)).sort((a, b) => BAR[data.me.role].indexOf(a[0]) - BAR[data.me.role].indexOf(b[0]));
    const at = (key, label, n, fn, on) => h('button', { type: 'button', class: 'spot', 'data-key': 'nav-' + key, 'aria-label': label + (n ? ', ' + n : ''), 'aria-current': on, onclick: fn },
      h('span', { class: 'pill' }, icon(key), n ? h('b', { 'aria-hidden': 'true' }, String(n)) : null), h('span', {}, label));
    nav.hidden = false;
    document.body.classList.add('in');
    nav.replaceChildren(...bar.map(([key, label]) => at(key, label === 'My requests' ? 'Requests' : label, waitingOn(key), () => openTab(key), tab === key ? 'page' : tab === 'quick' && key === 'approved' ? 'true' : null)),
      at('more', 'More', data.me.role === 'Admin' ? 0 : fresh(), moreSheet, !bar.some(([k]) => k === tab) && !['quick', 'search'].includes(tab) ? 'true' : null)); // new feedback already counts on the admin's Review
    // Icons to save room. The name of each one is read aloud, and shows when a mouse rests on it.
    $('who').replaceChildren(h('span', { class: 'me' }, data.me.name), h('div', { class: 'tools' },
      admin ? tool('Search', () => openTab('search'), tab === 'search', 'nav-search') : null, talkTool(), tool('Help', helpSheet, false, 'help')));
  }
  // A list of choices that slides up from the bottom. Each choice closes it first, then does its job.
  function sheet(title, choices, cls = '') {
    const list = h('div', { class: 'choose' }, choices);
    list.addEventListener('click', (e) => { if (e.target.closest('button, a')) { d.picked = true; d.close(); } }, true);
    const d = dialog(title, list, btn('Close', () => d.close(), 'shut'));
    d.classList.add('sheet'); if (cls) d.classList.add(cls);
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // a tap outside it
    return d;
  }
  function moreSheet() {
    const admin = data.me.role === 'Admin', n = (k) => (waitingOn(k) ? waitingOn(k) + ' waiting' : ''), todo = Kit.openTasks().length;
    const line = (pic, label, act, fn, now = '') => { if (fn) Kit.ACTIONS[act] = () => { Kit.close(); fn(); }; return Kit.row(pic, label, act, now); };
    Kit.open('More', '<div class="menu">' + [...tabs().filter(([k]) => !BAR[data.me.role].includes(k) && k !== 'search').map(([k, label]) => line(k, label, 'go-' + k, () => openTab(k), n(k))),
      use('feedback') ? line('Feedback', admin ? 'All feedback' : 'My feedback', 'go-feedback', () => openTab('feedback'), fresh() ? fresh() + ' new' : '') : '',
      admin ? line('Settings', 'Settings', 'go-settings', () => openTab('settings')) : '', admin ? line('review', 'For you to do', 'tasks', null, todo ? todo + ' waiting' : 'Nothing') : '',
      line('look', 'Colors and text size', 'go-look', () => openTab('look'), LOOKS[LOOK.get().look][0]), line('news', 'What’s new', 'news', null, APP.version), Vote.mark(line('talk', 'Vote on ideas', 'vote')), line('apps', 'More of our apps', 'apps'), line('info', 'About this app', 'credits'),
      line('refresh', 'Refresh the list', 'go-refresh', () => refresh()), line('Sign out', 'Sign out', 'go-out', signOutDialog)].join('') + '</div>'); markFixed(Kit.sheet);
  }

  // Redraws the current screen. Keeps the keyboard and screen reader position unless moveFocus is set.
  function show(moveFocus) {
    if (!tabs().some(([k]) => k === tab) && tab !== 'look' && !(tab === 'feedback' && use('feedback')) && !((tab === 'settings' || tab === 'quick') && data.me.role === 'Admin')) tab = data.me.role === 'Admin' ? 'review' : 'mine';
    const was = document.activeElement && document.activeElement.getAttribute('data-key');
    const inMain = $('main').contains(document.activeElement);
    drawNav();
    let h1;
    if (tab === 'add') h1 = addScreen();
    else if (tab === 'settings') h1 = settingsScreen();
    else if (tab === 'feedback') h1 = feedbackScreen();
    else if (tab === 'look') h1 = lookScreen();
    else if (tab === 'calendar') h1 = calendarScreen();
    else if (tab === 'queue') h1 = queueScreen();
    else if (tab === 'search') h1 = searchScreen();
    else if (tab === 'quick') h1 = quickScreen();
    else if (tab === 'costs') h1 = costsScreen();
    else if (tab === 'invoices') h1 = invoicesScreen();
    else {
      const [title, none] = {
        mine: ['My requests', 'Nothing here yet. Find something you like on MakerWorld, then tap Add.'],
        review: ['To review', 'No requests are waiting.'],
        approved: ['Approved', 'Nothing is waiting for a printer.'],
        finished: ['Finished', 'Nothing is finished yet.'],
      }[tab];
      const items = data.items.filter(inTab[tab]).sort(tab === 'finished'
        ? (a, b) => b.updated.localeCompare(a.updated) : tab === 'mine'
          ? (a, b) => b.added.localeCompare(a.added) : (a, b) => a.added.localeCompare(b.added));
      const admin = data.me.role === 'Admin', by = { ...(admin ? { client: (i) => i.person } : {}), ...(tab === 'mine' || tab === 'finished' ? { status: (i) => overall(i).textContent } : {}), date: (i) => localDay(tab === 'finished' ? i.updated : i.added) };
      h1 = screen(title, tab === 'review' ? setupCard() : null, tab === 'mine' ? offNotice(false) : null, tab === 'mine' && fresh() ? slim('New reply', 'to your feedback', () => openTab('feedback'), 'toreply') : null, tab === 'review' || tab === 'approved' ? stoppedPanel() : null, tab === 'review' ? feedbackPanel() : null, tab === 'approved' && quickRows().length ? slim('Quick list', quickRows().length + (quickRows().length === 1 ? ' print by number' : ' prints by number'), () => { tab = 'quick'; show(true); }, 'toquick') : null, ...(tab === 'mine' && (items.length > 3 || data.older) ? searchBox : (list) => list)(filtered(items, by, tab === 'finished' ? 'Finished' : 'Added', 'requests', (list) => (list.length ? [tab === 'review' && list.length > 1 ? slim('Approve all', list.length + ' requests', () => approveDialog(list), 'approveall') : null, h('ul', { class: 'list', role: 'list' }, list.map((i) => card(i)))] : h('div', { class: 'empty' }, h('p', {}, none))))));
      withTools(h1);
    }
    titled(h1);
    const back = !moveFocus && was && document.querySelector('[data-key="' + CSS.escape(was) + '"]');
    if (back) back.focus();
    else if (moveFocus || inMain) h1.focus();
    if (moveFocus) window.scrollTo(0, 0);
    markFixed(document.body); Back.need(depth());
  }

  function paint(el, colorName) {
    const c = data.colors.find((x) => x.name === colorName);
    if (c && c.hex) el.style.backgroundColor = c.hex; else el.classList.add('none');
    return el;
  }
  // The title, with the button that reads the screen aloud. The admin's list of things to do goes above it.
  const make = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };
  function titled(h1) {
    let bar = h1.closest('.bar');
    if (!bar) { bar = h('div', { class: 'bar' }); h1.replaceWith(bar); bar.append(h1); }
    const read = Kit.readBtn(), card = tab === 'review' ? Kit.taskCard() : '';
    if (read) bar.append(make(read));
    if (card) $('main').prepend(make(card));
  }
  // The title, with Filter as a small link beside it
  function withTools(h1) {
    const bar = h('div', { class: 'bar' }), box2 = $('main').querySelector('.filters');
    h1.replaceWith(bar);
    bar.append(h1);
    if (!box2) return;
    box2.classList.add('led');
    const link = btn('', () => { box2.open = !box2.open; name(); if (box2.open) { const f = box2.querySelector('select, input'); if (f) f.focus(); } }, 'link', { 'data-key': 'filterlink' });
    const name = () => { const n = Object.values(F).filter(Boolean).length; link.textContent = 'Filter' + (n ? ' (' + n + ' on)' : ''); link.setAttribute('aria-expanded', String(box2.open)); };
    box2.addEventListener('change', name); box2.addEventListener('toggle', name); box2.renamed = name; name();
    bar.append(link);
  }
  // A row that opens something, in one line
  const slim = (name, more, fn, key) => h('button', { type: 'button', class: 'slim', onclick: fn, 'data-key': key }, h('strong', {}, name), h('span', { class: 'grow' }, more), h('span', { class: 'go', 'aria-hidden': 'true' }, '\u203a'));

  /* ---------- Quick list ---------- */
  const ticked = new Set(); let justDone = []; // rows that are ticked, and prints marked printed here, so they can be undone
  // One row for each approved request that still needs a printer, and one for each batch on a printer
  function quickRows() {
    const rows = [];
    for (const i of data.items) if (i.status === 'Approved') {
      if (left(i)) rows.push({ key: 'r' + i.id, i, n: left(i) });
      for (const p of i.prints) if (['Queued', 'Scheduled', 'Printing'].includes(p.status)) rows.push({ key: 'p' + p.id, i, p, n: p.copies });
    }
    return rows.sort((a, b) => a.i.number - b.i.number || (a.p ? a.p.id : '').localeCompare(b.p ? b.p.id : ''));
  }
  const onOne = (x) => !!(x.p && x.p.printerId);
  // The short name of a printer, unless two share it
  function shortName(m) {
    const name = (x) => x.nickname || x.model || x.title;
    return data.printers.filter((x) => x.active && name(x) === name(m)).length > 1 ? m.title : name(m);
  }
  function quickScreen() {
    const rows = quickRows(), printers = data.printers.filter((m) => m.active), keys = new Set(rows.map((x) => x.key));
    for (const k of ticked) if (!keys.has(k)) ticked.delete(k);
    const waitingFor = rows.filter((x) => !onOne(x)), going = rows.filter(onOne), boxes = new Map(), bulk = h('div', { class: 'bulk', role: 'group', 'aria-label': 'Ticked prints' });

    // Saves, redraws without jumping to the top, and moves on to the next row
    // before: what came back, if it was saved already
    async function run(button, list, change, said, before) {
      const group = onOne(list[0]) ? going : waitingFor, at = group.indexOf(list[0]), gone = new Set(list.map((x) => x.key));
      const next = [...group.slice(at + 1), ...group.slice(0, at).reverse()].find((x) => !gone.has(x.key));
      const out = before || await act(button, 'quick', change);
      if (!out) return;
      const q = out.quick, y = window.scrollY;
      if (change.printed) {
        const now = new Map(data.items.flatMap((i) => i.prints).map((p) => [p.id, p]));
        justDone = [...list.filter((x) => (now.get(x.p.id) || {}).status === 'Printed').map((x) => ({ id: x.p.id, status: x.p.status, when: x.p.when, quietOk: x.p.quietOk })), ...justDone].slice(0, 20);
      }
      list.forEach((x) => ticked.delete(x.key));
      if (tab !== 'quick') return;
      show(); window.scrollTo(0, y);
      const el = next && document.querySelector('[data-row="' + CSS.escape(next.key) + '"] h3');
      (el || document.querySelector('h1')).focus({ preventScroll: true });
      say([q.done ? said(q.done) : '', ...q.problems.slice(0, 2)].filter(Boolean).join(' '), q.problems.length ? '' : 'good');
    }
    const name = (list, n) => (list.length === 1 ? list[0].i.name + ' is' : n + (n === 1 ? ' print is' : ' prints are'));
    const put = (button, list, m) => run(button, list, {
      printer: m.id, prints: list.filter((x) => x.p).map((x) => x.p.id),
      requests: list.filter((x) => !x.p).map((x) => { const last = x.n % m.max; return { id: x.i.id, newId: newId(), est: use('calendar') ? guessFor(x.i, Math.min(x.n, m.max)) : null, lastEst: use('calendar') && last ? guessFor(x.i, last) : null, also: lastSuits(x.i) }; }),
    }, (n) => name(list, n) + ' on ' + m.title + '.');
    const finish = (button, list) => countPrinted(list, button, (b, l) => act(b, 'quick', { printed: true, prints: l.map((x) => x.p.id) }),
      (l, words, out) => run(button, list, { printed: true }, (n) => (words || name(list, n) + ' printed.') + (use('costs') && l.length ? ' Add the cost later, on Costs.' : ''), out || { quick: { done: 1, problems: [] } }));

    function drawBulk() {
      const list = rows.filter((x) => ticked.has(x.key));
      bulk.hidden = !list.length;
      if (!list.length) { bulk.replaceChildren(); return; }
      const move = list.filter((x) => !x.p || x.p.status !== 'Printing'), need = list.filter((x) => !onOne(x)).length;
      bulk.replaceChildren(h('strong', { role: 'status' }, list.length + ' ticked'), ...(move.length ? printers.map((m) => btn(shortName(m), (e) => put(e.currentTarget, move, m), '', { 'aria-label': shortName(m) + ', put ticked prints on this printer' })) : []),
        btn('Printed', (e) => { if (need) say((need === 1 ? 'One ticked print needs' : need + ' ticked prints need') + ' a printer first.'); else finish(e.currentTarget, list); }, 'main', { 'aria-label': 'Printed, all ticked' }),
        btn('Clear', () => { ticked.clear(); boxes.forEach((c) => { c.checked = false; }); drawBulk(); document.querySelector('h1').focus({ preventScroll: true }); }, '', { 'aria-label': 'Clear ticks' }));
    }
    function row(x) {
      const { i, p } = x, group = p ? groupOf(i, p) : [], nth = group.length > 1 ? ', batch ' + (group.findIndex((q) => q.id === p.id) + 1) + ' of ' + group.length : '';
      const who = i.name + nth, c = h('input', { type: 'checkbox', 'aria-label': 'Tick ' + who, 'data-key': 'qt-' + x.key, onchange: () => { c.checked ? ticked.add(x.key) : ticked.delete(x.key); drawBulk(); } });
      c.checked = ticked.has(x.key); boxes.set(x.key, c);
      const at = p && data.printers.find((m) => m.id === p.printerId), type = at && data.printTypes.find((t) => t.name === at.type), odd = at && !at.active;
      return h('li', { class: 'card flat quick', 'data-row': x.key },
        h('div', { class: 'quick-top' }, h('label', { class: 'tick' }, c), h('h3', { tabindex: '-1' }, h('span', { class: 'num big' }, i.number), h('span', { class: 'sr' }, ', ' + who)), btn('Copy', () => copy(i), '', { 'aria-label': 'Copy number, ' + who, 'data-key': 'qc-' + x.key })),
        h('p', {}, h('strong', {}, i.name), h('span', { class: 'sub' }, copies(x.n) + nth + ', ', paint(h('span', { class: 'dot', 'aria-hidden': 'true' }), i.color), ' ' + i.color + ', for ' + i.person)),
        p && (p.status !== 'Queued' || odd) ? h('p', {}, p.status !== 'Queued' ? badge(p.status) : null, ' ' + p.printer + (p.status === 'Scheduled' && p.when ? ', ' + clock(p.when) : '')) : null,
        i.color === 'As shown' && type && !type.multicolor ? h('p', { class: 'warn' }, shortName(at) + ' prints one color at a time.') : null,
        h('div', { class: 'row' }, p && p.status === 'Printing' ? null : printers.map((m) => { const on = !!p && p.printerId === m.id; return btn(shortName(m), (e) => { if (!on) put(e.currentTarget, [x], m); }, '', { 'aria-pressed': String(on), 'aria-label': shortName(m) + ', ' + who, 'data-key': 'qp-' + m.id + x.key }); }),
          onOne(x) ? btn('Printed', (e) => finish(e.currentTarget, [x]), 'main', { 'aria-label': 'Printed, ' + who, 'data-key': 'qd-' + x.key }) : null));
    }
    const section = (title, list, none) => h('section', {}, h('div', { class: 'bar' }, h('h2', {}, title + ' (' + list.length + ')'), list.length > 1 ? btn('Tick all', () => { list.forEach((x) => { ticked.add(x.key); boxes.get(x.key).checked = true; }); drawBulk(); }, '', { 'aria-label': 'Tick all, ' + title }) : null),
      list.length ? h('ul', { class: 'list', role: 'list' }, list.map(row)) : h('p', { class: 'hint' }, none));
    const undone = justDone.map((d) => { for (const i of data.items) { const p = i.prints.find((q) => q.id === d.id && q.status === 'Printed'); if (p) return { d, i, p }; } return null; }).filter(Boolean);
    const h1 = screen('Quick list', h('div', { class: 'row' }, btn('Back to Approved', () => { tab = 'approved'; show(true); }, '', { 'data-key': 'qback' })),
      printers.length ? h('p', { class: 'hint gap' }, 'Tap a printer to put a print in its queue. Tap Printed when it’s done.') : h('p', { class: 'warn' }, 'Add a printer in Settings first.'), bulk,
      section('Needs a printer', waitingFor, 'Every approved print is on a printer.'), section('On a printer', going, 'Nothing is on a printer yet.'),
      undone.length ? h('section', {}, h('h2', { class: 'group' }, 'Just marked printed'), h('ul', { class: 'prints', role: 'list' }, undone.map(({ d, i, p }) => h('li', {}, h('span', { class: 'grow' }, i.number + ', ' + i.name + ', ' + copies(p.copies)),
        btn('Undo', async (e) => { const y = window.scrollY, out = await act(e.currentTarget, 'print', { print: d.id, status: d.status, when: d.when, quietOk: d.quietOk }); if (out) { justDone = justDone.filter((x) => x !== d); show(); window.scrollTo(0, y); say(i.name + ' is back on the list.', 'good'); } }, '', { 'aria-label': 'Undo, ' + i.name, 'data-key': 'qu-' + d.id }))))) : null);
    drawBulk();
    withTools(h1);
    return h1;
  }

  /* ---------- Search ---------- */
  const plain = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const printedText = (n, last) => copies(n) + (last ? ', last on ' + day(last) : '');
  // What was typed: a MakerWorld link looks for that exact model, anything else matches part of a name or number
  function query() {
    const text = Q.text.trim(), link = /makerworld\.com/i.test(text) ? readLink(text) : null;
    return { number: link ? link.number : '', words: link ? [] : plain(text.replace(/^#/, '')).split(/\s+/).filter(Boolean), ready: !!link || text.length > 1 };
  }
  // Matching requests, with every request for the same model, newest first
  function matches() {
    const q = query(), have = new Set(data.items.map((i) => i.id)), all = [...data.items, ...(Q.older || []).filter((i) => !have.has(i.id))];
    if (!q.ready) return [];
    const hit = new Set(all.filter((i) => (q.number ? i.number === q.number : q.words.every((w) => (plain(i.name) + ' ' + i.number).includes(w)))).map((i) => i.number));
    const groups = new Map();
    for (const i of all.filter((x) => hit.has(x.number)).sort((a, b) => b.updated.localeCompare(a.updated))) groups.set(i.number, [...(groups.get(i.number) || []), i]);
    return [...groups.values()];
  }
  // Where a request is now, one line for each step its copies are in
  function whereLines(i) {
    if (i.status === 'Requested' || i.status === 'Declined') return [[overall(i), '']];
    const out = new Map();
    for (const s of ['Printing', 'Scheduled', 'Queued', 'Printed', 'Failed']) for (const p of i.prints.filter((x) => x.status === s)) {
      const text = [s !== 'Printed' && s !== 'Failed' && p.printer ? 'on ' + p.printer : '', s === 'Scheduled' && p.when ? clock(p.when) : '', s === 'Printed' && p.printedOn ? day(p.printedOn) : ''].filter(Boolean).join(', ');
      const had = out.get(s + text) || [s, text, 0]; had[2] += p.copies; out.set(s + text, had);
    }
    const lines = [...out.values()].map(([s, text, n]) => [badge(s, word(s)), [text, copies(n)].filter(Boolean).join(', ')]);
    if (i.status === 'Approved' && left(i)) lines.push([badge('Plain', 'Approved'), copies(left(i)) + (data.me.role === 'Admin' ? ' left to queue' : ' to go')]);
    return lines.length ? lines : [[overall(i), '']];
  }
  // Opens the screen a request is on, and moves to its card
  function goTo(i, to) {
    tab = to; F = {}; filterOpen = false; show(true);
    const el = document.querySelector('[data-item="' + CSS.escape(i.id) + '"]');
    if (!el) return;
    for (let d = el.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    const head = el.querySelector('h2, h3');
    head.setAttribute('tabindex', '-1'); head.focus({ preventScroll: true });
    el.classList.add('here'); el.scrollIntoView({ block: 'center' });
  }
  function searchResult(list) {
    const words = query().words, fit = (i) => words.every((w) => plain(i.name).includes(w));
    const named = (words.length && list.find(fit)) || list.find((i) => !plainName(i.name)) || list[0], prints = list.flatMap((i) => i.prints.filter((p) => p.status === 'Printed'));
    const total = prints.reduce((n, p) => n + p.copies, 0), last = prints.map((p) => p.printedOn).sort().pop(), loaded = new Set(data.items.map((i) => i.id));
    const row = (i) => {
      const b = (text, key, fn) => btn(text, fn, '', { 'aria-label': text + ', ' + i.name + ' for ' + i.person, 'data-key': 's' + key + '-' + i.id });
      const spots = !loaded.has(i.id) ? [] : i.status === 'Requested' ? ['review'] : i.status !== 'Approved' ? ['finished'] : [i.prints.some((p) => p.status !== 'Failed') && 'queue', left(i) && 'approved'].filter(Boolean);
      return h('li', {}, h('div', { class: 'grow' }, h('p', {}, h('strong', {}, i.person), ', ' + copies(i.quantity) + ', ' + i.color + '. Asked ' + day(localDay(i.added)) + (i.name !== named.name ? ', as ' + i.name : '') + '.'),
        h('ul', { class: 'where', role: 'list' }, whereLines(i).map(([mark, text]) => h('li', {}, mark, text ? h('span', {}, text) : null))),
        h('div', { class: 'row' }, spots.map((k) => b('Go to ' + TABS.Admin.find(([x]) => x === k)[1], 'g' + k, () => goTo(i, k))),
          i.status === 'Done' ? btn('Print it again', () => printAgain(i), '', { 'aria-label': 'Print it again, ' + i.name + ' for ' + i.person, 'data-key': 'sa-' + i.id }) : null)));
    };
    return h('li', { class: 'card flat' }, h('h2', {}, named.name), h('p', {}, 'Number ', h('span', { class: 'num' }, named.number), '. ' + (total ? 'Printed ' + printedText(total, last) + '.' : 'Not printed yet.')),
      h('div', { class: 'row' }, preview(named.link, named.name)), h('ul', { class: 'prints hits-in', role: 'list', 'aria-label': 'Requests for ' + named.name }, list.map(row)));
  }
  // The box, a line saying how many were found, and the results. "whenEmpty" shows until something is typed.
  function searchBox(whenEmpty) {
    const admin = data.me.role === 'Admin', MOST = 20;
    const input = h('input', { id: 'q', 'data-key': 'q', type: 'search', enterkeyhint: 'search', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', maxlength: '1000', value: Q.text, 'aria-describedby': 'q-hint' });
    const found = h('p', { class: 'found-line', role: 'status' }), results = h('div', { class: 'results' }), rest = h('div', {}, whenEmpty), foot = h('div', { class: 'row top-gap' });
    const older = btn('Search older prints', async () => {
      const q = query(), asked = Q;
      if (older.getAttribute('aria-disabled')) return;
      older.setAttribute('aria-disabled', 'true'); older.textContent = 'Searching…';
      try {
        const out = await api('find', { q: q.words.join(' '), number: q.number, numbers: matches().slice(0, 100).map((l) => l[0].number) });
        if (Q !== asked) return; // something else was typed meanwhile
        Q.older = out.items; Q.more = out.more; look();
        say(out.items.length ? 'Added ' + out.items.length + ' older ' + (out.items.length === 1 ? 'request' : 'requests') + '.' : 'Nothing older matches.');
      } catch (e) { if (e.code !== 'auth') say(e.message); }
      finally { older.removeAttribute('aria-disabled'); older.textContent = 'Search older prints'; }
    }, '', { 'data-key': 'older' });
    function look() {
      const on = query().ready, list = on ? matches() : [], n = admin ? list.length : list.flat().length, unit = admin ? ['model', 'models'] : ['request', 'requests'];
      rest.hidden = on;
      found.textContent = !on ? '' : !n ? 'Nothing found.' + (data.older && !Q.older ? ' You can also search older prints.' : '') : n + ' ' + unit[n === 1 ? 0 : 1] + ' found.' + (list.length > MOST ? ' Showing the newest ' + MOST + '. Type more to narrow it down.' : '') + (Q.more ? ' There are more older ones. Type more to narrow it down.' : '');
      results.replaceChildren(...(n ? [h('ul', { class: 'list', role: 'list' }, admin ? list.slice(0, MOST).map(searchResult) : list.slice(0, MOST).flat().map((i) => card(i)))] : []));
      foot.replaceChildren(...(on && data.older && !Q.older ? [older] : []));
    }
    input.addEventListener('input', () => { Q = { text: input.value, older: null }; look(); });
    look();
    return [h('div', { class: 'field' }, h('label', { for: 'q' }, admin ? 'Name or number' : 'Search my requests'), h('p', { class: 'hint', id: 'q-hint' }, 'Type part of a name or number, or paste a MakerWorld link.'), input), found, results, foot, rest];
  }
  function searchScreen() {
    return screen('Search', ...searchBox([h('p', { class: 'hint' }, 'This looks through every request, from Review to Finished.')]));
  }

  /* ---------- Feedback about the app ---------- */
  const mineToo = (f) => data.me.role === 'Admin' && f.person === data.me.name; // the admin's own notes, which nobody needs to be told about
  const newFeedback = () => (use('feedback') ? data.feedback.filter((f) => f.status === 'New' && !mineToo(f)) : []);
  const seenKey = () => 'feedback.' + data.me.name;
  // A client's items that were answered since they last looked
  const unread = () => data.feedback.filter((f) => f.status !== 'New' && f.updated > (box.get(localStorage, seenKey()) || ''));
  const fresh = () => (!use('feedback') ? 0 : data.me.role === 'Admin' ? newFeedback().length : unread().length);
  const FB_WORD = { New: 'Sent', Planned: 'Planned', Done: 'Done', 'Not now': 'Not now' };
  function noteCard(f, ...buttons) {
    const admin = data.me.role === 'Admin';
    return h('li', { class: 'card flat' }, h('div', { class: 'note-top' }, h('h3', {}, f.kind + (admin ? ' from ' + (mineToo(f) ? 'you' : f.person) : '')), badge('Plain', admin ? f.status : FB_WORD[f.status])),
      h('p', { class: 'said' }, f.message), f.reply ? h('p', { class: 'said reply' }, h('strong', {}, mineToo(f) ? 'Note: ' : admin ? 'Your reply: ' : 'Reply: '), f.reply) : null,
      h('p', { class: 'hint' }, (f.added ? day(localDay(f.added)) : '') + (admin && f.screen ? ', from ' + f.screen : '') + (admin && f.app ? ', version ' + f.app : '')), buttons.length ? h('div', { class: 'row' }, buttons) : null);
  }
  // What was sent, and the answers. The form itself is the kit's, and opens from the speech bubble on every screen.
  function feedbackScreen() {
    const admin = data.me.role === 'Admin', now = data.feedback.reduce((m, f) => (f.status !== 'New' && f.updated > m ? f.updated : m), '');
    if (!admin && unread().length) { box.set(localStorage, seenKey(), now); drawNav(); }
    return screen(admin ? 'All feedback' : 'My feedback', h('p', { class: 'hint' }, admin ? 'What you and your clients wrote about the app. Clients never see yours.' : 'What you wrote about the app, with any reply. Other clients can\u2019t see it.'),
      h('div', { class: 'row bottom-gap' }, btn('Send feedback', null, 'main', { 'data-k': 'feedback', 'data-key': 'fbnew' })), ...(admin ? inbox() : [data.feedback.length ? h('ul', { class: 'list', role: 'list' }, data.feedback.map((f) => noteCard(f))) : h('p', { class: 'hint' }, 'Nothing yet.')]));
  }
  function answerForm(f) {
    const own = mineToo(f);
    formDialog(own ? 'Change status' : 'Reply to ' + f.person, [
      { id: 'reply', label: own ? 'Note (optional)' : 'Reply (optional)', kind: 'area', max: 500, value: f.reply, hint: own ? 'Only you see this.' : f.person + ' will see this.' },
      { id: 'fbstatus', label: 'Status', kind: 'select', value: f.status === 'New' ? 'Planned' : f.status, options: ['Planned', 'Done', 'Not now', 'New'].map((v) => [v, v]) },
    ], 'Save', (v) => ['answer', { id: f.id, status: v.fbstatus, reply: v.reply }, 'Reply saved.'], null, f.message);
  }
  // Every message, for the admin
  function inbox() {
    const b = (f, text, key, fn) => btn(text, fn, '', { 'aria-label': text + ', ' + f.kind + ' from ' + (mineToo(f) ? 'you' : f.person), 'data-key': 'fs' + key + '-' + f.id });
    return [data.feedback.length ? h('ul', { class: 'list', role: 'list' }, data.feedback.map((f) => noteCard(f, b(f, mineToo(f) ? 'Change status' : f.status === 'New' ? 'Reply' : 'Change', 'r', () => answerForm(f)), b(f, 'Delete', 'x', () => dropNote(f)))))
        : h('p', { class: 'hint' }, 'Nothing yet. What you and your clients write shows here.')];
  }
  // New feedback, at the top of the admin's first screen
  function feedbackPanel() {
    const list = newFeedback();
    if (!list.length) return null;
    const one = (f) => {
      const b = (text, key, fn, cls) => btn(text, fn, cls, { 'aria-label': text + ', ' + f.kind + ' from ' + f.person, 'data-key': 'fb' + key + '-' + f.id });
      const set = (status) => (e) => act(e.currentTarget, 'answer', { id: f.id, status }, 'Marked ' + status + '. It’s under More, in All feedback.');
      return noteCard(f, b('Reply', 'r', () => answerForm(f), 'main'), b('Planned', 'p', set('Planned')), b('Done', 'd', set('Done')), b('Not now', 'n', set('Not now')));
    };
    return h('section', { class: 'notes' }, h('h2', { class: 'group' }, 'New feedback (' + list.length + ')'), h('ul', { class: 'list', role: 'list' }, list.map(one)), h('h2', { class: 'group' }, 'Print requests'));
  }
  function dropNote(f) {
    const go = btn('Delete', () => actIn(d, go, 'dropFeedback', { id: f.id }, 'Feedback deleted.'), 'main');
    const d = dialog('Delete this feedback?', h('p', { class: 'said' }, f.message), h('p', {}, (mineToo(f) ? '' : 'It also disappears for ' + f.person + '. ') + 'This can’t be undone.'), h('div', { class: 'row' }, go, btn('Keep it', () => d.close())));
  }

  /* ---------- Requests ---------- */
  const badge = (status, text) => h('span', { class: 'badge ' + status }, SVG[status] ? icon(status) : null, text || status);
  const NAMES = { Failed: 'Print failed' };
  const word = (s) => (data.me.role !== 'Admin' && { Printing: 'It’s printing', Printed: 'It’s printed' }[s]) || NAMES[s];
  // The Google script starts the note this way when something was canceled
  const canceled = (i) => /^Canceled\b/.test(i.parentNote || '');
  // One word for the whole request: whatever is furthest along right now.
  function overall(i) {
    const parent = data.me.role === 'Admin';
    if (i.status === 'Requested') return badge('Plain', parent ? 'To review' : 'Waiting for review');
    if (i.status === 'Declined') return badge('Plain', canceled(i) ? 'Canceled' : parent ? 'Declined' : 'Not this time');
    if (i.status === 'Done') return badge('Printed', word('Printed'));
    if (parent) return badge('Plain', 'Approved');
    for (const s of ['Printing', 'Scheduled', 'Queued']) if (count(i, s)) return badge(s, word(s));
    return i.prints.some((p) => p.status === 'Failed') ? badge('Failed', 'Failed, will try again') : badge('Plain', 'Approved');
  }
  function clock(when) {
    const m = String(when).match(/^(\d+)-(\d+)-(\d+)T(\d+):(\d+)$/);
    return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  }
  const copies = (n) => n + (n === 1 ? ' copy' : ' copies');

  // The prints inside a request card
  function printLines(i, list) {
    if (!list.length) return null;
    const parent = data.me.role === 'Admin';
    return h('ul', { class: 'prints', role: 'list', 'aria-label': 'Prints' }, list.map((p) => h('li', {},
      badge(p.status, word(p.status)),
      h('span', { class: 'grow' }, copies(p.copies) + (p.printer ? ' on ' + p.printer : ', no printer yet') + (p.when ? ', ' + clock(p.when) : '')),
      parent && p.status === 'Printed' ? btn('Change status', () => statusDialog(i, p), '', { 'aria-label': 'Change status, ' + i.name + ', ' + copies(p.copies), 'data-key': 'st-' + p.id }) : null,
      !parent && p.status === 'Printing' ? btn('Mark as printed', (e) => act(e.currentTarget, 'print', { print: p.id, status: 'Printed' }, i.name + ' is printed.'), 'main', { 'aria-label': 'Mark as printed, ' + i.name, 'data-key': 'done-' + p.id }) : null)));
  }

  function progress(i) {
    const done = count(i, 'Printed'), waiting = committed(i) - done, rest = left(i);
    return h('div', { class: 'made' },
      h('span', { class: 'layers', 'aria-hidden': 'true' }, Array.from({ length: i.quantity }, (_, n) => h('i', { class: n < done ? 'on' : n < done + waiting ? 'mid' : '' }))),
      h('div', {}, h('strong', {}, done + ' of ' + i.quantity + ' printed'),
        i.status === 'Approved' && (waiting || data.me.role === 'Admin') ? h('span', { class: 'sub' }, [waiting ? waiting + ' in the queue' : '', data.me.role === 'Admin' && rest ? rest + ' left to queue' : ''].filter(Boolean).join(', ')) : null));
  }

  /* Every card: a name, a line or two, and at most two buttons. Tapping the name shows the rest, and the dots hold the other choices. */
  function tight(o) {
    const open = opened.has(o.key), id = 'more-' + o.key, menu = o.menu.flat().filter(Boolean);
    const name = h('button', { type: 'button', class: 'open-card', 'aria-expanded': String(open), 'aria-controls': id, 'data-key': 'open-' + o.key, onclick: () => { open ? opened.delete(o.key) : opened.add(o.key); show(); } }, o.no ? h('span', { class: 'no' }, h('span', { class: 'sr' }, 'Number '), String(o.no)) : null, h('span', {}, o.name), h('span', { class: 'chev', 'aria-hidden': 'true' }));
    // Red choices go last
    menu.sort((a, b) => a.classList.contains('danger') - b.classList.contains('danger'));
    return h('li', { class: 'card tight ' + (o.cls || ''), 'data-item': o.item }, paint(h('span', { class: 'spool', 'aria-hidden': 'true' }), o.color),
      h('div', { class: 'card-head' }, h('div', { class: 'grow' }, h(o.level, {}, name), h('p', { class: 'line2' }, o.badge, h('span', {}, o.line.filter(Boolean).join('\u00a0\u00b7 ')))),
        menu.length ? h('button', { type: 'button', class: 'dots', 'aria-label': 'More for ' + o.name, 'data-key': 'dots-' + o.key, onclick: () => sheet(o.name, menu) }, icon('dots')) : null),
      o.notes, h('div', { id, hidden: !open }, o.detail), h('div', { class: 'row' }, o.main));
  }
  const words = (label, text) => (text ? h('p', { class: 'words' }, label ? h('strong', {}, label + ': ') : null, text) : null);

  function card(i, level = 'h2') {
    const parent = data.me.role === 'Admin';
    const key = (k) => ({ 'data-key': k + '-' + i.id });
    const named = (verb) => ({ 'aria-label': verb + ', ' + i.name });
    const facts = [];
    const fact = (k, ...v) => facts.push(h('dt', {}, k), h('dd', {}, ...v));
    if (parent) fact('For', i.person);
    fact('Quantity', String(i.quantity));
    fact('Color', paint(h('span', { class: 'dot', 'aria-hidden': 'true' }), i.color), i.color);
    fact('Print number', h('span', { class: 'num' }, i.number));
    if (parent) {
      if (use('calendar') && (i.status === 'Requested' || (i.status === 'Approved' && left(i)))) fact('Print time', i.one ? 'About ' + lasts(i.one) + (i.quantity > 1 ? ' for one copy' : '') : 'Not set');
      if (i.before) fact('Printed before', printedText(i.before.copies, i.before.last));
      fact('License', licenseText(i));
      const priced = i.prints.filter((p) => p.cost && p.cost.final);
      if (priced.length) fact('Your cost', money(priced.reduce((n, p) => n + p.cost.total, 0)) + (priced.length < i.prints.filter((p) => p.status === 'Printed').length ? ' so far' : ''));
      const on = [...new Set(i.prints.map((p) => p.invoice).filter(Boolean))];
      if (on.length) fact('Invoice', on.join(', '));
    }
    if (parent && i.status === 'Requested') {
      const others = [...new Set(data.items.filter((x) => x.number === i.number && x.person !== i.person && (x.status === 'Requested' || x.status === 'Approved')).map((x) => x.person))];
      if (others.length) fact('Also wanted by', others.join(', '));
    }

    const set = (status, done) => (e) => act(e.currentTarget, 'status', { id: i.id, status }, done);
    const change = btn('Change', () => editDialog(i), '', { ...named('Change'), ...key('change') });
    const review = btn('Back to review', set('Requested', i.name + ' is back in review.'), '', { ...named('Back to review'), ...key('back') });
    const see = preview(i.link, i.name), fix = fixButton(i), license = licenseButton(i);
    let main, menu;
    if (parent && i.status === 'Requested') {
      main = [btn('Approve', set('Approved', i.name + ' is approved.'), 'main', { ...named('Approve'), ...key('approve') }), see];
      menu = [fix, change, license, btn('No thanks', () => declineDialog(i), '', { ...named('No thanks'), ...key('decline') })];
    } else if (parent && i.status === 'Approved') {
      main = [btn('Queue', () => queueDialog(i), 'main', { ...named('Queue'), ...key('queue') }), see];
      menu = [fix, change, license, committed(i) ? null : review, stopButton(i, left(i), () => stopDialog(i, { copies: left(i), prints: [], loose: true }), 'ap-' + i.id)];
    } else if (parent) {
      main = [i.status === 'Done'
        ? btn('Print it again', () => printAgain(i), '', { ...named('Print it again'), ...key('again') }) : review, see];
      menu = [fix, license, btn('Delete', () => removeDialog(i), 'danger', { ...named('Delete'), ...key('delete') })];
    } else {
      const open = i.status === 'Approved' ? count(i, 'Queued', 'Scheduled') + left(i) : 0, going = i.prints.filter((p) => p.status === 'Printing');
      main = [going.length === 1 ? btn('Mark as printed', (e) => act(e.currentTarget, 'print', { print: going[0].id, status: 'Printed' }, i.name + ' is printed.'), 'main', { ...named('Mark as printed'), 'data-key': 'done-' + going[0].id }) : null, i.status === 'Done' ? btn('Print it again', () => printAgain(i), '', { ...named('Print it again'), ...key('again') }) : null, see];
      menu = [fix, i.status === 'Requested' ? change : null, stopButton(i, open, () => stopDialog(i, { copies: open }), 'cl-' + i.id, 'Cancel request'),
        i.status === 'Requested' ? btn('Cancel request', () => removeDialog(i), 'danger', { ...named('Cancel request'), ...key('delete') }) : null];
    }
    const lines = parent && i.status === 'Approved' ? i.prints.filter((p) => p.status === 'Failed') : i.prints;
    const at = ['Printing', 'Scheduled', 'Queued'].map((x) => i.prints.find((p) => p.status === x)).find(Boolean), two = !parent && lines.filter((p) => p.status === 'Printing').length > 1, made = count(i, 'Printed'), started = made || committed(i);
    return tight({ key: 'i-' + i.id, item: i.id, level, name: i.name, color: i.color, main, menu,
      line: [parent ? i.person : '', copies(i.quantity), i.color, i.status === 'Approved' && started && i.quantity > 1 ? [made ? made + ' printed' : '', parent && left(i) ? left(i) + ' left to queue' : ''].filter(Boolean).join(', ') : '',
        !parent && at ? (at.printer ? 'on ' + at.printer : '') : '', !parent && at && at.when ? clock(at.when) : '', parent && i.before && i.status === 'Requested' ? 'printed before' : ''],
      badge: tab === 'review' || tab === 'approved' ? null : overall(i),
      notes: [two ? printLines(i, lines) : null, words('Note', i.note), words(canceled(i) ? '' : parent ? 'Your reply' : 'Reply', i.parentNote), lines.some((p) => p.status === 'Failed') && i.status === 'Approved' && left(i) ? h('p', { class: 'words' }, badge('Failed', parent ? 'Print failed, needs queuing again' : 'Failed, will try again')) : null],
      detail: [h('dl', { class: 'facts' }, facts), i.status === 'Approved' || (i.status === 'Done' && i.quantity > 1) ? progress(i) : null, two ? null : printLines(i, parent ? lines : lines.filter((p) => p.status !== 'Printing'))] });
  }

  /* ---------- Print times ---------- */
  // The Google script refuses overlaps. This works out the same thing here, to show it before you save.
  // Two prints can't share a printer. Each one holds its printer for its estimated time (at least 30 minutes), plus a gap to clear the plate.
  const LEAST = 30, MIN = 60000;
  const gap = () => { const n = (data.settings || {}).gapMin; return typeof n === 'number' ? n : 15; };
  const estOf = (p) => p.est || null; // minutes
  const lasts = (m) => { const a = Math.floor(m / 60), b = m % 60; return [a ? a + ' hr' : '', b ? b + ' min' : ''].filter(Boolean).join(' ') || '0 min'; };
  const stamp = (ms) => { const d = new Date(ms), z = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); };
  const timeOf = (ms) => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const until = (from, to) => (stamp(from).slice(0, 10) === stamp(to).slice(0, 10) ? timeOf(to) : clock(stamp(to)));
  /* Printers that can't be used for a while. A blank start means now, and a blank end means until the admin says so. */
  const OFF = { Maintenance: 'down for maintenance', Repairs: 'down for repairs', 'Out of filament': 'out of filament', Unavailable: 'unavailable' };
  const offAt = (o) => { if (!o || !OFF[o.why]) return null; const start = o.from ? new Date(o.from).getTime() : 0, end = o.until ? new Date(o.until).getTime() : Infinity; return end > Date.now() ? { title: o.title, why: o.why, start, end, on: start <= Date.now() } : null; };
  const offOf = (m) => (m && m.off ? offAt({ ...m.off, title: m.title }) : null);
  const offText = (o) => o.title + (o.on ? ' is ' + OFF[o.why] + (o.end < Infinity ? ' until ' + until(Date.now(), o.end) : '') : ' will be ' + OFF[o.why] + ' from ' + until(Date.now(), o.start) + (o.end < Infinity ? ' to ' + until(o.start, o.end) : ''));
  const offForever = (printerId) => { const o = offOf(data.printers.find((m) => m.id === printerId)); return !!o && o.end === Infinity; };
  const outage = () => { const list = ((data.down && data.down.list) || []).map(offAt).filter(Boolean), on = list.filter((o) => o.on), ends = on.map((o) => o.end); return { list, on, all: on.length > 0 && on.length >= data.down.total, total: data.down ? data.down.total : 0, back: Math.min(...ends) }; };
  // What a client sees before asking for a print
  function offNotice(asking) {
    const f = outage();
    if (!f.list.length) return null;
    return h('div', { class: 'warn', role: 'note' }, h('strong', {}, f.all ? (f.total > 1 ? 'No printers are available right now' : 'The printer isn\u2019t available right now') : f.on.length > 1 ? 'Some printers aren\u2019t available' : f.on.length ? 'One printer isn\u2019t available' : 'Planned time off'),
      f.list.map((o) => h('p', {}, offText(o) + '.')), asking ? h('p', {}, f.all ? 'You can still ask. Your request will wait' + (f.back < Infinity && f.on.length < 2 ? ' until then.' : ' until a printer is back.') : f.on.length ? 'You can still ask. It may take a little longer.' : 'You can still ask.') : null);
  }
  function offForm(m) {
    const o = offOf(m) ? m.off : {}, n = allPrints().filter((x) => x.p.printerId === m.id && ['Queued', 'Scheduled', 'Printing'].includes(x.p.status)).length, now = () => stamp(Date.now());
    formDialog((offOf(m) ? 'Time off for ' : 'Mark unavailable: ') + m.title, [
      { id: 'why', label: 'Why?', kind: 'select', value: o.why || 'Maintenance', options: [['Maintenance', 'Maintenance'], ['Repairs', 'Needs repair'], ['Out of filament', 'Out of filament'], ['Unavailable', 'Other reason']] },
      { id: 'from', label: 'Starts (optional)', kind: 'datetime-local', value: o.from, hint: 'Leave blank for right now.' },
      { id: 'until', label: 'Back by (optional)', kind: 'datetime-local', value: o.until, hint: 'Leave blank if you don\u2019t know. It comes back by itself at this time.', test: (v) => (!v ? '' : v.slice(0, 16) <= now() ? 'Pick a time that hasn\u2019t passed.' : $('f-from').value && v.slice(0, 16) <= $('f-from').value.slice(0, 16) ? 'This needs to be after the start.' : '') },
    ], 'Save', (v) => ['printerOff', { id: m.id, off: true, why: v.why, from: v.from.slice(0, 16), until: v.until.slice(0, 16) }, 'Saved. Clients see this when they add a request.'], null,
      (n ? (n === 1 ? 'The print on it stays' : 'The ' + n + ' prints on it stay') + ' where ' + (n === 1 ? 'it is' : 'they are') + '. ' : '') + 'Clients see a notice, and can still ask for prints.');
  }
  const offButtons = (m, where) => { const o = offOf(m), b = (text, k, fn, cls) => btn(text, fn, cls, { 'aria-label': text + ', ' + m.title, 'data-key': where + k + m.id });
    return !data.down || !m.active ? [] : o ? [b(o.on ? 'Available again' : 'Cancel time off', 'on', (e) => act(e.currentTarget, 'printerOff', { id: m.id, off: false }, m.title + ' is available.'), where === 'qo' ? 'main' : ''), b('Change time off', 'ch', () => offForm(m))] : [b('Mark unavailable', 'of', () => offForm(m))]; };
  function offPanel() {
    const list = data.printers.filter((m) => m.active && offOf(m));
    return list.length ? h('ul', { class: 'list fit', role: 'list' }, list.map((m) => h('li', { class: 'sub-box' }, h('p', { class: 'warn' }, offText(offOf(m)) + '.'), h('div', { class: 'row top-gap' }, offButtons(m, 'qo'))))) : null;
  }
  // When a print holds its printer, or null if it doesn't yet
  function hold(p) {
    const long = Math.max(LEAST, estOf(p) || 0) * MIN;
    if (p.status === 'Scheduled' && p.when) { const start = new Date(p.when).getTime(); return Number.isNaN(start) ? null : { start, end: start + long }; }
    if (p.status !== 'Printing') return null;
    const start = new Date(p.started || p.updated).getTime() || Date.now();
    // Still going past its estimate: the printer stays busy until it is marked printed.
    return { start, end: Math.max(start + long, Date.now()), over: start + long < Date.now() };
  }
  const holds = (printerId, skip) => allPrints().filter((x) => x.p.printerId === printerId && !skip.includes(x.p.id)).map((x) => ({ ...x, at: hold(x.p) }))
    .concat(data.printers.filter((m) => m.id === printerId && offOf(m)).map((m) => { const o = offOf(m); return { off: o, i: { name: 'time off', person: '' }, p: { id: '', status: 'Off', printerId }, at: { start: o.start, end: o.end } }; }))
    // A scheduled print whose whole time has gone by no longer holds the printer.
    .filter((x) => x.at && x.at.end + gap() * MIN > Date.now()).sort((a, b) => a.at.start - b.at.start);
  const meets = (a, b) => a.start < b.end + gap() * MIN && b.start < a.end + gap() * MIN;
  const clash = (printerId, start, mins, skip) => { const me = { start, end: start + Math.max(LEAST, mins || 0) * MIN }; return holds(printerId, skip).find((x) => meets(me, x.at)); };
  // Quiet time: the same hours every day, for every printer. A print may not start in it, or finish more than a little way into it.
  const minutesIn = (t) => { const m = /^(\d\d):(\d\d)$/.exec(t || ''); return m ? m[1] * 60 + +m[2] : null; };
  const quietSet = () => { const s = data.settings || {}, from = minutesIn(s.quietFrom), to = minutesIn(s.quietTo); return s.quietOn && use('calendar') && from !== null && to !== null && from !== to ? { from, to, grace: s.quietGrace || 0 } : null; };
  const wall = (m) => new Date(2000, 0, 1, 0, m).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const quietText = () => { const q = quietSet(); return q ? wall(q.from) + ' to ' + wall(q.to) : 'Off'; };
  // Each night's quiet time around a moment, as { from, to, last }. "last" is the latest a print may finish.
  function nights(start, end) {
    const q = quietSet(), out = [], d = new Date(start);
    if (q) for (let n = -1; n < 500; n++) {
      const at = (m, more) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n + more, 0, m).getTime(), from = at(q.from, 0);
      if (from > end) break;
      out.push({ from, to: at(q.to, q.to < q.from ? 1 : 0), last: from + q.grace * MIN });
    }
    return out;
  }
  const quietHit = (start, mins) => { const end = start + (mins || 0) * MIN; return nights(start, end).find((n) => (start >= n.from && start < n.to) || (start < n.from && end > n.last)); };
  // The longest print that can ever fit between two quiet times, in minutes
  const longest = () => { const q = quietSet(); return q ? ((q.from - q.to + 1440) % 1440) + q.grace : Infinity; };
  const intoQuiet = (p) => { const at = data.me.role === 'Admin' && p.status === 'Scheduled' && !p.quietOk && hold(p); return at && at.end > Date.now() ? quietHit(at.start, estOf(p)) : null; };
  // The first time a print of this length fits, or null if quiet time means it never will
  function nextOpen(printerId, from, mins, skip, anyHour) {
    const five = 5 * MIN;
    if (!anyHour && mins > longest()) return null;
    let t = Math.ceil(Math.max(from, Date.now()) / five) * five;
    for (let n = 0; n < 2000; n++) {
      const x = clash(printerId, t, mins, skip), q = !x && !anyHour && quietHit(t, mins);
      if (!x && !q) break;
      if (x && x.at.end === Infinity) return null; // the printer is off, with no end date
      t = Math.ceil((x ? x.at.end + gap() * MIN : q.to) / five) * five;
    }
    return t;
  }
  const overlap = (p) => { const at = data.me.role === 'Admin' && p.printerId && p.status === 'Scheduled' && hold(p); return at && at.end > Date.now() ? holds(p.printerId, [p.id]).find((x) => meets(at, x.at)) : null; };
  const inWay = (x) => x.off ? offText(x.off) : x.i.name + ' for ' + x.i.person + (x.p.status === 'Printing' ? (x.at.over ? ' is still printing, past its estimate' : ' is printing until about ' + until(Date.now(), x.at.end)) : ' is scheduled ' + clock(stamp(x.at.start)) + ' to ' + until(x.at.start, x.at.end));

  // The order chosen for each printer's queue. Anything newer comes after those, oldest first.
  const canOrder = () => data.me.role === 'Admin' && data.printers.some((m) => Array.isArray(m.order));
  const place = (p) => { const m = data.printers.find((x) => x.id === p.printerId), n = m && m.order ? m.order.indexOf(p.group) : -1; return n < 0 ? 1e6 : n; };
  const order = (a, b) => place(a.p) - place(b.p) || a.p.updated.localeCompare(b.p.updated);
  // What's shown as queued on a printer, in order. A print's number is its place here.
  const lineUp = (printerId) => waiting(printerId).map((x) => ({ i: x.i, p: current(groupOf(x.i, x.p)) })).filter((x) => x.p.status === 'Queued' && x.p.printerId === printerId);
  const placeNo = (p) => (p.status === 'Queued' && p.printerId && canOrder() ? lineUp(p.printerId).findIndex((x) => x.p.group === p.group) + 1 : 0);
  // Saves the whole order. Batches of something already printing stay ahead of the rest.
  const orderBody = (printerId, groups) => ({ printer: printerId, groups: [...waiting(printerId).map((x) => x.p.group).filter((g) => !groups.includes(g)), ...groups] });
  function orderDialog(m) {
    const list = lineUp(m.id), was = list.map((x) => x.p.group).join(), ul = h('ol', { class: 'list order', role: 'list' }), told = h('p', { class: 'sr', role: 'status' });
    const move = (from, to, which) => {
      if (to < 0 || to >= list.length || to === from) return;
      const [x] = list.splice(from, 1); list.splice(to, 0, x); draw(); told.textContent = x.i.name + ' is number ' + (to + 1) + '.';
      const row = ul.children[to], el = row.querySelector('[data-go="' + which + '"]:not([disabled])') || row.querySelector('select'); el.focus(); row.scrollIntoView({ block: 'nearest' });
    };
    const arrow = (x, n, by, pic, text) => { const el = h('button', { type: 'button', class: 'btn square', 'aria-label': text + ', ' + x.i.name, 'data-go': text, onclick: () => move(n, n + by, text) }); el.append(icon(pic)); el.disabled = n + by < 0 || n + by >= list.length; return el; };
    const draw = () => ul.replaceChildren(...list.map((x, n) => {
      const pick = h('select', { 'aria-label': 'Place for ' + x.i.name, onchange: (e) => move(n, Number(e.target.value), 'none') }, list.map((_, k) => h('option', { value: String(k) }, String(k + 1))));
      pick.value = String(n);
      return h('li', { class: 'sub-box' }, pick, h('div', { class: 'grow' }, h('strong', {}, x.i.name), h('p', { class: 'hint' }, [x.i.person, copies(groupOf(x.i, x.p).reduce((c, q) => c + (q.status === 'Printed' ? 0 : q.copies), 0)), estOf(x.p) ? lasts(estOf(x.p)) : ''].filter(Boolean).join(', '))),
        h('div', { class: 'arrows' }, arrow(x, n, -1, 'Up', 'Move up'), arrow(x, n, 1, 'Down', 'Move down')));
    }));
    const go = btn('Save order', () => { const now = list.map((x) => x.p.group); if (now.join() === was) { d.close(); return; } actIn(d, go, 'order', orderBody(m.id, now), 'The order on ' + m.title + ' is saved.'); }, 'main');
    draw();
    const d = dialog('Print order on ' + m.title, h('p', {}, 'Number 1 prints first. Use the arrows, or tap a number to pick its place.'), told, ul, h('div', { class: 'row top-gap' }, go, btn('Close', () => d.close())));
  }
  // Queued prints on a printer that have an estimate, one from each group, in the order chosen
  function waiting(printerId, skip = []) {
    const seen = new Set();
    return allPrints().filter((x) => x.p.status === 'Queued' && x.p.printerId === printerId && !skip.includes(x.p.id)).sort(order).filter((x) => !seen.has(x.p.group) && seen.add(x.p.group));
  }
  // A printer's next free stretch, and which queued prints fit in it. If an order was chosen, the first that fits. If not, the longest, so the least time is wasted.
  function opening(printerId) {
    const t = nextOpen(printerId, Date.now(), 1, []);
    if (!t) return { off: true, list: [], fits: [], blank: 0 };
    const next = holds(printerId, []).find((x) => x.at.start > t), night = nights(t, t + 48 * 60 * MIN).find((n) => n.from > t);
    const toPrint = next ? next.at.start - gap() * MIN : Infinity, toQuiet = night ? night.last : Infinity, end = Math.min(toPrint, toQuiet), list = waiting(printerId);
    const fits = list.filter((x) => estOf(x.p) && t + estOf(x.p) * MIN <= toQuiet && t + Math.max(LEAST, estOf(x.p)) * MIN <= toPrint);
    if (end < Infinity && !list.some((x) => place(x.p) < 1e6)) fits.sort((a, b) => estOf(b.p) - estOf(a.p));
    return { t, end, why: end === Infinity ? '' : toPrint <= toQuiet ? next.i.name + ' is next' : 'quiet time is next', now: t - Date.now() <= 5 * MIN, list, fits, blank: list.filter((x) => !estOf(x.p)).length };
  }
  const isPick = (p) => { if (data.me.role !== 'Admin' || !use('calendar') || p.status !== 'Queued' || !p.printerId) return false; const f = opening(p.printerId).fits[0]; return !!f && f.p.id === p.id; };
  // Other active printers this print may go to
  const suits = (p) => (p.also || []).filter((id) => id !== p.printerId && data.printers.some((m) => m.active && m.id === id));
  // When a print could start on a printer if everything queued ahead of it there goes first
  function turn(printerId, est, ahead, me) {
    let t = Date.now();
    for (const x of ahead) { const n = Math.max(LEAST, estOf(x.p) || 0), at = nextOpen(printerId, t, estOf(x.p) || LEAST, [x.p.id, me]); if (at) t = at + (n + gap()) * MIN; }
    return nextOpen(printerId, t, est, [me]);
  }
  // Queued prints from other printers that would start sooner on this one, biggest gain first, one batch from each group
  function movable(m) {
    const queued = allPrints().filter((x) => x.p.status === 'Queued' && x.p.printerId).sort(order), seen = new Set();
    return queued.filter((x) => estOf(x.p) && suits(x.p).includes(m.id) && x.p.copies <= m.max).map((x) => ({ ...x, here: turn(m.id, estOf(x.p), queued.filter((y) => y.p.printerId === m.id), x.p.id),
      there: offForever(x.p.printerId) ? Infinity : turn(x.p.printerId, estOf(x.p), queued.slice(0, queued.indexOf(x)).filter((y) => y.p.printerId === x.p.printerId), x.p.id) }))
      .filter((x) => x.here && x.there && x.there - x.here >= 10 * MIN).sort((a, b) => (b.there - b.here) - (a.there - a.here) || 0).filter((x) => !seen.has(x.p.group) && seen.add(x.p.group)).slice(0, 2);
  }
  const batchOf = (x) => { const g = groupOf(x.i, x.p); return g.length > 1 ? ', batch ' + (g.findIndex((y) => y.id === x.p.id) + 1) + ' of ' + g.length : ''; };
  // Moves a print to another printer and schedules it, or starts it now. The time can be corrected first.
  function moveDialog(i, p, m, t) {
    const to = { ...p, printerId: m.id, printer: m.title, moving: true, status: 'Queued', when: '' }, s = slot(i, to, stamp(t)), stop = h('p', { class: 'err', role: 'alert' });
    const go = h('button', { type: 'submit', class: 'btn main' }, 'Move and schedule');
    s.when.el.querySelector('label').textContent = 'Start time'; s.when.el.querySelector('.hint').textContent = 'Holds the printer, but nothing starts by itself.';
    let told = false;
    const now = t - Date.now() <= 5 * MIN && p.status !== 'Printing' ? btn('Move and start now', () => {
      if (!s.time.check(true)) return;
      const est = s.time.get(), busyWith = printingOn(to), list = risks({ ...to, est, quietOk: s.quietOk() });
      const start = () => actIn(d, now, 'print', { print: p.id, status: 'Printing', printer: m.id, est }, i.name + ' is printing on ' + m.title + '.');
      if (busyWith) { busyDialog(m.title, busyWith, list, (b) => { b.close(); return start(); }); return; }
      if (list.length && !told) { told = true; stop.textContent = list.join(' ') + ' Tap Move and start now again to start anyway.'; return; }
      start();
    }) : null;
    const d = dialog('Move ' + i.name + ' to ' + m.title, h('form', { novalidate: true, oninput: () => { told = false; stop.textContent = ''; }, onsubmit: (e) => { e.preventDefault(); if (!s.when.input.value) { stop.textContent = 'Choose a start time.'; s.when.input.focus(); return; } saveSlot(d, go, i, to, s, i.name + ' is scheduled on ' + m.title + '.'); } },
      h('p', {}, 'It is on ' + p.printer + ' now. Print times can differ between printers, so check the estimate. In Bambu Handy, choose the profile for ' + m.title + '.'), s.el, stop, h('div', { class: 'row' }, go, now, btn('Close', () => d.close()))));
  }
  // One line that opens in place, and stays open while you work
  const fold = (key, name, text, ...kids) => h('details', { class: 'drop', open: opened.has(key), ontoggle: (e) => { e.target.open ? opened.add(key) : opened.delete(key); } },
    h('summary', { class: 'slim', 'data-key': key }, h('strong', {}, name), h('span', { class: 'grow' }, text), h('span', { class: 'go', 'aria-hidden': 'true' }, '\u203a')), ...kids);
  function fitPanel() {
    if (!use('calendar')) return null;
    let first = '', count2 = 0;
    const moved = [];
    const rows = data.printers.filter((p) => p.active).map((m) => ({ m, moves: movable(m) })).filter((x) => x.moves.length || waiting(x.m.id).length).map(({ m, moves }) => {
      const o = opening(m.id), best = o.fits[0], out = [h('h3', {}, m.title)], room = Math.floor((o.end - o.t) / MIN);
      out.push(o.off ? h('p', {}, offText(offOf(m)) + '.') : h('p', {}, (o.now ? 'Free now' : 'Free ' + clock(stamp(o.t))) + (o.end === Infinity ? '.' : ', for ' + lasts(room) + '. Then ' + o.why + '.')));
      if (best) {
        if (!first || (o.now && !first.now)) first = { now: o.now, text: best.i.name + (o.now ? ', now' : ', ' + clock(stamp(o.t))) + ' on ' + m.title };
        const b = (text, k, fn, cls) => btn(text, fn, cls, { 'aria-label': text + ', ' + best.i.name, 'data-key': 'fit-' + k + m.id });
        out.push(h('p', { class: 'pick' }, h('strong', {}, 'Best fit: ' + best.i.name), ' for ' + best.i.person + ', about ' + lasts(estOf(best.p)) + '.'),
          o.fits.length > 1 ? h('p', { class: 'hint' }, 'Also fits: ' + o.fits.slice(1).map((x) => x.i.name + ' (' + lasts(estOf(x.p)) + ')').join(', ') + '.') : null,
          h('div', { class: 'row' }, o.now ? b('Start printing', 'go', (e) => startPrint(e.currentTarget, best.i, best.p), 'main') : null, b('Schedule', 'at', () => scheduleDialog(best.i, best.p, stamp(o.t)), o.now ? '' : 'main')));
      } else if (o.list.length > o.blank) {
        const first = o.list.filter((x) => estOf(x.p)).map((x) => ({ ...x, t: nextOpen(m.id, Date.now(), estOf(x.p), []) })).filter((x) => x.t).sort((a, b) => a.t - b.t)[0];
        out.push(h('p', {}, first ? 'Nothing queued fits in that time. The first that will is ' + first.i.name + ', ' + clock(stamp(first.t)) + '.' : 'The queued prints are too long to finish before quiet time. You can allow one when you schedule it.'),
          first ? h('div', { class: 'row' }, btn('Schedule', () => scheduleDialog(first.i, first.p, stamp(first.t)), '', { 'aria-label': 'Schedule, ' + first.i.name, 'data-key': 'fit-at' + m.id })) : null);
      }
      if (o.blank) out.push(h('p', { class: 'hint' }, (o.blank === 1 ? '1 queued print has' : o.blank + ' queued prints have') + ' no estimate, so the app can’t tell if ' + (o.blank === 1 ? 'it fits' : 'they fit') + '.'));
      if (moves.length) { count2 += moves.length; moved.push(h('li', { class: 'sub-box' }, h('h3', {}, 'To ' + m.title), h('ul', { class: 'prints', role: 'list' }, moves.map((x) => h('li', {}, h('span', { class: 'grow' }, h('strong', {}, x.i.name + batchOf(x)), ', about ' + lasts(estOf(x.p)) + '. Could start ' + (x.here - Date.now() <= 5 * MIN ? 'now' : clock(stamp(x.here))) + (x.there === Infinity ? '. ' + x.p.printer + ' is unavailable.' : ' instead of ' + clock(stamp(x.there)) + ' on ' + x.p.printer + '.')),
        btn('Move', () => moveDialog(x.i, x.p, m, x.here), '', { 'aria-label': 'Move ' + x.i.name + batchOf(x) + ' to ' + m.title, 'data-key': 'mv-' + x.p.id })))))); }
      return h('li', { class: 'sub-box' }, out);
    });
    return rows.length ? h('div', { class: 'folds' }, fold('fit', 'What fits next', first ? first.text : 'Nothing right now', h('ul', { class: 'list fit', role: 'list' }, rows)),
      count2 ? fold('moves', 'Could start sooner', count2 + (count2 === 1 ? ' print, on another printer' : ' prints, on another printer'), h('ul', { class: 'list fit', role: 'list' }, moved)) : null) : null;
  }

  function timeFields(mins, legend, hint) {
    const hrs = field({ id: 'eh', label: 'Hours', kind: 'number', value: mins == null ? '' : Math.floor(mins / 60), most: 500 }), min = field({ id: 'em', label: 'Minutes', kind: 'number', value: mins == null ? '' : mins % 60, most: 59 });
    const err = h('p', { class: 'err', role: 'alert' });
    // null when blank, NaN when it isn't a usable time
    const get = () => { const a = hrs.get(), b = min.get(); return a === null && b === null ? null : Math.round((a || 0) * 60 + (b || 0)); };
    const check = (need) => {
      err.textContent = '';
      if (![hrs, min].every((f) => f.check())) return false;
      const v = get();
      if (v === null ? need : !(v > 0)) { err.textContent = 'Enter how long this print should take.'; hrs.input.focus(); return false; }
      return true;
    };
    const set = (m) => { hrs.input.value = m == null ? '' : String(Math.floor(m / 60)); min.input.value = m == null ? '' : String(m % 60); };
    return { get, set, check, el: h('fieldset', {}, h('legend', {}, legend), h('p', { class: 'hint' }, hint), h('div', { class: 'three' }, hrs.el, min.el), err) };
  }
  // The last finished print of the same model and copies is a good first guess
  function guessTime(i, n) {
    let last = null;
    for (const x of data.items) if (x.number === i.number) for (const q of x.prints) if (q.copies === n && q.cost && q.cost.final && (!last || q.updated > last.updated)) last = q;
    return last ? Math.round(last.cost.hours * 60) : null;
  }
  // Estimated time, start time and a running answer to "is the printer free?"
  function slot(i, p, on) {
    const was = estOf(p), time = timeFields(was ?? guessTime(i, p.copies), 'Estimated print time', 'MakerWorld and the slicer both show this.');
    const allow = field({ id: 'quietOk', kind: 'check', label: 'Allow during quiet time', value: p.status === 'Scheduled' && p.quietOk, hint: 'Quiet time is ' + quietText() + '.' }), swapBox = h('div', {}), free = () => !quietSet() || allow.get();
    const when = whenField(p, on), says = h('p', { role: 'status', hidden: true }), err = h('p', { class: 'err', role: 'alert' });
    const group = allPrints().filter((x) => x.p.group === p.group).map((x) => x.p.id);
    const start = () => (when.input.value ? new Date(when.input.value).getTime() : null);
    const next = btn('Use next open time', () => {
      if (!time.check(true)) return;
      const t = nextOpen(p.printerId, start() || Date.now(), time.get(), [p.id], free());
      if (!t) { err.textContent = noWay(); return; }
      when.input.value = stamp(t); look(); hear(clock(when.input.value));
    });
    const noWay = () => (offForever(p.printerId) ? p.printer + ' has no end to its time off yet. Pick another printer, or set when it\u2019s back.' : tooLong);
    const tooLong = 'This print is too long to finish outside quiet time. Tick “Allow during quiet time” to schedule it.';
    const same = () => p.status === 'Scheduled' && when.input.value.slice(0, 16) === String(p.when || '').slice(0, 16);
    function look() {
      const m = time.get(), t = start(), x = t && m > 0 && p.printerId ? clash(p.printerId, t, m, [p.id]) : null;
      err.textContent = '';
      swapBox.replaceChildren();
      // The overnight box shows only when it matters
      allow.el.hidden = !quietSet() || !(allow.get() || (m > 0 && (m > longest() || (t && quietHit(t, m)))));
      says.hidden = !(t && m > 0);
      if (says.hidden) return;
      const q = !free() && quietHit(t, m), open = (x || q) && p.printerId ? nextOpen(p.printerId, t, m, [p.id], free()) : null;
      says.className = x || q ? 'warn' : 'found';
      // This one doesn't fit there, so point out queued prints that do
      const swaps = (x || q) && t > Date.now() - 5 * MIN ? waiting(p.printerId, group).filter((y) => estOf(y.p) && !clash(p.printerId, t, estOf(y.p), [y.p.id]) && !quietHit(t, estOf(y.p))).sort((a, b) => estOf(b.p) - estOf(a.p)).slice(0, 3) : [];
      if (swaps.length) swapBox.append(h('div', { class: 'sub-box fit' }, h('h3', {}, 'These fit at that time instead'), h('ul', { class: 'prints', role: 'list' }, swaps.map((y, n) => h('li', {}, h('span', { class: 'grow' }, y.i.name + ' for ' + y.i.person + ', about ' + lasts(estOf(y.p)) + (n ? '' : ' (best fit)')),
        btn('Schedule', () => { swapBox.closest('dialog').close(); scheduleDialog(y.i, y.p, stamp(t)); }, '', { 'aria-label': 'Schedule ' + y.i.name + ' instead' }))))));
      const elsewhere = x ? suits(p).map((id) => ({ m: data.printers.find((y) => y.id === id), t: nextOpen(id, t, m, [p.id], free()) })).filter((y) => y.t && (!open || y.t < open) && p.copies <= y.m.max).sort((a, b) => a.t - b.t) : [];
      if (elsewhere.length) swapBox.append(h('div', { class: 'sub-box fit' }, h('h3', {}, 'Sooner on another printer'), h('ul', { class: 'prints', role: 'list' }, elsewhere.map((y) => h('li', {}, h('span', { class: 'grow' }, y.m.title + ', ' + clock(stamp(y.t))),
        btn('Use this', () => { swapBox.closest('dialog').close(); moveDialog(i, { ...p, est: m }, y.m, y.t); }, '', { 'aria-label': 'Use this, ' + y.m.title }))))));
      says.textContent = x || q ? (x ? inWay(x) : t >= q.from ? 'That is in quiet time, ' + quietText() : 'It would finish about ' + until(t, t + m * MIN) + ', in quiet time') + '. ' + (open ? 'Next open time: ' + clock(stamp(open)) + '.' : p.printerId ? noWay() : '')
        : 'Done about ' + until(t, t + m * MIN) + '. ' + p.printer + ' is free again at ' + until(t, t + (Math.max(LEAST, m) + gap()) * MIN) + '.';
    }
    const list = p.printerId ? holds(p.printerId, [p.id]) : [];
    const el = h('div', { class: 'stack', oninput: look, onchange: look }, time.el, when.el, says, swapBox, allow.el, err, p.printerId ? h('div', {}, next) : null,
      list.length ? h('details', { class: 'more' }, h('summary', { class: 'btn' }, 'Already on ' + p.printer + ' (' + list.length + ')'), h('ul', { class: 'tips top-gap' }, list.map((x) => h('li', {}, inWay(x) + '.')))) : null);
    look();
    return { el, time, when, quietOk: () => !!quietSet() && allow.get(), check() {
      if (!time.check(true)) return false;
      const t = start(), m = time.get();
      if (!t) { err.textContent = ''; return true; }
      const wrong = t < Date.now() - 5 * MIN && !same() ? 'That time has already passed.' : p.printerId && clash(p.printerId, t, m, [p.id]) ? p.printer + ' isn’t free then. Pick another time, or tap Use next open time.' : !free() && quietHit(t, m) ? 'That runs into quiet time. Pick another time, or allow it for this print.' : '';
      look(); err.textContent = wrong;
      if (wrong) when.input.focus();
      return !wrong;
    } };
  }
  async function saveSlot(d, go, i, p, s, done) {
    if (s.check()) await actIn(d, go, 'print', { print: p.id, status: 'Scheduled', when: s.when.input.value.slice(0, 16), est: s.time.get(), quietOk: s.quietOk(), ...(p.moving ? { printer: p.printerId } : {}) }, done);
  }
  function estimateDialog(i, p) {
    const time = timeFields(estOf(p) ?? guessTime(i, p.copies), 'Estimated print time', 'MakerWorld and the slicer both show this.'), go = h('button', { type: 'submit', class: 'btn main' }, 'Save estimate');
    const d = dialog('Estimate for ' + i.name, h('form', { novalidate: true, onsubmit: (e) => { e.preventDefault(); if (time.check(true)) actIn(d, go, 'estimate', { print: p.id, est: time.get() }, 'Estimate saved.'); } },
      time.el, h('div', { class: 'row' }, go, btn('Close', () => d.close()))));
  }
  function gapForm() {
    const s = data.settings, on = (v) => v.quietOn;
    formDialog('Scheduling', [{ id: 'gapMin', label: 'Minutes between prints', kind: 'number', value: gap(), need: true, most: 240, hint: 'Time to clear the plate and start the next one. Enter 0 for none.' },
      { id: 'quietOn', label: 'Keep a quiet time', kind: 'check', value: s.quietOn, hint: 'The same hours every day, for every printer. You can still allow single prints.' },
      { id: 'quietFrom', label: 'Quiet time starts', kind: 'time', value: s.quietFrom, need: true, when: on }, { id: 'quietTo', label: 'Quiet time ends', kind: 'time', value: s.quietTo, need: true, when: on },
      { id: 'quietGrace', label: 'Minutes a print may run past the start', kind: 'number', value: s.quietGrace, need: true, most: 240, more: true, when: on, hint: 'A cushion for prints that finish a little late.' }], 'Save', (values) => ['settings', { values }, 'Scheduling saved.']);
  }
  // What each printer is doing on one day
  function printerDay(d) {
    const a = new Date(d + 'T00:00').getTime(), b = a + 24 * 60 * MIN;
    return h('div', { class: 'sub-box' }, h('h3', {}, 'Printer times'), h('ul', { class: 'tips' }, data.printers.filter((p) => p.active).map((p) => {
      const list = holds(p.id, []).filter((x) => x.at.start < b && x.at.end > a);
      return h('li', {}, h('strong', {}, p.title + ': '), list.length ? list.map((x) => (x.off ? 'unavailable ' : 'busy ') + (x.at.start < a ? 'from earlier' : timeOf(x.at.start)) + ' to ' + (x.at.end > b ? 'the next day' : timeOf(x.at.end))).join(', ') : d < data.today ? 'nothing scheduled' : 'free all day');
    })), quietSet() ? h('p', { class: 'hint' }, 'Quiet time is ' + quietText() + '.') : null);
  }

  /* ---------- Queue ---------- */
  // The batch that needs attention: printing first, then scheduled, then queued
  const current = (list) => ['Printing', 'Scheduled', 'Queued'].map((s) => list.find((p) => p.status === s)).find(Boolean) || list[list.length - 1];
  function queueScreen() {
    const all = allPrints(), cards = [];
    for (const x of all) if (!cards.some((c) => c.p.group === x.p.group)) cards.push({ i: x.i, p: current(groupOf(x.i, x.p)) });
    const h1 = screen('Print queue', stoppedPanel(), offPanel(), fitPanel(), ...filtered(cards, { client: (x) => x.i.person, status: (x) => x.p.status, printer: (x) => x.p.printer || 'No printer yet' }, '', 'prints', (shown) => (shown.length ? ['Printing', 'Scheduled', 'Queued', 'Printed'].map((s) => {
      const list = shown.filter((x) => x.p.status === s).sort((a, b) => (s === 'Scheduled' ? (a.p.when || '9').localeCompare(b.p.when || '9') : 0) || (s === 'Queued' ? order(a, b) : a.p.updated.localeCompare(b.p.updated)));
      if (s === 'Queued' && list.length && canOrder()) return queuedPart(list);
      return list.length ? h('section', { 'aria-labelledby': 'g-' + s }, h('h2', { class: 'group ' + s, id: 'g-' + s }, icon(s), s + ' (' + list.length + ')'),
        h('ul', { class: 'list', role: 'list' }, list.map((x) => printCard(x.i, x.p)))) : null;
    }) : h('div', { class: 'empty' }, h('p', {}, 'The queue is empty. Open Approved and tap Queue to add a print.')))));
    withTools(h1);
    return h1;
  }

  // Queued prints, printer by printer, each with its number
  function queuedPart(list) {
    const by = [...data.printers.filter((m) => list.some((x) => x.p.printerId === m.id)), null];
    return h('section', { 'aria-labelledby': 'g-Queued' }, h('h2', { class: 'group Queued', id: 'g-Queued' }, icon('Queued'), 'Queued (' + list.length + ')'), by.flatMap((m) => {
      const mine = list.filter((x) => (m ? x.p.printerId === m.id : !data.printers.some((q) => q.id === x.p.printerId)));
      if (!mine.length) return null;
      return [h('div', { class: 'line-up' }, h('h3', {}, m ? m.title : 'No printer yet'), m && lineUp(m.id).length > 1 ? btn('Change order', () => orderDialog(m), '', { 'aria-label': 'Change order on ' + m.title, 'data-key': 'order-' + m.id }) : null),
        h('ul', { class: 'list', role: 'list' }, mine.map((x) => printCard(x.i, x.p, 'h4')))];
    }));
  }
  function printCard(i, p, level = 'h3') {
    const key = (k) => ({ 'data-key': k + '-' + p.group });
    const group = groupOf(i, p), many = group.length > 1, nth = group.indexOf(p) + 1;
    const open = group.filter((x) => x.status !== 'Printed'), total = group.reduce((n, x) => n + x.copies, 0), ids = (list) => list.map((x) => x.id);
    const b = (text, k, fn, cls) => btn(text, fn, cls, { 'aria-label': text + ', ' + i.name, ...key(k) });
    const facts = [];
    const fact = (k, ...v) => facts.push(h('dt', {}, k), h('dd', {}, ...v));
    fact('Printer', p.printer || 'Choose a printer');
    if (p.status === 'Scheduled') fact('When', p.when ? clock(p.when) + (estOf(p) ? ' to ' + until(hold(p).start, hold(p).start + estOf(p) * MIN) : '') : 'No time set');
    const est = estOf(p), hit = overlap(p), at = hold(p);
    if (p.status === 'Printing' && est) fact('Done', at.over ? 'Past its estimate' : 'About ' + until(Date.now(), at.end));
    if (p.status !== 'Printed' && use('calendar')) fact('Print time', est ? 'About ' + lasts(est) : p.status === 'Scheduled' ? 'Not set, so only 30 minutes is held' : 'Not set');
    if (p.quietOk && at && quietHit(at.start, est)) fact('Quiet time', 'Allowed for this print');
    if (p.status !== 'Printed' && p.status !== 'Printing' && suits(p).length) fact('Can also use', suits(p).map((id) => data.printers.find((m) => m.id === id).title).join(', '));
    fact('For', i.person);
    if (many) fact('Batch', nth + ' of ' + group.length + ', ' + copies(p.copies));
    fact('Copies', total + (i.quantity > total ? ' of ' + i.quantity : '') + (many ? ' in all' : ''));
    fact('Color', paint(h('span', { class: 'dot', 'aria-hidden': 'true' }), i.color), i.color);
    fact('Print number', h('span', { class: 'num' }, i.number));

    const printing = p.status === 'Printing', which = many ? ' batch ' + nth : '';
    const number = b('Copy number', 'copy', () => copy(i));
    const start = b(many ? 'Start batch ' + nth : 'Start printing', 'start', (e) => startPrint(e.currentTarget, i, p), 'main');
    const one = b(many ? 'Mark batch printed' : 'Mark printed', 'done', (e) => markPrinted(e.currentTarget, i, [p]), printing ? 'main' : '');
    const printer = (cls) => b(p.printer ? 'Change printer' : 'Choose printer', 'move', () => printerDialog(i, p, ids(open)), cls);
    const time = !use('calendar') || !p.printerId || printing ? null : p.status === 'Scheduled' ? b('Change time', 'time', () => scheduleDialog(i, p)) : b('Schedule' + which, 'sched', () => scheduleDialog(i, p));
    const trouble = hit || intoQuiet(p), see = preview(i.link, i.name), menu = [];
    let main = [see];
    if (open.length) {
      // Two buttons: the next step, and the one most often used with it. A print with a problem offers the fix instead.
      main = !p.printerId ? [printer('main'), number] : printing ? [one, b(many ? 'Batch failed' : 'Print failed', 'fail', () => failDialog(i, p), 'danger')] : [start, trouble && time ? time : number];
      if (!main.includes(number)) menu.push(number);
      if (time && !main.includes(time)) menu.push(time);
      if (!p.printerId) menu.push(one);
      if (open.length > 1) menu.push(b('Mark all printed', 'all', (e) => markPrinted(e.currentTarget, i, open)));
      menu.push(see);
      if (p.printerId) menu.push(printer(''));
    }
    if (p.printerId && (p.status === 'Queued' || p.status === 'Scheduled') && others(p.printerId).length) menu.push(b('Printers that work', 'suit', () => suitDialog(i, p, ids(open))));
    if (use('calendar') && (p.status === 'Queued' || p.status === 'Printing')) menu.push(b(est ? 'Change estimate' : 'Add estimate', 'est', () => estimateDialog(i, p)));
    const place1 = placeNo(p), line = place1 ? lineUp(p.printerId) : [];
    if (place1 > 1) menu.push(b('Print next', 'next', (e) => act(e.currentTarget, 'order', orderBody(p.printerId, [p.group, ...line.map((x) => x.p.group).filter((g) => g !== p.group)]), i.name + ' is number 1 on ' + p.printer + '.')));
    if (line.length > 1) menu.push(b('Change order', 'ord', () => orderDialog(data.printers.find((m) => m.id === p.printerId))));
    menu.push(fixButton(i));
    if (data.me.role === 'Admin' && open.length && !printing) menu.push(b('How to queue a print', 'guide', () => printGuide()));
    if (!many) menu.push(b('Change status', 'st', () => statusDialog(i, p)));
    if (open.length) menu.push(b('Back to Approved', 'un', (e) => act(e.currentTarget, 'unqueue', { prints: ids(open) }, i.name + ' is back in Approved.')),
      stopButton(i, open.length, () => stopDialog(i, { copies: open.reduce((n, x) => n + x.copies, 0), prints: ids(open), printer: p.printer, printing: open.some((x) => x.status === 'Printing') }), 'q-' + p.group));
    const lines = many ? h('ol', { class: 'prints', role: 'list', 'aria-label': 'Batches' }, group.map((x, n) => h('li', {}, badge(x.status), h('span', { class: 'grow' }, 'Batch ' + (n + 1) + ', ' + copies(x.copies)),
      btn('Change', () => statusDialog(i, x), '', { 'aria-label': 'Change status of batch ' + (n + 1) + ', ' + i.name, 'data-key': 'st-' + x.id })))) : null;
    return tight({ key: 'q-' + p.group, item: i.id, level, no: place1, name: i.name, color: i.color, cls: 'st ' + p.status, main, menu,
      line: [i.person, many ? 'batch ' + nth + ' of ' + group.length + ', ' + copies(p.copies) : copies(total), i.color, p.printer || 'no printer yet',
        p.status === 'Scheduled' ? (p.when ? clock(p.when) : 'no time set') : printing && est ? (at.over ? 'past its estimate' : 'done about ' + until(Date.now(), at.end)) : p.status !== 'Printed' && est ? lasts(est) : ''],
      badge: tab === 'queue' ? null : badge(p.status), // the queue is already grouped by status
      notes: [hit ? h('p', { class: 'warn' }, h('strong', {}, hit.off ? 'Printer unavailable. ' : 'Time conflict. '), inWay(hit) + (hit.off ? '. Change this print\u2019s time or printer.' : '. Change one of the times.')) : intoQuiet(p) ? h('p', { class: 'warn' }, h('strong', {}, 'In quiet time. '), 'Quiet time is ' + quietText() + '. Tap Change time to move it or allow it.') : null,
        isPick(p) ? h('p', { class: 'pick' }, h('strong', {}, placeNo(p) === 1 ? 'Next up, and it fits the next opening' : 'Best fit for the next opening')) : null, words('Note', i.note)],
      detail: [h('dl', { class: 'facts' }, facts), lines] });
  }

  // Marks prints printed. With two or more copies in one, it asks how many came out first, and the missing ones go back to Approved or are canceled.
  // list: [{ i, p }]. mark(button, list) saves them as printed and gives something back if it worked. after(list, words, what mark gave) comes last.
  async function countPrinted(list, button, mark, after) {
    const many = list.filter(({ p }) => p.copies > 1 && p.status !== 'Printed');
    if (!many.length) { const out = await mark(button, list); if (out) after(list, '', out); return; }
    const rows = many.map(({ i, p }, n) => ({ i, p, was: p.copies, id: newId(), qty: quantityField(p.copies, 0, p.copies, many.length === 1 ? 'Copies of ' + i.name + ' that came out' : i.name + batchOf({ i, p }), 'came' + n) }));
    // The script cancels every copy that isn't on a printer. So with others still waiting to be queued, only the missing ones can't be canceled by themselves.
    const canStop = data.canStop && !rows.some((r) => left(r.i)), choice = (value, text, on) => { const c = h('input', { type: 'radio', name: 'rest', value }); c.checked = on; return h('label', { class: 'choice' }, c, h('span', { class: 'face' }, text)); };
    const told = h('p', { class: 'hint', role: 'status' }), pick = h('fieldset', { hidden: true }, h('legend', {}, 'The missing copies'), canStop ? h('div', { class: 'choices' }, choice('again', 'Print the rest', true), choice('stop', 'Stop there', false)) : null, told);
    const sizes = new Map(); for (const { i, p } of list) sizes.set(i.id, (sizes.get(i.id) || 0) + p.copies); // before anything is saved
    const go = h('button', { type: 'submit', class: 'btn main' }, 'Save'), stopping = () => canStop && form.querySelector('[name=rest]:checked').value === 'stop';
    const look = () => {
      const gone = rows.reduce((n, r) => n + r.was - (/^\d+$/.test(r.qty.input.value.trim()) ? Math.min(r.was, Number(r.qty.input.value)) : r.was), 0); pick.hidden = !gone; if (!gone) return;
      const text = stopping() ? copies(gone) + ' will be canceled. ' + [...new Set(rows.map((r) => r.i.person))].join(' and ') + ' will see that.' : copies(gone) + ' will go back to Approved, so you can queue ' + (gone === 1 ? 'it' : 'them') + ' again.' + (canStop || !data.canStop ? '' : ' To cancel copies, use Cancel there.');
      if (told.textContent !== text) told.textContent = text;
    };
    let steps = null, out = null, rest = list, words = ''; // trying again goes on from there. The numbers stay as they are, because the first try may have been saved
    const form = h('form', { novalidate: true, oninput: look, onchange: look, onsubmit: async (e) => {
      e.preventDefault();
      if (!steps) {
        const n = rows.map((r) => r.qty.check()), bad = n.indexOf(null); if (bad >= 0) { rows[bad].qty.input.focus(); return; }
        const short = rows.map((r, k) => ({ ...r, came: n[k] })).filter((r) => r.came < r.was), stop = short.length > 0 && stopping(), gone = short.reduce((t, r) => t + r.was - r.came, 0);
        rest = list.filter((x) => !short.some((r) => r.p.id === x.p.id && !r.came)); const made = rest.reduce((t, x) => { const r = short.find((y) => y.p.id === x.p.id); return t + (r ? r.came : x.p.copies); }, 0);
        words = gone ? (made ? copies(made) + ' printed. ' : 'None came out. ') + copies(gone) + (gone === 1 ? ' is ' : ' are ') + (stop ? 'canceled.' : 'back in Approved.') : '';
        steps = short.map((r) => () => act(go, 'failed', { print: r.p.id, newId: r.id, copies: r.was - r.came }));
        if (rest.length) steps.push(async () => { out = await mark(go, rest); return out; });
        if (stop) for (const id of new Set(short.map((r) => r.i.id))) { const of = short.filter((r) => r.i.id === id), gone = of.reduce((t, r) => t + r.was - r.came, 0), asked = sizes.get(id); const now = () => data.items.find((i) => i.id === id); steps.push(async () => now() && left(now()) === gone ? act(go, 'stop', { id, prints: [], loose: true, reason: (asked - gone) + ' of ' + asked + ' printed' }) : (lastProblem = 'This request changed in the meantime, so nothing more was canceled. The missing copies are in Approved.', null)); }
      }
      while (steps.length) { if (!await steps[0]()) break; steps.shift(); }
      if (steps.length) {
        const old = d.querySelector('.problem'); if (old) old.remove();
        if (!d.isConnected) return;
        d.querySelector('h2').after(h('p', { class: 'problem', role: 'alert' }, lastProblem));
        form.querySelectorAll('input, .step button').forEach((x) => { x.disabled = true; });
        return;
      }
      d.close(); after(rest, words, out);
    } }, rows.map((r) => r.qty.el), pick, h('div', { class: 'row' }, go, btn('Close', () => d.close())));
    const d = dialog('How many came out?', h('p', {}, many.length === 1 ? 'Change the number if some didn’t print well.' : 'Change a number if some of those didn’t print well.'), form);
  }
  // Saves the status, then opens the cost form for what was just printed
  const markPrinted = (button, i, list) => countPrinted(list.map((p) => ({ i, p })), button,
    (b, l) => act(b, 'print', { prints: l.map((x) => x.p.id), status: 'Printed' }, l.length === list.length && list.every((p) => p.copies < 2) ? i.name + ' is printed.' : ''),
    (l, words) => { if (words || list.some((p) => p.copies > 1)) cover.done(words || i.name + ' is printed.'); askCost(i.id, l.map((x) => x.p.id)); });
  function askCost(itemId, ids) {
    const i = data.items.find((x) => x.id === itemId);
    const list = i ? i.prints.filter((x) => ids.includes(x.id) && x.status === 'Printed' && !x.invoice && !(x.cost && x.cost.final)) : [];
    if (list.length && use('costs')) costDialog(i, list);
  }

  async function begin(d, button, i, p) {
    const done = i.name + ' is printing.', body = { print: p.id, status: 'Printing' };
    const out = d ? await actIn(d, button, 'print', body, done) : await act(button, 'print', body, done);
    return out;
  }
  const printingOn = (p) => allPrints().find((x) => x.p.id !== p.id && x.p.printerId === p.printerId && x.p.status === 'Printing');
  // What starting right now would run into, in words
  function risks(p) {
    const now = Date.now(), next = clash(p.printerId, now, estOf(p), [p.id]), q = p.quietOk ? null : quietHit(now, estOf(p));
    const off = offOf(data.printers.find((m) => m.id === p.printerId));
    return [off && off.on ? offText(off) + '.' : '', next && next.p.status !== 'Printing' && !(next.off && next.off.on) ? inWay(next) + ', so that one will show a time conflict until you move it.' : '',
      !q ? '' : now >= q.from ? 'It is quiet time now, until ' + until(now, q.to) + '.' : 'It should finish about ' + until(now, now + estOf(p) * MIN) + ', in quiet time.'].filter(Boolean);
  }
  // A printer can't run two prints, so the one still marked as printing is settled first. Then next(dialog, button) starts the new one.
  function busyDialog(printer, other, warns, next) {
    const id = newId(), one = other.p.copies === 1;
    const trouble = () => { if (d.isConnected) { const old = d.querySelector('.problem'); if (old) old.remove(); d.querySelector('h2').after(h('p', { class: 'problem', role: 'alert' }, lastProblem)); } };
    const yes = btn('It’s finished, start this one', () => countPrinted([other], yes, async (b) => { const out = await act(b, 'print', { print: other.p.id, status: 'Printed' }); if (!out) trouble(); return out; }, () => next(d, yes)), 'main');
    const failed = async () => {
      // If only some copies failed, the rest came out, so they are printed
      const rest = allPrints().find((x) => x.p.id === other.p.id && x.p.status === 'Printing');
      if (rest && !await act(no, 'print', { print: rest.p.id, status: 'Printed' })) { trouble(); return; }
      await next(d, no);
    };
    const no = btn(one ? 'It failed, start this one' : 'Some or all failed', async () => {
      if (!one) { failDialog(other.i, other.p, failed); return; }
      if (await act(no, 'failed', { print: other.p.id, newId: id, copies: 1 })) await failed(); else trouble();
    }, 'danger', { 'data-key': 'busy-fail' });
    const d = dialog(printer + ' is busy', h('p', {}, 'It is still marked as printing ' + other.i.name + ' for ' + other.i.person + (one ? '' : ', ' + copies(other.p.copies)) + '. One printer can’t run two prints, so tell the app how that one went first.'),
      h('ul', { class: 'tips' }, h('li', {}, 'Finished marks it printed.' + (use('costs') ? ' You can enter its cost later, on Costs.' : '')), h('li', {}, 'Failed puts the failed copies back in Approved, so you can queue them again.')),
      warns.map((t) => h('p', { class: 'warn' }, t)), h('div', { class: 'row top-gap' }, yes, no, btn('Not yet', () => d.close())));
  }
  function startPrint(button, i, p) {
    const other = printingOn(p);
    if (other) { busyDialog(p.printer, other, risks(p), (d, b) => begin(d, b, i, p)); return; }
    const list = risks(p);
    if (!list.length) { begin(null, button, i, p); return; }
    const yes = btn('Start anyway', () => begin(d, yes, i, p), 'main');
    const d = dialog('Start ' + i.name + ' now?', list.map((t) => h('p', { class: 'warn' }, t)), h('div', { class: 'row top-gap' }, yes, btn('Not yet', () => d.close())));
  }

  /* ---------- Prints that should be finished by now ----------
     Asked when the admin opens the app or comes back to it, never in the middle of something else. */
  const NO_ESTIMATE = 240, ASK_AGAIN = 60, NOT_NOW = 15; // minutes
  const lateSince = (p) => {
    const start = p.status === 'Printing' ? new Date(p.started || p.updated).getTime() : NaN, end = start + (estOf(p) ? Math.max(LEAST, estOf(p)) : NO_ESTIMATE) * MIN;
    return end < Date.now() ? { start, end } : null;
  };
  const waitUntil = () => box.get(localStorage, 'askLater') || {};
  const askLater = (ids, mins) => { const now = Date.now(), was = waitUntil(), keep = Object.fromEntries(Object.entries(was).filter(([, t]) => t > now)); ids.forEach((id) => { keep[id] = now + mins * MIN; }); box.set(localStorage, 'askLater', keep); };
  function askFinished() {
    if (!data || data.me.role !== 'Admin' || busy || formOpen() || tab === 'add' || draftInvoice) return;
    const later = waitUntil(), list = allPrints().map((x) => ({ ...x, late: lateSince(x.p) })).filter((x) => x.late && !(later[x.p.id] > Date.now()));
    if (!list.length) return;
    const left = new Map();
    const trouble = () => { const old = d.querySelector('.problem'); if (old) old.remove(); d.querySelector('h2').after(h('p', { class: 'problem', role: 'alert' }, lastProblem)); };
    // Takes answered prints off the list, and closes it after the last one
    const answered = (ids, text) => {
      ids.filter((id) => left.has(id)).forEach((id) => { left.get(id).remove(); left.delete(id); });
      if (all) all.hidden = left.size < 2;
      if (!left.size) d.close(); else d.querySelector('h2').focus();
      cover.done(text);
    };
    const row = ({ i, p, late }) => {
      const who = i.name + ' for ' + i.person, more = batchOf({ i, p });
      const yes = btn('Finished', () => countPrinted([{ i, p }], yes, async (b) => { const out = await act(b, 'print', { print: p.id, status: 'Printed' }); if (!out) trouble(); return out; }, (l, words) => answered([p.id], words || i.name + ' is printed.')), 'main', { 'aria-label': 'Finished, ' + who });
      const el = h('li', { class: 'sub-box' }, h('h3', {}, i.name), h('p', {}, 'For ' + i.person + (p.printer ? ', on ' + p.printer : '') + more + (p.copies > 1 ? ', ' + copies(p.copies) : '') + '. ' + (estOf(p) ? 'Should have finished about ' + until(Date.now(), late.end) + '.' : 'Started about ' + until(Date.now(), late.start) + ', with no estimate.')),
        h('div', { class: 'row top-gap' }, yes,
          btn('Still printing', () => { askLater([p.id], ASK_AGAIN); answered([p.id], 'OK. ' + i.name + ' stays as printing. The app can ask again in an hour.'); }, '', { 'aria-label': 'Still printing, ' + who }),
          btn('It failed', () => failDialog(i, p, async (n) => {
            const rest = allPrints().find((x) => x.p.id === p.id && x.p.status === 'Printing');
            if (rest && !await act(yes, 'print', { print: p.id, status: 'Printed' })) { trouble(); return; }
            answered([p.id], n < p.copies ? copies(n) + ' failed and went back to Approved. The rest are printed.' : i.name + ' is back in Approved.');
          }), 'danger', { 'aria-label': 'It failed, ' + who })));
      left.set(p.id, el);
      return el;
    };
    const all = list.length > 1 ? btn('All finished', () => countPrinted(list.filter((x) => left.has(x.p.id)), all, async (b, some) => {
      const groups = new Map(); some.forEach((x) => groups.set(x.i.id, [...(groups.get(x.i.id) || []), x.p.id]));
      const done = [];
      for (const ids of groups.values()) { if (!await act(b, 'print', { prints: ids, status: 'Printed' })) { if (done.length) answered(done, done.length + (done.length === 1 ? ' print is' : ' prints are') + ' marked printed. The rest didn’t save.'); trouble(); return null; } done.push(...ids); }
      return done;
    }, (some, words) => answered([...left.keys()], words || 'All ' + some.length + ' are marked printed.')), '') : null;
    const d = dialog(list.length > 1 ? 'Are these complete, or still printing?' : 'Is this complete, or still printing?', h('p', {}, (list.length > 1 ? 'These are' : 'This is') + ' still marked as printing.' + (use('costs') ? ' You can enter costs later, on Costs.' : '')),
      h('ul', { class: 'list', role: 'list' }, list.map(row)), h('div', { class: 'row top-gap' }, all, btn('Not now', () => d.close())));
    d.querySelector('h2').setAttribute('tabindex', '-1'); d.querySelector('h2').focus();
    d.addEventListener('close', () => { if (left.size) askLater([...left.keys()], NOT_NOW); });
  }

  async function copy(i) {
    try {
      await navigator.clipboard.writeText(i.number);
      say('Copied ' + i.number + '. Paste it into the search in Bambu Handy.');
    } catch { say('Copying is blocked here. The print number is ' + i.number + '.'); }
  }

  /* ---------- Form parts shared by Add and Change ---------- */
  function quantityField(value, least, max = data.limits.maxQuantity, label = 'How many?', id = 'qty') {
    const input = h('input', { id, type: 'text', inputmode: 'numeric', autocomplete: 'off', value: String(value), 'aria-describedby': id + '-hint ' + id + '-err' });
    const err = h('p', { class: 'err', id: id + '-err' });
    const bump = (d) => { input.value = String(Math.min(max, Math.max(least, (parseInt(input.value, 10) || least) + d))); check(); input.dispatchEvent(new Event('input', { bubbles: true })); heard.textContent = 'Quantity ' + input.value; };
    const heard = h('span', { class: 'sr', role: 'status' });
    function check() {
      const n = /^\d+$/.test(input.value.trim()) ? Number(input.value) : NaN;
      const bad = !(n >= least && n <= max);
      err.textContent = bad ? 'Choose a quantity from ' + least + ' to ' + max + '.' : '';
      bad ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
      return bad ? null : n;
    }
    return { input, check, el: h('div', { class: 'field' }, h('label', { for: id }, label), h('p', { class: 'hint', id: id + '-hint' }, 'From ' + least + ' to ' + max),
      h('div', { class: 'step' }, btn('−', () => bump(-1), '', { 'aria-label': 'One fewer' }), input, btn('+', () => bump(1), '', { 'aria-label': 'One more' })), heard, err) };
  }
  function colorField(value) {
    const list = data.colors.slice();
    if (value && !list.some((c) => c.name === value)) list.push({ name: value, hex: '' }); // no longer stocked, but already chosen
    const pick = value || (list[0] && list[0].name); // As shown, unless it is switched off
    const el = h('fieldset', {}, h('legend', {}, 'Color'), h('div', { class: 'choices' }, list.map((c) => {
      const i = h('input', { type: 'radio', name: 'color', value: c.name });
      i.checked = c.name === pick;
      return h('label', { class: 'choice' }, i, h('span', { class: 'face' }, paint(h('span', { class: 'dot', 'aria-hidden': 'true' }), c.name), c.name));
    })));
    return { el, get: () => { const c = el.querySelector(':checked'); return c ? c.value : ''; } };
  }
  function textField(id, label, value, max, hint) {
    const input = h(id === 'note' ? 'textarea' : 'input', { id, type: id === 'note' ? null : 'text', rows: id === 'note' ? '2' : null, maxlength: max, autocomplete: 'off', value: value || '', 'aria-describedby': hint ? id + '-hint' : null });
    return { input, el: h('div', { class: 'field' }, h('label', { for: id }, label), hint ? h('p', { class: 'hint', id: id + '-hint' }, hint) : null, input) };
  }

  // Opens the Add form with the same model and choices, ready to change. Nothing is asked for until it's sent.
  function printAgain(i) {
    const go = () => { saveDraft({ id: newId(), again: true, link: i.link, name: plainName(i.name) ? '' : i.name, guess: '', quantity: i.quantity, color: i.color, note: i.note || '', person: i.person === data.me.name ? '' : i.person }); openTab('add'); };
    if (!draft || !(draft.link || draft.note)) { go(); return; }
    const d = dialog('Replace what you started?', h('p', {}, 'There’s a request in Add that isn’t sent yet. ' + i.name + ' would take its place.'), h('div', { class: 'row' }, btn('Keep it', () => d.close(), 'main'), btn('Replace it', () => { d.close(); go(); })));
  }

  /* ---------- Add ---------- */
  function addScreen() {
    const d = draft || { id: newId() };
    const parent = data.me.role === 'Admin';
    const changed = !d.again ? [] : [parent && d.person && !data.clients.some((c) => c.active && c.name === d.person) ? d.person + ' isn’t an active client any more. Choose who it’s for.' : '', d.color && !data.colors.some((c) => c.name === d.color) ? d.color + ' isn’t on the color list any more. Choose another color.' : ''].filter(Boolean);
    const link = h('input', { id: 'link', type: 'text', inputmode: 'url', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', value: d.link || '', 'aria-describedby': 'link-hint link-err' });
    const err = h('p', { class: 'err', id: 'link-err' });
    const found = h('div', { class: 'found', hidden: true });
    const name = textField('name', 'Name', d.name, data.limits.maxName, 'Filled in from the link when we can. You can change it.');
    const who = parent ? field({ id: 'person', label: 'Who is it for?', kind: 'select', value: d.person || '', options: [['', 'Myself'], ...data.clients.filter((c) => c.active).map((c) => [c.name, c.name])] }) : null;
    const qty = quantityField(d.quantity || 1, 1);
    const color = colorField(data.colors.some((c) => c.name === d.color) ? d.color : null);
    const note = textField('note', 'Note (optional)', d.note, data.limits.maxNote, 'Anything we should know');
    let guess = d.guess || '', seenNumber = (readLink(d.link) || {}).number || '';
    const nameless = h('p', { class: 'hint gap', role: 'status' });
    const tell = () => { const f = readLink(link.value); nameless.textContent = f && !name.input.value.trim() ? 'This link has no name in it. Tap Preview to see the model and type its name below, or leave it blank and it will be called Model ' + f.number + '.' : ''; };
    name.input.addEventListener('input', tell);
    function look(complain) {
      const f = readLink(link.value);
      const bad = !f && (complain || false);
      err.textContent = bad ? (link.value.trim() ? 'That is not a MakerWorld model link. Open the model, tap Share, and copy the link.' : 'Paste a MakerWorld link first.') : '';
      bad ? link.setAttribute('aria-invalid', 'true') : link.removeAttribute('aria-invalid');
      found.hidden = !f;
      if (f) {
        const twin = data.items.find((x) => x.number === f.number && !plainName(x.name));
        const best = f.name || titleIn(link.value) || (twin ? twin.name : '');
        // Replace only a name the app filled in, never one that was typed. A new model never keeps the last one's name.
        if ((best && !name.input.value) || (name.input.value === guess && (best || f.number !== seenNumber))) { name.input.value = best; guess = best; }
        seenNumber = f.number;
        found.replaceChildren(h('p', {}, 'Print number ', h('strong', { class: 'num' }, f.number)), preview(linkFor(f), name.input.value || 'this model'), nameless);
        tell();
      }
      return f;
    }
    const keep = () => saveDraft({ id: d.id, again: d.again, link: link.value, name: name.input.value, guess, quantity: Number(qty.input.value) || 1, color: color.get(), note: note.input.value, person: who ? who.get() : '' });
    link.addEventListener('input', () => look(false));
    link.addEventListener('change', () => { if (link.value.trim()) look(true); });
    const paste = navigator.clipboard && navigator.clipboard.readText ? btn('Paste link', async () => {
      try { link.value = (await navigator.clipboard.readText()).slice(0, 2000); if (look(true)) say('Link added.'); keep(); }
      catch { say('Pasting is blocked here. Press and hold in the link box, then choose Paste.'); }
    }) : null;
    const go = h('button', { type: 'submit', class: 'btn main' }, parent ? 'Add to Approved' : 'Send request');

    async function send(ifListed) {
      const f = look(true), n = qty.check();
      if (!f) { link.focus(); return; }
      if (!n) { qty.input.focus(); return; }
      keep();
      const out = await act(go, 'add', { id: d.id, number: f.number, slug: f.slug, name: name.input.value, quantity: n, color: color.get(), note: note.input.value, person: who ? who.get() : '', ifListed });
      if (!out) return;
      if (out.listed) { listedDialog(out.listed, n, send); return; }
      const label = name.input.value.trim() || 'Model ' + f.number;
      saveDraft(null);
      tab = parent ? 'approved' : 'mine';
      show(true);
      cover.done(parent ? label + ' is approved.' : label + ' was sent for review.' + (outage().all ? ' It will wait until a printer is available.' : ''));
    }
    const form = h('form', { novalidate: true, oninput: keep, onchange: keep, onsubmit: (e) => { e.preventDefault(); send(); } },
      d.again ? null : h('div', { class: 'field' }, h('p', { class: 'hint', id: 'find-hint' }, 'Don’t have a model yet? Find one, then share it to Print List or copy its link.'),
        h('div', {}, h('a', { class: 'btn', href: 'https://makerworld.com/en', target: '_blank', rel: 'noopener noreferrer', 'aria-describedby': 'find-hint', 'data-key': 'find' }, 'Find a print on MakerWorld', h('span', { class: 'sr' }, ' (opens separately)')))),
      h('div', { class: 'field' }, h('label', { for: 'link' }, 'MakerWorld link'), h('p', { class: 'hint', id: 'link-hint' }, 'Paste the link or the print number.'), h('div', { class: 'row' }, link, paste), err),
      found, who && who.el, name.el, qty.el, color.el, note.el, h('div', {}, go));
    const h1 = screen(d.again ? 'Print it again' : parent ? 'Add a print' : 'Add a request', d.again ? h('p', { class: 'hint' }, 'The same model and choices as before. Change what you like.') : null, ...changed.map((t) => h('p', { class: 'warn' }, t)),
      shareMissed ? h('p', { class: 'problem', role: 'alert' }, 'That share did not include a MakerWorld model link. Open the model’s own page, then share again.') : null, parent ? null : offNotice(true), form);
    shareMissed = false;
    look(false);
    return h1;
  }

  /* ---------- Dialogs ---------- */
  // The speech bubble in the corner of a form. It comes last, so the first box still gets the focus.
  const talkCorner = () => make(Kit.talkBtn('corner'));
  function dialog(title, ...kids) {
    const from = document.activeElement && document.activeElement.getAttribute('data-key');
    const d = h('dialog', { 'aria-labelledby': 'dlg-title' }, h('h2', { id: 'dlg-title' }, title), ...kids, talkCorner());
    d.addEventListener('close', () => {
      d.remove();
      if (d.picked) return; // a choice was made in a menu, and it takes over from here
      if (data && tab !== 'add') show(); // the list may have changed while this was open
      const again = from && document.querySelector('[data-key="' + CSS.escape(from) + '"]');
      if (again) again.focus(); else if (data) { const t = document.querySelector('h1'); if (t) t.focus(); }
    });
    document.body.append(d); markFixed(d);
    d.showModal();
    lift($('notice')); // keeps a message that just appeared above this form
    return d;
  }
  // Problems inside a dialog are shown there, because the page behind it is out of reach.
  async function actIn(d, button, action, body, done) {
    let p = d.querySelector('.problem');
    if (p) p.remove();
    const out = await act(button, action, body);
    if (out) { d.close(); if (done) cover.done(done); return out; }
    if (d.isConnected) {
      p = h('p', { class: 'problem', role: 'alert' }, lastProblem);
      d.querySelector('h2').after(p);
      p.scrollIntoView({ block: 'center' });
    }
  }
  // A name box that also takes the model's MakerWorld link and turns it into the title
  function nameField(i, value) {
    const f = textField('name', 'Name', value, 1000, 'Type a name, or paste this model’s full MakerWorld link.');
    const err = h('p', { class: 'err', id: 'name-err', role: 'alert' }), good = h('p', { class: 'hint', role: 'status' });
    f.input.setAttribute('aria-describedby', 'name-hint name-err');
    const wrong = (t) => { err.textContent = t; t ? f.input.setAttribute('aria-invalid', 'true') : f.input.removeAttribute('aria-invalid'); return !t; };
    function look() {
      const v = f.input.value; good.textContent = '';
      if (!/https?:\/\/|makerworld\.com/i.test(v)) return wrong('');
      const l = readLink(v);
      if (!l) return wrong('That is not a MakerWorld model link.');
      if (l.number !== i.number) return wrong('That link is for a different model, number ' + l.number + '. This one is ' + i.number + '.');
      const title = l.name || titleIn(v);
      if (!title) return wrong('This link has only the number too. Open the model with Preview, then copy the link from there.');
      f.input.value = title; good.textContent = 'Name filled in from the link.';
      return wrong('');
    }
    f.input.addEventListener('input', look);
    const paste = navigator.clipboard && navigator.clipboard.readText ? btn('Paste link', async () => {
      const before = f.input.value;
      try { f.input.value = (await navigator.clipboard.readText()).slice(0, 1000); } catch { wrong('Pasting is blocked here. Press and hold in the name box, then choose Paste.'); return; }
      if (!f.input.value.trim()) { f.input.value = before; wrong('Nothing is copied yet.'); return; }
      look(); f.input.focus();
    }) : null;
    f.el.append(err, good);
    return { ...f, paste, get: () => f.input.value.trim(), check(need) {
      if (!look() || (need && !f.input.value.trim() && !wrong('Type a name, or paste the link.')) || (f.input.value.trim().length > data.limits.maxName && !wrong('Keep the name to ' + data.limits.maxName + ' characters or fewer.'))) { f.input.focus(); return false; }
      return true;
    } };
  }
  // Lists what is about to be approved. Anything not ready can be unticked.
  function approveDialog(list) {
    const on = new Set(list.map((i) => i.id)), err = h('p', { class: 'err', role: 'alert' });
    const look = () => { go.textContent = 'Approve ' + on.size; err.textContent = ''; };
    const go = btn('', async () => {
      if (!on.size) { err.textContent = 'Tick at least one request.'; return; }
      const n = on.size, out = await actIn(d, go, 'approve', { ids: [...on] }, n + (n === 1 ? ' request' : ' requests') + ' approved.');
      if (out && out.approved < n) say(out.approved + ' of ' + n + ' approved. The rest were already cancelled or decided.');
    }, 'main');
    look();
    const d = dialog('Approve these requests?', h('p', {}, 'Untick any you’re not ready to approve. They stay in Review.'),
      h('ul', { class: 'prints', role: 'list' }, list.map((i) => {
        const c = h('input', { type: 'checkbox', onchange: () => { c.checked ? on.add(i.id) : on.delete(i.id); look(); } }); c.checked = true;
        return h('li', {}, h('label', { class: 'check' }, c, h('span', {}, h('strong', {}, i.name), h('span', { class: 'sub' }, i.person + ', ' + copies(i.quantity) + ', ' + i.color + (plainName(i.name) ? '. Needs a name.' : '')))));
      })), err, h('div', { class: 'row top-gap' }, go, btn('Close', () => d.close())));
  }
  // Admins can note how long one copy takes, before it is on a printer
  function oneField(i) {
    if (data.me.role !== 'Admin' || !use('calendar') || i.status === 'Done' || i.status === 'Declined') return { el: null, check: () => true, get: () => undefined };
    return timeFields(i.one, 'Print time for one copy (optional)', 'MakerWorld shows it on the model’s page. It fills in the estimate when you queue this.');
  }
  // A past print of the same size is the best guess. Otherwise, the time for one copy times the number of copies.
  const guessFor = (i, k) => guessTime(i, k) || (i.one && i.one * k <= 30000 ? i.one * k : null);
  function fixDialog(i) {
    const time = oneField(i);
    const name = nameField(i, ''), go = h('button', { type: 'submit', class: 'btn main' }, 'Save');
    const d = dialog('Fix name of ' + i.name, h('p', {}, 'Tap Preview, copy the link from the model’s page on MakerWorld, then come back and paste it here.'), h('div', { class: 'row' }, preview(i.link, i.name), name.paste),
      h('form', { class: 'top-gap', novalidate: true, onsubmit: (e) => {
        e.preventDefault();
        if (name.check(true) && time.check(false)) actIn(d, go, 'edit', { id: i.id, name: name.get(), quantity: i.quantity, color: i.color, note: i.note, one: time.get() }, time.get() ? 'Name and time saved.' : 'Name saved.');
      } }, name.el, time.el, h('div', { class: 'row' }, go, btn('Close', () => d.close()))));
  }
  // Only for requests still called "Model 12345", and only while this person may change them
  const fixButton = (i) => (plainName(i.name) && (data.me.role === 'Admin' || i.status === 'Requested') ? btn('Fix name', () => fixDialog(i), '', { 'aria-label': 'Fix name, ' + i.name, 'data-key': 'fix-' + i.id }) : null);
  function editDialog(i) {
    const name = nameField(i, i.name), time = oneField(i);
    const qty = quantityField(i.quantity, Math.max(1, committed(i)));
    const color = colorField(i.color);
    const note = textField('note', 'Note (optional)', i.note, data.limits.maxNote);
    const go = h('button', { type: 'submit', class: 'btn main' }, 'Save changes');
    const d = dialog('Change ' + i.name, h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      if (!name.check(false)) return;
      const n = qty.check();
      if (!n) { qty.input.focus(); return; }
      if (!time.check(false)) return;
      actIn(d, go, 'edit', { id: i.id, name: name.get(), quantity: n, color: color.get(), note: note.input.value, one: time.get() }, 'Changes saved.');
    } }, name.el, qty.el, time.el, color.el, note.el, h('div', { class: 'row' }, go, btn('Close', () => d.close()))));
  }
  /* Printer choice, with a heads-up that never blocks */
  function printerField(i, value) {
    const list = data.printers.filter((p) => p.active);
    const note = h('p', { class: 'warn', role: 'status' });
    const err = h('p', { class: 'err', id: 'pr-err' });
    const get = () => { const c = el.querySelector(':checked'); return c ? c.value : ''; };
    const look = () => {
      const p = list.find((x) => x.id === get()), t = p && data.printTypes.find((x) => x.name === p.type);
      note.textContent = i.color === 'As shown' && t && !t.multicolor
        ? p.title + ' prints one color at a time. “As shown” may need more than one color.' : '';
      if (p && offOf(p)) note.textContent = [note.textContent, offText(offOf(p)) + '. You can still add prints to its queue.'].filter(Boolean).join(' ');
      if (p) err.textContent = '';
    };
    const el = h('fieldset', { 'aria-describedby': 'pr-err' }, h('legend', {}, 'Which printer?'), h('div', { class: 'choices wide' }, list.map((p) => {
      const c = h('input', { type: 'radio', name: 'printer', value: p.id, onchange: look });
      c.checked = p.id === value || list.length === 1;
      const busy = allPrints().some((x) => x.p.printerId === p.id && x.p.status === 'Printing');
      return h('label', { class: 'choice' }, c, h('span', { class: 'face' }, h('span', {}, p.title, h('span', { class: 'sub' }, p.type + (busy ? ' · printing now' : '')), offOf(p) ? h('span', { class: 'sub' }, (offOf(p).on ? 'Unavailable' : 'Time off soon')) : null)));
    })), note, err);
    look();
    return { el, get, check: () => { const v = get(); err.textContent = v ? '' : 'Choose a printer.'; if (!v) el.querySelector('input').focus(); return v; } };
  }
  function noPrinters() {
    const d = dialog('Add a printer first', h('p', {}, 'There are no printers to choose from yet.'),
      h('div', { class: 'row' }, btn('Open Settings', () => { d.close(); tab = 'settings'; show(true); }, 'main'), btn('Close', () => d.close())));
  }
  const anyPrinter = () => data.printers.some((p) => p.active);

  function queueDialog(i) {
    if (!anyPrinter()) { noPrinters(); return; }
    const rest = left(i), id = newId(), room = (m) => (m && m.max) || 10, chosen = () => data.printers.find((x) => x.id === which.get());
    const which = printerField(i, ''), qty = quantityField(rest, 1, rest, 'How many copies?');
    const each = quantityField(Math.min(rest, room(chosen())), 1, rest, 'Most copies in each print', 'each'), suit = suitField(i, which.get(), lastSuits(i));
    const plan = h('p', { class: 'found', role: 'status' }), full = h('p', { class: 'err', role: 'alert' });
    const time = timeFields(null, rest > 1 ? 'Estimated time for each print (optional)' : 'Estimated print time (optional)', 'You need this before you schedule it. MakerWorld and the slicer both show it.');
    let mine = false, typed = false; // true once someone has typed their own batch size, or their own time
    const guess = (k) => guessFor(i, k);
    const from = h('p', { class: 'hint', role: 'status' });
    time.el.addEventListener('input', () => { typed = true; from.textContent = ''; });
    const suggest = (n, e) => {
      if (typed) return;
      const last = n % e, t = guess(e);
      time.set(t);
      from.textContent = !t || (e === 1 && !last) ? '' : (guessTime(i, e) ? 'From the last time you printed ' + copies(e) + '.' : 'Worked out from ' + lasts(i.one) + ' a copy.') + (last && guess(last) ? ' The last batch is set to ' + lasts(guess(last)) + '.' : '') + ' Change it if the slicer says different.';
    };
    const sum = () => {
      const n = Number(qty.input.value), e = Math.min(n, Number(each.input.value)), b = n >= 1 && e >= 1 ? Math.ceil(n / e) : 0;
      plan.textContent = !b ? '' : b === 1 ? 'One print of ' + copies(n) + '.' : b + ' batches' + (n % e === 0 ? ' of ' + e : b === 2 ? ': ' + e + ' and ' + (n % e) : ': ' + (b - 1) + ' of ' + e + ', then ' + (n % e)) + '.';
      if (b) suggest(n, e);
      full.textContent = '';
    };
    each.el.addEventListener('input', () => { mine = true; });
    [qty, each].forEach((f) => f.input.addEventListener('input', sum)); sum();
    which.el.addEventListener('change', () => { if (!mine) each.input.value = String(Math.min(rest, room(chosen()))); suit.draw(which.get()); sum(); });
    const go = h('button', { type: 'submit', class: 'btn main' }, 'Add to queue'), extra = [rest > 1 ? each.el : null, others(which.get()).length ? suit.el : null].filter(Boolean);
    const more = extra.length ? h('details', { class: 'more' }, h('summary', { class: 'btn' }, 'More options'), h('div', { class: 'stack' }, extra)) : null;
    const d = dialog('Queue ' + i.name, h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const printer = which.check(), n = rest > 1 ? qty.check() : 1, per = rest > 1 ? each.check() : 1;
      if (!printer) return;
      if (!n) { qty.input.focus(); return; }
      if (!per || Math.min(n, per) > room(chosen())) { more.open = true; if (per) full.textContent = chosen().title + ' prints up to ' + room(chosen()) + ' copies at a time.'; each.input.focus(); return; }
      if (use('calendar') && !time.check(false)) return;
      actIn(d, go, 'queue', { id: i.id, newId: id, printer, copies: n, each: Math.min(n, per), est: use('calendar') ? time.get() : null, lastEst: use('calendar') && !typed && time.get() && n % per ? guess(n % per) : null, also: suit.get() }, i.name + ' is in the queue.');
    } }, which.el, ...(rest > 1 ? [qty.el, plan, full] : []), ...(use('calendar') ? [time.el, from] : []), more, h('div', { class: 'row' }, go, btn('Close', () => d.close()))));
  }
  const others = (id) => data.printers.filter((x) => x.active && x.id !== id);
  // Tick boxes for the other printers that would work
  function suitField(i, mainId, ticked) {
    const el = h('fieldset', {}), warn = h('p', { class: 'warn', role: 'status' });
    let on = new Set(ticked), main = mainId;
    const look = () => {
      const single = others(main).filter((m) => on.has(m.id) && !(data.printTypes.find((t) => t.name === m.type) || { multicolor: true }).multicolor);
      warn.textContent = i.color === 'As shown' && single.length ? single.map((m) => m.title).join(' and ') + (single.length > 1 ? ' print' : ' prints') + ' one color at a time. “As shown” may need more than one color.' : '';
    };
    function draw(id) {
      main = id;
      el.replaceChildren(h('legend', {}, 'Can also print on'), h('p', { class: 'hint' }, 'Tick any other printer that would work. The app may then suggest moving it, but never moves it for you.'),
        ...others(main).map((m) => { const c = h('input', { type: 'checkbox', onchange: () => { c.checked ? on.add(m.id) : on.delete(m.id); look(); } }); c.checked = on.has(m.id); return h('label', { class: 'check' }, c, m.title); }), warn);
      el.hidden = !others(main).length; look();
    }
    draw(mainId);
    return { el, draw, get: () => others(main).filter((m) => on.has(m.id)).map((m) => m.id) };
  }
  // The printers ticked last time this model was queued
  function lastSuits(i) {
    let last = null;
    for (const x of data.items) if (x.number === i.number) for (const q of x.prints) if (q.printerId && (!last || q.updated > last.updated)) last = q;
    return last && (last.also || []).length ? [last.printerId, ...last.also] : [];
  }
  function suitDialog(i, p, ids) {
    const f = suitField(i, p.printerId, p.also || []), go = h('button', { type: 'submit', class: 'btn main' }, 'Save');
    const d = dialog('Printers for ' + i.name, h('form', { novalidate: true, onsubmit: (e) => { e.preventDefault(); actIn(d, go, 'also', { prints: ids, also: f.get() }, 'Printers saved.'); } },
      h('p', {}, 'It is on ' + p.printer + ' now.'), f.el, h('div', { class: 'row' }, go, btn('Close', () => d.close()))));
  }
  function printerDialog(i, p, ids) {
    if (!anyPrinter()) { noPrinters(); return; }
    const which = printerField(i, p.printerId);
    const go = h('button', { type: 'submit', class: 'btn main' }, 'Save printer'), stop = h('p', { class: 'err', role: 'alert' });
    const d = dialog('Printer for ' + i.name, h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const printer = which.check();
      if (!printer) return;
      stop.textContent = '';
      const mine = allPrints().filter((x) => ids.includes(x.p.id));
      for (const x of mine) {
        const at = hold(x.p), hit = at && at.end > Date.now() && clash(printer, at.start, (at.end - at.start) / MIN, ids);
        if (hit) { stop.textContent = data.printers.find((q) => q.id === printer).title + ' isn’t free at that time: ' + inWay(hit) + '. Change this print’s time first, or pick another printer.'; return; }
      }
      actIn(d, go, 'move', { prints: ids, printer }, 'Printer saved.');
    } }, which.el, stop, h('div', { class: 'row' }, go, btn('Close', () => d.close()))));
  }
  function whenField(p, on) {
    const input = h('input', { id: 'when', type: 'datetime-local', value: p.when || (on ? (on.length > 10 ? on : on + 'T09:00') : ''), 'aria-describedby': 'when-hint' });
    return { input, el: h('div', { class: 'field' }, h('label', { for: 'when' }, 'Start time (optional)'), h('p', { class: 'hint', id: 'when-hint' }, 'Holds the printer, but nothing starts by itself. Without a time, nothing is held.'), input) };
  }
  function scheduleDialog(i, p, on) {
    const s = slot(i, p, on), go = h('button', { type: 'submit', class: 'btn main' }, 'Schedule');
    const d = dialog('Schedule ' + i.name, h('form', { novalidate: true, onsubmit: (e) => { e.preventDefault(); saveSlot(d, go, i, p, s, i.name + ' is scheduled.'); } },
      s.el, h('div', { class: 'row' }, go, btn('Close', () => d.close()))));
  }
  function statusDialog(i, p) {
    const s = slot(i, p), stop = h('p', { class: 'err', role: 'alert' }), go = h('button', { type: 'submit', class: 'btn main' }, 'Save status');
    const get = () => form.querySelector('[name=status]:checked').value;
    let told = false;
    const look = () => { s.el.hidden = get() !== 'Scheduled'; stop.textContent = ''; told = false; };
    const form = h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const to = get(), other = to === 'Printing' && p.status !== 'Printing' && p.printerId && printingOn(p);
      if (to === 'Scheduled') { saveSlot(d, go, i, p, s, 'Status saved.'); return; }
      if (other) { busyDialog(p.printer, other, risks(p), (b) => { b.close(); return begin(d, go, i, p); }); return; }
      if (to === 'Printing') {
        const list = p.status === 'Printing' ? [] : risks(p);
        if (list.length && !told) { told = true; stop.textContent = list.join(' ') + ' Tap Save status again to start anyway.'; return; }
        begin(d, go, i, p); return;
      }
      if (to === 'Printed' && p.status !== 'Printed' && p.copies > 1) { d.close(); markPrinted(go, i, [p]); return; }
      actIn(d, go, 'print', { print: p.id, status: to, when: s.when.input.value.slice(0, 16) }, 'Status saved.').then((out) => { if (out && to === 'Printed' && p.status !== 'Printed') askCost(i.id, [p.id]); });
    } }, h('fieldset', {}, h('legend', {}, 'Status'), h('div', { class: 'choices' }, ['Queued', 'Scheduled', 'Printing', 'Printed'].filter((v) => v !== 'Scheduled' || use('calendar') || p.status === v).map((v) => {
      const c = h('input', { type: 'radio', name: 'status', value: v, onchange: look }); c.checked = v === p.status;
      return h('label', { class: 'choice' }, c, h('span', { class: 'face tone ' + v }, icon(v), v));
    }))), s.el, stop, h('div', { class: 'row' }, go, btn('Close', () => d.close())));
    look();
    const d = dialog('Status of ' + i.name, form);
  }
  // then: what to do once it's saved, if this was asked on the way to something else
  function failDialog(i, p, then) {
    const id = newId(), qty = quantityField(p.copies, 1, p.copies, 'How many copies failed?');
    const go = h('button', { type: 'submit', class: 'btn danger' }, 'Mark as failed');
    const d = dialog(i.name + ' failed?', h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const n = qty.check();
      if (n) actIn(d, go, 'failed', { print: p.id, newId: id, copies: n }, then ? '' : 'Failed copies are back in Approved.').then((out) => { if (out && then) then(n); });
    } }, h('p', {}, 'Failed copies go back to Approved so you can queue them again.'), p.copies > 1 ? qty.el : null,
    h('div', { class: 'row' }, go, btn('Never mind', () => d.close()))));
  }

  /* ---------- Forms ---------- */
  const readNumber = (v) => { const t = String(v == null ? '' : v).replace(/[$,%\s]/g, ''); return t === '' ? null : /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN; };
  // One labelled field. Kinds: text, area, number, check, select, date
  function field(f) {
    const id = 'f-' + f.id, hint = f.hint ? h('p', { class: 'hint', id: id + '-hint' }, f.hint) : null, err = h('p', { class: 'err', id: id + '-err' });
    const about = { id, 'aria-describedby': (f.hint ? id + '-hint ' : '') + id + '-err', autocomplete: 'off', 'data-key': f.key };
    let input;
    if (f.kind === 'check') {
      input = h('input', { type: 'checkbox', ...about }); input.checked = !!f.value;
      return { ...f, input, get: () => input.checked, check: () => true, el: h('div', { class: 'field' }, h('label', { class: 'check', for: id }, input, f.label), hint, err) };
    }
    if (f.kind === 'select') { input = h('select', about, f.options.map(([v, t]) => h('option', { value: v }, t))); input.value = f.value || ''; }
    else if (f.kind === 'area') input = h('textarea', { ...about, rows: '3', maxlength: String(f.max || 300), value: f.value || '' });
    else input = h('input', { ...about, type: ['date', 'time', 'datetime-local'].includes(f.kind) ? f.kind : 'text', inputmode: f.kind === 'number' ? 'decimal' : f.mode, maxlength: /^date/.test(f.kind || '') ? null : '120', value: f.value == null ? '' : String(f.value) });
    const get = () => (f.kind === 'number' ? readNumber(input.value) : input.value.trim());
    const check = () => {
      const v = get(), num = f.kind === 'number';
      const bad = num && Number.isNaN(v) ? 'Use a number, like 12.5.' : f.need && (v === null || v === '') ? 'Fill this in' + (num && !f.above ? ', or enter 0.' : '.')
        : num && v !== null && f.above && !(v > 0) ? 'This must be more than 0.' : num && v !== null && f.most != null && v > f.most ? 'The most is ' + f.most + '.' : f.test ? f.test(v) : '';
      err.textContent = bad;
      bad ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
      return !bad;
    };
    input.addEventListener('input', () => { if (input.hasAttribute('aria-invalid')) check(); });
    return { ...f, input, get, check, el: h('div', { class: 'field' }, h('label', { for: id }, f.label), hint, input, err) };
  }
  function checkAll(fields) {
    const bad = fields.filter((f) => !f.el.hidden && !f.check());
    if (!bad.length) return true;
    for (let d = bad[0].input.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
    bad[0].input.focus();
    return false;
  }
  // Fields marked "more" go under a drop-down, so a form starts short
  function laidOut(fields) {
    const extra = fields.filter((f) => f.more);
    return [...fields.filter((f) => !f.more).map((f) => f.el), extra.length ? h('details', { class: 'more' }, h('summary', { class: 'btn' }, 'More options'), h('div', { class: 'stack' }, extra.map((f) => f.el))) : null];
  }
  // A dialog made of fields. save(values) returns [action, body, message].
  function formDialog(title, defs, label, save, after, intro) {
    const fields = defs.map(field);
    const values = () => Object.fromEntries(fields.map((f) => [f.id, f.get()]));
    const look = () => { const v = values(); fields.forEach((f) => { if (f.when) f.el.hidden = !f.when(v); }); };
    const go = h('button', { type: 'submit', class: 'btn main' }, label);
    const d = dialog(title, intro ? h('p', {}, intro) : null, h('form', { novalidate: true, oninput: look, onchange: look, onsubmit: async (e) => {
      e.preventDefault();
      if (!checkAll(fields)) return;
      const [action, body, done] = save(values());
      const out = await actIn(d, go, action, body, done);
      if (out && after) after(out);
    } }, laidOut(fields), h('div', { class: 'row' }, go, btn('Close', () => d.close()))));
    look();
  }

  /* ---------- Licenses ---------- */
  function licenseDialog(i) {
    const l = licenseOf(i);
    formDialog('License for ' + i.name, [
      { id: 'kind', label: 'License', kind: 'select', value: l.kind, options: [['Unlicensed', 'Unlicensed: no charge'], ['Open', 'Open: the license allows selling'], ['Licensed', 'Licensed: I have a paid membership']], hint: 'This applies to every print of model ' + i.number + '.' },
      { id: 'designer', label: 'Designer', value: l.designer, need: true, hint: 'Shown as a credit on invoices', when: (v) => v.kind !== 'Unlicensed' },
      { id: 'membership', label: 'Membership', kind: 'select', value: l.membership, options: [['', 'Not listed'], ...data.memberships.map((m) => [m.id, m.designer + (m.ends ? ', until ' + day(m.ends) : '')])], when: (v) => v.kind === 'Licensed', hint: 'Add memberships in Settings to get a warning when one ends.' },
    ], 'Save license', (v) => ['license', { number: i.number, name: i.name, ...v }, 'License saved.'], null,
    'Some free licenses, such as any marked NonCommercial, do not allow selling. Check the model’s page first.');
  }

  /* ---------- Costs ---------- */
  const PARTS = [['material', 'Material'], ['electricity', 'Electricity'], ['wear', 'Machine wear'], ['buffer', 'Failure buffer'], ['labor', 'Labor'], ['packaging', 'Packaging and fees']];
  const cents = (n) => Math.round((n + 1e-9) * 100) / 100;
  // The same formula as the Google script, for showing the total while typing
  function workOut(c) {
    const n = (x) => (x > 0 ? x : 0), out = {};
    out.material = c.filaments.reduce((sum, f) => sum + (f.spool > 0 ? n(f.price) / f.spool * n(f.grams) : 0), 0);
    out.electricity = n(c.watts) / 1000 * n(c.hours) * n(c.kwhRate);
    out.wear = c.lifeHours > 0 ? n(c.printerPrice) / c.lifeHours * n(c.hours) : 0;
    out.buffer = (out.material + out.electricity + out.wear) * n(c.bufferPct) / 100;
    out.labor = (n(c.prep) + n(c.cleanup) + n(c.post)) / 60 * n(c.laborRate);
    out.packaging = n(c.packaging);
    out.total = cents(PARTS.reduce((sum, [k]) => sum + out[k], 0));
    return out;
  }

  function costDialog(i, list) {
    const p = list[0], same = list.filter((x) => x.copies === p.copies), set = data.settings, was = p.cost, est = was ? null : estOf(p);
    // Start from what was saved, or from the last finished print of the same model
    let last = null;
    if (!was) for (const x of data.items) if (x.number === i.number) for (const q of x.prints) if (q.cost && q.cost.final && (!last || q.updated > last.updated)) last = q;
    const again = last && last.copies === p.copies ? last.cost : null, past = was || again || {};
    const start = (k, d) => (was ? was[k] : d);
    const who = field({ id: 'who', label: 'Printer used', kind: 'select', value: p.printerId, need: true, options: [['', 'Choose one'], ...data.printers.map((x) => [x.id, x.title])] });
    const mine = data.printers.find((x) => x.id === p.printerId) || {};
    const time = est || (past.hours == null ? null : Math.round(past.hours * 60));
    const hrs = field({ id: 'hrs', label: 'Hours', kind: 'number', value: time == null ? '' : Math.floor(time / 60), most: 2000 });
    const mins = field({ id: 'mins', label: 'Minutes', kind: 'number', value: time == null ? '' : time % 60, most: 59 });
    const timeErr = h('p', { class: 'err', role: 'alert' });
    const work = [['prep', 'Prep'], ['cleanup', 'Cleanup'], ['post', 'Post-processing']].map(([id, label]) => field({ id, label: label + ' (minutes)', kind: 'number', value: past[id], need: true }));
    const num = (id, label, value, more) => field({ id, label, kind: 'number', value: start(id, value), need: true, ...more });
    const rates = [
      num('kwhRate', 'Electricity rate ($ per kWh)', set.kwhRate), num('watts', 'Printer watts, on average', mine.watts), num('printerPrice', 'Printer price ($)', mine.price),
      num('lifeHours', 'Printer’s expected hours', mine.hours, { above: true, hint: 'Total hours you expect from it over its life' }), num('laborRate', 'Labor rate ($ per hour)', set.laborRate),
      num('bufferPct', 'Failure buffer (%)', set.bufferPct, { most: 100 }), num('packaging', 'Packaging and fees ($)', set.packaging),
    ];
    who.input.addEventListener('change', () => {
      const x = data.printers.find((y) => y.id === who.get()) || {};
      [[1, x.watts], [2, x.price], [3, x.hours]].forEach(([n, v]) => { rates[n].input.value = v ?? ''; });
      gaps();
    });

    const spools = h('div', { class: 'spools' });
    let filaments = [], made = 0;
    const number = () => filaments.forEach((x, n) => { x.title.textContent = filaments.length > 1 ? 'Filament ' + (n + 1) : 'Filament'; x.remove.hidden = filaments.length < 2; x.remove.setAttribute('aria-label', 'Remove filament ' + (n + 1)); });
    function addSpool(f, focus) {
      const n = ++made, row = {
        grams: field({ id: 'g' + n, label: 'Grams used', kind: 'number', value: f.grams, need: true }),
        price: field({ id: 'p' + n, label: 'Spool price ($)', kind: 'number', value: f.price ?? set.spoolPrice, need: true }),
        spool: field({ id: 's' + n, label: 'Spool weight (g)', kind: 'number', value: f.spool ?? set.spoolGrams, need: true, above: true }), title: h('legend', {}),
      };
      row.remove = btn('Remove', () => { filaments = filaments.filter((x) => x !== row); row.el.remove(); number(); add.focus(); live(); });
      row.el = h('fieldset', { class: 'sub-box' }, row.title, h('div', { class: 'three' }, row.grams.el, row.price.el, row.spool.el), row.remove);
      filaments.push(row); spools.append(row.el); number();
      if (focus) row.grams.input.focus();
    }
    const add = btn('Add another filament', () => { addSpool({}, true); live(); });
    (past.filaments && past.filaments.length ? past.filaments : [{}]).forEach((f) => addSpool(f));

    const values = () => {
      const a = hrs.get(), b = mins.get();
      return { hours: a === null && b === null ? null : (a || 0) + (b || 0) / 60, filaments: filaments.map((f) => ({ grams: f.grams.get(), price: f.price.get(), spool: f.spool.get() })),
        ...Object.fromEntries([...work, ...rates].map((f) => [f.id, f.get()])) };
    };
    const sum = h('dl', { class: 'facts sum' }), each = h('p', { class: 'hint' });
    function live() {
      const w = workOut(values());
      sum.replaceChildren(...PARTS.flatMap(([k, t]) => [h('dt', {}, t), h('dd', {}, money(w[k]))]), h('dt', { class: 'big' }, 'Total'), h('dd', { class: 'big' }, money(w.total)));
      each.textContent = (p.copies > 1 ? money(w.total / p.copies) + ' per copy. ' : '') + 'Parts are rounded, so they may not add up to the exact cent.';
    }
    const more = h('details', { class: 'more' }, h('summary', { class: 'btn' }, 'Rates for this print'), h('p', { class: 'hint gap' }, 'Changes here affect only this print. Your saved rates stay the same.'), h('div', { class: 'stack' }, rates.map((f) => f.el)));
    const gaps = () => { if (rates.some((f) => f.get() === null)) more.open = true; live(); };
    const all = same.length > 1 ? field({ id: 'all', label: 'Use these numbers for all ' + same.length + ' batches of ' + p.copies, kind: 'check', value: true }) : null;
    const go = h('button', { type: 'submit', class: 'btn main' }, 'Finalize cost');
    async function save(button, finalize) {
      timeErr.textContent = '';
      const everything = [who, hrs, mins, ...filaments.flatMap((f) => [f.grams, f.price, f.spool]), ...work, ...rates];
      const odd = everything.filter((f) => Number.isNaN(f.get()));
      if (!checkAll(finalize ? everything : odd)) return;
      if (finalize && !(values().hours > 0)) { timeErr.textContent = 'Enter the print time.'; hrs.input.focus(); return; }
      const use = all && all.get() ? same : [p], left2 = list.filter((x) => !use.includes(x)).map((x) => x.id);
      const out = await actIn(d, button, 'cost', { prints: use.map((x) => x.id), printer: who.get(), values: values(), finalize }, finalize ? 'Cost finalized.' : 'Saved. Finish it from Costs.');
      if (out && finalize && left2.length) askCost(i.id, left2);
    }
    const d = dialog('Cost of ' + i.name, h('p', {}, (groupOf(i, p).length > 1 ? 'One batch of ' : '') + copies(p.copies) + ' for ' + i.person + '.'),
      again ? h('p', { class: 'found' }, 'Filled in from the last time you printed this. Check that it still fits.') : null,
      last && !again ? h('p', { class: 'found' }, 'Last time you printed ' + last.copies + ' at once, so the grams start blank.') : null,
      est ? h('p', { class: 'found' }, 'The print time is your estimate. Change it if it took longer or shorter.') : null,
      h('form', { novalidate: true, oninput: live, onchange: live, onsubmit: (e) => { e.preventDefault(); save(go, true); } },
        who.el, h('fieldset', {}, h('legend', {}, 'Print time'), h('div', { class: 'three' }, hrs.el, mins.el), timeErr), spools, h('div', {}, add),
        h('fieldset', {}, h('legend', {}, 'Your time'), h('p', { class: 'hint' }, 'Enter 0 if there was none.'), h('div', { class: 'three' }, work.map((f) => f.el))),
        more, h('div', { class: 'sub-box' }, h('h3', {}, 'Cost'), sum, each), all && all.el,
        h('div', { class: 'row' }, go, btn('Save for later', (e) => save(e.currentTarget, false)), btn('Skip', () => d.close()))));
    gaps();
  }

  function costsScreen() {
    const todo = needCost(), done = [];
    for (const i of data.items) for (const p of i.prints) if (p.cost && p.cost.final && p.status === 'Printed') {
      const had = done.find((x) => x.p.group === p.group);
      if (had) had.list.push(p); else done.push({ i, p, list: [p] });
    }
    done.sort((a, b) => b.p.updated.localeCompare(a.p.updated));
    const line = ({ i, p, list }, finished) => {
      const total = finished ? list.reduce((n, q) => n + q.cost.total, 0) : 0, n = list.reduce((c, q) => c + q.copies, 0), on = list.map((q) => q.invoice).find(Boolean), w = finished && workOut(p.cost);
      const rows = [['For', i.person], ['Printed', copies(n) + (list.length > 1 ? ' in ' + list.length + ' batches' : '') + (p.printedOn ? ', ' + day(p.printedOn) : '')], ['Printer', p.printer || 'Not chosen'], ['License', licenseText(i)],
        finished ? ['Cost', money(total) + (n > 1 ? ', ' + money(total / n) + ' each' : '')] : null, on ? ['Invoice', on] : null].filter(Boolean);
      return h('li', { class: 'card flat' }, h('h3', {}, i.name), h('dl', { class: 'facts' }, rows.flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])),
        finished ? h('details', { class: 'more' }, h('summary', { class: 'btn', 'aria-label': 'Breakdown, ' + i.name }, 'Breakdown'), list.length > 1 ? h('p', { class: 'hint gap' }, 'For the first batch') : null,
          h('dl', { class: 'facts sum' }, PARTS.flatMap(([k, t]) => [h('dt', {}, t), h('dd', {}, money(w[k]))]))) : null,
        h('div', { class: 'row top-gap' }, finished
          ? (on ? null : btn('Reopen', (e) => act(e.currentTarget, 'reopen', { prints: list.map((q) => q.id) }, 'Reopened. It is back in Needs cost.'), '', { 'aria-label': 'Reopen cost, ' + i.name, 'data-key': 'ro-' + p.group }))
          : btn('Enter cost', () => costDialog(i, list), 'main', { 'aria-label': 'Enter cost, ' + i.name, 'data-key': 'co-' + p.group }), licenseButton(i)));
    };
    const save = (list) => csv('print-costs', [['Model', 'Print number', 'Client', 'Printed on', 'Copies', 'Printer', 'License', 'Designer', 'Hours', ...PARTS.map(([, t]) => t), 'Total', 'Invoice'],
      ...list.flatMap(({ i, list: prints }) => prints.map((q) => { const w = workOut(q.cost), l = licenseOf(i); return [i.name, i.number, i.person, q.printedOn, q.copies, q.printer, l.kind, l.designer, two(q.cost.hours), ...PARTS.map(([k]) => two(w[k])), two(q.cost.total), q.invoice]; }))]);
    const h1 = screen('Costs', ...filtered([...todo.map((x) => ({ ...x, open: true })), ...done], { client: (x) => x.i.person, status: (x) => (x.open ? 'Needs cost' : 'Finalized'), printer: (x) => x.p.printer || 'Not chosen', date: (x) => x.p.printedOn || '' }, 'Printed', 'prints', (hits, on) => {
      const a = hits.filter((x) => x.open), b = hits.filter((x) => !x.open);
      return [h('h2', { class: 'group' }, 'Needs cost (' + a.length + ')'), a.length ? h('ul', { class: 'list', role: 'list' }, a.map((x) => line(x, false))) : h('div', { class: 'empty' }, h('p', {}, on ? 'None here.' : 'Every printed item has a cost.')),
        b.length ? h('section', {}, h('div', { class: 'bar' }, h('h2', {}, 'Finalized (' + b.length + ')'), btn('Download (CSV)', () => save(b), '', { 'aria-label': 'Download (CSV), finalized costs', 'data-key': 'csv' })), h('ul', { class: 'list', role: 'list' }, b.map((x) => line(x, true)))) : null];
    }));
    withTools(h1);
    return h1;
  }

  /* ---------- Invoices ---------- */
  const practice = () => (data.settings.ready ? null : h('p', { class: 'found' }, data.settings.business
    ? 'Business setup is not finished, so invoices are practice only and nothing is due. See Settings.' : 'Practice mode: charges are crossed out and nothing is due.'));
  function invoicesScreen() {
    const x = paper && data.invoices.find((y) => y.id === paper.id);
    if (x) return paperScreen(x);
    if (draftInvoice) return invoiceForm();
    const card2 = (v) => {
      const d = v.details, a = (verb) => ({ 'aria-label': verb + ' ' + v.number });
      return h('li', { class: 'card flat' }, h('div', { class: 'card-head' }, h('h2', {}, v.number), badge({ Paid: 'Printed', Unpaid: 'Queued' }[v.status] || 'Plain', v.status)),
        h('dl', { class: 'facts' }, h('dt', {}, 'Client'), h('dd', {}, v.client), h('dt', {}, 'Created'), h('dd', {}, day(v.created)), h('dt', {}, 'Total due'), h('dd', {}, d.real ? money(d.total) : '$0.00 (practice)'),
          ...(v.paidOn ? [h('dt', {}, 'Paid'), h('dd', {}, day(v.paidOn) + ', ' + v.paidWith)] : [])),
        h('div', { class: 'row' }, btn('Open', () => { paper = { id: v.id, slip: false }; show(true); }, '', { ...a('Open'), 'data-key': 'io-' + v.id }),
          d.real && v.status === 'Unpaid' ? btn('Mark paid', () => formDialog('Mark ' + v.number + ' paid', [{ id: 'paidWith', label: 'Paid with', kind: 'select', value: 'Cash', options: ['Cash', 'PayPal', 'Venmo'].map((t) => [t, t]) }], 'Save payment',
            (f) => ['invoiceStatus', { id: v.id, status: 'Paid', ...f }, v.number + ' is paid.']), 'main', { ...a('Mark paid,'), 'data-key': 'ip-' + v.id }) : null,
          v.status === 'Paid' ? btn('Mark unpaid', (e) => act(e.currentTarget, 'invoiceStatus', { id: v.id, status: 'Unpaid' }, v.number + ' is unpaid.'), '', { ...a('Mark unpaid,'), 'data-key': 'iu-' + v.id }) : null,
          v.status !== 'Void' && (d.real || !data.settings.ready) ? btn('Void', () => voidDialog(v), 'danger', { ...a('Void'), 'data-key': 'iv-' + v.id }) : null));
    };
    const h1 = screen('Invoices', practice(), h('div', {}, btn('New invoice', () => { draftInvoice = { id: newId() }; show(true); }, 'main', { 'data-key': 'inew' })),
...filtered(data.invoices.slice().reverse(), { client: (v) => v.client, status: (v) => v.status, date: (v) => String(v.created || '').slice(0, 10) }, 'Created', 'invoices', (list) => (list.length ? [h('ul', { class: 'list', role: 'list' }, list.map(card2)),
        h('div', { class: 'top-gap' }, btn('Download (CSV)', () => csv('invoices', [['Number', 'Client', 'Created', 'Status', 'Practice only', 'Prints', 'Discount', 'Extra charge', 'Subtotal', 'Sales tax', 'Total', 'Total due', 'Due date', 'Paid on', 'Paid with'],
          ...list.map((v) => { const d = v.details; return [v.number, v.client, v.created, v.status, d.real ? 'No' : 'Yes', d.lines.length, two(d.discount || 0), two(d.extra || 0), two(d.subtotal || 0), two(d.tax || 0), two(d.total || 0), two(d.real && v.status === 'Unpaid' ? d.total : 0), d.due, v.paidOn, v.paidWith]; })]), '', { 'aria-label': 'Download (CSV), invoices', 'data-key': 'csv' }))]
        : h('div', { class: 'empty' }, h('p', {}, 'No invoices yet.')))));
    withTools(h1);
    return h1;
  }
  function voidDialog(x) {
    const go = btn('Void invoice', () => actIn(d, go, 'invoiceStatus', { id: x.id, status: 'Void' }, x.number + ' is void.'), 'danger');
    const d = dialog('Void ' + x.number + '?', h('p', {}, 'It stays in your records as void. Its prints can go on another invoice.'), h('div', { class: 'row' }, btn('Keep it', () => d.close()), go));
  }

  // Everything typed is kept in draftInvoice, so the form can be redrawn at any time.
  function invoiceForm() {
    const v = draftInvoice, set = data.settings, real = set.ready, people = data.clients.filter((c) => c.active);
    if (v.from == null) {
      const ago = new Date(data.today + 'T12:00:00Z'); ago.setUTCDate(ago.getUTCDate() - 30);
      Object.assign(v, { from: ago.toISOString().slice(0, 10), to: data.today, off: new Set(), delivery: 'Pickup' });
    }
    const f = (id, label, kind, more = {}, then) => {
      const x = field({ id, label, kind, value: v[id], key: 'inv-' + id, ...more });
      x.input.addEventListener('input', () => { v[id] = kind === 'check' ? x.input.checked : x.input.value; });
      x.input.addEventListener('change', () => { v[id] = kind === 'check' ? x.input.checked : x.input.value; if (then) { then(); show(); } });
      return x;
    };
    const redraw = () => {};
    const client = f('client', 'Client', 'select', { need: true, options: [['', 'Choose one'], ...people.map((c) => [c.name, c.name])] }, () => {
      const c = people.find((x) => x.name === v.client) || {};
      Object.assign(v, { off: new Set(), waiveMarkup: !!c.waiveMarkup, taxExempt: !!c.taxExempt, taxPct: null });
    });
    const from = f('from', 'Printed from', 'date', {}, redraw), to = f('to', 'Printed through', 'date', {}, redraw);
    const c = people.find((x) => x.name === v.client), parts = [client.el, h('div', { class: 'three' }, from.el, to.el)], fields = [client];
    let ready = [], live = () => {};
    if (c) {
      const inRange = (p) => p.status === 'Printed' && !p.invoice && (!v.from || p.printedOn >= v.from) && (!v.to || p.printedOn <= v.to);
      const rows = data.items.filter((i) => i.person === c.name).map((i) => ({ i, list: i.prints.filter(inRange), l: licenseOf(i) })).filter((x) => x.list.length);
      const free = (x) => x.l.kind === 'Unlicensed', priced = (x) => free(x) || x.list.every((p) => p.cost && p.cost.final);
      const price = (x) => (free(x) ? 0 : cents(x.list.reduce((n, p) => n + p.cost.total, 0) * (1 + (v.waiveMarkup ? 0 : set.markupPct) / 100)));
      ready = rows.filter(priced);
      const printRow = (x) => {
        const ok = priced(x), id = 'pk-' + x.i.id, w = lapsed(x.l), last = x.list.map((p) => p.printedOn).sort().pop();
        const tick = h('input', { type: 'checkbox', id, disabled: !ok, 'data-key': id, onchange: (e) => { e.target.checked ? v.off.delete(x.i.id) : v.off.add(x.i.id); live(); } });
        tick.checked = ok && !v.off.has(x.i.id);
        return h('li', {}, h('label', { class: 'check grow', for: id }, tick, h('span', {}, x.i.name, h('span', { class: 'sub' }, copies(x.list.reduce((n, p) => n + p.copies, 0)) + ', ' + x.i.color + ', ' + day(last)),
          h('span', { class: 'sub' }, !ok ? 'Needs cost' : free(x) ? 'No charge (unlicensed)' : money(price(x)) + (w ? '. Warning: ' + w : '')))),
        ok ? null : btn('Enter cost', () => costDialog(x.i, x.list.filter((p) => !(p.cost && p.cost.final))), 'main', { 'aria-label': 'Enter cost, ' + x.i.name, 'data-key': 'pc-' + x.i.id }), licenseButton(x.i));
      };
      parts.push(h('fieldset', {}, h('legend', {}, 'Prints'), rows.length ? h('ul', { class: 'prints', role: 'list' }, rows.map(printRow)) : h('p', { class: 'empty' }, 'No prints to invoice in these dates.')));
      const discount = f('discount', 'Discount ($)', 'number'), extra = f('extra', 'Extra charge ($)', 'number'), extraLabel = f('extraLabel', 'What is the extra charge for?', 'text', { hint: 'For example, shipping' });
      const auto = () => (v.delivery === 'Delivery' && c.taxPct != null ? c.taxPct : set.taxPct);
      const delivery = f('delivery', 'How will they get it?', 'select', { options: [['Pickup', 'Pickup'], ['Delivery', 'Delivery or shipping']] }, () => { v.taxPct = null; });
      fields.push(discount, extra);
      if (set.markupPct > 0) parts.push(f('waiveMarkup', 'Waive the ' + set.markupPct + '% markup', 'check', {}, redraw).el);
      parts.push(h('div', { class: 'three' }, discount.el, extra.el), extraLabel.el, delivery.el);
      let tax = null;
      if (real) {
        if (v.taxPct == null) v.taxPct = auto();
        tax = f('taxPct', 'Sales tax rate (%)', 'number', { need: true, most: 20, hint: 'New York generally uses the rate where the item changes hands.' });
        fields.push(tax);
        parts.push(tax.el, f('taxExempt', 'Tax exempt', 'check').el, f('due', 'Due date (optional)', 'date').el);
      }
      const total = h('dl', { class: 'facts sum' });
      parts.push(f('note', 'Note (optional)', 'area').el, h('div', { class: 'sub-box' }, h('h2', {}, 'Total'), total));
      live = () => {
        const sub = ready.filter((x) => !v.off.has(x.i.id)).reduce((n, x) => n + price(x), 0), cut = discount.get() || 0, plus = extra.get() || 0;
        const net = sub - cut + plus, t = real && !v.taxExempt ? cents(net * (tax.get() || 0) / 100) : 0;
        const amount = (n) => (real ? money(n) : h('span', {}, h('s', {}, money(n)), ' not charged'));
        const lines = [['Prints', amount(sub)], cut ? ['Discount', amount(cut)] : null, plus ? [extraLabel.get() || 'Extra charge', amount(plus)] : null, real ? ['Sales tax', money(t)] : ['Total', amount(net)]].filter(Boolean);
        total.replaceChildren(...lines.flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]), h('dt', { class: 'big' }, 'Total due'), h('dd', { class: 'big' }, money(real ? net + t : 0)));
      };
      live();
    }
    const go = h('button', { type: 'submit', class: 'btn main' }, 'Create invoice');
    const form = h('form', { novalidate: true, oninput: () => live(), onchange: () => live(), onsubmit: async (e) => {
      e.preventDefault();
      if (!checkAll(fields)) return;
      const prints = ready.filter((x) => !v.off.has(x.i.id)).flatMap((x) => x.list.map((p) => p.id));
      if (!prints.length) { say('Pick at least one print.'); return; }
      const out = await act(go, 'invoice', { id: v.id, real, client: v.client, from: v.from, to: v.to, prints, waiveMarkup: !!v.waiveMarkup, discount: readNumber(v.discount), extra: readNumber(v.extra),
        extraLabel: v.extraLabel, delivery: v.delivery, note: v.note, taxPct: real ? readNumber(v.taxPct) : null, taxExempt: !!v.taxExempt, due: v.due });
      if (!out) return;
      draftInvoice = null; paper = { id: out.invoice, slip: false }; show(true); cover.done('Invoice created.');
    } }, parts, h('div', { class: 'row' }, c ? go : null, btn('Cancel', () => { draftInvoice = null; show(true); })));
    return screen('New invoice', practice(), form);
  }

  // The page the client gets. It is always black on white, and prints without the rest of the app.
  function paperScreen(x) {
    const d = x.details, slip = paper.slip, kind = slip ? 'Packing slip' : 'Invoice';
    const amount = (n) => (d.real ? money(n) : h('span', {}, h('span', { class: 'sr' }, 'Crossed out: '), h('s', {}, money(n))));
    const block = (title, rows) => h('div', {}, h('h3', {}, title), rows.filter(Boolean).flatMap((t) => String(t).split('\n')).map((t) => h('p', {}, t)));
    const row = (a, b, big) => h('tr', { class: big ? 'big' : null }, h('th', { scope: 'row', colspan: '3' }, a), h('td', {}, b));
    const col = (t) => h('th', { scope: 'col' }, t), co = d.company;
    const page = h('article', { class: 'paper', 'aria-label': kind + ' ' + x.number },
      x.status === 'Void' ? h('p', { class: 'stamp' }, 'Void') : null,
      !slip && !d.real ? h('p', { class: 'stamp' }, 'Proof of concept: no payment due') : null,
      h('div', { class: 'paper-head' }, h('div', {}, h('h2', {}, kind), h('p', {}, (slip ? 'For ' : 'Number ') + x.number)),
        h('div', {}, h('p', {}, 'Date: ' + day(x.created)), !slip && d.due ? h('p', {}, 'Due: ' + day(d.due)) : null, !slip && d.real && x.status !== 'Void' ? h('p', {}, x.status) : null)),
      h('div', { class: 'paper-head' }, co.name || co.address || co.contact ? block('From', [co.name, co.address, co.contact]) : null, block('For', [d.client.name, d.client.address, d.client.email, d.client.phone])),
      h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Items' }, h('table', {}, h('caption', { class: 'sr' }, 'Items'), h('thead', {}, h('tr', {}, col('Item'), col('Printed'), col('Copies'), slip ? null : col('Price'))),
        h('tbody', {}, d.lines.map((l) => h('tr', {}, h('td', {}, h('strong', {}, l.name), h('span', { class: 'line' }, l.color), l.designer ? h('span', { class: 'line' }, 'Design by ' + l.designer) : null),
          h('td', {}, day(l.date)), h('td', {}, String(l.copies)), slip ? null : h('td', {}, l.charge ? amount(l.amount) : 'No charge')))),
        slip ? null : h('tfoot', {}, d.discount || d.extra || d.real ? row('Subtotal', amount(d.subtotal)) : null, d.discount ? row('Discount', amount(d.discount)) : null, d.extra ? row(d.extraLabel, amount(d.extra)) : null,
          d.real ? row(d.taxExempt ? 'Sales tax (exempt)' : 'Sales tax (' + d.taxPct + '%)', money(d.tax)) : row('Total', amount(d.total)), row('Total due', money(d.real ? d.total : 0), true)))),
      d.note ? block('Note', [d.note]) : null,
      !slip && d.pay.length ? block('How to pay', d.pay.map(([a, b]) => a + (b ? ': ' + b.replace(/\n/g, ' ') : ''))) : null,
      !slip && co.cert ? h('p', { class: 'line' }, 'NY Certificate of Authority: ' + co.cert) : null);
    const flip = (to, text) => btn(text, () => { paper.slip = to; show(); }, '', { 'aria-pressed': String(slip === to), 'data-key': 'flip-' + to });
    const h1 = screen(kind + ' ' + x.number, h('div', { class: 'row no-print' }, flip(false, 'Invoice'), flip(true, 'Packing slip')),
      h('div', { class: 'row no-print top-gap' }, btn('Print or save as PDF', () => window.print(), 'main', { 'data-key': 'pdf' }), btn('Back to invoices', () => { paper = null; show(true); })), page);
    document.title = kind + ' ' + x.number + ' ' + x.client; // becomes the PDF's file name
    return h1;
  }

  /* ---------- Settings ---------- */
  const folds = new Set(); // Settings sections that are open
  function settingsScreen() {
    const s = data.settings, pct = (n) => (n == null ? '' : n + '%'), cash = (n) => (n == null ? '' : '$' + (/\.\d$/.test(n) ? n.toFixed(2) : n));
    const facts = (rows) => h('dl', { class: 'facts' }, rows.flatMap(([a, b]) => [h('dt', {}, a), h('dd', { class: 'lines' }, b === '' || b == null ? 'Not set' : String(b))]));
    const list = (rows, none) => (rows.length ? h('ul', { class: 'list', role: 'list' }, rows) : h('div', { class: 'empty' }, h('p', {}, none)));
    const old = (t, rows) => (rows.length ? h('section', {}, h('h3', { class: 'group' }, t), list(rows)) : null);
    const b = (text, name, key, fn, cls) => btn(text, fn, cls, { 'aria-label': text + ', ' + name, 'data-key': key });
    const printer = (p) => h('li', { class: 'card flat' }, h('h3', {}, p.title), facts([['Make', p.make], ['Model', p.model], ['Print type', p.type], ['Most copies', p.max], ...(p.active && offOf(p) ? [['Right now', offOf(p).on ? offText(offOf(p)).slice(p.title.length + 4).replace(/^./, (c) => c.toUpperCase()) : offText(offOf(p)).slice(p.title.length + 9).replace(/^./, (c) => c.toUpperCase())]] : []), ...(use('costs') ? [['Price', cash(p.price)], ['Expected hours', p.hours], ['Average watts', p.watts]] : [])]),
      h('div', { class: 'row' }, b('Edit', p.title, 'pe-' + p.id, () => printerForm(p)),
        ...offButtons(p, 'so'), b(p.active ? 'Retire' : 'Bring back', p.title, 'pr-' + p.id, (e) => act(e.currentTarget, 'printer', { ...p, active: !p.active }, p.title + (p.active ? ' is retired.' : ' is back.')))));
    const person = (c) => h('li', { class: 'card flat' }, h('h3', {}, c.name), facts([...(data.googleReady ? [['Sign-in', !c.google ? 'Code' : (c.codeOff ? 'Google' : 'Google or a code') + (c.googleUsed ? '' : ', not used yet')]] : []), ['Contact', [c.email, c.phone].filter(Boolean).join('\n')], ...(use('invoices') ? [['Billing', [c.billingName, c.address].filter(Boolean).join('\n')]] : []), ...(c.waiveMarkup ? [['Markup', 'Waived']] : []), ...(c.taxExempt ? [['Sales tax', 'Exempt']] : [])]),
      h('div', { class: 'row' }, b('Edit', c.name, 'ce-' + c.name, () => clientForm(c)), c.codeOff ? null : b('New code', c.name, 'cc-' + c.name, () => codeDialog(c)),
        b(c.active ? 'Turn off' : 'Turn on', c.name, 'ca-' + c.name, (e) => act(e.currentTarget, 'client', { ...c, active: !c.active }, c.name + (c.active ? ' can no longer sign in.' : ' can sign in again.')))));
    const member = (m) => h('li', { class: 'card flat' }, h('h3', {}, m.designer), h('p', {}, !m.ends ? 'No end date' : (m.ends < data.today ? 'Ended ' : 'Until ') + day(m.ends)),
      h('div', { class: 'row' }, b('Edit', m.designer, 'me-' + m.id, () => memberForm(m)), b('Remove', m.designer, 'mr-' + m.id, (e) => act(e.currentTarget, 'dropMembership', { id: m.id }, 'Membership removed.'), 'danger')));
    const split = (all) => [all.filter((x) => x.active), all.filter((x) => !x.active)], [on, off] = split(data.printers), [here, gone] = split(data.clients);
    // Each section stays closed until it is wanted, with a few words on what is inside
    const part = (key, title, brief, ...inside) => h('details', { class: 'fold', open: folds.has(key), ontoggle: (e) => { e.target.open ? folds.add(key) : folds.delete(key); } },
      h('summary', { 'data-key': 'fold-' + key }, h('h2', {}, title), h('span', { class: 'brief' }, brief)), h('div', { class: 'inside' }, inside));
    const some = (n, one, many) => (n ? n + ' ' + (n === 1 ? one : many) : 'None yet'), box2 = (...x) => h('div', { class: 'card flat' }, x), money2 = use('invoices'), costs = use('costs'), row = (x) => h('div', { class: 'row bottom-gap' }, x);
    const names = [['calendar', 'Calendar'], ['costs', 'Costs'], ['invoices', 'Invoices'], ['feedback', 'Feedback']].filter(([k]) => use(k)).map((x) => x[1]);
    return screen('Settings', h('p', { class: 'hint' }, 'Tap a section to open it.'),
      data.googleReady ? part('mine', 'Your sign-in', data.me.codeOff ? 'Google' : data.me.google ? data.me.googleUsed ? 'Google or your PIN' : 'PIN. Google not used yet' : 'PIN', box2(facts([['Google', data.me.google || 'Not added yet'], ['PIN', data.me.codeOff ? 'Off' : 'On']]), row(btn('Edit', myForm, '', { 'data-key': 'mysign', 'aria-label': 'Edit, Your sign-in' })))) : null,
      part('printers', 'Printers', some(on.length, 'printer', 'printers') + (on.some((m) => offOf(m) && offOf(m).on) ? ', ' + on.filter((m) => offOf(m) && offOf(m).on).length + ' unavailable' : ''), row(btn('Add a printer', () => printerForm(), 'main', { 'data-key': 'padd' })), list(on.map(printer), 'No printers yet. Add one so you can queue prints.'), old('Retired', off.map(printer))),
      part('clients', 'Clients', some(here.length, 'client', 'clients'), row(btn('Add a client', () => clientForm(), 'main', { 'data-key': 'cadd' })), list(here.map(person), 'No clients yet.'), old('Turned off', gone.map(person))),
      part('use', 'What you use', names.length ? names.join(', ') : 'Requests and queue only', box2(facts([['Calendar', use('calendar') ? 'On' : 'Off'], ['Costs', costs ? 'On' : 'Off'], ['Invoices', money2 ? 'On' : 'Off'], ['Feedback', use('feedback') ? 'On' : 'Off']]), h('p', { class: 'hint' }, 'Turning one off hides it. Nothing is deleted.'), row(btn('Edit', useForm, '', { 'data-key': 'use', 'aria-label': 'Edit, What you use' })))),
      use('calendar') ? part('sched', 'Scheduling', quietSet() ? 'Quiet ' + quietText() : 'No quiet time', box2(facts([['Between prints', lasts(gap())], ['Shortest hold', lasts(LEAST)], ['Quiet time', quietText()], ...(quietSet() ? [['Finish by', wall(quietSet().from + quietSet().grace)]] : [])]), row(btn('Edit', gapForm, '', { 'data-key': 'gap', 'aria-label': 'Edit, Scheduling' })))) : null,
      costs ? part('rates', 'Rates', cash(s.spoolPrice) + ' spool, ' + cash(s.laborRate) + ' an hour', box2(facts([['Spool', cash(s.spoolPrice) + ' for ' + s.spoolGrams + ' g'], ['Electricity', cash(s.kwhRate) + ' per kWh'], ['Labor', cash(s.laborRate) + ' per hour'],
        ['Failure buffer', pct(s.bufferPct)], ['Packaging and fees', cash(s.packaging)], ['Markup', pct(s.markupPct)]]), row(btn('Edit rates', ratesForm, '', { 'data-key': 'rates' })))) : null,
      money2 ? part('members', 'Memberships', some(data.memberships.length, 'membership', 'memberships'), row(btn('Add a membership', () => memberForm(), '', { 'data-key': 'madd' })), list(data.memberships.map(member), 'Add the paid commercial memberships you have.')) : null,
      money2 ? part('company', 'Company', s.companyName || 'Not set', box2(facts([['Name', s.companyName], ['Address', s.companyAddress], ['Contact', s.companyContact],
        ['Payments', [[s.payCash, 'Cash'], [s.payPaypal, 'PayPal'], [s.payVenmo, 'Venmo']].filter((x) => x[0]).map((x) => x[1]).join(', ')]]), row(btn('Edit company', companyForm, '', { 'data-key': 'company' })))) : null,
      money2 ? part('biz', 'Run as a business', s.ready ? 'On' : s.business ? 'Not finished' : 'Off', box2(h('p', {}, h('strong', {}, s.ready ? 'On. New invoices are real.' : s.business ? 'Not finished. Invoices are still practice only.' : 'Off. Invoices are practice only, and nothing is due.')),
        s.business && s.missing.length ? h('div', {}, h('p', {}, 'Still needed:'), h('ul', {}, s.missing.map((m) => h('li', {}, m)))) : null,
        h('div', { class: 'row' }, btn(s.business ? 'Edit setup' : 'Turn on', businessForm, '', { 'data-key': 'biz', 'aria-label': s.business ? 'Edit setup, Run as a business' : 'Turn on, Run as a business' }), s.business ? b('Turn off', 'Run as a business', 'bizoff', (e) => act(e.currentTarget, 'settings', { values: { business: false } }, 'Back to practice mode.')) : null))) : null,
      h('p', { class: 'hint gap' }, 'Filament colors and your admin PIN are still changed in your Google Sheet.'));
  }
  const useDefs = () => { const v = data.settings; return [
    { id: 'useCalendar', label: 'Calendar and scheduling', kind: 'check', value: v.useCalendar, hint: 'Start times, print estimates, quiet time and what fits next' },
    { id: 'useCosts', label: 'Costs', kind: 'check', value: v.useCosts, hint: 'What each print costs you' },
    { id: 'useInvoices', label: 'Invoices', kind: 'check', value: v.useInvoices, when: (x) => x.useCosts, hint: 'Bills and packing slips. These need Costs.' },
    { id: 'useFeedback', label: 'Feedback', kind: 'check', value: v.useFeedback, hint: 'A place for ideas, problems and questions about the app, from you and your clients' }]; };
  function useForm() { formDialog('What you use', useDefs(), 'Save', (values) => ['settings', { values }, 'Saved.'], null, 'Turning one off hides it. Nothing is deleted, and you can turn it back on any time.'); }
  function printerDefs(p) {
    const known = data.printTypes.map((t) => t.name), other = p && !known.includes(p.type), v = p || { make: 'Bambu Lab' };
    return [
      { id: 'make', label: 'Make', value: v.make, need: true }, { id: 'model', label: 'Model', value: v.model, need: true, hint: 'For example, P1S or A1 mini' },
      { id: 'type', label: 'Print type', kind: 'select', need: true, value: other ? 'Other' : v.type, options: [['', 'Choose one'], ...[...known, 'Other'].map((t) => [t, t])] },
      { id: 'what', label: 'What type?', value: other ? p.type : '', need: true, when: (x) => x.type === 'Other' },
      { id: 'max', label: 'Most copies in one print', kind: 'number', value: v.max || 10, need: true, above: true, most: data.limits.maxQuantity, more: true, hint: 'Bambu Handy allows 10. Larger orders are split into batches.' },
      { id: 'nickname', label: 'Nickname (optional)', value: v.nickname, more: true, hint: 'Helps if you have two of the same model' },
      ...(use('costs') ? [
      { id: 'price', label: 'Printer price ($)', kind: 'number', value: v.price, more: true, hint: 'Used for costs. You can leave this and the next two blank for now.' },
      { id: 'hours', label: 'Expected hours', kind: 'number', above: true, value: v.hours, more: true, hint: 'Total printing hours you expect over its life' },
      { id: 'watts', label: 'Average watts while printing', kind: 'number', value: v.watts, more: true }] : []),
    ];
  }
  const toPrinter = ({ what, ...x }, id, active) => ({ id, ...(data.printers.find((p) => p.id === id) || {}), ...x, type: x.type === 'Other' ? what : x.type, active });
  function printerForm(p) {
    const id = p ? p.id : newId();
    formDialog(p ? 'Edit ' + p.title : 'Add a printer', printerDefs(p), 'Save printer', (v) => ['printer', toPrinter(v, id, p ? p.active : true), 'Printer saved.']);
  }
  // Google, a code, or both. The address is asked for only when it's needed.
  const wayDefs = (v) => !data.googleReady ? [] : [
    { id: 'way', label: 'How do they sign in?', kind: 'select', value: !v.google ? 'code' : v.codeOff ? 'google' : 'both', options: [['code', 'With a code'], ['google', 'With Google'], ['both', 'Either one']] },
    { id: 'google', label: 'Their Google address', mode: 'email', value: v.google, need: true, when: (x) => x.way !== 'code', hint: 'Only people you list can get in.' }];
  const wayOut = ({ way, google, ...x }) => (way ? { ...x, google: way === 'code' ? '' : google, codeOff: way === 'google' } : x);
  function myForm() {
    const m = data.me;
    formDialog('Your sign-in', [
      { id: 'google', label: 'Your Google address', mode: 'email', value: m.google },
      ...(m.googleUsed ? [{ id: 'pin', label: 'My PIN works too', kind: 'check', value: !m.codeOff, hint: 'If you turn it off, sign in with Google from then on.' }] : []),
    ], 'Save', (x) => ['myGoogle', { google: x.google, codeOff: m.googleUsed ? !x.pin : false }, 'Saved.'], null, m.googleUsed ? 'You’ve signed in with Google, so you can turn your PIN off if you like.' : 'Your PIN stays on until you’ve signed in with Google once.');
  }
  function clientForm(c) {
    const v = c || {};
    formDialog(c ? 'Edit ' + c.name : 'Add a client', [
      ...(c ? [] : [{ id: 'name', label: 'Name', need: true, hint: 'A first name or nickname is fine. It can’t be changed later.' }]), ...wayDefs(v),
      { id: 'email', label: 'Email (optional)', mode: 'email', value: v.email, more: !c }, { id: 'phone', label: 'Phone (optional)', mode: 'tel', value: v.phone, more: !c }, ...(use('invoices') ? [{ id: 'billingName', label: 'Name for invoices (optional)', value: v.billingName, more: true },
      { id: 'address', label: 'Billing address (optional)', kind: 'area', value: v.address, more: true }, { id: 'waiveMarkup', label: 'Waive markup for this client', kind: 'check', value: v.waiveMarkup, more: true },
      { id: 'taxExempt', label: 'Tax exempt', kind: 'check', value: v.taxExempt, more: true }, { id: 'taxPct', label: 'Sales tax rate at their address (%), optional', kind: 'number', most: 20, value: v.taxPct, more: true }] : []),
    ], c ? 'Save client' : 'Add client', (x) => ['client', c ? { ...c, ...wayOut(x), name: c.name, active: c.active } : { ...wayOut(x), isNew: true }, 'Client saved.'], showCode);
  }
  function codeDialog(c) {
    const go = btn('Make a new code', async () => { const out = await actIn(d, go, 'client', { ...c, newCode: true }, 'New code made.'); if (out) showCode(out); }, 'main');
    const d = dialog('New code for ' + c.name + '?', h('p', {}, 'Their old code stops working, and they are signed out everywhere.'), h('div', { class: 'row' }, go, btn('Keep the old one', () => d.close())));
  }
  function showCode(out) {
    if (!out.newCode) return;
    const err = h('p', { class: 'err', role: 'alert' });
    const d = dialog('Their code', h('p', {}, 'Share this privately. It is also in the People tab of your Sheet.'), h('p', { class: 'code' }, out.newCode),
      h('div', { class: 'row' }, btn('Copy invite', async () => {
        try { await navigator.clipboard.writeText(invite(out.newCode)); d.close(); say('Copied. Paste it into a private message.'); }
        catch { err.textContent = 'Copying is blocked here. Write the code down instead.'; }
      }, 'main'), btn('Done', () => d.close())), err);
  }
  function memberForm(m) {
    const id = m ? m.id : newId();
    formDialog(m ? 'Edit membership' : 'Add a membership', [{ id: 'designer', label: 'Designer', value: m && m.designer, need: true }, { id: 'ends', label: 'End date (optional)', kind: 'date', value: m && m.ends, hint: 'You get a warning after this date.' }],
      'Save membership', (v) => ['membership', { id, ...v }, 'Membership saved.']);
  }
  const saveValues = (done) => (values) => ['settings', { values }, done];
  function rateDefs() {
    const n = (id, label, more = {}) => ({ id, label, kind: 'number', value: data.settings[id], need: true, ...more });
    return [n('spoolPrice', 'Spool price ($)'), n('spoolGrams', 'Spool weight (g)', { above: true }), n('kwhRate', 'Electricity rate ($ per kWh)'), n('laborRate', 'Labor rate ($ per hour)'),
      n('bufferPct', 'Failure buffer (%)', { more: true, most: 100, hint: 'Added to material, electricity and machine wear' }), n('packaging', 'Packaging and fees ($)', { more: true, hint: 'For each print' }), n('markupPct', 'Markup (%)', { more: true, hint: 'Built into invoice prices. Clients don’t see it.' })];
  }
  function ratesForm() {
    formDialog('Rates', rateDefs(), 'Save rates', saveValues('Rates saved.'), null, 'Finalized costs and invoices keep the rates they were made with.');
  }
  function companyForm() {
    const s = data.settings;
    const pay = (k, name, hint) => [{ id: 'pay' + k, label: 'Accept ' + name, kind: 'check', value: s['pay' + k] }, { id: 'pay' + k + 'Note', label: name + ' instructions (optional)', value: s['pay' + k + 'Note'], hint, when: (v) => v['pay' + k] }];
    formDialog('Company and payments', [{ id: 'companyName', label: 'Company name', value: s.companyName }, { id: 'companyAddress', label: 'Billing address', kind: 'area', value: s.companyAddress }, { id: 'companyContact', label: 'Email or phone', value: s.companyContact },
      ...pay('Cash', 'Cash', 'For example, pay at pickup'), ...pay('Paypal', 'PayPal', 'Your PayPal name or link'), ...pay('Venmo', 'Venmo', 'Your Venmo name')], 'Save company', saveValues('Company saved.'), null, 'These appear on invoices. Don’t enter bank account numbers.');
  }
  function businessForm() {
    const s = data.settings;
    formDialog('Run as a business', [{ id: 'companyName', label: '1. Company name', value: s.companyName }, { id: 'companyAddress', label: '2. Company address', kind: 'area', value: s.companyAddress },
      { id: 'certNumber', label: '3. New York Certificate of Authority number', value: s.certNumber, hint: 'Register with the NY Tax Department at least 20 days before you start, and wait until the certificate arrives.' },
      { id: 'certDate', label: '4. Date the certificate arrived', kind: 'date', value: s.certDate }, { id: 'taxPct', label: '5. Your local sales tax rate (%)', kind: 'number', most: 20, value: s.taxPct || '', hint: 'State and local combined. Look it up at tax.ny.gov.' }],
    'Save setup', (v) => ['settings', { values: { ...v, taxPct: v.taxPct || 0, business: true } }, 'Business setup saved.'], null,
    'Real charges start only when all five are filled in. You can save now and finish later. This is not tax advice, so check with the Tax Department.');
  }
  function declineDialog(i) {
    const why = textField('note', 'Reason (optional)', '', data.limits.maxNote, i.person + ' will see this.');
    const go = h('button', { type: 'submit', class: 'btn main' }, 'Decline request');
    const d = dialog('Decline ' + i.name + '?', h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      actIn(d, go, 'status', { id: i.id, status: 'Declined', parentNote: why.input.value }, i.name + ' was declined.');
    } }, why.el, h('div', { class: 'row' }, go, btn('Keep it', () => d.close()))));
  }
  // The icon is easy to tap by accident, so this asks first
  function signOutDialog() {
    const d = dialog('Sign out?', h('p', {}, (data.me.googleUsed && data.me.codeOff ? 'You’ll need Google to sign in again.' : 'You’ll need Google or your ' + (data.me.role === 'Admin' ? 'PIN' : 'code') + ' to sign in again.') + (draft && (draft.link || draft.note) ? ' The print you started adding will be cleared.' : '')),
      h('div', { class: 'row' }, btn('Stay signed in', () => d.close(), 'main'), btn('Sign out', () => { saveDraft(null); signOut(); })));
  }

  /* ---------- Canceling copies that aren't printed yet ---------- */
  const stopButton = (i, n, fn, key, text = 'Cancel') => (data.canStop && n ? btn(text, fn, 'danger', { 'aria-label': text + ', ' + i.name, 'data-key': 'stop-' + key }) : null);
  // what: copies to cancel, and for the admin which prints they are, or loose for copies not on a printer yet
  function stopDialog(i, what) {
    const admin = data.me.role === 'Admin', n = what.copies, keep = i.quantity - n, made = count(i, 'Printed'), now = count(i, 'Printing');
    const others = keep - made - (admin ? 0 : now);
    const why = field({ id: 'why', label: 'Reason (optional)', max: 90, hint: admin ? i.person + ' will see this.' : 'The person printing will see this.' });
    why.input.setAttribute('maxlength', '90');
    const go = h('button', { type: 'submit', class: 'btn danger' }, n === 1 ? 'Cancel this copy' : 'Cancel ' + n + ' copies');
    const d = dialog('Cancel ' + i.name + '?', h('p', {}, 'This cancels ' + copies(n) + (what.printer ? ' on ' + what.printer : '') + (admin ? ' for ' + i.person : '') + '.'),
      h('ul', { class: 'tips' }, [made ? copies(made) + ' already printed ' + (made === 1 ? 'stays' : 'stay') + ' as ' + (made === 1 ? 'it is.' : 'they are.') : null,
        !admin && now ? copies(now) + ' already printing will still be made.' : null, others > 0 ? 'The other ' + copies(others) + ' ' + (others === 1 ? 'stays' : 'stay') + ' on the list.' : null,
        keep ? null : admin ? 'It moves to Finished, where Back to review can bring it back.' : 'It stays on your list, marked Canceled. You can ask for it again any time.'].filter(Boolean).map((t) => h('li', {}, t))),
      what.printing ? h('p', { class: 'warn' }, 'It’s printing now. This won’t stop the printer, so stop it in Bambu Handy too.') : null,
      h('form', { novalidate: true, onsubmit: (e) => {
        e.preventDefault();
        actIn(d, go, 'stop', { id: i.id, prints: what.prints, loose: what.loose === true, reason: why.get() }, (keep ? copies(n) + ' of ' + i.name : i.name) + (keep && n > 1 ? ' were canceled.' : ' was canceled.'));
      } }, why.el, h('div', { class: 'row' }, btn('Keep it', () => d.close()), go)));
  }
  // Tells the admin about anything clients canceled in the last two weeks, until it's dismissed on this device
  function stoppedPanel() {
    if (data.me.role !== 'Admin') return null;
    const seen = box.get(localStorage, 'stops') || [], key = (i) => i.id + '|' + i.parentNote + '|' + i.quantity;
    const list = data.items.filter((i) => canceled(i) && i.parentNote.split(':')[0].endsWith(' by ' + i.person) && Date.now() - Date.parse(i.updated) < 14 * 864e5 && !seen.includes(key(i)));
    if (!list.length) return null;
    return h('div', { class: 'card flat stops' }, h('h2', {}, 'Canceled by clients'), h('ul', { class: 'tips' }, list.map((i) => h('li', {}, h('strong', {}, i.name), ': ' + i.parentNote))),
      h('div', { class: 'row' }, btn('OK, got it', () => { box.set(localStorage, 'stops', [...seen, ...list.map(key)].slice(-200)); show(); }, '', { 'data-key': 'stops' })));
  }
  function removeDialog(i) {
    const parent = data.me.role === 'Admin';
    const go = btn(parent ? 'Delete' : 'Cancel request', () => actIn(d, go, 'cancel', { id: i.id }, i.name + (parent ? ' was deleted.' : ' was canceled.')), 'danger');
    const d = dialog((parent ? 'Delete ' : 'Cancel ') + i.name + '?', h('p', {}, parent ? 'It will be removed from the list for good.' : 'It will come off your list. You can add it again later.'),
      h('div', { class: 'row' }, btn('Keep it', () => d.close()), go));
  }
  function listedDialog(old, n, send) {
    const total = old.quantity + n;
    const canRaise = total <= data.limits.maxQuantity && (data.me.role === 'Admin' || old.status === 'Requested');
    const d = dialog('Already on your list', h('p', {}, 'You already asked for ' + old.quantity + ' of this in ' + old.color + '.'),
      h('div', { class: 'row' }, canRaise ? btn('Make it ' + total + ' in all', () => { d.close(); send('more'); }, 'main') : null,
        btn('Add as a new request', () => { d.close(); send('new'); }), btn('Never mind', () => d.close())));
  }

  /* ---------- Filters ---------- */
  // Choices are cleared when you change screens, so nothing stays hidden by surprise.
  let F = {}, filterOpen = false, Q = { text: '', older: null }; // Q is the search: what was typed, and older results from the Sheet
  const localDay = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const KINDS = { client: ['Client', 'Everyone'], status: ['Status', 'Any status'], printer: ['Printer', 'All printers'] };
  // all: the records. of: how to read each kind from a record. draw: turns the matching records into elements.
  function filtered(all, of, dates, unit, draw) {
    const box = h('div', { class: 'results' }), clear = btn('Clear filters', () => { F = {}; form.querySelectorAll('select, input').forEach((x) => { x.value = ''; }); look(); const box2 = form.closest('details'); if (box2.renamed) box2.renamed(); const link = document.querySelector('[data-key="filterlink"]'); if (link) link.focus(); });
    const found = h('p', { role: 'status' });
    const day2 = of.date || (() => ''), fits = (x) => Object.keys(KINDS).every((k) => !of[k] || !F[k] || of[k](x) === F[k]) && (!F.from || (day2(x) && day2(x) >= F.from)) && (!F.to || (day2(x) && day2(x) <= F.to));
    const change = (k) => (e) => { F[k] = e.target.value; look(); };
    const form = h('div', { class: 'three' }, Object.entries(KINDS).filter(([k]) => of[k]).map(([k, [label, any]]) => {
      const list = [...new Set(all.map(of[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
      if (F[k] && !list.includes(F[k])) list.push(F[k]);
      const s = h('select', { id: 'by-' + k, 'data-key': 'by-' + k, onchange: change(k) }, h('option', { value: '' }, any), list.map((t) => h('option', { value: t }, t)));
      s.value = F[k] || '';
      return h('div', { class: 'field' }, h('label', { for: 'by-' + k }, label), s);
    }), dates ? [['from', ' from'], ['to', ' through']].map(([k, t]) => h('div', { class: 'field' }, h('label', { for: 'by-' + k }, dates + t), h('input', { id: 'by-' + k, 'data-key': 'by-' + k, type: 'date', value: F[k] || '', onchange: change(k) }))) : null);
    function look() {
      const list = all.filter(fits), on = Object.values(F).some(Boolean);
      found.textContent = on ? list.length + ' of ' + all.length + ' ' + unit : '';
      clear.hidden = !on;
      box.replaceChildren(...[draw(list, on)].flat().filter(Boolean));
      if (on && !list.length) box.replaceChildren(h('div', { class: 'empty' }, h('p', {}, 'Nothing matches these filters.')));
    }
    look();
    if (!all.length) return [box];
    return [h('details', { class: 'more filters', open: filterOpen, ontoggle: (e) => { filterOpen = e.target.open; } }, h('summary', { class: 'btn', 'data-key': 'filter' }, 'Filter'), form), h('div', { class: 'hits' }, found, clear), box];
  }

  /* ---------- Spreadsheet download ---------- */
  function csv(name, rows) {
    const cell = (v) => { let t = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(t) && Number.isNaN(Number(t))) t = "'" + t; return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
    const a = h('a', { href: url, download: name + '-' + data.today + '.csv' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    say('Downloaded ' + (rows.length - 1) + (rows.length === 2 ? ' row.' : ' rows.'));
  }
  const two = (n) => (Math.round((n + 1e-9) * 100) / 100).toFixed(2);

  /* ---------- Calendar ---------- */
  let month = '', chosen = '', asList = false;
  const long = (d) => { const m = d.split('-').map(Number); return new Date(m[0], m[1] - 1, m[2]).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }); };
  const monthName = (m) => new Date(+m.slice(0, 4), m.slice(5) - 1, 1).toLocaleDateString([], { month: 'long', year: 'numeric' });
  // Scheduled prints go on their day, printing ones on today, printed ones on the day they finished.
  const dateOf = (p) => (p.status === 'Scheduled' ? String(p.when || '').slice(0, 10) : p.status === 'Printing' ? data.today : p.status === 'Printed' ? p.printedOn || localDay(p.updated) : '');
  const late = (p) => p.status === 'Scheduled' && !!p.when && dateOf(p) < data.today;
  const kind = (p) => (overlap(p) ? 'Clash' : intoQuiet(p) ? 'Quiet' : late(p) ? 'Late' : p.status);
  // Every day a print runs on, so an overnight print shows on both
  function runsOn(p, d) {
    const first = dateOf(p), at = p.status === 'Scheduled' || p.status === 'Printing' ? hold(p) : null;
    return first === d || (!!at && !!first && d > first && d <= stamp(at.end - 1).slice(0, 10));
  }
  const KIND_TEXT = { Clash: 'Time conflict', Quiet: 'In quiet time', Late: 'Past its date', Scheduled: 'Scheduled', Printing: 'Printing', Printed: 'Printed' };
  function calendarScreen() {
    const admin = data.me.role === 'Admin';
    if (!month) month = data.today.slice(0, 7);
    const flip = (n) => { const d = new Date(+month.slice(0, 4), month.slice(5) - 1 + n, 1); month = n ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') : data.today.slice(0, 7); chosen = ''; show(); hear(monthName(month)); };
    const view = (list, text) => btn(text, () => { asList = list; chosen = ''; show(); }, '', { 'aria-pressed': String(asList === list), 'data-key': 'cal-' + text });
    const all = allPrints();
    const draw = (hits) => {
      const dated = hits.filter((x) => dateOf(x.p)), loose = hits.filter((x) => !dateOf(x.p));
      const on = (d) => dated.filter((x) => runsOn(x.p, d)).sort((a, b) => String(a.p.when).localeCompare(String(b.p.when)));
      const items = (list) => {
        const seenIt = new Set(), out = [];
        for (const x of list) { const k = admin ? x.p.group + x.p.status : x.i.id; if (!seenIt.has(k)) { seenIt.add(k); out.push(admin ? printCard(x.i, x.p) : card(x.i, 'h3')); } }
        return h('ul', { class: 'list', role: 'list' }, out);
      };
      const parts = [];
      if (asList) {
        const days = Array.from({ length: 31 }, (_, n) => month + '-' + String(n + 1).padStart(2, '0')).filter((d) => dated.some((x) => runsOn(x.p, d)));
        parts.push(...(days.length ? days.map((d) => h('section', {}, h('h2', { class: 'group' }, long(d) + (d === data.today ? ' (today)' : '')), items(on(d)))) : [h('div', { class: 'empty' }, h('p', {}, 'Nothing in this month.'))]));
      } else {
        parts.push(grid(on, admin), h('ul', { class: 'legend', role: 'list', 'aria-label': 'What the colors mean' }, Object.keys(KIND_TEXT).filter((k) => (admin || k !== 'Clash') && (k !== 'Quiet' || (admin && quietSet()))).map((k) => h('li', {}, h('span', { class: 'chip ' + k }, icon(k), KIND_TEXT[k])))));
        if (chosen) { const l = on(chosen); parts.push(h('section', {}, h('h2', { class: 'group', id: 'day', tabindex: '-1' }, long(chosen)), admin && data.printers.some((p) => p.active) ? printerDay(chosen) : null, l.length ? items(l) : h('div', { class: 'empty' }, h('p', {}, 'Nothing on this day.')))); } else parts.push(h('p', { class: 'hint' }, 'Tap a day to see its prints.'));
      }
      if (loose.length) {
        parts.push(h('section', {}, h('h2', { class: 'group' }, 'No date yet (' + loose.length + ')'), h('ul', { class: 'prints', role: 'list' }, loose.map((x) => h('li', {}, badge(x.p.status),
          h('span', { class: 'grow' }, x.i.name + ', ' + copies(x.p.copies) + (admin ? ' for ' + x.i.person : '')),
          admin && x.p.printerId ? btn('Schedule', () => scheduleDialog(x.i, x.p, chosen >= data.today ? chosen : ''), '', { 'aria-label': 'Schedule, ' + x.i.name + ', ' + copies(x.p.copies), 'data-key': 'cs-' + x.p.id }) : null)))));
      }
      return parts;
    };
    const h1 = screen('Calendar', h('div', { class: 'row', role: 'group', 'aria-label': 'Show as' }, view(false, 'Month'), view(true, 'List')),
      h('div', { class: 'monthbar' }, btn('‹', () => flip(-1), '', { 'aria-label': 'Previous month', 'data-key': 'prev' }), h('h2', {}, monthName(month)), btn('›', () => flip(1), '', { 'aria-label': 'Next month', 'data-key': 'next' }),
        month === data.today.slice(0, 7) ? null : btn('This month', () => flip(0), '', { 'data-key': 'now' })),
      ...filtered(all, { ...(admin ? { client: (x) => x.i.person } : {}), status: (x) => (KIND_TEXT[kind(x.p)] || x.p.status), printer: (x) => x.p.printer || '' }, '', 'prints', draw));
    withTools(h1);
    return h1;
  }
  function grid(on, admin) {
    const y = +month.slice(0, 4), m = +month.slice(5), first = new Date(y, m - 1, 1).getDay(), days = new Date(y, m, 0).getDate(), rows = [];
    const cell = (n) => {
      if (n < 1 || n > days) return h('td', { class: 'off' });
      const d = month + '-' + String(n).padStart(2, '0'), list = on(d), some = list.length > 3 ? list.slice(0, 2) : list;
      const d2 = new Date(y, m - 1, n), rest = (x) => (admin ? ', ' + x.i.name : '') + ', ' + KIND_TEXT[kind(x.p)].toLowerCase() + '. ';
      const sr = (t) => h('span', { class: 'sr' }, t);
      return h('td', { class: d === data.today ? 'today' : '' }, h('button', { type: 'button', 'data-key': 'd-' + d, 'aria-pressed': String(chosen === d),
        onclick: () => { chosen = d; show(); const t = $('day'); if (t) t.focus(); } }, h('span', { class: 'date' }, String(n)), sr(' ' + d2.toLocaleDateString([], { month: 'long' }) + ', ' + d2.toLocaleDateString([], { weekday: 'long' }) + (d === data.today ? ', today' : '') + '. ' + (list.length ? '' : 'Nothing.')),
      some.map((x) => h('span', { class: 'chip ' + kind(x.p) }, icon(kind(x.p)), h('span', {}, admin ? x.i.person : x.i.name), sr(rest(x)))), list.length > some.length ? h('span', { class: 'extra' }, '+' + (list.length - some.length) + ' more') : null));
    };
    for (let n = 1 - first; n <= days; n += 7) rows.push(h('tr', {}, [0, 1, 2, 3, 4, 5, 6].map((k) => cell(n + k))));
    return h('table', { class: 'cal' }, h('caption', { class: 'sr' }, monthName(month) + '. Choose a day to see its prints.'),
      h('thead', {}, h('tr', {}, ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => h('th', { scope: 'col' }, h('span', { 'aria-hidden': 'true' }, d.slice(0, 3)), h('span', { class: 'sr' }, d))))), h('tbody', {}, rows));
  }

  /* ---------- Help for each screen ---------- */
  const HELP = {
    printguide: ['Print guide', ['The guide shows, one step at a time, how to queue a print in the Bambu Handy app and start it.', 'Open it with the Print guide button at the bottom of Help, or from a print that is waiting, under its three dots.']],
    quick: ['Quick list', ['Every approved print is here in order of its print number.', 'Copy puts the number on your clipboard, ready for Bambu Handy.', 'Tap a printer to put the print in its queue. Tap another one to switch.', 'A bigger order has a row for each batch, so you can move just one batch to another printer.', 'Tap Printed when it’s done. With two or more copies, it asks how many came out. Undo is at the bottom of the page.', 'Tick several to do them together.', 'Costs aren’t asked for here. They wait on the Costs screen.', 'To hold a time or show a print as printing, use Queue.']],
    search: ['Search', ['Type part of a name or a print number, or paste a MakerWorld link.', 'Results are grouped by model, so you can see every time it was asked for and where each one is now.', 'Go to opens the screen that request is on, right at its card.', 'If you have a lot of finished prints, Search older prints looks further back in your Google Sheet.']],
    adminnotes: ['All feedback', ['The speech bubble, on every screen and form, sends stars, ideas, problems, questions and comments about the app. It opens on top, so nothing you’re filling in is lost.', 'Everything you and your clients write is listed here, under More. Clients never see yours. Reply, change the status, or delete it.', 'New messages from clients also show at the top of Review.', 'If you turn feedback off in Settings, clients can still send stars and ideas about the app, but there are no replies here.']],
    feedback: ['My feedback', ['The speech bubble, on every screen and form, lets you give the app 1 to 5 stars, suggest a change, report a problem, ask a question or just leave a comment.', 'You can add a picture of the screen. Names and details in it are covered, and you can look at it first.', 'To ask for a print, use Add instead.', 'Your message goes to the person who runs the printers. Other clients can’t see it.', 'Replies show here, under More, in My feedback. A number on More tells you when there’s something new.']],
    signin: ['Signing in', ['Tap Sign in with Google and choose your own account. It works once the person who runs the printers has added your Google address.', 'If Google says a parent needs to approve, ask yours. That happens with accounts a parent manages.', 'To use a code instead, choose Client, or Admin if you run the printers. Then type your code.', 'Forgot your code? Ask the person who runs the printers for a new one.', 'After too many wrong codes, sign-in pauses for about 15 minutes.', 'On a shared device, untick “Keep me signed in”.']],
    mine: ['My requests', ['Everything you asked for is here, with where it is now.', 'Once you have more than a few, a search box finds one by name or number.', '“Waiting for review” means nobody has looked at it yet. You can still change or cancel it.', 'If it says “Model” and a number, tap its three dots, then Fix name, to give it its real name.', 'Tap a print’s name to see everything about it. The three dots hold Change and Cancel request.', 'Cancel request works until a copy starts printing. Copies that are already printing or printed are still yours.', 'When a print finishes, you can tap Mark as printed.', 'To get more, tap Print it again on a finished print. It fills in Add with the same model and choices, and you can change them before you send it.', 'Preview opens the model on MakerWorld.']],
    add: ['Add', ['If a printer is down for maintenance, a notice says so and until when. You can still ask, and your request waits.', 'Find a print on MakerWorld opens the site so you can look around. What you typed here stays put.', 'In MakerWorld, open a model, tap Share and pick Print List. Or copy the link and tap Paste link.', 'You can also type just the print number.', 'Links copied in Bambu Handy have only the number, with no name. Share or copy from MakerWorld itself to get the name too.', '“As shown” means the colors in the model’s pictures. Pick another color if you want.', 'If you leave before sending, what you typed is still here when you come back.']],
    review: ['Review', ['New requests wait here. Preview the model, then Approve it or say No thanks.', 'Approve all lists everything on the screen first, so you can untick any you’re not ready for.', 'Tap a print’s name to see everything about it. The three dots hold the other choices: Change, License and No thanks.', 'If a request came in as just a number, Fix name is under its three dots. Tap Preview, copy the link from MakerWorld, then paste it there. You can add the print time in the same place.', 'The print time is for one copy. When you queue it, the app multiplies it by the number of copies in each print, and you can change that.', 'License says whether you may charge for this model. It starts as Unlicensed, which is never charged.', 'Printed before shows if this model was already printed for anyone. It goes by the print number, so a different name doesn’t matter.', 'New feedback from clients shows at the top. Reply, or mark it Planned, Done or Not now. All of it is under More, in All feedback.']],
    approved: ['Approved', ['These are approved but not on a printer yet.', 'Quick list shows them all by number, so you can pick printers and mark them printed with one tap each.', 'Tap Queue to choose a printer. Larger orders split into batches for you.', 'In the Queue form, More options has the batch size, and the other printers that would work. The app remembers those for each model.', 'The three dots on a card hold Change, License, Back to review and Cancel.', 'Failed copies come back here so you can queue them again.', 'Cancel stops the copies that aren’t on a printer yet. The client sees that it was canceled, and your reason if you give one.']],
    queue: ['Queue', ['A printer that\u2019s unavailable shows at the top. Tap Available again when it\u2019s ready. Mark one unavailable in Settings, under Printers.', 'Copy number, then paste it into the search in Bambu Handy to start the print.', 'Tap Start printing, then Mark printed when it’s done. The app then asks for the cost.', 'With two or more copies, it first asks how many came out. Print the rest puts the missing ones back in Approved. Stop there cancels them, and the client sees that.', 'Change printer moves every batch of a print. To move just one batch, use Quick list, on Approved.', 'If the printer still has a print marked as printing, the app asks whether that one finished or failed before it starts yours.', 'When you open the app and a print is past its estimate, or has been going for 4 hours with no estimate, the app asks if it’s complete. Still printing means it won’t ask about that one again for an hour.', 'Queued prints are numbered for each printer, and number 1 is next. Tap Change order to move them, or Print next, under the three dots, to put one first. New prints go to the end. Scheduled prints go by their time instead.', 'Schedule, under the three dots, holds the printer for the print’s estimated time, so nothing else can be booked then. Nothing starts by itself.', 'Use next open time finds the first gap that’s long enough.', '“Time conflict” means two prints overlap. Change one of the times.', 'Cancel stops the copies on that card that aren’t printed yet. To only take them off the printer, use Back to Approved instead. Both are under the three dots.', 'Tap What fits next to see each printer’s next free time and the longest queued print that fits in it. Add estimates so the app can check them.', 'Could start sooner lists prints that would start sooner on a different printer. Nothing moves until you tap Move and save.', 'Prints can’t be scheduled into quiet time unless you tick “Allow during quiet time” for that one.', 'Tap a print’s name to see everything about it. The three dots hold Schedule, Preview, printer changes and moving a print back.']],
    calendar: ['Calendar', ['Scheduled prints appear on their day, printing ones on today, and printed ones on the day they finished.', 'Each color also has its own icon and word. Tap a day to see its prints.', 'Tapping a day also shows when each printer is busy.', 'List shows the same month as text.', 'Prints without a day are under No date yet.']],
    finished: ['Finished', ['Printed, declined and canceled requests are here.', 'Back to review brings back one that was declined or canceled.', 'Print it again fills in Add with the same model, person and choices. Change what you like, and it goes to Approved.', 'Delete removes a request for good.']],
    costs: ['Costs', ['Needs cost lists prints that finished without a cost. Clients never see costs.', 'You need the print time and grams, which the slicer shows. Your saved rates fill in the rest.', 'Reopen changes a finalized cost, unless it’s on an invoice.', 'Download makes a spreadsheet of the finalized costs you see.']],
    invoices: ['Invoices', ['Pick a client and dates, then the prints to include.', 'An invoice can also be shown as a packing slip.', 'Until your business setup is finished, charges are crossed out and nothing is due.', 'Void keeps the record and frees its prints for another invoice.']],
    settings: ['Settings', ['Tap a section to open it.', 'Mark unavailable, under Printers, is for maintenance, repairs or running out of filament. Add a start and an end if you know them. Clients see a notice when they add a request.', 'What you use turns the calendar, costs, invoices and feedback on or off. Off only hides them.', 'Each printer has a limit for copies in one print. It starts at 10, the same as Bambu Handy.', 'Retire a printer or turn off a client instead of deleting them. Past records stay.', 'Each client signs in with Google, a code, or either one. Choose under Clients, Edit. Only people you list can get in.', 'Your sign-in has your own Google address. Your PIN stays on until Google has worked once.', 'New code signs that client out everywhere and gives them a new code.', 'New rates apply to new costs. Finalized ones don’t change.', 'Scheduling sets how long to leave between prints, and your quiet time.']],
    look: ['Colors and text size', ['Pick a color theme, including Fantastic. For light or dark, choose System to match your phone, Light or Dark.', 'There are four text sizes, and a high contrast choice.', 'It changes right away, and only for you. Nobody else’s app changes.', 'It’s saved on this phone. On another phone, pick it again.', 'Status colors stay the same in every theme.']],
    app: ['Using the app', ['The buttons at the bottom switch screens. More has the rest, with Refresh and Sign out.', 'On a print, the buttons are what you’d usually do next. Tap its name for the details, or the three dots for everything else.', 'Filter, next to a screen’s title, narrows the list.', 'Your phone’s Back button closes what’s open, and asks first if you typed something. From another screen it goes back to the first one. There, press it twice to leave.', 'Put it on your phone, in Help, has the steps for your device.', 'If Print List isn’t in the Share menu, remove the app and install it again.', 'The button beside each title, a letter A with sound waves, reads the screen aloud with your phone’s own voice. It only reads when you tap it.', 'When a new version is ready, a message at the top shows your version, the new one and the main change. Nothing changes until you tap Update now.', 'More has What’s new, with every earlier change, More of our apps, and About this app.', 'If you don’t open the app for 30 days, it asks you to sign in again.', 'While something is saving, the screen waits so nothing gets tapped by mistake. A green message means it saved. A red one says what went wrong, and stays until you close it.', 'Keep the app open until “Saving” goes away.', 'The list updates by itself about every 45 seconds. Refresh the list, under More, does it now.']],
  };
  const PRIVACY = ['Privacy', ['Names, requests and codes are kept in the private records of the person who runs the printers. Clients see only their own requests.', 'If you sign in with Google, the app uses only your email address, to check that you’re on the list. It can’t see your mail, files or contacts.', 'This phone keeps your sign-in, your theme, your star rating and anything you haven’t sent yet.', 'Feedback sends your stars, your comment, the app’s version and a random number for your phone to the people who make the app. That copy never has your name.', 'It can also say which screen and look you were using. You see those words first, and can untick them.', 'A picture of the screen goes only if you tick its box. Names, prints, prices and dates in it are covered, and you can see all of it first.', Vote.privacy, 'There are no ads or tracking.']];
  function helpSheet() {
    const admin = data && data.me.role === 'Admin', key = tab === 'feedback' && admin ? 'adminnotes' : tab;
    const pages = !data ? ['signin'] : [...tabs().map(([k]) => k), ...(admin ? ['quick', 'settings', 'printguide'] : []), ...(use('feedback') ? [admin ? 'adminnotes' : 'feedback'] : []), 'look', 'app'], here = pages.includes(key) ? key : pages[0];
    const plain = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const list = [here, ...pages.filter((k) => k !== here)].map((k, i) => [HELP[k][0] + (i || !data ? '' : ' (this screen)'), HELP[k][1]]).concat([...(data ? [Vote.topic('Open More, then Vote on ideas.').map((x, i) => i ? x.map((t) => t.replace(/<[^>]+>/g, '')) : x)] : []), PRIVACY]).map(([t, b]) => [t, b.map(plain)]);
    const then = (name, fn) => { Kit.ACTIONS[name] = () => { Kit.close(); fn(); }; };
    then('gotour', () => tour(0)); then('gosetup', () => setup()); then('goinstall', installDialog); then('goguide', printGuide);
    Kit.help(list, '<div class="duo">' + (data ? '<button class="btn main" type="button" data-k="gotour">Walkthrough</button>' : '') + (admin ? '<button class="btn" type="button" data-k="gosetup">Run setup</button><button class="btn" type="button" data-k="goguide">Print guide</button>' : '') + '<button class="btn" type="button" data-k="goinstall">Put it on your phone</button></div>'); Kit.allSafe();
  }
  /* ---------- Appearance ---------- */
  // name, then the colors on its sample
  const LOOKS = { workshop: ['Workshop', ['#23302d', '#0b5d4e', '#dcf1ea', '#7fdcc2']], ocean: ['Ocean', ['#06364f', '#0b5c86', '#cfeaf5', '#7fd8ef']], sunset: ['Sunset', ['#5e1f1c', '#ad3510', '#ffdccb', '#ff9f78']],
    grape: ['Grape', ['#35185c', '#5d2e9e', '#e6d8f8', '#cba6ff']], graphite: ['Graphite', ['#2b2f33', '#3d4449', '#dcdedf', '#979ca0']],
    fantastic: ['Fantastic', ['#ffffff', '#ffafc8', '#74d7ee', '#613915', '#000000', '#e40303', '#ff8c00', '#ffed00', '#008026', '#004dff', '#750787']] };
  const lookKey = () => 'look.' + data.me.role + '.' + data.me.name; // so people who share a phone each keep their own
  function lookScreen() {
    const on = LOOK.get(), group = (legend, name, now, list, cls) => h('fieldset', {}, h('legend', {}, legend), h('div', { class: cls }, list.map(([v, text, colors]) => {
      const i = h('input', { type: 'radio', name, value: v, 'data-key': name + '-' + v, onchange: () => { LOOK.set({ [name]: v }); box.set(localStorage, lookKey(), LOOK.get()); hear(text + ' is on.'); } });
      i.checked = v === now;
      return h('label', { class: 'choice' }, i, h('span', { class: 'face' }, text, colors ? h('span', { class: 'swatch', 'aria-hidden': 'true' }, colors.map((c) => { const x = h('i'); x.style.background = c; return x; })) : null));
    })));
    return screen('Colors and text size', h('p', { class: 'hint' }, 'Tap a choice to see it right away. It’s saved on this phone, only for you.'),
      group('Color theme', 'look', on.look, Object.entries(LOOKS).map(([k, [name, colors]]) => [k, name, colors]), 'looks'),
      group('Light or dark', 'mode', on.mode, Object.entries(Kit.MODES), 'choices modes'),
      group('Text size', 'text', on.text, Object.entries(Kit.TEXTS), 'choices modes'),
      group('Contrast', 'contrast', on.contrast, [['normal', 'Standard'], ['high', 'High contrast']], 'choices modes'),
      h('p', { class: 'hint gap' }, 'Status colors, such as blue for Printing, stay the same in every theme.' + (data.me.role === 'Admin' && use('invoices') ? ' Invoices are always plain black on white.' : '')));
  }

  /* ---------- Quick walkthrough ---------- */
  const ul = (...t) => h('ul', { class: 'tips' }, t.map((x) => h('li', {}, x)));
  const para = (t) => h('p', {}, t);
  const TOUR = {
    Client: [
      ['Ask for a 3D print in seconds', () => [para('Find something you like on MakerWorld and send it here.'), ul('No need to text links or explain which one you meant.', 'You can see where your print is at any time.', 'Only you and the person printing see your requests.')]],
      ['1. Getting around', () => [para('The buttons at the bottom switch screens. More has Colors and text size, Refresh and Sign out.'), para('Each request shows the basics. Tap its name for the details, or the three dots to change or cancel it.')]],
      ['1. Share a model', () => [para('Add has a button that opens MakerWorld. When you find a model, tap Share and pick Print List. If it isn’t there, copy the link and paste it on Add.')]],
      ['2. Say what you want', () => [para('Choose how many and what color, and add a note if you need to. Then tap Send request.')]],
      ['3. Follow along', () => [para('My requests shows each step, from review to printed. Want another? Tap Print it again. ' + (use('calendar') ? 'Calendar shows when your prints are planned.' : '')), use('feedback') ? para('Have an idea for the app? Tap the speech bubble. It’s on every screen.') : null]],
    ],
    Admin: [
      ['One list for every print request', () => [para('Print List takes a request from “can you print this?” to finished.'), ul('Everyone’s requests arrive in one place, with the right link, color and quantity.', 'You always know what’s next on each printer.', 'You see what each print really cost you.')]],
      ['1. Getting around', () => [para('The buttons at the bottom are your everyday screens, with a count of what’s waiting. More has the rest, with Colors and text size, Settings and Sign out.' + (use('feedback') ? ' The speech bubble, on every screen, is for feedback about the app.' : '')), para('Each print has two buttons for what usually comes next. Tap its name for the details, or the three dots for everything else.')]],
      ['1. Review requests', () => [para('Preview each model, then approve it or decline with a reason.')]],
      ['2. Queue it on a printer', () => [para('Choose the printer. Bigger orders are split into batches for you. Queued prints are numbered, and you can change the order. Copy the print number into Bambu Handy to start it.')]],
      ['3. Track and plan', () => [para('Give a print an estimated time and a start, and its printer is held until it’s done. Two prints can’t be booked at once. When you open the app and a print should be done by now, it asks if it’s complete. The calendar shows it all by day.')], 'calendar'],
      ['4. Costs and invoices', () => [para('Enter the time and grams when a print finishes, and the app works out the cost. Invoices stay practice only until you set up as a business.')], 'costs'],
    ],
  };
  // Leaves out cards about parts that are switched off, then numbers the rest
  const tourCards = () => { let n = 0; return TOUR[data.me.role].filter((c) => !c[2] || use(c[2])).map(([t, body]) => [t.replace(/^\d+/, () => ++n), body]); };
  // A new number here shows the walkthrough once more after an update that moves things around
  const tourKey = () => 'tour11.' + data.me.role + '.' + data.me.name;
  // One dialog whose contents change from step to step
  function steps(title) {
    const d = dialog(title); d.classList.add('steps'); d.dataset.what = title;
    return { d, page(head, note, at, of, body, buttons) {
      d.replaceChildren(h('h2', { id: 'dlg-title', tabindex: '-1' }, head), h('p', { class: 'step-no' }, note), h('progress', { max: String(of), value: String(at), 'aria-hidden': 'true' }), ...body.flat().filter(Boolean), h('div', { class: 'row top-gap' }, buttons), talkCorner());
      markFixed(d); d.querySelector('progress').value = at; d.scrollTop = 0; d.querySelector('h2').focus();
    } };
  }
  // The kit shows one card on each screen. The cards are built with h(), so they hold only the app's own words.
  const cardHtml = (nodes) => { const box2 = h('div', {}, ...nodes.flat().filter(Boolean)); return box2.innerHTML; };
  function tour(at) {
    const list = tourCards();
    box.set(localStorage, tourKey(), 1);
    const cards = list.map(([head, body]) => ({ head, html: cardHtml(body()) }));
    if (setupLeft().length) cards[cards.length - 1].html += '<button class="btn main" type="button" ' + Kit.MARK + '="appsetup">Set up the app</button>';
    Kit.ACTIONS.appsetup = () => { Kit.close(); setup(); };
    Kit.walk('Walkthrough', cards, { at, words: 'own' });
  }

  /* ---------- The Print guide: how to queue a print in Bambu Handy, for the admin ---------- */
  // Everything in guide.js is the app's own words and drawings. Nothing a person typed goes in.
  function printGuide() {
    const steps = GUIDE.steps.map((s) => ({ part: s.part, head: s.head,
      // The link that skips a step is the kit's own kind of button.
      html: (s.before ? '<p class="warn">' + s.before + '</p>' : '') + (s.text ? '<p>' + s.text.replace('data-do="guide"', Kit.MARK + '="walkstep"') + '</p>' : '') + s.art.map((a) => GUIDE.art[a]).join('') }));
    Kit.walk('Print guide', steps, { words: 'own', lead: '<p class="hint">For the admin, who starts the prints. Drawings of Bambu Handy, checked ' + GUIDE.checked + '.</p>' });
  }

  /* ---------- Setup wizard: every step saves a real setting ---------- */
  const setupLeft = () => (data.me.role !== 'Admin' ? [] : [data.printers.some((p) => p.active) ? '' : 'add a printer', data.clients.some((c) => c.active) ? '' : 'add a client'].filter(Boolean));
  function setupCard() {
    const todo = setupLeft();
    if (!todo.length || box.get(localStorage, 'setup')) return null;
    return h('div', { class: 'card flat' }, h('h2', {}, 'Finish setting up'), para('Still to do: ' + todo.join(' and ') + '.'), h('div', { class: 'row' }, btn('Continue setup', () => setup(), 'main', { 'data-key': 'setup' }), btn('Hide this', () => { box.set(localStorage, 'setup', 1); show(true); })));
  }
  function setup() {
    const w = steps('Set up'), order2 = () => ['use', 'printers', ...(use('costs') ? ['rates'] : []), 'clients', 'end'], near = (k, d) => order2()[order2().indexOf(k) + d];
    const problem = (t, good) => { const old = w.d.querySelector('.told'); if (old) old.remove(); const p = h('p', { class: (good ? 'found' : 'problem') + ' told', role: good ? 'status' : 'alert' }, t); w.d.querySelector('.row.top-gap').before(p); p.scrollIntoView({ block: 'nearest' }); };
    // A small form inside a step. save(values) returns [action, body].
    const part = (defs, label, save, after) => {
      const fields = defs.map(field), values = () => Object.fromEntries(fields.map((f) => [f.id, f.get()]));
      const look = () => { const v = values(); fields.forEach((f) => { if (f.when) f.el.hidden = !f.when(v); }); };
      const go = h('button', { type: 'submit', class: 'btn main' }, label);
      const form = h('form', { novalidate: true, oninput: look, onchange: look, onsubmit: async (e) => {
        e.preventDefault();
        if (!checkAll(fields)) return;
        const out = await act(go, ...save(values()));
        if (out) after(out, values()); else if (w.d.isConnected) problem(lastProblem);
      } }, laidOut(fields), h('div', {}, go));
      look();
      return form;
    };
    const page = (k, head, body, done) => { const n = order2().indexOf(k) + 1, of = order2().length - 1; w.page(head, 'Step ' + n + ' of ' + of, n, of, body, [n > 1 ? btn('Back', () => PAGES[near(k, -1)]()) : null, btn('Finish later', () => w.d.close()), btn(done ? 'Next' : 'Skip', () => PAGES[near(k, 1)](), done ? 'main' : '')]); };
    const again = (label, form, open) => (open ? form : h('details', { class: 'more' }, h('summary', { class: 'btn' }, label), form));
    const PAGES = {
      use: () => page('use', 'What do you want to use?', [para('Requests and the print queue are always there. Start with only those if you like. You can change this any time in Settings.'), part(useDefs(), 'Save and continue', (values) => ['settings', { values }], () => PAGES.printers('Saved.'))], false),
      printers: (said) => {
        const on = data.printers.filter((p) => p.active), id = newId();
        page('printers', 'Your printers', [para('Add each printer you use. You choose one when you queue a print.'), on.length ? h('div', {}, h('h3', {}, 'Added'), ul(...on.map((p) => p.title + ', ' + p.type))) : null,
          again('Add another printer', part(printerDefs(null), 'Add printer', (v) => ['printer', toPrinter(v, id, true)], () => PAGES.printers('Printer added.')), !on.length)], on.length);
        if (said) problem(said, true);
      },
      rates: (said) => {
        page('rates', 'Your rates', [para('These fill in your costs for you. The numbers here are what’s saved now, so change only what’s different.'), part(rateDefs(), 'Save rates', (values) => ['settings', { values }], () => PAGES.clients('Rates saved.'))], false);
        if (said) problem(said, true);
      },
      clients: (said, code) => {
        const on = data.clients.filter((c) => c.active);
        const err = h('p', { class: 'err', role: 'alert' });
        page('clients', 'Your clients', [para('Add anyone who will send you requests. Each person gets their own code.'), code ? h('div', { class: 'sub-box' }, h('h3', {}, 'Code for ' + code[0]), h('p', { class: 'code' }, code[1]), para('Share it privately.'), btn('Copy invite', async () => {
          try { await navigator.clipboard.writeText(invite(code[1])); problem('Copied. Paste it into a private message.', true); } catch { err.textContent = 'Copying is blocked here. Write the code down instead.'; } }), err) : null,
        on.length ? h('div', {}, h('h3', {}, 'Added'), ul(...on.map((c) => c.name))) : null,
        again('Add another client', part([{ id: 'name', label: 'Name', need: true, hint: 'A first name or nickname is fine. It can’t be changed later.' }], 'Add client', (v) => ['client', { ...v, billingName: '', email: '', phone: '', address: '', waiveMarkup: false, taxExempt: false, taxPct: null, isNew: true }],
          (out, v) => PAGES.clients('Client added.', out.newCode ? [v.name, out.newCode] : null)), !on.length)], on.length);
        if (said) problem(said, true);
      },
      end: () => {
        const todo = setupLeft();
        w.page(todo.length ? 'Good start' : 'You’re ready', 'Setup', 1, 1, [para(todo.length ? 'You can ' + todo.join(' and ') + ' any time from Review or Settings.' : 'Requests will arrive in Review. You can also add your own prints from Add.')], [btn('Back', () => PAGES.clients()), btn('Done', () => w.d.close(), 'main')]);
      },
    };
    PAGES.use();
  }
  const invite = (code) => 'Print List: ' + location.origin + location.pathname + '\nYour code: ' + code;

  /* ---------- Put it on your phone ---------- */
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let installNow = null; // Chrome's own install question, when it offers one
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installNow = e; });
  const DEVICES = {
    Android: ['Open this page in Chrome.', 'Tap the three dots at the top right.', 'Tap Add to Home screen, then Install.', 'Open Print List from its new icon.', 'In MakerWorld, tap Share and pick Print List. If you don’t see it, tap More. It can take a minute to show up.'],
    'iPhone or iPad': ['Open this page in Safari.', 'Tap the Share button, the square with an arrow.', 'Scroll down and tap Add to Home Screen, then Add.', 'Open Print List from its new icon and sign in again.', 'iPhones can’t share straight to Print List. In MakerWorld, copy the link, then tap Paste link on the Add screen.'],
    Computer: ['Open this page in Chrome or Edge.', 'Click the install icon at the right end of the address bar.', 'Click Install.'],
  };
  function installDialog() {
    const ua = navigator.userAgent;
    const mine = /android/i.test(ua) ? 'Android' : /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPhone or iPad' : 'Computer';
    const list = h('ol', { class: 'tips' }), told = h('p', { class: 'hint', role: 'status' });
    const now = btn('Install now', async () => {
      const ask = installNow; installNow = null; now.hidden = true;
      if (!ask) return;
      try { await ask.prompt(); const { outcome } = await ask.userChoice; told.textContent = outcome === 'accepted' ? 'Installing. Look for the Print List icon in a moment.' : 'Not installed. You can use the steps below any time.'; }
      catch { told.textContent = 'That didn’t work. Use the steps below instead.'; }
    }, 'main');
    const pick = (k) => { list.replaceChildren(...DEVICES[k].map((t) => h('li', {}, t))); now.hidden = !installNow || k !== mine; };
    const d = dialog('Put it on your phone', h('p', {}, installed() ? 'Print List is already installed here. These steps are for your other devices.' : 'It opens like any other app, from its own icon.'), now, told,
      h('fieldset', { 'data-saved': true }, h('legend', {}, 'Your device'), h('div', { class: 'choices' }, Object.keys(DEVICES).map((k) => {
        const i = h('input', { type: 'radio', name: 'device', value: k, onchange: () => pick(k) }); i.checked = k === mine;
        return h('label', { class: 'choice' }, i, h('span', { class: 'face' }, k));
      }))), list, h('div', { class: 'row' }, btn('Close', () => d.close(), 'main')));
    pick(mine);
  }

  /* ---------- What the shared parts in kit.js need to know ---------- */
  Object.assign(Kit.ICONS, SVG, { star: Kit.ICONS.star, more: Kit.ICONS.more });
  Kit.ACTIONS['go-settings'] = () => { Kit.close(); openTab('settings'); };
  APP.redraw = () => { if (data && !formOpen()) show(); };
  // Never updates in the middle of a save, and warns once if something typed would be lost.
  const update = Kit.ACTIONS.update; let warned = false;
  Kit.ACTIONS.update = (b) => {
    if (busy) { say('Still saving. Try again in a moment.'); return; }
    if (draftInvoice && !warned) { warned = true; say('Finish what you’re typing first. It isn’t saved yet. Tap Update now again to update anyway.', 'bad'); return; }
    update(b);
  };
  // What a person writes also goes to the one who runs the printers, with their name. App Feedback gets its own number for it, so the two can't be matched.
  let once = { kit: '', id: '' };
  APP.also = async ({ id, kind, comment }) => {
    if (!data || !use('feedback')) return;
    if (busy) throw new Error('Still saving. Try again in a moment.');
    if (once.kit !== id) once = { kit: id, id: newId() }; // a second try sends the same number, so it's saved once
    busy = true; saves++; Working.show('Sending\u2026', true);
    try { take(await api('feedback', { id: once.id, kind, message: comment, screen: screenName(), app: APP.version })); if (tab === 'feedback' && !document.querySelector('dialog[open]:not(.working, #kfeed)')) show(); else drawNav(); } catch (e) { Working.off(); throw e; } finally { busy = false; }
  };
  APP.careful = () => 'Leave out names and prices.' + (!data || !use('feedback') ? '' : data.me.role === 'Admin' ? ' Your comment is also kept in this app, under All feedback.' : ' Your comment also goes to the person who runs the printers, with your name.');
  // Which screen and look, shown on the form first. Never a name, a model or an amount: a pop-up named after one is only "Details".
  const screenName = () => (!data ? (token ? 'Opening' : 'Signing in') : tab === 'invoices' && paper ? 'An invoice' : tab === 'invoices' && draftInvoice ? 'New invoice' : { settings: 'Settings', look: 'Colors and text size', quick: 'Quick list', feedback: data.me.role === 'Admin' ? 'All feedback' : 'My feedback' }[tab] || (TABS[data.me.role].find(([k]) => k === tab) || ['', ''])[1]);
  APP.context = () => {
    const d = [...document.querySelectorAll('dialog[open]:not(.working, #kfeed, #leave)')].pop(), head = d && d.querySelector('h2').textContent.trim(), on = LOOK.get();
    return 'Screen: ' + (data ? (data.me.role === 'Admin' ? 'Admin: ' : 'Client: ') : '') + screenName() + (d ? ', ' + (d.dataset.what || (FIXED.has(head) ? head : 'Details')) : '') + '. Theme: ' + LOOKS[on.look][0] + ', ' + Kit.MODES[on.mode] + '. Text: ' + Kit.TEXTS[on.text] + '.' + (on.contrast === 'high' ? ' High contrast.' : '');
  };

  /* ---------- The phone's Back button ---------- */
  // Pop-ups are closed by back.js, which also asks before something typed in one is lost.
  const firstTab = () => (data.me.role === 'Admin' ? 'review' : 'mine');
  const deeper = () => tab === 'quick' || (tab === 'invoices' && !!(paper || draftInvoice));
  const depth = () => (!data || !tab || tab === firstTab() ? 1 : deeper() ? 3 : 2);
  function goBack() {
    if (!data || tab === firstTab()) return false;
    if (tab === 'quick') { tab = 'approved'; show(true); return true; }
    if (deeper()) {
      const leave = () => { paper = null; draftInvoice = null; show(true); };
      if (!paper && draftInvoice.client) Back.ask(leave); else leave(); // the form is drawn again as it's filled in, so Back can't tell by itself
      return true;
    }
    openTab(firstTab()); return true; // a half-typed request is kept, so nothing is asked
  }

  let before = box.get(localStorage, 'ver');
  // Devices that used version 10 have a walkthrough or sign-in saved, but no version number
  if (!before) try { if (Object.keys(localStorage).some((k) => /^printlist\.(tour\.|token$)/.test(k))) before = '10.0.0'; } catch { /* storage is off */ }
  Back.start({ back: goBack, depth }); Kit.startUpdates(before);

  // The walkthrough opens once for each person on each device, but not on top of a link that was just shared.
  function welcome() {
    if (!data || formOpen()) return;
    if (draft) { askFinished(); return; }
    if (!box.get(localStorage, tourKey())) tour(0); else askFinished();
  }

  /* ---------- Start ---------- */
  async function start() {
    topOnly();
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(API_URL)) {
      screen('Setup is not finished', h('p', {}, 'Open config.js and paste in your Google web app address. It starts with https://script.google.com/macros/s/ and ends in /exec.'));
      return;
    }
    if (!token) { signIn(); return; }
    screen('Loading your list'); markFixed(document.body);
    try { take(await api('list')); show(true); welcome(); }
    catch (e) {
      if (e.code === 'auth') return;
      screen('The list did not load', h('p', { class: 'problem', role: 'alert' }, e.message),
        h('div', { class: 'row' }, btn('Try again', start, 'main'), btn('Sign out', () => signOut())));
      markFixed(document.body);
    }
  }
  setInterval(() => { if (data && document.visibilityState === 'visible') refresh(true); }, 45000);
  document.addEventListener('visibilitychange', async () => { if (data && document.visibilityState === 'visible' && await refresh(true)) askFinished(); });
  start();
})();
