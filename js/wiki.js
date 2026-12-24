/* Wiki: everything that comes over the wire.
 *
 * Wikidata supplies the orchid, the idea, the trade and the complaints. Wikimedia Commons
 * supplies the photograph, and Wikipedia can often say where the plant grows. All three
 * answer browsers directly, so there is no server, key or build step behind this page.
 *
 * An entry is five Wikidata items and a seed. `draw` chooses five at random, and `load`
 * turns any five into a dossier that prose.js can write from. Nothing is shown here.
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
  const typeset = (text) => text.replace(/(^|[\s([])'/g, '$1‘').replace(/'/g, '’').replace(/(^|[\s([])"/g, '$1“').replace(/"/g, '”').replace(/ - /g, ' – ');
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

  // Some ranges list a country and its provinces side by side. The country will do.
  function countries(places) {
    const bare = (p) => p.label.replace(/^People’s Republic of /, '');
    return places.map((p) => ({ ...p, label: bare(p) })).filter((p, _, all) => !all.some((q) => q.id !== p.id && p.desc?.includes(q.label)));
  }

  function orchid(item) {
    const naming = claims(item, 'P225')[0];
    if (!naming) return null;
    const qualifier = (p) => (naming.qualifiers?.[p] || []).map((s) => s.datavalue?.value).filter(Boolean);
    const endemic = values(item, 'P183').map((v) => v.id);
    return {
      ...thing(item),
      name: naming.mainsnak.datavalue.value,
      genus: almanac.genera.find((g) => g.name === naming.mainsnak.datavalue.value.split(' ')[0]),
      wikipedia: item.sitelinks?.enwiki?.title,
      photo: values(item, 'P18')[0],
      year: Number(qualifier('P574')[0]?.time.slice(1, 5)) || null,
      common: typeset(values(item, 'P1843').find((v) => v.language === 'en')?.text || ''),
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
    [/\b(?:endemic|restricted|confined) to ((?:[^.;()\n]|\.(?=\S)){3,140})/i, 'endemic to '],
    [/\bnative to ((?:[^.;()\n]|\.(?=\S)){3,140})/i, 'native to '],
    [/\b(?:found|occurs?|occurring|grows?|growing|widespread|common|distributed) (?:and common |and widespread |only |mainly |mostly |naturally |wild )?(in|from|across|throughout|over) ((?:[^.;()\n]|\.(?=\S)){3,140})/i, 'found '],
  ];
  function habitat(text) {
    for (const [pattern, lead] of HABITAT) {
      const found = text.replace(/\s+/g, ' ').match(pattern);
      if (!found) continue;
      const where = found.slice(1).join(' ')
        .replace(/,? (?:where|which|that|and (?:is|was|has|it|its|can|grows|occurs|flowers)|with|but|at (?:an? )?(?:elevations?|altitudes?|heights?)|growing|usually|often|it|its|having|on trees|as an?)\b.*$/i, '')
        .replace(/[\s,–-]+$/, '');
      // A place has a capital letter, and is neither a year nor a flowering season.
      if (where.length < 4 || where.length > 110 || !/\p{Lu}/u.test(where) || /^(?:in |from )?(?:the )?\d|(?:January|February|March|April|May|June|July|August|September|October|November|December)\b/.test(where)) continue;
      return lead + where;
    }
    return null;
  }

  async function home(title) {
    const { query } = await ask(WIKIPEDIA, { action: 'query', prop: 'extracts', exintro: '1', explaintext: '1', redirects: '1', titles: title }, 1);
    const text = habitat(query.pages[0].extract || '');
    return text && { text, url: article(title) };
  }

  // ---- The photograph ----------------------------------------------------------------

  // Credits arrive as scraps of HTML. Parse them somewhere inert and keep the words.
  function credit(html) {
    const scrap = new DOMParser().parseFromString(html || '', 'text/html');
    scrap.querySelectorAll('style, script').forEach((n) => n.remove());
    const text = scrap.body.textContent.replace(/\s+/g, ' ').replace(/\(\(([^()]*)\)\)/g, '($1)').replace(/^(?:photo(?:graph)?(?: by)?|author|own work by|user) ?: ?/i, '').trim();
    const href = scrap.querySelector('a[href]')?.getAttribute('href') || '';
    const url = web(href.startsWith('//') ? `https:${href}` : href);
    return { text: text.length > 70 ? `${text.slice(0, 68).replace(/\s+\S*$/, '')}…` : text, url };
  }
  const web = (url) => (/^https?:\/\//i.test(url || '') ? url : null);

  async function photograph(file) {
    const { query } = await ask(COMMONS, {
      action: 'query', prop: 'imageinfo', titles: `File:${file}`, redirects: '1',
      iiprop: 'url|size|extmetadata', iiurlwidth: '960', iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl', iiextmetadatalanguage: 'en',
    });
    const info = query.pages[0]?.imageinfo?.[0];
    if (!info) throw new Error('no such photograph');
    const about = info.extmetadata || {};
    const { img, open } = await develop(info.thumburl || info.url);
    return {
      img, open, page: web(info.descriptionurl), thumb: web(info.thumburl || info.url),
      by: credit(about.Artist?.value),
      licence: about.LicenseShortName && { text: credit(about.LicenseShortName.value).text, url: web(about.LicenseUrl?.value) },
    };
  }

  // `open` means the pixels may be read, which the engraver needs. Failing that, a picture
  // that can only be looked at is still better than none.
  async function develop(src) {
    for (const url of new Set([src, src.replace('//thumb.wikimedia.org/', '//upload.wikimedia.org/')])) {
      try { return { img: await picture(url, true), open: true }; } catch { /* try the next */ }
    }
    return { img: await picture(src, false), open: false };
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

  async function search(query, more = {}) {
    const { query: found } = await ask(WIKIDATA, { action: 'query', list: 'search', srsearch: query, srnamespace: '0', srsort: 'random', srlimit: '50', srprop: '', srinfo: '', ...more }, 2);
    return (found?.search || []).map((hit) => hit.title);
  }

  // Bigger genera come up more often, though not in proportion: otherwise every other page
  // would be a Bulbophyllum.
  function genus() {
    let at = Math.random() * almanac.genera.reduce((sum, g) => sum + g.weight, 0);
    return almanac.genera.find((g) => (at -= g.weight) < 0) || almanac.genera[0];
  }

  // Ask Wikidata for things whose parent is the genus, whose rank is species, and which have
  // a picture.
  async function fromWikidata({ id }) {
    const { query } = await ask(WIKIDATA, { action: 'query', generator: 'search', gsrsearch: `haswbstatement:P171=${id} haswbstatement:P105=Q7432`, gsrnamespace: '0', gsrsort: 'random', gsrlimit: '50', prop: 'pageimages', piprop: 'name', pilimit: '50' }, 2);
    return (query?.pages || []).filter((p) => p.pageimage).map((p) => p.title);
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
    return remember(any(almanac.orchids.filter(({ id }) => fresh(id)).concat(almanac.orchids[0])).id);
  }

  // Ideas, trades and complaints come from a deck, half dealt from Wikidata at random and
  // half from the almanac, so that a run of dull luck never lasts long.
  const short = (label, words) => label.length <= 36 && label.split(/\s+/).length <= words && /^[\p{L}\p{M}’'\- ]+$/u.test(label);
  const VEINS = {
    virtue: {
      // Concepts; philosophers’ concepts, paradoxes and thought experiments; biases and
      // moral qualities; virtues, vices and sins; discarded theories, superpowers and
      // substances that turned out not to exist; schools of philosophy and figures of speech.
      queries: ['haswbstatement:P31=Q151885', 'haswbstatement:P31=Q33104279|P31=Q483372|P31=Q147027', 'haswbstatement:P31=Q1127759|P31=Q31172650|P31=Q96634632',
        'haswbstatement:P31=Q157811|P31=Q1411242|P31=Q166502|P31=Q60227', 'haswbstatement:P31=Q4115113|P31=Q1047698|P31=Q120999346', 'haswbstatement:P31=Q12765852|P31=Q182545'],
      suits: (label) => short(label, 4) && !/^(?:list|history|outline|index|theory|types?) /i.test(label),
    },
    trade: {
      // Professions and occupations; those that have died out; the circus and the band.
      queries: ['haswbstatement:P31=Q28640|P31=Q12737077', 'haswbstatement:P31=Q16335296', 'haswbstatement:P31=Q103810966|P31=Q66715801'],
      suits: (label) => short(label, 4) && /(?:[eo]r|ist|ian|eer|man|woman|smith|wright|ess|herd|maid|clerk|cook|scribe|guide|guard|pilot|judge|nurse|page|squire|monk|nun|knight|sweep|agent|steward|advocate|priest|mate|druid|augur|valet|cadet|herald|scout|notary|apothecary|secretary|missionary)$/i.test(label.replace(/ (?:of|in|to|for|at|from|on|with|de|du|des) .*$/i, '')),
    },
    malady: {
      // Diseases; symptoms; phobias; and trouble with the skin. Most diseases are no joke,
      // so this asks for the sort that might come up in conversation.
      queries: ['haswbstatement:P31=Q112193867', 'haswbstatement:P31=Q112965645', 'haswbstatement:P31=Q175854|P31=Q2015728', 'haswbstatement:P31=Q949302|P31=Q2057971'],
      suits: (label) => short(label, 4) && !/whooping|sleeping sickness|loss of/i.test(label) && /phobia|gout|itch|rash|cough|sneez|hiccup|snor|yawn|blush|cramp|(?:head|tooth|ear|back|belly|stomach)\s?ache|wart|corns?\b|callus|nail|hair|tongue|tooth|teeth|eyelid|eyelash|elbow|knee|\btoe|foot|heel|thumb|finger|wrist|vertigo|dizz|insomn|sleep|hoarse|catarrh|colic|flatul|squint|freckl|dandruff|(?:heart|sun|wind|razor)\s?burn|chilblain|blister|hives|urticaria|eczema|rhinitis|dermatitis|pharyngitis|laryngitis|bursitis|blepharitis|jet lag|(?:motion|sea|car|air|space|travel|altitude|mountain|simulator) ?sickness|pallor|\btics?\b|stiff|\bdry /i.test(label),
    },
  };

  const decks = { virtue: null, trade: null, malady: null };
  function deck(kind) {
    decks[kind] ||= shuffleDeck(kind).catch(() => shuffle(almanac[kind]));
    return decks[kind];
  }
  async function shuffleDeck(kind) {
    const { queries, suits } = VEINS[kind];
    const found = await items(await search(any(queries)));
    const live = [...found.values()]
      .map((item) => ({ id: item.id, label: thing(item).label, desc: term(item.descriptions) }))
      .filter(({ label, desc }) => label && suits(label) && tasteful(label, desc));
    const kept = shuffle(almanac[kind]).slice(0, Math.max(8, live.length));
    return shuffle([...live, ...kept]);
  }
  async function deal(kind) {
    for (let turn = 0; turn < 3; turn++) {
      const cards = await deck(kind);
      while (cards.length) {
        const card = cards.pop();
        if (fresh(card.id)) { remember(card.id); return card; }
      }
      decks[kind] = null;
    }
    return any(almanac[kind]);
  }

  // Choose the five ingredients of an entry. Anything in `held` is kept, and the rest is
  // left to chance. `tell` hears about each as it is found.
  async function draw(held = {}, tell = () => {}) {
    const get = async (kind, choose) => { const card = held[kind] ? { id: held[kind] } : await choose(); if (card.label) tell(kind, card.label); return card.id; };
    const [plant, virtue, trade, malady] = await Promise.all([
      get('orchid', async () => ({ id: await anOrchid(held.genus) })),
      get('virtue', () => deal('virtue')),
      get('trade', () => deal('trade')),
      get('malady', () => deal('malady')),
    ]);
    let other;
    do other = (await deal('malady')).id; while (other === malady);
    return { orchid: plant, virtue, trade, malady, other };
  }

  // ---- The dossier -------------------------------------------------------------------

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
      const item = found.get(ids[kind]);
      const label = item && thing(item).label;
      // Links can be typed by hand. No entry is written about a real person, or about
      // anything that would not have been drawn in the first place.
      const person = item && values(item, 'P31').some((v) => v.id === 'Q5');
      if (!label || person || !(almanac.known.has(item.id) || tasteful(label, term(item.descriptions)))) {
        throw Object.assign(new Error('That page has been withdrawn.'), { lost: true });
      }
      parts[kind] = thing(item);
      if (kind !== 'other') tell(kind, label);
    }

    const { author, range, status } = plant.ids;
    const related = [author, status, ...range.slice(0, 40)].filter(Boolean);
    const [names, place, photo] = await Promise.all([
      related.length ? items(related, 'labels|descriptions|sitelinks').catch(() => new Map()) : new Map(),
      plant.wikipedia && !plant.endemic ? home(plant.wikipedia).catch(() => null) : null,
      plant.photo ? photograph(plant.photo).then((p) => { tell('photo', p.by.text); return p; }).catch(() => null) : null,
    ]);
    const named = (id) => { const item = names.get(id); const x = item && thing(item); return x?.label ? x : null; };
    plant.author = named(author);
    plant.status = named(status);
    plant.home = place;
    plant.range = place ? [] : countries(range.map(named).filter(Boolean));
    plant.widespread = plant.range.length > 3;

    return { ids: { ...ids, orchid: plant.id }, orchid: plant, ...parts, photo };
  }

  book.wiki = { draw, load, habitat, credit };
})(globalThis.OrchidCures ||= {});
