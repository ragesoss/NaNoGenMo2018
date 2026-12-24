/* Binder: makes a book out of the pages a reader has opened.
 *
 * In 2018 this encyclopedia was generated once, and pandoc bound it into an EPUB. Now it is
 * bound in the browser, from whichever pages turned up, so no two readers have the same one.
 *
 * An edition is a list of pages. A page keeps the facts and the seed it was written from,
 * and the triangles its plate was cut with, which is all it takes to print it again. Old
 * drawings are hung as they were found, and have to be borrowed again.
 */
(function (book) {
  'use strict';

  const { prose, engraver, wiki, words: { roman } } = book;
  const TITLE = document.title;
  const number = (n) => n.toLocaleString('en-GB');

  // What is worth keeping of a dossier: everything but the picture itself.
  function page(key, seed, dossier, entry) {
    const { photo, reading, ...facts } = dossier;
    if (photo) facts.photo = { page: photo.page, thumb: photo.thumb, by: photo.by, licence: photo.licence, hung: photo.hung };
    return { key, seed, title: prose.plain(entry.title), orchid: dossier.orchid.name, words: entry.words, facts };
  }
  const write = ({ facts, seed }) => prose.compose(facts, seed);

  // ---- As text -------------------------------------------------------------------------

  const text = (edition) => new Blob([[`% ${TITLE}`, ...edition.map((p) => prose.markdown(write(p), p.facts.photo))].join('\n\n\n'), '\n'], { type: 'text/markdown' });

  // ---- As an EPUB ----------------------------------------------------------------------

  const esc = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const link = (words, url) => (url ? `<a href="${esc(url)}">${esc(words)}</a>` : esc(words));

  const leaf = (title, body, kind = 'chapter') => `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en-GB" xml:lang="en-GB">
<head><title>${esc(title)}</title><link rel="stylesheet" href="style.css"/></head>
<body epub:type="${kind}">
${body}
</body>
</html>
`;

  const FACES = {
    'fonts/besley-latin-wght-normal.woff2': 'font-family: Besley; font-weight: 400 900;',
    'fonts/apothecary-signs.woff2': 'font-family: "Apothecary Signs";',
  };
  const STYLE = `body { font-family: "Apothecary Signs", serif; line-height: 1.45; margin: 1em 5%; }
h1 { font: bold 1.9em/1.1 Besley, serif; margin: 0 0 .3em; page-break-before: always; break-before: page; text-align: left; }
h1 .kind { display: block; font-size: .5em; font-weight: 500; }
.great { font-size: 3.4em; line-height: 1; margin: .8em 0 .3em; }
.great .kind { font-size: .305em; line-height: 1.2; margin-top: .6em; }
a { color: inherit; }
h1 a { text-decoration: none; }
nav ol { list-style: none; padding: 0; }
p { margin: 0 0 .7em; }
.latin { font-style: italic; }
.lede { font-size: 1.15em; }
.run-in { font: bold .85em Besley, serif; }
figure { margin: 1em 0; break-inside: avoid; }
figure img { display: block; max-width: 100%; max-height: 80vh; margin: 0 auto; }
figcaption { font-size: .8em; margin-top: .4em; }
.receipt { width: 100%; border-collapse: collapse; margin: 1em 0 .4em; }
.receipt td { border-bottom: 1px dotted; padding: .15em 0; vertical-align: bottom; }
.receipt td + td { text-align: right; white-space: nowrap; padding-left: 1em; }
blockquote { margin: 1.2em 1.5em; font-style: italic; }
blockquote footer { font-style: normal; font-size: .9em; }
.sources li { margin-bottom: .5em; }
`;

  // One entry. `signs` says whether the reader’s device will have the apothecary’s signs,
  // and if it will not, the quantities are spelled out.
  function chapter(entry, facts, plate, signs) {
    const cited = new Set();
    const set = (piece) => [piece].flat(9).map((s) => {
      if (typeof s === 'string') return esc(s);
      const words = s.sign && !signs ? s.note : s.text, inner = s.em ? `<i>${esc(words)}</i>` : esc(words);
      if (!s.real || cited.has(s.real)) return inner;
      cited.add(s.real);
      return `<a href="${esc(s.real)}">${inner}</a>`;
    }).join('');
    const [kind, ...name] = entry.title;
    return leaf(prose.plain(entry.title), [
      `<h1><span class="kind">${esc(kind)}</span>${set(name)}</h1>`,
      `<p class="latin" lang="la" xml:lang="la">${esc(entry.latin)}</p>`,
      plate && `<figure><img src="${plate}" alt="An engraving of ${esc(facts.orchid.name)}"/><figcaption>${credit(facts)}</figcaption></figure>`,
      `<p class="lede">${set(entry.lede)}</p>`,
      ...entry.sections.map(({ head, text: words, receipt: r, witness: w }) => (
        r ? `<table class="receipt">${r.lines.map((l) => `<tr><td>${set(l.what)}</td><td>${l.much ? set(l.much) : ''}</td></tr>`).join('')}</table>\n<p>${esc(r.mix)} <i>Dose:</i> ${esc(r.dose)}</p>`
        : w ? `<blockquote><p>‘${set(w.words)}’</p><footer>${set(w.by)}</footer></blockquote>`
        : `<p><span class="run-in">${esc(head)}.</span> ${set(words)}</p>`)),
    ].filter(Boolean).join('\n'));
  }

  function credit({ orchid, photo }) {
    const name = `<i>${esc(orchid.name)}</i>`;
    if (!photo) return `${name}, imagined. Nobody has lent a picture.`;
    return `${name}${photo.hung ? '. ' : ', a'}${prose.thanks(photo).slice(photo.hung ? 0 : 1)} ${link(photo.by.text || 'an unrecorded hand', photo.by.url)}${photo.licence ? `, ${link(photo.licence.text, photo.licence.url)}` : ''}, ${link('Wikimedia Commons', photo.page)}.`;
  }

  // The receipt on the title page, for a book of so many entries.
  const receipt = (n) => (n === 1 ? 'Satyrii j, Notionis j, Artis j, Morborum ij. Misce, fiat fabula.'
    : `Satyriorum ${roman(n)}, Notionum ${roman(n)}, Artium ${roman(n)}, Morborum ${roman(2 * n)}. Misce, fiant fabulæ.`);

  async function epub(edition, colours) {
    // Encyclopedias are in alphabetical order, by idea: Boredom, Tincture of.
    const entries = edition.map((p) => {
      const entry = write(p), [kind, ...name] = entry.title;
      return { ...p, entry, index: `${prose.plain(name).trim()}, ${kind}` };
    }).sort((a, b) => a.index.localeCompare(b.index, 'en'));
    const words = entries.reduce((sum, p) => sum + p.entry.words, 0), genuine = entries.reduce((sum, p) => sum + p.entry.genuine, 0);

    // Opened straight from a folder, a page is not allowed to read its own fonts.
    const fonts = location.protocol === 'file:' ? [] : (await Promise.all(Object.keys(FACES).map((name) => fetch(name)
      .then(async (r) => (r.ok ? [name, new Uint8Array(await r.arrayBuffer())] : null)).catch(() => null)))).filter(Boolean);
    const signs = fonts.some(([name]) => name.includes('signs'));
    const faces = fonts.map(([name]) => `@font-face { ${FACES[name]} src: url(${name}); }\n`).join('');

    const files = [['style.css', faces + STYLE], ...fonts, ['cover.jpg', await cover(entries, colours)]];
    const bound = new Date();
    files.push(['title.xhtml', leaf(TITLE, `<h1 class="great" lang="la" xml:lang="la">Satyrion <span class="kind">sive Encyclopædia<br/>Remediorum Orchidaceorum</span></h1>
<p class="lede"><i>or, The Encyclopedia of Orchid Cures</i></p>
<p lang="la" xml:lang="la">${signs ? '℞' : 'Recipe'} ${receipt(entries.length)}</p>
<p lang="la" xml:lang="la">Ex officina lectoris, ${roman(bound.getFullYear()).replace(/j$/, 'i').toUpperCase()}</p>`, 'titlepage')]);
    for (const [i, p] of entries.entries()) {
      p.file = `entry-${i + 1}.xhtml`;
      const print = p.plate ? engraver.reprint(p.plate, 800) : p.facts.photo?.hung && await borrow(p.facts.photo);
      const plate = p.shown = print && `plate-${i + 1}.jpg`;
      if (print) files.push([plate, await jpeg(print)]);
      files.push([p.file, chapter(p.entry, p.facts, plate, signs)]);
    }
    files.push(['sources.xhtml', leaf('Sources', `<h1>Sources</h1>
<p>This copy was bound on ${bound.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}, and there is no other like it. It has ${entries.length === 1 ? 'one entry' : `${number(entries.length)} entries`} and ${number(words)} words, of which ${Math.max(1, Math.round((100 * genuine) / words))}% are true. Anything true is a link the first time it comes up on a page.</p>
<p>The orchids, ideas, trades and complaints come from <a href="https://www.wikidata.org/">Wikidata</a>, whose data is free for anybody to use. Where a plant grows was sometimes read from its article in <a href="https://en.wikipedia.org/">Wikipedia</a>. The names of the colours are Patrick Syme’s, from <a href="https://en.wikipedia.org/wiki/Werner%27s_Nomenclature_of_Colours">Werner’s Nomenclature of Colours</a> (1821). Everybody else in this book was made up, and so was everything they did. None of it is medicine.</p>
<p>The plates are these pictures, or were cut in triangles from them, and may be used again on the same terms:</p>
<ul class="sources">${entries.filter((p) => p.shown && p.facts.photo).map((p) => `<li>${credit(p.facts)}</li>`).join('\n') || '<li>None in this copy.</li>'}</ul>`, 'backmatter')]);
    files.push(['nav.xhtml', leaf('Contents', `<nav epub:type="toc" id="toc"><h1>Contents</h1>
<ol>${entries.map((p) => `<li><a href="${p.file}">${esc(p.index)}</a></li>`).join('\n')}
<li><a href="sources.xhtml">Sources</a></li></ol></nav>`, 'frontmatter')]);

    const type = (name) => ({ css: 'text/css', jpg: 'image/jpeg', xhtml: 'application/xhtml+xml', woff2: 'font/woff2' })[name.split('.').pop()];
    const id = (name) => name.replace(/\W+/g, '-');
    const role = { 'nav.xhtml': ' properties="nav"', 'cover.jpg': ' properties="cover-image"' };
    const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="en-GB">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="id">orchid-cures-${Date.now().toString(36)}-${words.toString(36)}</dc:identifier>
<dc:title>${esc(TITLE)}</dc:title>
<dc:language>en-GB</dc:language>
<dc:description>℞ ${receipt(entries.length)}</dc:description>
<meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+/, '')}</meta>
<meta name="cover" content="cover-jpg"/>
</metadata>
<manifest>
${files.map(([name]) => `<item id="${id(name)}" href="${name}" media-type="${type(name)}"${role[name] || ''}/>`).join('\n')}
</manifest>
<spine>
${['title.xhtml', 'nav.xhtml', ...entries.map((p) => p.file), 'sources.xhtml'].map((name) => `<itemref idref="${id(name)}"/>`).join('\n')}
</spine>
</package>
`;
    const container = '<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>\n';
    return new Blob(zip([['mimetype', 'application/epub+zip'], ['META-INF/container.xml', container], ['book/book.opf', opf], ...files.map(([name, data]) => [`book/${name}`, data])]), { type: 'application/epub+zip' });
  }

  // Ask for a picture again, and copy it. A book can go without, if it is not to be had.
  async function borrow({ thumb }) {
    try {
      const img = await wiki.picture(thumb, true), canvas = document.createElement('canvas');
      canvas.width = Math.min(800, img.naturalWidth);
      canvas.height = Math.round((canvas.width * img.naturalHeight) / img.naturalWidth);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas;
    } catch {
      return null;
    }
  }

  const jpeg = (canvas) => new Promise((done) => { canvas.toBlob(async (blob) => done(new Uint8Array(await blob.arrayBuffer())), 'image/jpeg', 0.85); });

  // The newest picture, under the title.
  async function cover(entries, { paper, ink, bloom }) {
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    canvas.width = 1200; canvas.height = 1600;
    g.fillStyle = paper; g.fillRect(0, 0, 1200, 1600);
    const newest = entries.filter((p) => p.plate || p.facts.photo?.hung).sort((a, b) => (a.bound || 0) - (b.bound || 0)).pop();
    const print = newest && (newest.plate ? engraver.reprint(newest.plate, Math.round(Math.max(1200, 1050 * newest.plate.aspect))) : await borrow(newest.facts.photo));
    if (print) {
      const aspect = print.width / print.height, wide = Math.max(1200, 1050 * aspect), high = wide / aspect;
      g.save(); g.beginPath(); g.rect(0, 550, 1200, 1050); g.clip();
      g.drawImage(print, (1200 - wide) / 2, 550 + (newest.plate ? (1050 - high) / 2 : 0), wide, high);
      g.restore();
    }
    await document.fonts.load('700 236px Besley').catch(() => {});
    const line = (text, weight, size, colour, x, y) => {
      g.font = `${weight} ${size}px Besley, Georgia, serif`;
      g.letterSpacing = weight === 700 ? '-7px' : '-1px';
      g.fillStyle = colour;
      g.fillText(text, x, y, 1200 - 2 * x);
    };
    line('Satyrion', 700, 236, bloom, 69, 255);
    line('sive Encyclopædia', 500, 72, ink, 79, 385);
    line('Remediorum Orchidaceorum', 500, 72, ink, 79, 469);
    return jpeg(canvas);
  }

  // ---- The box it comes in -------------------------------------------------------------

  // An EPUB is a zip file. Nothing in this one is worth squeezing, so nothing is squeezed.
  const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    return c;
  });
  function check(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 255] ^ (c >>> 8);
    return ~c >>> 0;
  }
  function zip(files) {
    const utf8 = new TextEncoder(), now = new Date(), parts = [], index = [];
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate(), time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const record = (layout) => {
      const view = new DataView(new ArrayBuffer(layout.reduce((sum, [size]) => sum + size, 0)));
      let at = 0;
      for (const [size, value] of layout) { if (size === 2) view.setUint16(at, value, true); else view.setUint32(at, value, true); at += size; }
      return new Uint8Array(view.buffer);
    };
    let at = 0, end = 0;
    for (const [path, data] of files) {
      const name = utf8.encode(path), bytes = typeof data === 'string' ? utf8.encode(data) : data;
      const about = [[2, 10], [2, 0], [2, 0], [2, time], [2, date], [4, check(bytes)], [4, bytes.length], [4, bytes.length], [2, name.length], [2, 0]];
      parts.push(record([[4, 0x04034b50], ...about]), name, bytes);
      index.push(record([[4, 0x02014b50], [2, 10], ...about, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), name);
      at += 30 + name.length + bytes.length;
      end += 46 + name.length;
    }
    return [...parts, ...index, record([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, end], [4, at], [2, 0]])];
  }

  book.binder = { page, text, epub };
})(globalThis.OrchidCures ||= {});
