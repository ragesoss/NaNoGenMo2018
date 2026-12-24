/* Wiki: everything that comes over the wire.
 *
 * Wikidata supplies the orchid, the idea, the trade and the complaints. Wikimedia Commons
 * supplies the picture, and Wikipedia can often say where the plant grows. All three answer
 * browsers directly, so there is no server, key or build step behind this page.
 *
 * An entry is five Wikidata items and a seed. `draw` chooses five at random, and `load`
 * turns any five into a dossier that prose.js can write from. `diagnose` finds the items for
 * whatever a reader says is wrong with them. Nothing is shown here.
 */
(function (book) {
  'use strict';

  const { tasteful } = book.words;
  const { almanac } = book;

  const WIKIDATA = 'https://www.wikidata.org/w/api.php';
  const COMMONS = 'https://commons.wikimedia.org/w/api.php';
  const WIKIPEDIA = 'https://en.wikipedia.org/w/api.php';

  const pause = (ms) => new Promise((done) => { setTimeout(done, ms); });
  const any = (items) => items[Math.floor(Math.random() * items.length)];
  const shuffle = (items) => {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  // ---- Asking ------------------------------------------------------------------------

  // One question to a MediaWiki API. Waits and asks again if the server is busy, for as
  // long as it says to, but gives up sooner than a reader would.
  async function ask(site, params, tries = 3) {
    const url = `${site}?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`;
    let trouble;
    for (let turn = 0; turn < tries; turn++) {
      let wait = 600 * 3 ** turn;
      try {
        const reply = await fetch(url, { signal: AbortSignal.timeout(12000) });
        if (reply.ok) {
          const data = await reply.json();
          if (!data.error) return data;
          trouble = new Error(data.error.info || data.error.code);
          if (data.error.code !== 'ratelimited') break;
        } else {
          trouble = new Error(`${new URL(site).host} answered ${reply.status}`);
          if (reply.status !== 429 && reply.status < 500) break;
          wait = Math.max(wait, 1000 * Number(reply.headers.get('retry-after')) || 0);
        }
      } catch (error) {
        trouble = error;
      }
      if (turn === tries - 1 || wait > 15000) break;
      await pause(wait);
    }
    throw trouble;
  }

  // Commons can read every Wikidata item too, so if Wikidata does not answer, go there and
  // stay there.
  let library = WIKIDATA;
  async function items(ids, props = 'labels|descriptions') {
    const params = { action: 'wbgetentities', ids: [...new Set(ids)].join('|'), props, languages: 'en|mul', sitefilter: 'enwiki' };
    const { entities } = await ask(library, params, library === WIKIDATA ? 2 : 3).catch((error) => {
      if (library === COMMONS) throw error;
      library = COMMONS;
      return ask(COMMONS, params);
    });
    const found = new Map();
    for (const [key, item] of Object.entries(entities || {})) {
      if (item.missing !== undefined) continue;
      found.set(key, item);
      if (item.redirects) found.set(item.redirects.from, item);
    }
    return found;
  }

  // ---- Reading an item ---------------------------------------------------------------

  // Labels are typed by thousands of hands. Set them like the rest of the book.
  const typeset = (text) => text.replace(/(^|[\s([])'/g, '$1‘').replace(/'/g, '’').replace(/(^|[\s([])"/g, '$1“').replace(/"/g, '”').replace(/\b(\d{4}) ?[-–—] ?(\d{4})\b/g, '$1–$2').replace(/ - /g, ' – ');
  const term = (terms) => typeset((terms?.en || terms?.mul)?.value || '');
  const article = (title) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;

  function claims(item, property) {
    const all = (item.claims?.[property] || []).filter((c) => c.rank !== 'deprecated' && c.mainsnak.datavalue);
    const best = all.filter((c) => c.rank === 'preferred');
    return best.length ? best : all;
  }
  const values = (item, property) => claims(item, property).map((c) => c.mainsnak.datavalue.value);

  function thing(item) {
    const data = `https://www.wikidata.org/wiki/${item.id}`;
    const title = item.sitelinks?.enwiki?.title;
    const label = almanac.known.get(item.id) || term(item.labels);
    return { id: item.id, label, desc: book.prose.quotable(term(item.descriptions)), data, url: title ? article(title) : data };
  }

  // An ingredient, as it should look in the middle of a sentence. Ideas keep their capitals,
  // but Wikidata also gives one to the odd Warden, and to Koumpounophobia. And an idea has to
  // be a noun, about which Wikipedia is strict: there, “vulgar” is Vulgarism.
  function ingredient(kind, item) {
    const it = thing(item), title = item.sitelinks?.enwiki?.title;
    if (almanac.known.has(item.id)) return it;
    if (kind !== 'virtue') it.label = it.label.replace(/^\p{Lu}(?=\p{Ll}+$|ear of )/u, (c) => c.toLowerCase());
    else if (/^\p{L}+$/u.test(title) && title.length > it.label.length && title.toLowerCase().startsWith(it.label.toLowerCase())) it.label = title;
    return it;
  }

  // Some ranges list a country and its provinces side by side. The country will do.
  function countries(places) {
    const bare = (p) => p.label.replace(/^People’s Republic of /, '');
    return places.map((p) => ({ ...p, label: bare(p) })).filter((p, _, all) => !all.some((q) => q.id !== p.id && p.desc?.includes(q.label)));
  }

  // Many of the rarer orchids have never been photographed, only drawn. The name of a file
  // usually gives away the book that it came out of.
  const BOOK = /\b(?:pl(?:ate)?|tab|tafel|taf|fig)\b\.? ?\d|\bfl(?:ora)?\.? ?br|nordens flora|botanical|of botany|icones|xenia|illustrat|engraving|lithograph|drawing|artwork|herbari|\b(?:holo|iso|lecto|syn)types?\b/i;

  function orchid(item) {
    const naming = claims(item, 'P225')[0], pictures = values(item, 'P18');
    if (!naming) return null;
    const qualifier = (p) => (naming.qualifiers?.[p] || []).map((s) => s.datavalue?.value).filter(Boolean);
    const endemic = values(item, 'P183').map((v) => v.id);
    return {
      ...thing(item),
      name: naming.mainsnak.datavalue.value,
      genus: almanac.genera.find((g) => g.name === naming.mainsnak.datavalue.value.split(' ')[0]),
      wikipedia: item.sitelinks?.enwiki?.title,
      photo: pictures.find((file) => !BOOK.test(file)) || pictures[0],
      year: Number(qualifier('P574')[0]?.time.slice(1, 5)) || null,
      common: typeset((values(item, 'P1843').find((v) => v.language === 'en')?.text || '').replace(/\s*\([^)]*\)$/, '')),
      endemic: endemic.length > 0,
      ids: {
        author: qualifier('P405')[0]?.id,
        range: endemic.length ? endemic : values(item, 'P9714').map((v) => v.id),
        status: values(item, 'P141')[0]?.id,
      },
    };
  }

  // Wikidata knows where some orchids are endemic, but is patchy about the rest. Wikipedia
  // usually says in its first few sentences, and in much the same words each time.
  const HABITAT = [
    [/\b(?:endemic|restricted|confined) (?:only )?to ((?:[^.;:()\n]|\.(?=\S)){3,220})/i, 'endemic to '],
    [/\b(?:only known|known only) from ((?:[^.;:()\n]|\.(?=\S)){3,220})/i, 'known only from '],
    [/\bnative (?:only )?to ((?:[^.;:()\n]|\.(?=\S)){3,220})/i, 'native to '],
    [/\b(?:found|occurs?|occurring|grows?|growing|widespread|common|distributed|distribution|ranging) (?:and common |and widespread |only |mainly |mostly |naturally |wild )?(in|from|across|throughout|over) ((?:[^.;:()\n]|\.(?=\S)){3,220})/i, 'found '],
  ];
  // Wikipedia now and then forgets the last “and”. Four names in a row are a list, though
  // three may be a town, its island and its country.
  function listed(where) {
    const names = where.split(', ');
    if (/ (?:and|or) /.test(where) || (names.length < 4 && !/\b(?:Europe|Asia|Africa|America), /.test(where))) return where;
    return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  }
  function habitat(text) {
    for (const [pattern, lead] of HABITAT) {
      const found = text.replace(/ ?\([^()]*\)/g, '').replace(/\s+/g, ' ').match(pattern);
      if (!found) continue;
      let where = found.slice(1).join(' ')
        .replace(/,? (?:where|which|that|and (?:is|was|has|it|its|can|grows|occurs|flowers|for|the (?:only|range))|with|but|at (?:an? )?(?:elevations?|altitudes?|heights?)|above|below|growing|found|occurring|such as|the (?:only|range)|usually|often|it|its|having|on trees|as an?)\b.*$/i, '')
        .replace(/[\s,–-]+$/, '');
      if (where.length > 110) where = where.replace(/,? (?:including|extending) .*$/, '');
      // A place has a capital letter, and is neither a year nor a flowering season.
      if (where.length < 4 || where.length > 110 || !/\p{Lu}/u.test(where) || /^(?:in |from )?(?:the )?\d|(?:January|February|March|April|May|June|July|August|September|October|November|December)\b/.test(where)) continue;
      return lead + listed(where);
    }
    return null;
  }

  async function home(title) {
    const { query } = await ask(WIKIPEDIA, { action: 'query', prop: 'extracts', exintro: '1', explaintext: '1', redirects: '1', titles: title }, 1);
    const text = habitat(query.pages[0].extract || '');
    return text && { text, url: article(title) };
  }

  // ---- The picture -------------------------------------------------------------------

  // Credits arrive as scraps of HTML. Parse them somewhere inert and keep the words.
  function credit(html) {
    const scrap = new DOMParser().parseFromString(html || '', 'text/html');
    scrap.querySelectorAll('style, script').forEach((n) => n.remove());
    scrap.querySelectorAll('br').forEach((n) => n.replaceWith('\u2028'));
    // One line for each person, and the last is often whoever wrote about the picture.
    const lines = scrap.body.textContent.split('\u2028').map((line) => line.replace(/\s+/g, ' ').trim().replace(/[,;]$/, ''));
    const text = typeset(lines.filter((line, i) => line && !(i && /^(?:description|text) by /i.test(line))).join(', '))
      .replace(/^No machine-readable author provided\. (.+?) assumed \(.*$/, '$1').replace(/^(?:The )?original uploader was (.+?) at \S+(?: Wikipedia)?\.?$/i, '$1').replace(/^\(Automated conversion\)$/, '')
      .replace(/\(\(([^()]*)\)\)/g, '($1)').replace(/ ?\[\d+\]$/, '').replace(/\.;/g, ';').replace(/\( /g, '(')
      .replace(/^(?:photo(?:graph)?(?: by)?|author|own work by|user) ?: ?/i, '').trim();
    const href = scrap.querySelector('a[href]')?.getAttribute('href') || '';
    const url = web(href.startsWith('//') ? `https:${href}` : href);
    return { text: text.length > 100 ? `${text.slice(0, 98).replace(/[\s,;:]+\S*$/, '')}…` : text, url };
  }
  const web = (url) => (/^https?:\/\//i.test(url || '') ? url : null);

  async function photograph(file) {
    const { query } = await ask(COMMONS, {
      action: 'query', prop: 'imageinfo|pageimages', titles: `File:${file}`, redirects: '1',
      iiprop: 'url|size|user|extmetadata', iiurlwidth: '960', piprop: 'thumbnail', pithumbsize: '500', iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|DateTimeOriginal|Categories', iiextmetadatalanguage: 'en',
    });
    const info = query.pages[0]?.imageinfo?.[0];
    if (!info) throw new Error('no such photograph');
    const about = info.extmetadata || {}, by = credit(about.Artist?.value);
    // A few old files name nobody where a machine can find it. Whoever sent the picture in,
    // robots excepted, is at least on record.
    if (!by.text && info.user && !/bot\b/i.test(info.user)) Object.assign(by, { text: info.user, url: `https://commons.wikimedia.org/wiki/User:${encodeURIComponent(info.user.replace(/ /g, '_'))}`, sent: true });
    // Commons asks to be sent for pictures in one of its usual sizes, and not for originals.
    // A picture too small for the first size is had in the second, and only then as it is.
    const usual = info.width > 960 ? info.thumburl : query.pages[0].thumbnail?.source, whole = info.thumburl || info.url;
    const { img, src, open } = await develop([usual || whole, whole === usual ? usual.replace('//thumb.wikimedia.org/', '//upload.wikimedia.org/') : whole]);
    const filed = `${file}|${about.Categories?.value}`, year = /\b1[5-9]\d\d\b/.exec(about.DateTimeOriginal?.value);
    return {
      old: /herbari|\b(?:holo|iso|lecto|syn)types?\b/i.test(filed) ? 'pressed' : /botanical (?:illustration|magazine)|engraving|lithograph/i.test(filed) || year?.[0] < 1930 ? 'engraved' : null,
      img, open, page: web(info.descriptionurl), thumb: web(src),
      by,
      licence: about.LicenseShortName && { text: credit(about.LicenseShortName.value).text.replace(/^Public domain$/, 'public domain'), url: web(about.LicenseUrl?.value) },
    };
  }

  // `open` means the pixels may be read, which the engraver needs. Failing that, a picture
  // that can only be looked at is still better than none.
  async function develop(sources) {
    for (const src of new Set(sources)) {
      try { return { img: await picture(src, true), src, open: true }; } catch { /* try the next */ }
    }
    return { img: await picture(sources[0], false), src: sources[0], open: false };
  }

  function picture(src, open) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const slow = setTimeout(() => { img.src = ''; reject(new Error('too slow')); }, 20000);
      if (open) img.crossOrigin = 'anonymous';
      img.onload = () => { clearTimeout(slow); if (img.naturalWidth) resolve(img); else reject(new Error('empty')); };
      img.onerror = () => { clearTimeout(slow); reject(new Error('refused')); };
      img.src = src;
    });
  }

  // ---- Choosing ----------------------------------------------------------------------

  // Remember what has come up lately, so that nothing does so twice running.
  const recent = [];
  const fresh = (id) => !recent.includes(id);
  function remember(id) { recent.push(id); if (recent.length > 120) recent.shift(); return id; }

  // Up to `most` items at random from those that match. The snippet is a jumble of the names
  // and descriptions of an item in every language, one to a line.
  async function search(query, most) {
    const { query: found } = await ask(WIKIDATA, { action: 'query', list: 'search', srsearch: query, srnamespace: '0', srsort: 'random', srlimit: most, srprop: 'snippet', srinfo: '' }, 2);
    return found?.search || [];
  }

  // Bigger genera come up more often, though not in proportion: otherwise every other page
  // would be a Bulbophyllum.
  function genus() {
    let at = Math.random() * almanac.genera.reduce((sum, g) => sum + g.weight, 0);
    return almanac.genera.find((g) => (at -= g.weight) < 0) || almanac.genera[0];
  }

  // Ask Wikidata for things whose parent is the genus, whose rank is species, and which have
  // a picture. Drawings are welcome, but not on every other page, so three times in four the
  // choice is among flowers that somebody has photographed.
  async function fromWikidata({ id }) {
    const { query } = await ask(WIKIDATA, { action: 'query', generator: 'search', gsrsearch: `haswbstatement:P171=${id} haswbstatement:P105=Q7432 haswbstatement:P18`, gsrnamespace: '0', gsrsort: 'random', gsrlimit: '50', prop: 'images', imlimit: 'max' }, 2);
    const all = query?.pages || [], living = all.filter((p) => p.images?.some((file) => !BOOK.test(file.title)));
    return (living.length && Math.random() < 0.75 ? living : all).map((p) => p.title);
  }
  // Or look through the genus’s drawer at Commons, where most species with a photograph
  // have a category and many of those know their Wikidata item.
  async function fromCommons({ drawer }) {
    const { query } = await ask(COMMONS, { action: 'query', generator: 'categorymembers', gcmtitle: `Category:${drawer}`, gcmtype: 'subcat', gcmlimit: '200', prop: 'pageprops', ppprop: 'wikibase_item' }, 2);
    return (query?.pages || []).filter((p) => /^Category:\p{Lu}\p{Ll}+ [\p{Ll}-]+$/u.test(p.title) && p.pageprops?.wikibase_item).map((p) => p.pageprops.wikibase_item);
  }

  let source = fromWikidata;
  async function anOrchid(held) {
    for (let turn = 0; turn < 5; turn++) {
      try {
        const found = await source(held || genus()), unread = found.filter(fresh);
        if (unread.length) return remember(any(unread));
        // A small genus soon runs out, and then it is a different remedy from the same plant.
        if (held && found.length) return any(found);
        if (held) break;
      } catch {
        if (source === fromCommons) break;
        source = fromCommons;
      }
    }
    return favourite();
  }
  // One that everybody has photographed, for when there is no time to look for another.
  const favourite = () => remember(any(almanac.orchids.filter(({ id }) => fresh(id)).concat(almanac.orchids[0])).id);

  // Ideas, trades and complaints are dealt from a deck: half drawn at random from Wikidata
  // and half from the almanac, so that a run of dull luck never lasts long.
  const short = (label, words) => label.length <= 36 && label.split(/\s+/).length <= words && /^[\p{L}\p{M}’'\- ]+$/u.test(label);
  const COMIC = /phobia|^fear of |\bgout|itch|\brash|cough|sneez|hiccup|snor|yawn|blush|cramp|(?:head|tooth|ear|back|belly|stomach)\s?ache|\bwart|\bcorns?\b|callus|\bnail|\bhair|tongue|\btooth|teeth|eyelid|eyelash|\belbow|\bknee|\btoe|\bfoot|\bheel|thumb|finger|wrist|\bnose|\bears?\b|vertigo|dizz|insomn|sleep|hoarse|catarrh|colic|flatul|squint|freckl|dandruff|(?:heart|sun|wind|razor)\s?burn|chilblain|blister|hives|urticaria|eczema|rhinitis|dermatitis|pharyngitis|laryngitis|bursitis|blepharitis|jet lag|(?:motion|sea|car|air|space|travel|altitude|mountain|simulator) ?sickness|pallor|\btics?\b|\bdry /i;
  const SOLEMN = /oma\b|syndrome|disease|disorder|infect|infest|deficien|deform|anomal|dysplas|dystroph|necro|ulcer|cyst|abscess|lesion|bleed|ha?emorrh|o?edema|fractur|poison|hypo|hyper|apno?ea|whooping|sleeping sickness|loss of|cluster|social|infan|newborn|neonat|child|juvenile|p(?:a)?ediatric|congenital|pregnan|matern|senile/i;
  const VEINS = {
    virtue: {
      // Feelings, states of mind and traits of character; plot devices; philosophers’ concepts,
      // paradoxes and thought experiments; biases and moral qualities; virtues, vices and
      // sins; discarded theories, superpowers and substances that turned out not to exist;
      // schools of philosophy and figures of speech.
      queries: ['haswbstatement:P279=Q141797905|P31=Q9415|P279=Q9415|P31=Q3968640|P31=Q2393196|P279=Q2393196', 'haswbstatement:P31=Q841154|P279=Q841154', 'haswbstatement:P31=Q33104279|P31=Q483372|P31=Q147027', 'haswbstatement:P31=Q1127759|P31=Q31172650|P31=Q96634632',
        'haswbstatement:P31=Q157811|P31=Q1411242|P31=Q166502|P31=Q60227', 'haswbstatement:P31=Q4115113|P31=Q1047698|P31=Q120999346', 'haswbstatement:P31=Q12765852|P31=Q182545'],
      suits: (label) => short(label, 4) && !/^(?:list|history|outline|index|theory|types?) /i.test(label),
      // Anybody can add an idea to Wikidata, and some people add their own slogans. An article
      // in the English Wikipedia is a fair sign that somebody else has heard of it.
      famous: true,
      sift: 50,
    },
    trade: {
      // Professions and occupations; those that have died out; the circus and the band. One
      // word with a capital is nearly always German, and means nothing to an English reader.
      queries: ['haswbstatement:P31=Q28640|P31=Q12737077', 'haswbstatement:P31=Q16335296', 'haswbstatement:P31=Q103810966|P31=Q66715801'],
      suits: (label) => short(label, 4) && !/^\p{Lu}\S*$/u.test(label) && !/^(?:fe)?male |^woman /i.test(label) && /(?:[eo]r|ist|ian|eer|man|woman|smith|wright|ess|herd|maid|clerk|cook|scribe|guide|guard|pilot|judge|nurse|page|squire|monk|nun|knight|sweep|agent|steward|advocate|priest|mate|druid|augur|valet|cadet|herald|scout|bard|gogue|maiden|publican|vigilante|pickpocket|notary|apothecary|secretary)$/i.test(label.replace(/ (?:of|in|to|for|at|from|on|with|de|du|des) .*$/i, '')),
      sift: 50,
    },
    malady: {
      // Diseases, symptoms and trouble with the skin; phobias. Most diseases are no joke, so
      // this looks through a great many for the sort that might come up in conversation.
      queries: ['haswbstatement:P31=Q112193867|P31=Q112965645|P31=Q949302|P31=Q2057971', 'haswbstatement:P31=Q112193867|P31=Q112965645|P31=Q949302|P31=Q2057971', 'haswbstatement:P31=Q175854|P31=Q2015728'],
      suits: (label) => short(label, 4) && COMIC.test(label) && !SOLEMN.test(label),
      sift: 500,
    },
  };

  async function shuffled(kind) {
    const { queries, suits, famous, sift } = VEINS[kind];
    const hits = await search(`${any(queries)} haslabel:en hasdescription:en`, sift);
    const likely = hits.filter((hit) => (hit.snippet || '').split('\n').some(suits)).slice(0, 50);
    const found = likely.length ? await items(likely.map((hit) => hit.title), 'labels|descriptions|sitelinks') : new Map();
    const live = [...found.values()].filter((item) => !famous || item.sitelinks?.enwiki)
      .map((item) => ({ id: item.id, label: ingredient(kind, item).label, desc: term(item.descriptions) }))
      .filter(({ label, desc }) => label && suits(label) && tasteful(label, desc))
      .slice(0, 12);
    return shuffle([...live, ...shuffle(almanac[kind]).slice(0, Math.max(8, live.length))]);
  }

  // Nobody waits for the shuffling. Cards are dealt from whatever is in hand, and failing
  // that from the almanac, while the deck is made up again in the background.
  const decks = { virtue: [], trade: [], malady: [] };
  const shuffling = {};
  function deal(kind) {
    if (decks[kind].length < 6) {
      shuffling[kind] ||= shuffled(kind).then((cards) => { decks[kind].unshift(...cards); }, () => {}).then(() => { shuffling[kind] = null; });
    }
    let card;
    do card = decks[kind].pop(); while (card && !fresh(card.id));
    card ||= any(almanac[kind].filter(({ id }) => fresh(id))) || any(almanac[kind]);
    remember(card.id);
    return card;
  }

  // Choose the five ingredients of an entry. Anything in `held` is kept, and the rest is
  // left to chance. `tell` hears about each as it is found.
  async function draw(held = {}, tell = () => {}) {
    const get = async (kind, choose) => { const card = held[kind] || await choose(); if (card.label) tell(kind, card.label); return card.id; };
    const [plant, virtue, trade, malady] = await Promise.all([
      get('orchid', async () => ({ id: held.quick ? favourite() : await anOrchid(held.genus) })),
      get('virtue', () => { let card; do card = deal('virtue'); while (card.id === held.malady?.id || card.id === held.other?.id); return card; }),
      get('trade', () => deal('trade')),
      get('malady', () => deal('malady')),
    ]);
    let { other } = held;
    while (!other || other.id === malady) other = deal('malady');
    tell('other', other.label);
    return { orchid: plant, virtue, trade, malady, other: other.id };
  }

  // ---- What ails the reader ------------------------------------------------------------

  // What the reader says is wrong with them, as a complaint or two to hold. It is taken from
  // the index if it is there, and otherwise from Wikidata, so long as it is something to make
  // light of. Whatever is not is answered here, and never leaves the page.
  async function diagnose(text) {
    const { unfit, recognise, begun, complaints, idle, spoken, everything } = book.words, { index } = almanac;
    const hear = (said, loosely) => { const found = recognise(said, index, loosely); return found?.whole ? found.row : null; };
    const serious = unfit(text), exact = hear(text), parts = complaints(text), named = parts.map((part) => hear(part) || hear(part, true));
    // Every remedy is good for two complaints, so it does no harm to have two.
    const [malady, other] = new Set(named.filter(Boolean));
    if (exact && serious !== 'crisis' && serious !== 'urgent') return other && named.every(Boolean) ? { malady, other } : { malady: exact };
    if (serious) return { unfit: serious };
    if (everything(text)) { const [one, two] = shuffle(index); return { malady: one, other: two }; }

    if (malady && parts.every((part, i) => named[i] || idle(spoken(part)))) return { malady, other };
    const likely = begun(text, index);
    if (likely.length === 1 && text.trim().length > 3) return { malady: likely[0] };

    // “Fear of bananas” is not near enough to a fear of fear.
    const near = malady || [false, true].map((loosely) => recognise(text, index, loosely)).find((found) => found && !found.vague)?.row;
    const found = await lookUp(text).catch((error) => { if (!near) throw error; });
    return found || (near ? { malady: near } : null);
  }

  // Most ailments have a code in one of the lists that doctors keep, or are entered as a
  // phobia, a symptom or a disease. Films about them do not, and are not.
  const AILMENT = 'haswbstatement:P1995|P494|P4229|P493|P7329|P7807|P667|P31=Q175854|P31=Q2015728|P31=Q112965645|P31=Q112193867';
  // Said of the sort of thing that people have in earnest.
  const GRAVE = /disease|disorder|syndrome|infect|chronic|autoimmun|degenerat|progressive|inherited|congenital|rare|severe|serious|life|emergency|failure|tumou?r|parasit|viral|virus|bacteri|medical condition/i;

  // The complaint that Wikidata knows by this name.
  async function lookUp(text) {
    const { gist, spoken, idle, same, heavy } = book.words, about = gist(text);
    if (idle(spoken(about))) return null;
    const { query } = await ask(WIKIDATA, { action: 'query', generator: 'search', gsrsearch: `${spoken(about).join(' ')} ${AILMENT}`, gsrnamespace: '0', gsrlimit: '20', prop: 'entityterms', wbetterms: 'label|alias|description', wbetlanguage: 'en' }, 2);
    const [found] = (query?.pages || []).sort((a, b) => a.index - b.index)
      .map(({ title: id, entityterms: { label = [], alias = [], description = [] } = {} }) => ({ id, label: label[0], desc: description.join(), fit: same(about, [...label, ...alias]) }))
      .filter((it) => it.label && it.fit).sort((a, b) => b.fit - a.fit);
    if (!found) return null;
    const { id, label, desc } = found;
    if (heavy(`${label} ${desc}`) || (!COMIC.test(label) && (SOLEMN.test(label) || GRAVE.test(desc)))) return { unfit: 'grave' };
    return { malady: { id, label: ingredient('malady', { id, labels: { en: { value: label } } }).label } };
  }

  // ---- The dossier -------------------------------------------------------------------

  // Links can be typed by hand. No entry is written about a real person, or about anything
  // that would not have been drawn in the first place.
  function part(kind, item) {
    const it = item && ingredient(kind, item), person = item && values(item, 'P31').some((v) => v.id === 'Q5');
    if (!it?.label || person || !(almanac.known.has(item.id) || tasteful(it.label, term(item.descriptions)))) {
      throw Object.assign(new Error('That page has been withdrawn.'), { lost: true });
    }
    return it;
  }

  // Everything true that an entry might need. Missing facts are left out, not made up: the
  // prose knows how to do without them.
  async function load(ids, tell = () => {}) {
    const found = await items(Object.values(ids), 'labels|descriptions|claims|sitelinks');
    let flower = found.get(ids.orchid);
    const topic = flower && !claims(flower, 'P225').length && values(flower, 'P301')[0]?.id;
    if (topic) flower = (await items([topic], 'labels|descriptions|claims|sitelinks')).get(topic);
    const plant = flower && orchid(flower);
    if (!plant) throw Object.assign(new Error('That page is not in this encyclopedia.'), { lost: true });
    tell('orchid', plant.name);

    const parts = {};
    for (const kind of ['virtue', 'trade', 'malady', 'other']) {
      parts[kind] = part(kind, found.get(ids[kind]));
      tell(kind, parts[kind].label);
    }

    const { author, range, status } = plant.ids;
    const related = [author, status, ...range.slice(0, 40)].filter(Boolean);
    const [names, place, photo] = await Promise.all([
      related.length ? items(related, 'labels|descriptions|sitelinks').catch(() => new Map()) : new Map(),
      plant.wikipedia && !plant.endemic ? home(plant.wikipedia).catch(() => null) : null,
      plant.photo ? photograph(plant.photo).catch(() => null) : null,
    ]);
    const named = (id) => { const item = names.get(id); const x = item && thing(item); return x?.label ? x : null; };
    plant.author = named(author);
    plant.status = named(status);
    plant.home = place;
    plant.range = place ? [] : countries(range.map(named).filter(Boolean));
    plant.widespread = plant.range.length > 3;

    return { ids: { ...ids, orchid: plant.id }, orchid: plant, ...parts, photo };
  }

  // The same dossier for a different complaint or two, which takes a moment where a new one
  // takes several. Not if the remedy is already made from one of them.
  async function prescribe(dossier, held) {
    const { malady } = held, other = held.other || [dossier.other, dossier.malady].find(({ id }) => id !== malady.id);
    if (dossier.virtue.id === malady.id || dossier.virtue.id === other.id) return null;
    const found = await items([malady.id, other.id], 'labels|descriptions|claims|sitelinks');
    return {
      ...dossier,
      ids: { ...dossier.ids, malady: malady.id, other: other.id },
      malady: part('malady', found.get(malady.id)),
      other: part('other', found.get(other.id)),
    };
  }

  book.wiki = { draw, diagnose, load, prescribe, picture, habitat, credit };
})(globalThis.OrchidCures ||= {});
