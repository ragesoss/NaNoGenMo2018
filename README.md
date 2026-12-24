# Satyrion

*sive Encyclopædia Remediorum Orchidaceorum;* or, The Encyclopedia of Orchid Cures

A book of remedies that writes itself a page at a time. Each page takes a real orchid, a real idea, a real trade and a real complaint from Wikidata, finds a picture of the orchid at Wikimedia Commons, cuts it into triangles, and works out what the resulting medicine is for.

Read it at **[satyrion.ragesoss.com](https://satyrion.ragesoss.com/)**. Satyrion is an old name for an orchid that the Romans took as an aphrodisiac, so that is one orchid cure this book did not have to make up.

![Syrup of Bureaucracy: an orchid cut in triangles on the left, and the remedy made from it on the right](docs/entry.jpg)

> **Syrup of Bureaucracy.** A thin, cloudy liquor of Red Lilac Purple, smelling of pencil shavings. It is made from the cuticle of *Bletilla striata* by magnetic separation, and is given for hiccups, which it removes to whoever is standing nearest.

## Opening it

Open `index.html` in a recent browser. There is nothing to install or build, no server and no key, but it does need the internet, because nothing is stored: every entry is fetched and written when you ask for it.

The copy on the web is published by GitHub Pages from the root of `master`, so a change made there is live within a few minutes. Its address is kept in `CNAME`.

- **Open at random** (or `→`) turns to a new entry. The next one is got ready while you read, but no page turns by itself. The small title at the top of each page leads back to the front.
- **What ails you?** is the other way in, on the title page. Answer in your own words (“my back hurts and I can’t sleep” will do) or choose from the index, and the next entry treats whatever you said. Something that is not in the index is looked up at Wikidata. Serious complaints get a plain answer instead of an entry. Most of those are recognised on the page itself, and never sent anywhere.
- **Only what is true** (or `t`) fades out everything invented, shows the original picture instead of the engraving, and adds a note on how the page was made. About a tenth of a typical page survives. Whatever is true is a link to where you can check it.
- **See also** keeps one ingredient and changes the rest.
- **Your edition** binds every entry you open into a copy of your own. Download it as an EPUB, plates and all. At 50,000 words it counts as a novel.
- The address of a page is its formula: five Wikidata items and a seed. The same address opens at the same entry for everybody, until somebody edits the jokes or the facts.

## How a page is made

The title page explains this in the Latin of prescriptions: take one orchid, one idea, one trade and two complaints; mix, and let a tale be made. While you wait for a page, the same receipt fills in with whatever has been found.

1. `js/wiki.js` draws an orchid, an idea, a trade and two complaints. The orchid is a random species from a random genus, except in the first entry of a visit, which has to be ready soon and takes one from a short list of photogenic ones. Half of the ideas, trades and complaints come from random Wikidata searches and half from a hand-picked list, which keeps a run of dull luck short. Grave illnesses and other people’s misfortunes are passed over.
2. It looks up what is known about them: who named the plant and when, where it grows, what gardeners call it, whether it is endangered, what the trade was. If Wikidata does not answer, it asks Wikimedia Commons, which can read the same items.
3. `js/engraver.js` finds the flower in the picture, measures its colours, and rebuilds it from about 560 translucent triangles, the way [`primitive`](https://github.com/fogleman/primitive) does. The colours dye the page, and are named after the nearest in *Werner’s Nomenclature of Colours* (1821). Many rare orchids have only ever been drawn, and are illustrated by a page from an old book. That has been engraved once already, so it is hung as it is. The draw leans towards photographs, so that this does not happen on every other page.
4. `js/prose.js` picks a form (tincture, snuff, plaster), a real but unsuitable process (cupellation, gold panning), and a school of cure, which decides what the remedy actually does: bring the complaint on, swap it for another, put it off until Michaelmas, move it to the other leg. The history, trial, cautions and testimonial follow from that, so the page keeps to one story.
5. `js/app.js` drafts the entry forty times and keeps the one least like what you have just been reading.

## Adding to it

- **More jokes** go in `js/prose.js`, which is mostly lists of sentences. The two rules are at the top: mark whatever is real, and let fiction happen only to invented people.
- **More ideas, trades, complaints and orchids** go in `js/almanac.js`. They are Wikidata numbers with a name beside them. A complaint may be followed by other words for the same thing, which is how a stubbed toe finds its way to bruises. The everyday ones are only for the index, and never come up at random.
- **What counts as grave** is a list in `js/words.js`, and so is what gets a plain answer when somebody is asked what ails them. The answers themselves are in `js/app.js`.
- `js/binder.js` makes the EPUB.

## The 2018 version

This began as Sage Ross’s entry for [NaNoGenMo 2018](https://github.com/NaNoGenMo/2018), the month for writing a program that writes a novel. `encyclopedia.rb`, `sparql.rb` and `primitive.rb` are that version. It ran once, on your own machine, with one sentence per entry, `primitive` for the pictures and pandoc for the binding:

```ruby
load 'encyclopedia.rb'
Encyclopedia.new.generate(100, true)
```

One copy survives in `output/`: 100 entries and about 3,000 words.

## Sources

Facts come from [Wikidata](https://www.wikidata.org/) (CC0) and, for where a plant grows, the opening sentences of [Wikipedia](https://en.wikipedia.org/). Pictures come from [Wikimedia Commons](https://commons.wikimedia.org/). Each is credited beside its plate, and the plate may be reused on the same terms as the picture. Colour names are Patrick Syme’s, with swatch values from [color-name-lists](https://github.com/meodai/color-name-lists). The fonts are Besley, Old Standard and eight signs from Junicode, all under the [SIL Open Font License](fonts/OFL.txt).

The photograph behind the plate above is by [KENPEI](https://commons.wikimedia.org/wiki/User:KENPEI), [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

None of it is medicine.
