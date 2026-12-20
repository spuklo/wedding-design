// Shared mock behaviour for all three proposals: page switching, login,
// countdown, directions, gallery (filters, lightbox, local upload preview).
// Each proposal only provides markup + styles using the data-* hooks below.

(function () {
  const PASSWORD = 'june2027';
  const VENUE = { lat: 51.8085, lng: -1.6355 };
  const PAGES = ['landing', 'login', 'dashboard', 'gallery', 'gifts', 'messages'];

  // Placeholder photos (picsum.photos). Swap for real ones later.
  const PHOTOS = [
    { id: 1011, w: 600, h: 800, cat: 'story', by: 'Kate' },
    { id: 106,  w: 600, h: 450, cat: 'story', by: 'Robbie' },
    { id: 1015, w: 600, h: 400, cat: 'guests', by: 'Ania' },
    { id: 152,  w: 600, h: 800, cat: 'story', by: 'Kate' },
    { id: 1080, w: 600, h: 600, cat: 'guests', by: 'Tom' },
    { id: 1043, w: 600, h: 760, cat: 'guests', by: 'Marta' },
    { id: 225,  w: 600, h: 420, cat: 'story', by: 'Robbie' },
    { id: 1050, w: 600, h: 400, cat: 'guests', by: 'Ewan' },
    { id: 429,  w: 600, h: 780, cat: 'guests', by: 'Zosia' },
    { id: 1039, w: 600, h: 450, cat: 'story', by: 'Kate' },
    { id: 431,  w: 600, h: 700, cat: 'guests', by: 'Callum' },
    { id: 1016, w: 600, h: 420, cat: 'story', by: 'Robbie' },
    { id: 1059, w: 600, h: 800, cat: 'guests', by: 'Ola' },
    { id: 1036, w: 600, h: 450, cat: 'guests', by: 'Fiona' },
    { id: 1040, w: 600, h: 760, cat: 'story', by: 'Kate' },
    { id: 1018, w: 600, h: 400, cat: 'guests', by: 'Piotr' },
  ].map(p => ({ ...p, src: `https://picsum.photos/id/${p.id}/${p.w}/${p.h}` }));

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- page switching ---------- */
  function show() {
    const page = PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'landing';
    $$('[data-page]').forEach(el => (el.hidden = el.dataset.page !== page));
    $$('[data-goto]').forEach(a => a.toggleAttribute('aria-current', a.dataset.goto === page));
    document.body.dataset.current = page;
    window.scrollTo(0, 0);
  }
  $$('[data-goto]').forEach(a => (a.href = '#' + a.dataset.goto));
  window.addEventListener('hashchange', show);

  /* ---------- login ---------- */
  $$('[data-login]').forEach(form => {
    const err = $('[data-login-error]', form);
    const input = $('input', form);
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (input.value.trim().toLowerCase() === PASSWORD) {
        err.hidden = true;
        input.value = '';
        location.hash = 'dashboard';
      } else {
        err.hidden = false;
        form.classList.remove('is-wrong');
        void form.offsetWidth;
        form.classList.add('is-wrong');
        input.select();
      }
    });
  });

  /* ---------- countdown ---------- */
  $$('[data-countdown]').forEach(el => {
    const days = Math.max(0, Math.ceil((new Date(el.dataset.countdown) - new Date()) / 864e5));
    el.textContent = days;
  });

  /* ---------- directions ---------- */
  $$('[data-directions]').forEach(form => {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const from = $('input', form).value.trim();
      const url = `https://www.google.com/maps/dir/?api=1&destination=${VENUE.lat},${VENUE.lng}` +
        (from ? `&origin=${encodeURIComponent(from)}` : '');
      window.open(url, '_blank', 'noopener');
    });
  });

  /* ---------- gallery ---------- */
  let photos = PHOTOS.slice();
  let filter = 'all';
  const grid = $('[data-gallery]');

  function visible() {
    return photos.filter(p => filter === 'all' || p.cat === filter);
  }

  function renderGrid() {
    if (!grid) return;
    grid.innerHTML = '';
    visible().forEach((p, i) => {
      const fig = document.createElement('figure');
      const shape = p.h > p.w * 1.2 ? 'tall' : p.w > p.h * 1.3 ? 'wide' : 'square';
      fig.className = `g-item ${shape}` + (p.local ? ' is-new' : '');
      fig.innerHTML = `<button type="button" aria-label="Open photo by ${p.by}">
          <img src="${p.src}" alt="Photo shared by ${p.by}" loading="lazy" width="${p.w}" height="${p.h}">
        </button><figcaption>${p.local ? 'Just added by you' : 'Shared by ' + p.by}</figcaption>`;
      $('button', fig).addEventListener('click', () => openLightbox(i));
      grid.appendChild(fig);
    });
    $$('[data-count]').forEach(el => (el.textContent = photos.length));
  }

  $$('[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b === btn));
      renderGrid();
    });
  });

  // Teasers on the dashboard reuse the first few photos.
  $$('[data-teaser]').forEach(el => {
    const n = +el.dataset.teaser || 4;
    el.innerHTML = PHOTOS.slice(0, n)
      .map(p => `<img src="${p.src}" alt="" loading="lazy">`)
      .join('');
  });

  // Upload: preview locally only, nothing leaves the browser in the mock.
  $$('[data-upload]').forEach(input => {
    const zone = input.closest('[data-dropzone]');
    const add = files => {
      [...files].filter(f => f.type.startsWith('image/')).forEach(f => {
        photos.unshift({ src: URL.createObjectURL(f), w: 600, h: 600, cat: 'guests', by: 'you', local: true });
      });
      filter = 'all';
      $$('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === 'all'));
      renderGrid();
    };
    input.addEventListener('change', () => add(input.files));
    if (zone) {
      ['dragenter', 'dragover'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add('is-over'); }));
      ['dragleave', 'drop'].forEach(t => zone.addEventListener(t, () => zone.classList.remove('is-over')));
      zone.addEventListener('drop', e => { e.preventDefault(); add(e.dataTransfer.files); });
    }
  });

  /* ---------- lightbox ---------- */
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.hidden = true;
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Photo viewer');
  lb.innerHTML = `
    <button class="lb-close" type="button" aria-label="Close">&times;</button>
    <button class="lb-prev" type="button" aria-label="Previous photo">&#8249;</button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button class="lb-next" type="button" aria-label="Next photo">&#8250;</button>`;
  document.body.appendChild(lb);
  let current = 0;
  let lastFocus = null;

  function paint() {
    const list = visible();
    const p = list[current];
    $('img', lb).src = p.src.replace(/\/(\d+)\/(\d+)$/, (m, w, h) => `/${w * 2}/${h * 2}`);
    $('img', lb).alt = `Photo shared by ${p.by}`;
    $('figcaption', lb).textContent = `${p.local ? 'Added by you' : 'Shared by ' + p.by}  ·  ${current + 1} of ${list.length}`;
  }
  function openLightbox(i) {
    lastFocus = document.activeElement;
    current = i;
    paint();
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    $('.lb-close', lb).focus();
  }
  function closeLightbox() {
    lb.hidden = true;
    document.body.style.overflow = '';
    lastFocus && lastFocus.focus();
  }
  function step(d) {
    const n = visible().length;
    current = (current + d + n) % n;
    paint();
  }
  $('.lb-close', lb).addEventListener('click', closeLightbox);
  $('.lb-prev', lb).addEventListener('click', () => step(-1));
  $('.lb-next', lb).addEventListener('click', () => step(1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });
  document.addEventListener('keydown', e => {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  renderGrid();
  show();
})();
