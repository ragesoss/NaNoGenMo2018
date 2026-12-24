/* App: turns pages.
 *
 * The address of a page is its formula: five Wikidata items and a seed, as in
 * #Q5304734-Q1163717-Q506126-Q133087-Q1660072-k3f9. The same address always opens at the
 * same entry, and no entry is stored anywhere: it is fetched and written again each time.
 * The only other address is #what-ails-you, where the reader can ask for something in
 * particular.
 */
(function (book) {
  'use strict';

  const { wiki, prose, engraver, binder, words } = book;
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TITLE = document.title;

  // Small elements, safely: text only ever goes in as text.
  function el(tag, props = {}, ...children) {
    const [name, ...classes] = tag.split('.');
    const node = document.createElement(name);
    if (classes.length) node.className = classes.join(' ');
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
    node.append(...children.flat(9).filter((c) => c != null && c !== false));
    return node;
  }
  const link = (text, href, title) => el('a', { href, title }, text);

  const store = {
    get(key, otherwise) { try { return JSON.parse(localStorage.getItem(`orchid-cures:${key}`)) ?? otherwise; } catch { return otherwise; } },
    // Says whether it worked. It may not, in private browsing or when there is no more room.
    set(key, value) { try { localStorage.setItem(`orchid-cures:${key}`, JSON.stringify(value)); return true; } catch { return false; } },
  };

  // The same small generator for anything that should look the same twice.
  function chance(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return () => {
      h = (h + 0x6d2b79f5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- Addresses ---------------------------------------------------------------------

  const KINDS = ['orchid', 'virtue', 'trade', 'malady', 'other'];
  const address = (ids, seed) => `#${KINDS.map((k) => ids[k]).join('-')}-${seed}`;
  function formula(hash) {
    const parts = /^#(Q\d+)-(Q\d+)-(Q\d+)-(Q\d+)-(Q\d+)-([a-z0-9]{1,8})$/.exec(hash);
    return parts && { ids: Object.fromEntries(KINDS.map((k, i) => [k, parts[i + 1]])), seed: parts[6] };
  }

  // ---- Getting an entry ready --------------------------------------------------------

  // A dossier with its picture read, or an invented picture if there is none to be had.
  async function prepare(ids, tell) {
    const dossier = await wiki.load(ids, tell);
    if (dossier.photo?.open) {
      try { dossier.reading = engraver.read(dossier.photo.img, Boolean(dossier.photo.old)); } catch { dossier.photo.open = false; }
    }
    const { photo, reading } = dossier;
    // A page from an old book has been engraved once already, and is hung as it is. So is a
    // picture that the browser may look at but not measure.
    if (photo && (!reading || reading.drawn)) photo.hung = (reading && photo.old) || 'found';
    // The colour of old paper says nothing about a flower that was only drawn on it.
    if (reading && (reading.tinted || !reading.drawn)) {
      const name = (c) => words.werner(c, engraver.oklab);
      dossier.colours = { bloom: name(reading.bloom), ground: name(reading.ground), all: reading.colours.map(name) };
    }
    return dossier;
  }

  // Forty drafts, and keep the one that least resembles what the reader has just read. If they
  // came about two complaints, go on until there is one with something to say about both.
  const lately = new Map();
  let written = 0;
  function freshSeed(dossier, two) {
    let best = null;
    for (let i = 0; i < 40 || (best.stale >= 100 && i < 400); i++) {
      const seed = Math.random().toString(36).slice(2, 6).padEnd(4, 'x');
      const { used, both } = prose.compose(dossier, seed);
      const stale = used.reduce((sum, line) => sum + (lately.has(line) ? 1 / (1 + written - lately.get(line)) : 0), two && !both ? 100 : 0);
      if (!best || stale < best.stale) best = { seed, stale };
    }
    return best.seed;
  }

  // The next page is fetched while this one is being read. Anybody who has to wait for it is
  // told what has been found so far. The first of a visit is a well-known orchid.
  let waiting = null;
  function fetchAhead() {
    if (waiting) return;
    const heard = [], next = {};
    const tell = (...news) => { heard.push(news); next.tell?.(...news); };
    next.listen = (to) => { heard.forEach((news) => to(...news)); next.tell = to; };
    next.job = wiki.draw(written ? {} : { quick: true }, tell).then((ids) => prepare(ids, tell));
    next.job.catch(() => { if (waiting === next) waiting = null; });
    waiting = next;
  }

  // ---- Turning pages -----------------------------------------------------------------

  let turning = 0;     // counts page turns, so that a slow page cannot replace a later one
  let open = null;     // what the reader is looking at, if it is an entry
  const shelf = new Map(); // recent dossiers, so that Back is immediate

  // Open at any entry, or at any with the ingredients in `held`. The page that is ready will
  // do for whatever ails the reader, as soon as that has been put into it.
  async function atRandom(held) {
    if ($('open').getAttribute('aria-disabled') === 'true') return;
    const turn = ++turning;
    busy(true);
    try {
      let dossier = null;
      if (waiting && (!held || held.malady)) {
        const { job, listen } = waiting, found = job.then((next) => (held ? wiki.prescribe(next, held) : next)).catch(() => null);
        waiting = null;
        dossier = await Promise.race([found, new Promise((r) => { setTimeout(r, held ? 600 : 250, 'slow'); })]);
        if (dossier === 'slow' && turn === turning) { listen(gather(turn, held)); dossier = await found; }
      }
      if (turn !== turning) return;
      if (!dossier) {
        const tell = gather(turn, held);
        dossier = await prepare(await wiki.draw({ quick: !held || !written, ...held }, tell), tell);
      }
      if (turn !== turning) return;
      const seed = freshSeed(dossier, held?.other);
      history.pushState(null, '', address(dossier.ids, seed));
      show(dossier, seed);
    } catch (error) {
      if (turn === turning) trouble(error, () => atRandom(held));
    }
  }

  async function atAddress(where) {
    const turn = ++turning, key = address(where.ids, where.seed);
    busy(true);
    try {
      if (open?.key === key) { busy(false); return; }
      const dossier = shelf.get(KINDS.map((k) => where.ids[k]).join()) || await prepare(where.ids, gather(turn));
      if (turn === turning) show(dossier, where.seed);
    } catch (error) {
      if (turn === turning) trouble(error, () => atAddress(where));
    }
  }

  function visit() {
    const where = formula(location.hash);
    if (where) atAddress(where);
    else if (location.hash === QUESTION) consult();
    else if (location.hash.length > 1) trouble(Object.assign(new Error('That is not the address of a page.'), { lost: true }));
    else frontPage();
  }

  function busy(on) {
    $('open').setAttribute('aria-disabled', on);
    $('leaf').setAttribute('aria-busy', on);
  }

  // Replace the page, without losing the place of anybody who is using a keyboard.
  function turnTo(node, title) {
    const leaf = $('leaf'), held = leaf.contains(document.activeElement);
    leaf.replaceChildren(node);
    root.classList.toggle('front', node === front);
    root.classList.toggle('asking', node === surgery);
    if (held) leaf.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'instant' });
    document.title = title ? `${title} · Satyrion` : TITLE;
    $('folio').textContent = '';
  }

  // ---- The title page ------------------------------------------------------------------

  // The book stays shut until somebody opens it, and only gets the first entry ready.
  const front = $('leaf').firstElementChild;
  function frontPage() {
    turning++;
    busy(false);
    fetchAhead();
    if (front.isConnected) return;
    turnTo(front);
    $('news').textContent = TITLE;
    unillustrated();
  }

  // Take down the plate of the last entry, if there was one.
  function unillustrated() {
    open = null;
    if ($('label').hidden) return;
    $('label').hidden = true;
    $('frame').classList.remove('pair', 'bare');
    frontispiece();
  }

  // ---- What ails you? --------------------------------------------------------------------

  // A line to write on and the index of complaints, which closes in on the right one as it is
  // typed. Whatever is not in the index is looked up.
  const QUESTION = '#what-ails-you', INDEX = book.almanac.index;
  // Some of the answers call for something better than a joke.
  const PLAINLY = {
    crisis: () => ['This book can wait. Please talk to somebody today. ', link('findahelpline.com', 'https://findahelpline.com/'), ' lists free helplines, country by country. If you are in danger now, ring your local emergency number.'],
    urgent: () => ['That cannot wait for a book. Ring your local emergency number, or get to a doctor now.'],
    grave: () => ['This book is no use for that, and should not be let near it. Please ask a doctor, or talk to somebody you trust.'],
    person: () => ['That is not a complaint. There is nothing to cure.'],
    people: () => ['This book can only treat the patient. Other people have to come and ask for themselves.'],
  };
  const complaint = el('input', { type: 'text', id: 'complaint', maxlength: 80, autocomplete: 'off', autocapitalize: 'none', enterkeyhint: 'search', 'aria-describedby': 'reply', oninput: leafThrough });
  const reply = el('p.reply', { id: 'reply', role: 'status' }), index = el('section.index', { 'aria-label': 'Index of complaints' });
  const surgery = el('div.title-page.surgery', {},
    el('h1', {}, el('label', { for: 'complaint' }, 'What ails you?')),
    el('form', { onsubmit: lookUp }, complaint, el('button.also', { type: 'submit' }, 'Look it up')),
    reply, index);

  function consult(afresh) {
    turning++;
    busy(false);
    fetchAhead();
    if (afresh) complaint.value = '';
    leafThrough();
    turnTo(surgery, 'What ails you?');
    unillustrated();
    // The field, where there is a keyboard on the desk, and not one that would cover up the
    // index. A screen reader says the question on arriving at the field.
    const desk = matchMedia('(hover: hover)').matches;
    if (!desk) $('news').textContent = 'What ails you?';
    (desk ? complaint : $('leaf')).focus({ preventScroll: true });
  }

  function answer(...said) {
    reply.classList.remove('plainly');
    // Not again if it has just been said, for the sake of anybody listening to the page.
    if (reply.textContent !== said.map((x) => x.textContent ?? x).join('')) reply.replaceChildren(...said);
  }
  function answerPlainly(kind) {
    answer(...PLAINLY[kind]());
    reply.classList.add('plainly');
    list([]);
  }

  function leafThrough() {
    const text = complaint.value.trim(), serious = words.unfit(text);
    // Nobody should have to press a button to be told where there is help.
    if (serious === 'crisis' || serious === 'urgent') { answerPlainly(serious); return; }
    const rows = words.spoken(text).length ? words.narrow(text, INDEX) : INDEX;
    answer(rows.length ? 'In your own words, or from the index.' : 'Not in the index, but Wikidata may know it.');
    list(rows);
  }
  function list(rows) {
    const letters = new Map();
    for (const row of rows) {
      const letter = row.label[0].toUpperCase();
      letters.set(letter, [...(letters.get(letter) || []), row]);
    }
    index.replaceChildren(...[...letters].map(([letter, under]) => el('p', {}, el('span.run-in', {}, letter),
      el('span', {}, under.map((row, i) => [' ', el('span.whole', {}, el('button', { type: 'button', onclick: () => atRandom({ malady: row }) }, row.label), under[i + 1] ? ',' : '.')])))));
  }

  async function lookUp(event) {
    event.preventDefault();
    const text = complaint.value.trim(), turn = turning;
    if (!words.spoken(text).length) { complaint.focus(); return; }
    answer('Looking it up…');
    const found = await wiki.diagnose(text).catch(() => ({ closed: true }));
    if (turn !== turning || complaint.value.trim() !== text) return;
    if (found?.malady) { atRandom(found); return; }
    // On a phone, put the keyboard away so that the answer can be read.
    if (!matchMedia('(hover: hover)').matches) complaint.blur();
    if (found?.unfit) { answerPlainly(found.unfit); return; }
    answer(found ? 'The index is all there is to go by just now. Choose something from it, or try again in a minute.'
      : `Nothing is known about ‘${words.gist(text)}’. Try a plainer word, or settle for one of these.`);
    list(INDEX);
  }

  // ---- The waiting room ------------------------------------------------------------------

  // The receipt from the title page, made up as the ingredients come to hand. Returns a
  // function to call as each is found.
  function gather(turn, held = {}) {
    const receipt = front.querySelector('.receipt').cloneNode(true), lines = receipt.querySelectorAll('li'), found = {};
    open = null;
    turnTo(el('div.title-page.gather', {}, el('h1', {}, 'Looking along the shelves'), receipt));
    const tell = (kind, text) => {
      const line = lines[Math.min(KINDS.indexOf(kind), 3)];   // both complaints share the last
      if (turn !== turning || !line || !text) return;
      found[kind] = held[kind]?.label || text;
      line.lastElementChild.replaceWith(el('span', { lang: 'en-GB' }, kind === 'orchid' ? el('em', { lang: 'la' }, text)
        : line === lines[3] ? [...new Set([found.malady, found.other])].filter(Boolean).join(' and ') : found[kind]));
      line.className = 'found';
    };
    KINDS.forEach((kind) => tell(kind, held[kind]?.label));
    return tell;
  }

  function trouble(error, again) {
    turning++;
    open = null;
    busy(false);
    turnTo(el('div.title-page.notice', {},
      el('h1', {}, error.lost ? 'Leaf wanting' : 'The shelves are bare'),
      el('p', {}, error.lost ? error.message
        : navigator.onLine === false ? 'You seem to be offline, and every entry has to be fetched before it can be written.'
        : 'Neither Wikidata nor Wikimedia Commons is answering. They usually come back within a minute.'),
      again && !error.lost ? el('p', {}, el('button', { type: 'button', onclick: again }, 'Try again')) : null));
  }

  // ---- The page ----------------------------------------------------------------------

  // Set a piece of prose. The first mention of each real thing links to its source, and
  // later mentions are only marked, so that the page does not look like a list of links.
  function setter() {
    const cited = new Set();
    return function set(piece, linked = true) {
      return [piece].flat(9).map((s) => {
        if (typeof s === 'string') return s;
        const inner = s.em ? el('em', {}, s.text) : s.text;
        if (s.real) {
          const key = `${s.real} ${s.text.toLowerCase()}`;
          if (!linked || cited.has(key)) return el('span.real', {}, inner);
          cited.add(key);
          return el('a.real', { href: s.real, title: s.note }, inner);
        }
        return s.note ? el('abbr', { title: s.note }, inner) : inner;
      });
    };
  }

  function article(entry, dossier) {
    const set = setter();
    const [kind, ...name] = entry.title;
    const { orchid, virtue, trade, malady } = dossier;
    const again = (held, ...text) => el('button', { type: 'button', onclick: () => atRandom(held) }, text);
    const { genus } = orchid;

    return el('article.leaf', {},
      el('h1', {}, el('span.kind', {}, `${kind.trim()} `), set(name, false)),
      el('p.latin', {}, el('em', { lang: 'la' }, entry.latin)),
      el('p.lede', {}, set(entry.lede)),
      entry.sections.map(({ head, text, receipt, witness }) => (
        receipt ? el('section.receipt', { 'aria-label': 'Receipt' },
          el('span.take', { title: 'Recipe: take', 'aria-hidden': 'true' }, '℞'),
          el('ul', {}, receipt.lines.map(({ what, much }) => el('li', {}, el('span', {}, set(what)), el('i'), el('span', {}, much ? set(much) : '')))),
          el('p', {}, `${receipt.mix} `, el('em', {}, 'Dose:'), ` ${receipt.dose}`))
        : witness ? el('blockquote.witness', {}, el('p', {}, '‘', set(witness.words), '’'), el('footer', {}, set(witness.by)))
        : el('p', {}, el('span.run-in', {}, `${head}.`), ' ', set(text)))),
      el('div.after', {},
        el('p.see', {}, el('span.run-in', {}, 'See also.'), ' ',
          genus ? [again({ genus }, 'Other remedies from ', el('em', {}, genus.name)), ' · '] : null,
          again({ virtue }, `Other uses of ${words.unique(virtue.label) ? 'the ' : ''}${words.titleCase(virtue.label)}`), ' · ',
          again({ malady }, `Other cures for ${malady.label}`), ' · ',
          again({ trade }, `Other habits of ${words.plural(trade.label)}`)),
        el('p.colophon', {}, `This entry was written when you opened it, and ${share(entry)} of it is true. The orchid, the idea, the trade and the complaints come from `,
          link('Wikidata', orchid.data), ', and the picture from ', link('Wikimedia Commons', dossier.photo?.page || 'https://commons.wikimedia.org/'),
          '. Everything else was made up. None of it is medicine.')));
  }
  const share = (entry) => `${Math.max(1, Math.round((100 * entry.genuine) / entry.words))}%`;

  function show(dossier, seed) {
    const key = address(dossier.ids, seed), entry = prose.compose(dossier, seed), title = prose.plain(entry.title);
    const page = { key, dossier, entry }, facts = KINDS.map((k) => dossier.ids[k]).join();
    open = page;
    written++;
    entry.used.forEach((line) => lately.set(line, written));
    shelf.delete(facts);
    shelf.set(facts, dossier);
    if (shelf.size > 12) shelf.delete(shelf.keys().next().value);

    turnTo(article(entry, dossier), title);
    $('folio').textContent = `page ${Number(dossier.orchid.id.slice(1)).toLocaleString('en-GB')}`;
    $('news').textContent = title;
    busy(false);
    bind(binder.page(key, seed, dossier, entry));
    plate(dossier, isSober()).then((print) => { if (print) tipIn(key, print); });
    sober(isSober());
    setTimeout(() => { if (open === page) fetchAhead(); }, 900);
  }

  // ---- The plate ---------------------------------------------------------------------

  // Paper and ink take their hue from the photograph, and their strength within limits that
  // keep the page readable whatever the photographer was pointing at.
  function dye(reading) {
    const hue = (c) => ((Math.atan2(c[2], c[1]) * 180) / Math.PI + 360) % 360, chroma = (c) => Math.hypot(c[1], c[2]);
    const between = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
    const { ground, bloom } = reading;
    // A colourless surround borrows a little warmth or coolness from the flower.
    const paper = chroma(ground) > 0.012 ? ground : bloom;
    root.style.setProperty('--ground-h', hue(paper).toFixed(1));
    root.style.setProperty('--ground-c', between(chroma(paper) * 0.34, 0.012, 0.034).toFixed(4));
    root.style.setProperty('--bloom-h', hue(bloom).toFixed(1));
    root.style.setProperty('--bloom-c', between(chroma(bloom) * 1.15, 0.05, 0.17).toFixed(4));
  }

  // Hang the plate for a dossier. Resolves to a finished engraving, if there is to be one.
  let plates = 0;
  async function plate(dossier, uncovered) {
    const { photo, orchid } = dossier, real = Boolean(photo && !photo.hung);
    const random = chance(`${orchid.id} plate`);
    const img = real ? photo.img : photo ? null : engraver.imagine(random);
    const reading = dossier.reading || (img && engraver.read(img));
    if (reading) dye(reading);
    label(dossier, reading);
    $('frame').classList.toggle('pair', real);
    bare(real ? uncovered : Boolean(photo));
    if (img) return press(img, reading, random, real ? photo.img : null);
    plates++;
    const hung = mount(photo.img);
    if (reading) {
      // All of it, on a sheet of its own paper.
      hung.classList.add('drawn');
      hung.style.background = swatch(reading.ground);
    }
    $('frame').replaceChildren(hung);
    return null;
  }

  // The shape of frame that the latest engraving was cut for, and how wide it was.
  let shape, across;

  // Engrave on a new canvas laid over the old one, with the photograph ready on top of it.
  function press(img, reading, random, photo) {
    const mine = ++plates, canvas = el('canvas', { 'aria-hidden': 'true' }), quiet = still();
    across = $('frame').clientWidth;
    shape = across / $('frame').clientHeight;
    const old = [...$('frame').children];
    $('frame').append(canvas);
    const { crop, done } = engraver.engrave(canvas, img, reading, { random, still: quiet, current: () => mine === plates });
    if (photo) $('frame').append(mount(photo, crop));
    const clearAway = () => old.forEach((n) => n.remove());
    if (quiet) done.then(clearAway); else setTimeout(clearAway, 900);
    return done;
  }

  // A picture, cropped to match its engraving.
  function mount(img, crop) {
    const w = img.naturalWidth, h = img.naturalHeight;
    img.alt = '';
    img.style.cssText = crop
      ? `width:${(100 * w) / crop.w}%;height:${(100 * h) / crop.h}%;left:${(-100 * crop.x) / crop.w}%;top:${(-100 * crop.y) / crop.h}%`
      : 'width:100%;height:100%';
    return el('div.photo', {}, img);
  }

  const swatch = ([L, a, b]) => `oklab(${L} ${a} ${b})`;
  function label(dossier, reading) {
    const { orchid, photo, colours } = dossier;
    const caption = $('label');
    const credit = photo && el('p.credit', {}, `${prose.thanks(photo)} `,
      photo.by.url ? link(photo.by.text || 'an unrecorded hand', photo.by.url) : photo.by.text || 'an unrecorded hand',
      photo.licence ? [', ', el(photo.licence.text.length < 20 ? 'span.whole' : 'span', {}, photo.licence.url ? link(photo.licence.text, photo.licence.url) : photo.licence.text)] : null, ', ', link('Wikimedia Commons', photo.page));
    caption.replaceChildren(...[
      reading && el('ul.swatches', { 'aria-hidden': 'true' }, reading.colours.map((c) => el('li', { style: `background:${swatch(c)}` }))),
      el('p.binomial', {}, el('em', {}, orchid.name)),
      colours ? el('p.tint', {}, colours.bloom.name, photo.hung ? ' on old paper' : colours.ground === colours.bloom ? null : ` on ${colours.ground.name}`) : null,
      photo && !photo.hung ? el('button', { type: 'button', id: 'compare', 'aria-pressed': 'false', onclick: compare }, 'See the original') : null,
      credit || el('p.credit', {}, 'Nobody has lent a picture, so this plate is a guess.'),
    ].filter(Boolean));
    caption.hidden = false;
  }

  // Show the original instead of the engraving.
  const compare = () => bare(!$('frame').classList.contains('bare'));
  function bare(on) {
    $('frame').classList.toggle('bare', on);
    const button = $('compare');
    if (button) { button.textContent = on ? 'See the engraving' : 'See the original'; button.setAttribute('aria-pressed', on); }
  }

  // An orchid that has never existed, for the title page.
  let flower;
  function frontispiece(same) {
    if (!same) flower = String(Math.random());
    const random = chance(flower);
    const img = engraver.imagine(random), reading = engraver.read(img);
    dye(reading);
    press(img, reading, random);
  }

  // Reframe an engraving if the plate is no longer the shape it was cut for: after turning a
  // tablet, say.
  let settle;
  new ResizeObserver(([{ contentRect: r }]) => {
    clearTimeout(settle);
    if (Math.abs(r.width / r.height / shape - 1) > 0.08) settle = setTimeout(() => {
      if (open && $('frame').querySelector('canvas')) plate(open.dossier, $('frame').classList.contains('bare'));
      // The question has less of a frame on a phone, and shows a strip of the same flower.
      else if (front.isConnected || (surgery.isConnected && r.width !== across)) frontispiece(true);
    }, 350);
  }).observe($('frame'));

  // ---- Only what is true ----------------------------------------------------------------

  // Fades out everything invented, and shows the photograph instead of the engraving.
  const isSober = () => root.classList.contains('sober');
  function sober(on) {
    root.classList.toggle('sober', on);
    $('truth').setAttribute('aria-pressed', on);
    $('truth').textContent = on && open ? `Showing the true ${share(open.entry)}` : 'Only what is true';
    if ($('frame').classList.contains('pair')) bare(on);
  }

  // ---- Your edition ------------------------------------------------------------------------

  // Whatever the reader opens is bound into a copy of their own. The rule of the month this
  // was written for is that a novel is 50,000 words.
  const NOVEL = 50000;
  let edition = store.get('edition', []), kept = true;

  // Another tab may be adding pages to the same edition.
  const reread = () => { if (kept) edition = store.get('edition', edition); };
  function keep() {
    kept = store.set('edition', edition);
    $('edition-button').textContent = edition.length ? `Your edition (${edition.length})` : 'Your edition';
    $('edition-button').classList.toggle('empty', !edition.length);
  }

  function bind(page) {
    reread();
    if (!edition.some((p) => p.key === page.key)) edition.push({ ...page, bound: Date.now() });
    keep();
  }
  // Plates are printed separately from the text, and stuck in afterwards.
  function tipIn(key, print) {
    reread();
    const page = edition.find((p) => p.key === key);
    if (page && !page.plate) { page.plate = print; keep(); }
  }

  function showEdition() {
    reread();
    const dialog = $('edition');
    const total = edition.reduce((sum, p) => sum + p.words, 0), n = (x) => x.toLocaleString('en-GB');
    let sure = false;
    const pulp = (event) => {
      if (!sure) { sure = true; event.target.textContent = 'Really pulp it?'; return; }
      edition = [];
      keep();
      showEdition();
    };
    dialog.replaceChildren(el('div.inside', {},
      el('h2', { id: 'edition-title' }, 'Your edition'),
      edition.length ? [
        el('p', {}, total < NOVEL
          ? `Every entry you open is bound into your own copy, which is kept in this browser. So far it has ${n(total)} words. At ${n(NOVEL)} it counts as a novel.`
          : `Your copy has ${n(total)} words, which makes it a novel. Nobody else has this one.`),
        kept ? null : el('p', {}, 'This browser has no room to keep it, so download it before you close the page.'),
        el('progress', { max: NOVEL, value: Math.min(total, NOVEL), 'aria-label': 'Progress towards a novel' }),
        el('ol', {}, [...edition].reverse().map((p) => el('li', {}, el('a', { href: p.key, onclick: () => dialog.close() }, el('span', {}, p.title), el('i'), el('em', {}, p.orchid))))),
      ] : el('p', {}, 'Nothing is bound into it yet.'),
      el('div.acts', {},
        edition.length ? [
          el('button', { type: 'button', onclick: download('epub') }, 'Download the book'),
          el('button', { type: 'button', onclick: download('md') }, 'Just the text'),
          el('button', { type: 'button', onclick: pulp }, 'Pulp it'),
        ] : null,
        el('button.close', { type: 'button', onclick: () => dialog.close() }, 'Close'))));
    if (!dialog.open) dialog.showModal();
  }

  const download = (kind) => async ({ target }) => {
    const words = target.textContent;
    target.textContent = 'Binding…';
    target.disabled = true;
    try {
      const { backgroundColor: paper, color: ink } = getComputedStyle(document.body), { backgroundColor: bloom } = getComputedStyle($('open'));
      const file = kind === 'epub' ? await binder.epub(edition, { paper, ink, bloom }) : binder.text(edition);
      const url = URL.createObjectURL(file);
      el('a', { href: url, download: `satyrion.${kind}` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      target.textContent = words;
    } catch {
      target.textContent = 'The binding came apart. Try again?';
    }
    target.disabled = false;
  };

  // ---- Begin -------------------------------------------------------------------------------

  $('open').addEventListener('click', () => atRandom());
  $('ails').addEventListener('click', () => {
    history.pushState(null, '', QUESTION);
    consult(true);
  });
  $('frame').addEventListener('click', () => { if ($('frame').classList.contains('pair')) compare(); });
  $('truth').addEventListener('click', () => sober(!isSober()));
  // The running head leads to the title page, even from a notice, which has no address to leave.
  document.querySelector('.book').addEventListener('click', (event) => {
    if (location.hash || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    frontPage();
  });
  $('edition-button').addEventListener('click', showEdition);
  $('edition').addEventListener('click', (event) => { if (event.target === $('edition')) $('edition').close(); });
  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || $('edition').open || event.target.closest('input, textarea, select')) return;
    if (event.key === 'ArrowRight' || event.key === 'n') $('open').click();
    else if (event.key === 't' && $('truth').offsetParent) $('truth').click();
  });
  addEventListener('popstate', visit);
  if (edition.length) keep();

  frontispiece();
  visit();
})(globalThis.OrchidCures ||= {});
