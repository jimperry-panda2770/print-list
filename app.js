'use strict';
(() => {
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

  let noticeTimer;
  function say(text) {
    clearTimeout(noticeTimer);
    $('notice').textContent = '';
    requestAnimationFrame(() => { $('notice').textContent = text; });
    noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 8000);
  }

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
  const linkFor = (f) => 'https://makerworld.com/en/models/' + f.number + (f.slug ? '-' + f.slug : '');
  const safeLink = (u) => (/^https:\/\/makerworld\.com\//.test(u) ? u : 'https://makerworld.com/');
  const preview = (url, name) => h('a', { class: 'btn', href: safeLink(url), target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Preview ' + name + ' on MakerWorld (opens separately)' }, 'Preview');

  // Android only: asks for the Bambu Handy app by name. If Handy can't take the link, the browser opens it instead.
  const onAndroid = /Android/i.test(navigator.userAgent);
  function handy(i) {
    const web = 'https://makerworld.com/en/models/' + encodeURIComponent(i.number);
    return h('a', { class: 'btn main', 'data-key': 'handy-' + i.id, 'aria-label': 'Open in Handy, ' + i.name,
      href: 'intent://' + web.slice(8) + '#Intent;scheme=https;package=bbl.intl.bambulab.com;S.browser_fallback_url=' + encodeURIComponent(web) + ';end' }, 'Open in Handy');
  }

  /* ---------- State ---------- */
  let token = box.get(sessionStorage, 'token') || box.get(localStorage, 'token');
  let data = null, tab = null, busy = false, lastJson = '', lastProblem = '';
  let draft = box.get(sessionStorage, 'draft') || null;
  const saveDraft = (d) => { draft = d; box.set(sessionStorage, 'draft', d); };

  const shared = new URLSearchParams(location.search);
  const sharedText = ['url', 'text', 'title'].map((k) => shared.get(k)).filter(Boolean).join(' ').slice(0, 2000);
  if (location.search) history.replaceState(null, '', location.pathname);
  let shareMissed = false;
  if (sharedText) {
    const f = readLink(sharedText);
    if (f) { saveDraft({ id: newId(), link: linkFor(f), name: f.name }); tab = 'add'; } else { shareMissed = true; tab = 'add'; }
  }

  /* ---------- Talking to the Google Sheet ---------- */
  async function api(action, body = {}) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 30000);
    let out;
    try {
      const res = await fetch(API_URL, {
        method: 'POST', redirect: 'follow', credentials: 'omit', signal: stop.signal,
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, token, ...body }),
      });
      out = await res.json();
    } catch {
      throw Object.assign(new Error(navigator.onLine === false
        ? 'You are offline. Connect to the internet, then try again.'
        : 'The list did not answer. Check your connection and try again.'), { code: 'network' });
    } finally { clearTimeout(timer); }
    if (!out.ok) {
      if (out.code === 'auth') { signOut(out.message); }
      throw Object.assign(new Error(out.message), { code: out.code });
    }
    return out;
  }
  function take(out) {
    data = { me: out.me, items: out.items, colors: out.colors, limits: out.limits };
    lastJson = JSON.stringify(data);
  }
  function signOut(message) {
    token = null; data = null; lastJson = ''; tab = draft ? 'add' : null;
    box.set(localStorage, 'token', null); box.set(sessionStorage, 'token', null);
    document.querySelectorAll('dialog').forEach((d) => d.close());
    signIn(message);
  }

  // Runs one save at a time. Returns the reply, or null after showing the problem.
  async function act(button, action, body, done) {
    if (busy) return null;
    busy = true;
    const label = button.textContent;
    button.setAttribute('aria-disabled', 'true');
    button.textContent = 'Saving…';
    try {
      const out = await api(action, body);
      take(out);
      if (done) { show(); say(done); }
      return out;
    } catch (e) {
      lastProblem = e.message;
      if (e.code !== 'auth') {
        say(e.message);
        if (e.code === 'stale' || e.code === 'gone') refresh(true);
      }
      return null;
    } finally {
      busy = false;
      button.removeAttribute('aria-disabled');
      button.textContent = label;
    }
  }
  async function refresh(quiet) {
    if (!token || (busy && !quiet)) return;
    try {
      const before = lastJson;
      take(await api('list'));
      const typing = tab === 'add' || document.querySelector('dialog[open]');
      if (before !== lastJson) { drawNav(); if (!typing) show(); }
      if (!quiet) say('List is up to date.');
    } catch (e) { if (!quiet && e.code !== 'auth') say(e.message); }
  }

  /* ---------- Screens ---------- */
  function screen(title, ...kids) {
    document.title = title + ' – Print List';
    const h1 = h('h1', { tabindex: '-1' }, title);
    $('main').replaceChildren(h1, ...kids.filter(Boolean));
    return h1;
  }

  function signIn(message) {
    $('nav').hidden = true; $('who').replaceChildren();
    const problem = h('p', { class: 'problem', role: 'alert', hidden: !message }, message || '');
    const code = h('input', { id: 'code', type: 'password', autocomplete: 'current-password', autocapitalize: 'none', spellcheck: 'false', required: true, 'aria-describedby': 'code-err' });
    const err = h('p', { class: 'err', id: 'code-err' });
    const codeLabel = h('label', { for: 'code' }, 'Your code');
    const keep = h('input', { type: 'checkbox', id: 'keep' });
    keep.checked = true;
    const role = () => (form.querySelector('[name=role]:checked').value);
    const onRole = () => { codeLabel.textContent = role() === 'Parent' ? 'Parent PIN' : 'Your code'; keep.checked = role() !== 'Parent'; };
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
    const form = h('form', { novalidate: true, onsubmit: async (e) => {
      e.preventDefault();
      if (busy) return;
      err.textContent = ''; code.removeAttribute('aria-invalid'); problem.hidden = true;
      if (!code.value.trim()) { err.textContent = 'Type your code first.'; code.setAttribute('aria-invalid', 'true'); code.focus(); return; }
      busy = true; go.setAttribute('aria-disabled', 'true'); go.textContent = 'Signing in…';
      try {
        const out = await api('login', { token: undefined, code: code.value, role: role(), remember: keep.checked });
        token = out.token;
        box.set(keep.checked ? localStorage : sessionStorage, 'token', token);
        take(out); show(true);
      } catch (ex) {
        if (ex.code === 'code') { err.textContent = ex.message; code.setAttribute('aria-invalid', 'true'); code.select(); code.focus(); }
        else { problem.textContent = ex.message; problem.hidden = false; }
      } finally { busy = false; go.removeAttribute('aria-disabled'); go.textContent = 'Sign in'; }
    } },
      h('fieldset', {}, h('legend', {}, 'Who is this?'), h('div', { class: 'choices' }, pick('Child', 'Kid', true), pick('Parent', 'Parent', false))),
      h('div', { class: 'field' }, codeLabel, h('div', { class: 'row' }, code, see), err),
      h('label', { class: 'check' }, keep, 'Keep me signed in on this device'),
      h('div', {}, go));
    screen('Sign in', problem, draft && !message ? h('p', { class: 'found' }, 'Your link is saved. Sign in to add it.') : null, form).focus();
  }

  const TABS = {
    Child: [['add', 'Add'], ['mine', 'My requests']],
    Parent: [['review', 'Review'], ['queue', 'Queue'], ['finished', 'Finished'], ['add', 'Add']],
  };
  const inTab = {
    review: (i) => i.status === 'Requested', queue: (i) => i.status === 'Queued',
    finished: (i) => i.status === 'Done' || i.status === 'Declined', mine: () => true,
  };
  function drawNav() {
    const nav = $('nav');
    nav.hidden = false;
    nav.replaceChildren(...TABS[data.me.role].map(([key, label]) => {
      const n = key === 'review' || key === 'queue' ? ' (' + data.items.filter(inTab[key]).length + ')' : '';
      return btn(label + n, () => { tab = key; show(true); }, '', { 'aria-current': tab === key ? 'page' : null, 'data-key': 'nav-' + key });
    }));
    $('who').replaceChildren(h('span', {}, data.me.name), btn('Sign out', () => { saveDraft(null); signOut(); }));
  }

  // Redraws the current screen. Keeps the keyboard and screen reader position unless moveFocus is set.
  function show(moveFocus) {
    if (!TABS[data.me.role].some(([k]) => k === tab)) tab = data.me.role === 'Parent' ? 'review' : 'mine';
    const was = document.activeElement && document.activeElement.getAttribute('data-key');
    const inMain = $('main').contains(document.activeElement);
    drawNav();
    let h1;
    if (tab === 'add') h1 = addScreen();
    else {
      const [title, none] = {
        mine: ['My requests', 'Nothing here yet. Find something you like on MakerWorld, then tap Add.'],
        review: ['To review', 'No requests are waiting.'],
        queue: ['Print queue', 'The queue is empty. Approved requests show up here.'],
        finished: ['Finished', 'Nothing is finished yet.'],
      }[tab];
      const items = data.items.filter(inTab[tab]).sort(tab === 'finished'
        ? (a, b) => b.updated.localeCompare(a.updated) : tab === 'mine'
          ? (a, b) => b.added.localeCompare(a.added) : (a, b) => a.added.localeCompare(b.added));
      h1 = screen(title, items.length ? h('ul', { class: 'list', role: 'list' }, items.map(card)) : h('div', { class: 'empty' }, h('p', {}, none)));
      const bar = h('div', { class: 'bar' });
      h1.replaceWith(bar);
      bar.append(h1, btn('Refresh', () => refresh(), '', { 'data-key': 'refresh' }));
    }
    const back = !moveFocus && was && document.querySelector('[data-key="' + CSS.escape(was) + '"]');
    if (back) back.focus();
    else if (moveFocus || inMain) h1.focus();
    if (moveFocus) window.scrollTo(0, 0);
  }

  function paint(el, colorName) {
    const c = data.colors.find((x) => x.name === colorName);
    if (c && c.hex) el.style.backgroundColor = c.hex; else el.classList.add('none');
    return el;
  }
  const STATUS_TEXT = {
    Child: { Requested: 'Waiting for a parent', Queued: 'In the print queue', Done: 'Printed', Declined: 'Not this time' },
    Parent: { Requested: 'To review', Queued: 'In the queue', Done: 'Printed', Declined: 'Declined' },
  };

  function card(i) {
    const parent = data.me.role === 'Parent';
    const key = (k) => ({ 'data-key': k + '-' + i.id });
    const named = (verb) => ({ 'aria-label': verb + ', ' + i.name });
    const facts = [];
    const fact = (k, ...v) => facts.push(h('dt', {}, k), h('dd', {}, ...v));
    if (parent) fact('For', i.person);
    fact('Quantity', String(i.quantity));
    fact('Color', paint(h('span', { class: 'dot', 'aria-hidden': 'true' }), i.color), i.color);
    if (i.note) fact('Note', i.note);
    if (i.parentNote) fact(parent ? 'Your reply' : 'Parent says', i.parentNote);
    fact('Print number', h('span', { class: 'num' }, i.number));
    if (parent && i.status === 'Requested') {
      const others = [...new Set(data.items.filter((x) => x.number === i.number && x.person !== i.person && (x.status === 'Requested' || x.status === 'Queued')).map((x) => x.person))];
      if (others.length) fact('Also wanted by', others.join(', '));
    }

    let made = null;
    if (i.status === 'Queued' || (i.status === 'Done' && i.quantity > 1)) {
      made = h('div', { class: 'made' },
        h('span', { class: 'layers', 'aria-hidden': 'true' }, Array.from({ length: i.quantity }, (_, n) => h('i', { class: n < i.printed ? 'on' : '' }))),
        h('strong', {}, i.printed + ' of ' + i.quantity + ' printed'));
    }

    const set = (status, done, body) => (e) => act(e.currentTarget, 'status', { id: i.id, status, ...body }, done);
    const count = (n, done) => (e) => act(e.currentTarget, 'printed', { id: i.id, printed: n }, done);
    const change = btn('Change', () => editDialog(i), '', { ...named('Change'), ...key('change') });
    const actions = [];
    if (parent && i.status === 'Requested') {
      actions.push(btn('Approve', set('Queued', i.name + ' is in the queue.'), 'main', { ...named('Approve'), ...key('approve') }),
        preview(i.link, i.name), change, btn('No thanks', () => declineDialog(i), '', { ...named('No thanks'), ...key('decline') }));
    } else if (parent && i.status === 'Queued') {
      const n = i.printed + 1;
      actions.push(onAndroid ? handy(i) : null, btn('Copy number', () => copy(i), onAndroid ? '' : 'main', { ...named('Copy number ' + i.number), ...key('copy') }),
        btn('Printed one', count(n, n >= i.quantity ? i.name + ' is finished.' : n + ' of ' + i.quantity + ' printed.'), '', { ...named('Printed one'), ...key('plus') }),
        i.printed > 0 ? btn('Undo one', count(i.printed - 1, 'Took one back.'), '', { ...named('Undo one printed'), ...key('minus') }) : null,
        preview(i.link, i.name), change,
        btn('Back to review', set('Requested', i.name + ' is back in review.'), '', { ...named('Back to review'), ...key('back') }));
    } else if (parent) {
      actions.push(i.status === 'Done'
        ? btn('Print again', set('Queued', i.name + ' is back in the queue.'), '', { ...named('Print again'), ...key('again') })
        : btn('Back to review', set('Requested', i.name + ' is back in review.'), '', { ...named('Back to review'), ...key('back') }),
      i.status === 'Done' && i.printed > 0 ? btn('Undo one', count(i.printed - 1, i.name + ' is back in the queue.'), '', { ...named('Undo one printed'), ...key('minus') }) : null,
      preview(i.link, i.name),
      btn('Delete', () => removeDialog(i), 'danger', { ...named('Delete'), ...key('delete') }));
    } else {
      actions.push(preview(i.link, i.name));
      if (i.status === 'Requested') actions.push(change, btn('Cancel request', () => removeDialog(i), 'danger', { ...named('Cancel request'), ...key('delete') }));
    }
    return h('li', { class: 'card' }, paint(h('span', { class: 'spool', 'aria-hidden': 'true' }), i.color),
      h('div', { class: 'card-head' }, h('h2', {}, i.name), h('span', { class: 'badge ' + (STATUS_TEXT.Child[i.status] ? i.status : '') }, STATUS_TEXT[data.me.role][i.status] || i.status)),
      h('dl', { class: 'facts' }, facts), made, h('div', { class: 'row' }, actions));
  }

  async function copy(i) {
    try {
      await navigator.clipboard.writeText(i.number);
      say('Copied ' + i.number + '. Paste it into the search in Bambu Handy.');
    } catch { say('Copying is blocked here. The print number is ' + i.number + '.'); }
  }

  /* ---------- Form parts shared by Add and Change ---------- */
  function quantityField(value, least) {
    const max = data.limits.maxQuantity;
    const input = h('input', { id: 'qty', type: 'text', inputmode: 'numeric', autocomplete: 'off', value: String(value), 'aria-describedby': 'qty-hint qty-err' });
    const err = h('p', { class: 'err', id: 'qty-err' });
    const bump = (d) => { input.value = String(Math.min(max, Math.max(least, (parseInt(input.value, 10) || least) + d))); check(); input.dispatchEvent(new Event('input', { bubbles: true })); heard.textContent = 'Quantity ' + input.value; };
    const heard = h('span', { class: 'sr', role: 'status' });
    function check() {
      const n = /^\d+$/.test(input.value.trim()) ? Number(input.value) : NaN;
      const bad = !(n >= least && n <= max);
      err.textContent = bad ? 'Choose a quantity from ' + least + ' to ' + max + '.' : '';
      bad ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid');
      return bad ? null : n;
    }
    return { input, check, el: h('div', { class: 'field' }, h('label', { for: 'qty' }, 'How many?'), h('p', { class: 'hint', id: 'qty-hint' }, 'From ' + least + ' to ' + max),
      h('div', { class: 'step' }, btn('−', () => bump(-1), '', { 'aria-label': 'One fewer' }), input, btn('+', () => bump(1), '', { 'aria-label': 'One more' })), heard, err) };
  }
  function colorField(value) {
    const list = data.colors.slice();
    if (value && !list.some((c) => c.name === value)) list.push({ name: value, hex: '' }); // no longer stocked, but already chosen
    const pick = value || (list[0] && list[0].name);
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

  /* ---------- Add ---------- */
  function addScreen() {
    const d = draft || { id: newId() };
    const parent = data.me.role === 'Parent';
    const link = h('input', { id: 'link', type: 'text', inputmode: 'url', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', value: d.link || '', 'aria-describedby': 'link-hint link-err' });
    const err = h('p', { class: 'err', id: 'link-err' });
    const found = h('div', { class: 'found', hidden: true });
    const name = textField('name', 'Name', d.name, data.limits.maxName, 'Filled in from the link when we can. You can change it.');
    const qty = quantityField(d.quantity || 1, 1);
    const color = colorField(data.colors.some((c) => c.name === d.color) ? d.color : null);
    const note = textField('note', 'Note (optional)', d.note, data.limits.maxNote, 'Anything a parent should know');
    let guess = d.name || '';
    function look(complain) {
      const f = readLink(link.value);
      const bad = !f && (complain || false);
      err.textContent = bad ? (link.value.trim() ? 'That is not a MakerWorld model link. Open the model, tap Share, and copy the link.' : 'Paste a MakerWorld link first.') : '';
      bad ? link.setAttribute('aria-invalid', 'true') : link.removeAttribute('aria-invalid');
      found.hidden = !f;
      if (f) {
        if (f.name && (!name.input.value || name.input.value === guess)) { name.input.value = f.name; guess = f.name; }
        found.replaceChildren(h('p', {}, 'Print number ', h('strong', { class: 'num' }, f.number)), preview(linkFor(f), name.input.value || 'this model'));
      }
      return f;
    }
    const keep = () => saveDraft({ id: d.id, link: link.value, name: name.input.value, quantity: Number(qty.input.value) || 1, color: color.get(), note: note.input.value });
    link.addEventListener('input', () => look(false));
    link.addEventListener('change', () => { if (link.value.trim()) look(true); });
    const paste = navigator.clipboard && navigator.clipboard.readText ? btn('Paste link', async () => {
      try { link.value = (await navigator.clipboard.readText()).slice(0, 2000); if (look(true)) say('Link added.'); keep(); }
      catch { say('Pasting is blocked here. Press and hold in the link box, then choose Paste.'); }
    }) : null;
    const go = h('button', { type: 'submit', class: 'btn main' }, parent ? 'Add to queue' : 'Send request');

    async function send(ifListed) {
      const f = look(true), n = qty.check();
      if (!f) { link.focus(); return; }
      if (!n) { qty.input.focus(); return; }
      keep();
      const out = await act(go, 'add', { id: d.id, number: f.number, slug: f.slug, name: name.input.value, quantity: n, color: color.get(), note: note.input.value, ifListed });
      if (!out) return;
      if (out.listed) { listedDialog(out.listed, n, send); return; }
      const label = name.input.value.trim() || 'Model ' + f.number;
      saveDraft(null);
      tab = parent ? 'queue' : 'mine';
      show(true);
      say(parent ? label + ' is in the queue.' : label + ' was sent to a parent.');
    }
    const form = h('form', { novalidate: true, oninput: keep, onchange: keep, onsubmit: (e) => { e.preventDefault(); send(); } },
      h('div', { class: 'field' }, h('label', { for: 'link' }, 'MakerWorld link'), h('p', { class: 'hint', id: 'link-hint' }, 'Paste the link or the print number.'), h('div', { class: 'row' }, link, paste), err),
      found, name.el, qty.el, color.el, note.el, h('div', {}, go));
    const h1 = screen(parent ? 'Add to the queue' : 'Add a request',
      shareMissed ? h('p', { class: 'problem', role: 'alert' }, 'That share did not include a MakerWorld model link. Open the model’s own page, then share again.') : null, form);
    shareMissed = false;
    look(false);
    return h1;
  }

  /* ---------- Dialogs ---------- */
  function dialog(title, ...kids) {
    const from = document.activeElement && document.activeElement.getAttribute('data-key');
    const d = h('dialog', { 'aria-labelledby': 'dlg-title' }, h('h2', { id: 'dlg-title' }, title), ...kids);
    d.addEventListener('close', () => {
      d.remove();
      if (data && tab !== 'add') show(); // the list may have changed while this was open
      const again = from && document.querySelector('[data-key="' + CSS.escape(from) + '"]');
      if (again) again.focus(); else if (data) { const t = document.querySelector('h1'); if (t) t.focus(); }
    });
    document.body.append(d);
    d.showModal();
    return d;
  }
  // Problems inside a dialog are shown there, because the page behind it is out of reach.
  async function actIn(d, button, action, body, done) {
    let p = d.querySelector('.problem');
    if (p) p.remove();
    const out = await act(button, action, body);
    if (out) { d.close(); say(done); return; }
    if (d.isConnected) {
      p = h('p', { class: 'problem', role: 'alert' }, lastProblem);
      d.querySelector('h2').after(p);
    }
  }
  function editDialog(i) {
    const name = textField('name', 'Name', i.name, data.limits.maxName);
    const qty = quantityField(i.quantity, Math.max(1, i.printed));
    const color = colorField(i.color);
    const note = textField('note', 'Note (optional)', i.note, data.limits.maxNote);
    const go = h('button', { type: 'submit', class: 'btn main' }, 'Save changes');
    const d = dialog('Change ' + i.name, h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const n = qty.check();
      if (!n) { qty.input.focus(); return; }
      actIn(d, go, 'edit', { id: i.id, name: name.input.value, quantity: n, color: color.get(), note: note.input.value }, 'Changes saved.');
    } }, name.el, qty.el, color.el, note.el, h('div', { class: 'row' }, go, btn('Close', () => d.close()))));
  }
  function declineDialog(i) {
    const why = textField('note', 'Reason (optional)', '', data.limits.maxNote, i.person + ' will see this.');
    const go = h('button', { type: 'submit', class: 'btn main' }, 'Decline request');
    const d = dialog('Decline ' + i.name + '?', h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      actIn(d, go, 'status', { id: i.id, status: 'Declined', parentNote: why.input.value }, i.name + ' was declined.');
    } }, why.el, h('div', { class: 'row' }, go, btn('Keep it', () => d.close()))));
  }
  function removeDialog(i) {
    const parent = data.me.role === 'Parent';
    const go = btn(parent ? 'Delete' : 'Cancel request', () => actIn(d, go, 'cancel', { id: i.id }, i.name + (parent ? ' was deleted.' : ' was canceled.')), 'danger');
    const d = dialog((parent ? 'Delete ' : 'Cancel ') + i.name + '?', h('p', {}, parent ? 'It will be removed from the list for good.' : 'It will come off your list. You can add it again later.'),
      h('div', { class: 'row' }, btn('Keep it', () => d.close()), go));
  }
  function listedDialog(old, n, send) {
    const total = old.quantity + n;
    const canRaise = total <= data.limits.maxQuantity && (data.me.role === 'Parent' || old.status === 'Requested');
    const d = dialog('Already on your list', h('p', {}, 'You already asked for ' + old.quantity + ' of this in ' + old.color + '.'),
      h('div', { class: 'row' }, canRaise ? btn('Make it ' + total + ' in all', () => { d.close(); send('more'); }, 'main') : null,
        btn('Add as a new request', () => { d.close(); send('new'); }), btn('Never mind', () => d.close())));
  }

  /* ---------- Start ---------- */
  async function start() {
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(API_URL)) {
      screen('Setup is not finished', h('p', {}, 'Open config.js and paste in your Google web app address. It starts with https://script.google.com/macros/s/ and ends in /exec.'));
      return;
    }
    if (!token) { signIn(); return; }
    screen('Loading your list');
    try { take(await api('list')); show(true); }
    catch (e) {
      if (e.code === 'auth') return;
      screen('The list did not load', h('p', { class: 'problem', role: 'alert' }, e.message),
        h('div', { class: 'row' }, btn('Try again', start, 'main'), btn('Sign out', () => signOut())));
    }
  }
  setInterval(() => { if (data && document.visibilityState === 'visible') refresh(true); }, 45000);
  document.addEventListener('visibilitychange', () => { if (data && document.visibilityState === 'visible') refresh(true); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* works without it */ });
  start();
})();
