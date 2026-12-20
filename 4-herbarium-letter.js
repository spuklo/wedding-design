// Proposal 4 only: folding letter, RSVP card, gift list and the simple messages page.
// Everything is in-memory mock data; a refresh resets it.

(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function toast(text) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.setAttribute('role', 'status');
    t.textContent = text;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2700);
  }

  /* ---------- the letter ---------- */
  const letter = $('#letter');
  const guestLink = $('.guest-link', letter);
  let timer;

  function openLetter() {
    if (letter.classList.contains('open')) return;
    clearTimeout(timer);
    letter.classList.add('open');
    letter.removeAttribute('role');
    letter.removeAttribute('aria-label');
    letter.tabIndex = -1;
    guestLink.tabIndex = 0;
  }
  function foldLetter() {
    letter.classList.remove('open');
    letter.setAttribute('role', 'button');
    letter.setAttribute('aria-label', 'Open the letter');
    letter.tabIndex = 0;
    guestLink.tabIndex = -1;
  }
  function playLetter() {
    clearTimeout(timer);
    foldLetter();
    if (reduced) openLetter();
    else timer = setTimeout(openLetter, 1600);
  }
  letter.addEventListener('click', openLetter);
  letter.addEventListener('keydown', e => {
    if (!letter.classList.contains('open') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openLetter(); }
  });
  const onRoute = () => { if (document.body.dataset.current === 'landing') playLetter(); };
  window.addEventListener('hashchange', onRoute);
  onRoute();

  /* ---------- messages data ---------- */
  const GUEST = 'Ania Nowak';
  const COUPLE = 'Kate & Robbie';
  const ALL = 'All guests';
  const GUESTS = ['Ania Nowak', 'Callum Reid', 'Ewan Fraser', 'Marta Kowalska', 'Tom Bell', 'Zosia Wiśniewska'];
  let nextId = 100;

  const messages = [
    { id: 6, from: 'Callum Reid', to: COUPLE, date: '15 Nov', subject: 'Landing Friday morning',
      body: 'Hi both,\n\nWe land at Birmingham at 10:40 on Friday 11 June. Is there any chance of a lift to the barn?\n\nCallum' },
    { id: 5, from: GUEST, to: COUPLE, date: '15 Nov', subject: 'Is there a kids\' menu?',
      body: 'Hello you two!\n\nZosia (she\'s 4) is very excited. Will there be something simple for the little ones to eat?\n\nLove, Ania' },
    { id: 4, from: COUPLE, to: GUEST, date: '14 Nov', subject: 'A room at the barn cottages?',
      body: 'Hi Ania,\n\nWe\'ve held one of the barn cottages for the weekend. It sleeps three, so there\'s space for Zosia too. Let us know in your RSVP if you\'d like it.\n\nKate & Robbie' },
    { id: 3, from: 'Marta Kowalska', to: COUPLE, date: '13 Nov', subject: 'Vegetarian option',
      body: 'Hi!\n\nJust checking there will be a vegetarian main. No fuss if not, I\'ll eat the cake.\n\nMarta' },
    { id: 2, from: COUPLE, to: ALL, date: '2 Nov', subject: 'Welcome to our website',
      body: 'Dear everyone,\n\nThis is where we\'ll post updates as the day gets closer. Please send your RSVP by 1 March, and write to us here with any questions.\n\nWith love,\nKate & Robbie' },
  ];
  messages.forEach(m => (m.readBy = new Set([m.from])));
  messages.find(m => m.id === 2).readBy.add(GUEST);
  messages.find(m => m.id === 3).readBy.add(COUPLE);

  let viewer = GUEST;
  let folder = 'inbox';
  let selected = null;
  let mode = 'empty'; // empty | read | compose

  const inInbox = m => (viewer === COUPLE ? m.to === COUPLE : m.to === viewer || m.to === ALL);
  const inFolder = m => (folder === 'inbox' ? inInbox(m) : m.from === viewer);
  const unreadCount = () => messages.filter(m => inInbox(m) && !m.readBy.has(viewer)).length;

  const mail = $('#mail');
  const list = $('#m-items');
  const pane = $('#m-pane');

  function renderBadges() {
    const n = unreadCount();
    $$('[data-unread]').forEach(b => (b.textContent = n || ''));
  }

  function renderList() {
    const items = messages.filter(inFolder);
    list.innerHTML = items.length ? '' : `<li class="empty">${folder === 'inbox' ? 'No messages yet.' : 'Messages you send will appear here.'}</li>`;
    items.forEach(m => {
      const li = document.createElement('li');
      const who = folder === 'inbox' ? m.from : 'To: ' + m.to;
      li.innerHTML = `<button type="button" class="${!m.readBy.has(viewer) ? 'unread' : ''}" aria-current="${m.id === selected && mode === 'read'}">
          <span class="who">${esc(who)}</span><span class="when">${esc(m.date)}</span>
          <span class="subj">${esc(m.subject)}</span><span class="snip">${esc(m.body.replace(/\s+/g, ' '))}</span>
        </button>`;
      $('button', li).addEventListener('click', () => openMessage(m.id));
      list.appendChild(li);
    });
    $$('[data-folder]').forEach(b => b.setAttribute('aria-pressed', b.dataset.folder === folder));
    renderBadges();
  }

  const backBtn = '<button type="button" class="btn ghost small back">Back to messages</button>';
  function wireBack() {
    const b = $('.back', pane);
    if (b) b.addEventListener('click', () => { mode = 'empty'; selected = null; render(); });
  }

  function renderPane() {
    mail.classList.toggle('is-reading', mode !== 'empty');
    if (mode === 'empty') {
      pane.innerHTML = `<div class="pane-empty">
          <svg width="56" height="40" viewBox="0 0 56 40" fill="none" stroke="#A7B79C" stroke-width="1.5"><rect x="2" y="2" width="52" height="36" rx="3"/><path d="M2 4 L28 22 L54 4"/></svg>
          Choose a message to read it, or write a new one.</div>`;
      return;
    }
    if (mode === 'compose') {
      const to = viewer === COUPLE
        ? `<select class="field" id="c-to">${[ALL, ...GUESTS].map(g => `<option>${esc(g)}</option>`).join('')}</select>`
        : `<div class="to-fixed">${COUPLE}</div>`;
      pane.innerHTML = `${backBtn}<form class="compose" id="compose" novalidate>
          <h2>New message</h2>
          <div><label for="c-to">To</label>${to}</div>
          <div><label for="c-subj">Subject</label><input class="field" id="c-subj" placeholder="What's it about?"></div>
          <div><label for="c-body">Message</label><textarea class="field" id="c-body" rows="8"></textarea></div>
          <p class="error" id="c-err" hidden role="alert">Write a message before sending.</p>
          <div class="reply-actions"><button class="btn" type="submit">Send message</button><button class="btn ghost" type="button" id="c-cancel">Discard</button></div>
        </form>`;
      wireBack();
      $('#c-cancel').addEventListener('click', () => { mode = 'empty'; render(); });
      $('#compose').addEventListener('submit', e => {
        e.preventDefault();
        const body = $('#c-body').value.trim();
        if (!body) { $('#c-err').hidden = false; $('#c-body').focus(); return; }
        send(viewer === COUPLE ? $('#c-to').value : COUPLE, $('#c-subj').value.trim() || '(No subject)', body);
      });
      $('#c-subj').focus();
      return;
    }
    const m = messages.find(x => x.id === selected);
    const canReply = m.from !== viewer;
    pane.innerHTML = `${backBtn}<article class="reading">
        <h2>${esc(m.subject)}</h2>
        <div class="meta"><span>From <b>${esc(m.from)}</b> to <b>${esc(m.to)}</b></span><span>${esc(m.date)}</span></div>
        <div class="body-text">${esc(m.body)}</div>
        ${canReply ? `<div class="reply-box" id="reply-box"><div class="reply-actions"><button class="btn ghost" type="button" id="r-open">Reply to ${esc(m.from)}</button></div></div>` : ''}
      </article>`;
    wireBack();
    if (canReply) {
      $('#r-open').addEventListener('click', () => {
        $('#reply-box').innerHTML = `<label for="r-body">Your reply to ${esc(m.from)}</label>
          <textarea class="field" id="r-body" rows="6"></textarea>
          <p class="error" id="r-err" hidden role="alert">Write a reply before sending.</p>
          <div class="reply-actions"><button class="btn" type="button" id="r-send">Send reply</button><button class="btn ghost" type="button" id="r-cancel">Cancel</button></div>`;
        $('#r-body').focus();
        $('#r-cancel').addEventListener('click', renderPane);
        $('#r-send').addEventListener('click', () => {
          const body = $('#r-body').value.trim();
          if (!body) { $('#r-err').hidden = false; return; }
          send(m.from, m.subject.startsWith('Re: ') ? m.subject : 'Re: ' + m.subject, body);
        });
      });
    }
  }

  function render() { renderList(); renderPane(); }

  function openMessage(id) {
    selected = id;
    mode = 'read';
    messages.find(m => m.id === id).readBy.add(viewer);
    render();
  }

  function send(to, subject, body, quiet) {
    const m = { id: nextId++, from: viewer, to, subject, body, date: 'Today', readBy: new Set([viewer]) };
    messages.unshift(m);
    if (!quiet) {
      folder = 'sent';
      selected = m.id;
      mode = 'read';
      render();
      toast('Message sent');
    } else {
      render();
    }
    return m;
  }

  $('#m-new').addEventListener('click', () => { mode = 'compose'; selected = null; render(); });
  $$('[data-folder]').forEach(b => b.addEventListener('click', () => { folder = b.dataset.folder; mode = 'empty'; selected = null; render(); }));

  // Mock-only: preview the couple's side of the messages.
  const viewAs = $('#view-as');
  viewAs.addEventListener('click', () => {
    viewer = viewer === GUEST ? COUPLE : GUEST;
    viewAs.setAttribute('aria-pressed', viewer === COUPLE);
    $('#m-intro').textContent = viewer === COUPLE
      ? 'Write to one guest or to everyone, and answer their questions.'
      : 'Questions, plans, good news: write to Kate & Robbie here.';
    folder = 'inbox'; mode = 'empty'; selected = null;
    render();
    renderGifts();
    if (!['messages', 'gifts'].includes(document.body.dataset.current)) location.hash = 'messages';
  });

  render();

  /* ---------- gift list ---------- */
  // Guests reserve a gift so nobody doubles up. Kate & Robbie add, edit and remove gifts,
  // and can choose whether to see who reserved what (some couples prefer the surprise).
  const gifts = [
    { id: 1, name: 'Cast iron casserole dish', note: 'A big one, for Sunday stews. Any colour except orange.', price: 'about £180', link: 'https://www.johnlewis.com/', by: 'Callum Reid' },
    { id: 2, name: 'Linen bedding, double', note: 'Something soft for the new flat, in sage or oatmeal.', price: 'about £110', link: '', by: null },
    { id: 3, name: 'Dinner on our honeymoon', note: 'We\'re going to Lisbon. A dinner by the river would be perfect.', price: 'about £80', link: '', by: null },
    { id: 4, name: 'Six wine glasses', note: 'Plain and sturdy, the kind that survive a dishwasher.', price: 'about £45', link: 'https://www.dartington.co.uk/', by: 'Marta Kowalska' },
    { id: 5, name: 'A climbing rose', note: 'Any variety. We\'ll plant it on our first anniversary.', price: 'about £30', link: '', by: null },
    { id: 6, name: 'Picnic hamper for two', note: 'For summer afternoons by the river.', price: 'about £60', link: '', by: null },
    { id: 7, name: 'Burr coffee grinder', note: 'Robbie has opinions about coffee. Hand or electric, both welcome.', price: 'about £70', link: '', by: 'Tom Bell' },
    { id: 8, name: 'Ottolenghi Simple', note: 'The cookbook. We keep borrowing it from Kate\'s mum.', price: 'about £25', link: '', by: null },
  ];
  let nextGift = 9;
  let giftFilter = 'all';
  let showNames = false;
  let confirming = null;   // { id, kind: 'reserve' | 'remove' }
  let editing = null;      // gift id being edited, or 'new'
  let freshId = null;

  const gfList = $('#gf-list');
  const gfEditor = $('#gf-editor');
  const gfForm = $('#gf-form');
  const isCouple = () => viewer === COUPLE;
  const giftState = g => (!g.by ? 'free' : g.by === viewer ? 'mine' : 'taken');
  const safeLink = url => (/^https?:\/\//i.test(url) ? url : 'https://' + url);

  function giftFilters() {
    return isCouple()
      ? [['all', 'All'], ['free', 'Available'], ['reserved', 'Reserved']]
      : [['all', 'All'], ['free', 'Still available'], ['mine', 'Reserved by you']];
  }
  function giftMatches(g) {
    const st = giftState(g);
    if (giftFilter === 'free') return st === 'free';
    if (giftFilter === 'mine') return st === 'mine';
    if (giftFilter === 'reserved') return st !== 'free';
    return true;
  }

  function giftCard(g) {
    const st = giftState(g);
    const li = document.createElement('li');
    li.className = 'gift' + (st === 'mine' && !isCouple() ? ' is-mine' : '') + (st === 'taken' && !isCouple() ? ' is-taken' : '')
      + (isCouple() && g.by ? ' is-mine' : '') + (g.id === freshId ? ' is-new' : '');
    li.dataset.id = g.id;

    let state, actions = '';
    const conf = confirming && confirming.id === g.id ? confirming.kind : null;
    if (isCouple()) {
      state = g.by ? (showNames ? `Reserved by ${esc(g.by)}` : 'Reserved') : 'Available';
      actions = `<div class="btns"><button class="linkbtn" type="button" data-act="edit">Edit</button><button class="linkbtn danger" type="button" data-act="remove">Remove</button></div>`;
      if (conf === 'remove') {
        const who = g.by ? (showNames ? esc(g.by) + ' has' : 'A guest has') + ' already reserved this. ' : '';
        actions = `<div class="confirm" role="group" aria-label="Confirm removal"><span>${who}Remove it from the list?</span>
          <div class="btns"><button class="btn small" type="button" data-act="remove-yes">Yes, remove</button><button class="btn ghost small" type="button" data-act="cancel">Keep it</button></div></div>`;
      }
    } else if (st === 'free') {
      state = 'Available';
      actions = `<button class="btn small" type="button" data-act="reserve">Reserve this gift</button>`;
      if (conf === 'reserve') {
        actions = `<div class="confirm" role="group" aria-label="Confirm reservation"><span>Reserve this? Other guests will see it as taken, but not who took it.</span>
          <div class="btns"><button class="btn small" type="button" data-act="reserve-yes">Yes, reserve it</button><button class="btn ghost small" type="button" data-act="cancel">Not now</button></div></div>`;
      }
    } else if (st === 'mine') {
      state = 'Reserved by you';
      actions = `<button class="linkbtn" type="button" data-act="release">Cancel reservation</button>`;
    } else {
      state = 'Already reserved';
    }

    li.innerHTML = `${st === 'mine' && !isCouple() ? '<svg class="stamp" aria-hidden="true"><use href="#seal"/></svg>' : ''}
      ${g.price ? `<span class="price">${esc(g.price)}</span>` : ''}
      <h3>${esc(g.name)}</h3>
      ${g.note ? `<p>${esc(g.note)}</p>` : ''}
      ${g.link ? `<a class="shop" href="${esc(safeLink(g.link))}" target="_blank" rel="noopener">Where to find it</a>` : ''}
      <div class="gift-foot">${conf ? '' : `<span class="state">${state}</span>`}${actions}</div>`;
    return li;
  }

  function renderGifts(focusSel) {
    const couple = isCouple();
    $('#gf-title').textContent = couple ? 'Your gift list' : 'Gift list';
    $('#gf-intro').textContent = couple
      ? 'Add the things you\'d love. Guests reserve a gift so nobody brings the same one twice.'
      : 'Having you there is the gift. If you\'d like to bring something, reserve it here so nobody doubles up.';
    $('#gf-admin').hidden = !couple;
    if (!couple) { gfEditor.hidden = true; editing = null; }
    $('#gf-foot').textContent = couple
      ? 'Guests only see whether a gift is taken, never who took it.'
      : 'Changed your mind? You can cancel your reservation any time. Other guests never see who reserved what.';

    const taken = gifts.filter(g => g.by).length;
    $('#gf-stats').innerHTML = `<span><b>${gifts.length}</b>gifts</span><span><b>${taken}</b>reserved</span><span><b>${gifts.length - taken}</b>available</span>`;

    const opts = giftFilters();
    if (!opts.some(([k]) => k === giftFilter)) giftFilter = 'all';
    const chips = $('#gf-filters');
    chips.innerHTML = opts.map(([k, l]) => `<button type="button" data-gf="${k}" aria-pressed="${k === giftFilter}">${l}</button>`).join('');
    $$('[data-gf]', chips).forEach(b => b.addEventListener('click', () => { giftFilter = b.dataset.gf; confirming = null; renderGifts(`[data-gf="${giftFilter}"]`); }));

    const shown = gifts.filter(giftMatches);
    gfList.innerHTML = '';
    if (!shown.length) {
      const msg = { mine: 'You haven\'t reserved anything yet. No pressure at all.', free: 'Everything has been reserved. Thank you, everyone!', reserved: 'Nothing has been reserved yet.' }[giftFilter]
        || (couple ? 'Your list is empty. Add the first gift.' : 'Kate & Robbie haven\'t added any gifts yet.');
      gfList.innerHTML = `<li class="empty" style="grid-column:1/-1">${msg}</li>`;
    }
    shown.forEach(g => gfList.appendChild(giftCard(g)));
    freshId = null;

    // Dashboard teaser: a few gifts still available.
    const free = gifts.filter(g => !g.by);
    const mine = gifts.filter(g => g.by === GUEST);
    $$('[data-gift-teaser]').forEach(el => (el.innerHTML = free.slice(0, 4).map(g => `<li>${esc(g.name)}</li>`).join('')));
    $$('[data-gift-summary]').forEach(el => (el.textContent = (mine.length
      ? `You've reserved ${mine.map(g => g.name).join(' and ')}. `
      : '') + `${free.length} of ${gifts.length} gifts are still available.`));

    if (focusSel) { const f = $(focusSel); if (f) f.focus(); }
  }

  gfList.addEventListener('click', e => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const id = +btn.closest('.gift').dataset.id;
    const g = gifts.find(x => x.id === id);
    const card = `.gift[data-id="${id}"]`;
    switch (btn.dataset.act) {
      case 'reserve': confirming = { id, kind: 'reserve' }; renderGifts(`${card} [data-act="reserve-yes"]`); break;
      case 'remove': confirming = { id, kind: 'remove' }; renderGifts(`${card} [data-act="cancel"]`); break;
      case 'cancel': {
        const back = confirming.kind;
        confirming = null; renderGifts(`${card} [data-act="${back}"]`); break;
      }
      case 'reserve-yes':
        g.by = viewer; confirming = null;
        renderGifts(`${card} [data-act="release"]`);
        toast('Reserved. Thank you!');
        break;
      case 'release':
        g.by = null;
        renderGifts(giftMatches(g) ? `${card} [data-act="reserve"]` : '#gf-filters [aria-pressed="true"]');
        toast('Reservation cancelled');
        break;
      case 'remove-yes':
        gifts.splice(gifts.indexOf(g), 1); confirming = null;
        renderGifts('#gf-add');
        toast('Gift removed');
        break;
      case 'edit': openEditor(g); break;
    }
  });

  function openEditor(g) {
    editing = g ? g.id : 'new';
    confirming = null;
    gfForm.reset();
    $('#gf-err').hidden = true;
    $('#gf-form-title').textContent = g ? 'Edit gift' : 'Add a gift';
    $('#gf-save').textContent = g ? 'Save changes' : 'Add to the list';
    if (g) { $("#gf-name").value = g.name; $("#gf-note").value = g.note; $("#gf-price").value = g.price; $("#gf-link").value = g.link; }
    gfEditor.hidden = false;
    gfEditor.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    $('#gf-name').focus({ preventScroll: true });
  }
  function closeEditor(focusSel) {
    const was = editing;
    editing = null;
    gfEditor.hidden = true;
    renderGifts(focusSel || (was === 'new' ? '#gf-add' : `.gift[data-id="${was}"] [data-act="edit"]`));
  }

  $('#gf-name').addEventListener('input', () => ($('#gf-err').hidden = true));
  $('#gf-add').addEventListener('click', () => openEditor(null));
  $('#gf-cancel').addEventListener('click', () => closeEditor());
  $('#gf-names').addEventListener('change', e => { showNames = e.target.checked; renderGifts(); });
  gfForm.addEventListener('submit', e => {
    e.preventDefault();
    const name = $("#gf-name").value.trim();
    if (!name) { $('#gf-err').hidden = false; $('#gf-name').focus(); return; }
    const data = { name, note: $("#gf-note").value.trim(), price: $("#gf-price").value.trim(), link: $("#gf-link").value.trim() };
    let id = editing;
    if (editing === 'new') {
      id = nextGift++;
      gifts.push({ id, by: null, ...data });
      freshId = id;
      if (giftFilter === 'reserved') giftFilter = 'all';
      toast('Added to your list');
    } else {
      Object.assign(gifts.find(g => g.id === editing), data);
      toast('Gift updated');
    }
    editing = null;
    gfEditor.hidden = true;
    renderGifts(`.gift[data-id="${id}"] [data-act="edit"]`);
    const card = $(`.gift[data-id="${id}"]`);
    if (card) card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
  });

  renderGifts();

  /* ---------- RSVP ---------- */
  const form = $('#rsvp-form');
  const done = $('#rsvp-done');
  const err = $('#rsvp-error');
  const status = $('#rsvp-status');

  function syncForm() {
    const attending = form.attending.value === 'yes';
    $('#if-attending').hidden = !attending;
    const flying = form.airport.value !== 'none';
    $('#transport-q').hidden = !flying;
    $('#flight-details').hidden = !(flying && form.transport.value === 'yes');
  }
  form.addEventListener('change', syncForm);
  syncForm();

  form.addEventListener('submit', e => {
    e.preventDefault();
    const attending = form.attending.value === 'yes';
    const guests = $$('input[name="guest"]:checked', form).map(i => i.value);
    const problems = [];
    if (attending && !guests.length) problems.push('Choose at least one person who\'s coming.');
    if (attending && !form.arrive.value) problems.push('Choose the day you\'re arriving.');
    if (problems.length) {
      err.textContent = problems.join(' ');
      err.hidden = false;
      return;
    }
    err.hidden = true;

    const flying = form.airport.value !== 'none';
    const transport = flying && form.transport.value === 'yes';
    const rows = attending ? [
      ['Answer', 'Yes, we\'ll be there'],
      ['Coming', guests.join(' and ')],
      ['Arriving', form.arrive.value],
      ['Leaving', form.leave.value || 'Not decided yet'],
      ['Flying into', flying ? form.airport.value : 'Not flying'],
      ['Airport transport', transport ? `Yes${form.flightno.value ? ', flight ' + form.flightno.value : ''}${form.landing.value ? ', landing ' + form.landing.value : ''}` : 'No'],
      ['Barn cottage', form.room.checked ? 'Yes, please' : 'No'],
      ['Dietary needs', form.diet.value || 'None'],
    ] : [['Answer', 'Sorry, we can\'t make it']];
    if (form.note.value.trim()) rows.push(['Your note', form.note.value.trim()]);

    $('#done-summary').innerHTML = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
    $('#done-title').textContent = attending ? 'Thank you, your RSVP is in' : 'Thank you for letting us know';
    form.hidden = true;
    done.hidden = false;

    status.classList.add('done');
    status.innerHTML = attending
      ? '<span>RSVP sent. See you on 12 June!</span>'
      : '<span>RSVP sent. We\'ll miss you.</span>';

    // Copy to the couple, as a guest message.
    const was = viewer;
    viewer = GUEST;
    send(COUPLE, attending ? `RSVP: yes, ${guests.length} coming` : 'RSVP: sorry, can\'t make it',
      rows.map(([k, v]) => `${k}: ${v}`).join('\n'), true);
    viewer = was;
    render();
    toast('RSVP sent');
  });

  $('#rsvp-edit').addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    form.querySelector('input').focus();
  });
})();
