/* Prose: writes an entry from a dossier of real things.
 *
 * In 2018 every entry was one sentence with six holes in it. The holes are still here (an
 * orchid, an idea, a trade, a complaint, a plant part, a process) but each entry now also
 * draws a school of cure, which decides what the remedy actually does. The history, the
 * trial, the cautions and the testimonial all follow from it, so the page keeps one story.
 *
 * Two rules for anything added below:
 *   1. Whatever is real is marked as real and links to where it can be checked.
 *   2. Real people only ever get real facts. Fiction happens to invented people.
 */
(function (book) {
  'use strict';

  const { titleCase, named, capital, plural, them, article, unique, place, upon, genitive, meaning, roman } = book.words;

  // A piece of text is an array of strings and marked spans, { text, real?, note?, em?, sign? }.
  // `say` builds one from a template literal, so that the prose below can be read as prose.
  const say = (parts, ...slots) => parts.flatMap((s, i) => (i < slots.length ? [s, slots[i]] : [s])).flat(9).filter((s) => s !== '' && s != null).map((s) => (typeof s === 'number' ? String(s) : s));
  const em = (text) => ({ text, em: true });
  const real = (text, url, note) => ({ text, real: url, note });
  const wikipedia = (title) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;

  const first = (piece) => {
    const [head, ...rest] = [piece].flat(9);
    return typeof head === 'string' ? [capital(head), ...rest] : [{ ...head, text: capital(head.text) }, ...rest];
  };
  const plain = (piece) => [piece].flat(9).map((s) => (typeof s === 'string' ? s : s.text)).join('');

  // ---- Chance ------------------------------------------------------------------------

  // The same seed always gives the same entry, which is what makes a page linkable.
  function Chance(seed) {
    let h = 1779033703 ^ seed.length;
    for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    const next = () => {
      h = (h + 0x6d2b79f5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next(); // neighbouring seeds start out alike
    const int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
    const shuffle = (items) => {
      const a = [...items];
      for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    };
    return { next, int, shuffle, pick: (a) => a[int(0, a.length - 1)], odds: (p) => next() < p };
  }

  // ---- What it is --------------------------------------------------------------------

  // The first fifteen are the 2018 medicine names, tidied.
  const FORMS = [
    { name: 'Essence of', short: 'Essence', latin: 'Essentia', kind: 'liquid' },
    { name: 'Balm of', short: 'Balm', latin: 'Balsamum', kind: 'salve' },
    { name: 'Tincture of', short: 'Tincture', latin: 'Tinctura', kind: 'liquid' },
    { name: 'Distilled', short: 'Distillate', latin: 'Aqua', kind: 'liquid', process: 'distillation' },
    { name: 'Draught against', short: 'Draught', latin: 'Haustus', kind: 'liquid', against: true },
    { name: 'Extract of', short: 'Extract', latin: 'Extractum', kind: 'liquid' },
    { name: 'Concentrated', short: 'Concentrate', latin: 'Liquor', kind: 'liquid' },
    { name: 'Oil of', short: 'Oil', latin: 'Oleum', kind: 'oil' },
    { name: 'Fermented', short: 'Ferment', latin: 'Vinum', kind: 'liquid', process: 'fermentation' },
    { name: 'Twice-Distilled', short: 'Distillate', latin: 'Aqua bis destillata', kind: 'liquid', process: 'double distillation' },
    { name: 'Juice of', short: 'Juice', latin: 'Succus', kind: 'liquid' },
    { name: 'Vapour of', short: 'Vapour', latin: 'Vapor', kind: 'vapour' },
    { name: 'Reduction of', short: 'Reduction', latin: 'Rob', kind: 'liquid' },
    { name: 'Draught against', short: 'Draught', latin: 'Haustus', kind: 'liquid', against: true },
    { name: 'Tincture of', short: 'Tincture', latin: 'Tinctura', kind: 'liquid' },
    { name: 'Syrup of', short: 'Syrup', latin: 'Syrupus', kind: 'liquid' },
    { name: 'Liniment of', short: 'Liniment', latin: 'Linimentum', kind: 'oil' },
    { name: 'Elixir of', short: 'Elixir', latin: 'Elixir', kind: 'liquid' },
    { name: 'Powder of', short: 'Powder', latin: 'Pulvis', kind: 'powder' },
    { name: 'Snuff of', short: 'Snuff', latin: 'Pulvis sternutatorius', kind: 'powder' },
    { name: 'Plaster of', short: 'Plaster', latin: 'Emplastrum', kind: 'plaster' },
    { name: 'Electuary of', short: 'Electuary', latin: 'Electuarium', kind: 'paste' },
    { name: 'Vinegar of', short: 'Vinegar', latin: 'Acetum', kind: 'liquid' },
    { name: 'Cordial of', short: 'Cordial', latin: 'Cordiale', kind: 'liquid' },
    { name: 'Infusion of', short: 'Infusion', latin: 'Infusum', kind: 'liquid' },
  ];

  const LOOKS = {
    liquid: [
      (e) => say`a thin, cloudy liquor of ${e.colour}`,
      (e) => say`a clear liquor of ${e.colour}`,
      (e) => say`a heavy, slow liquor of ${e.colour}`,
      (e) => say`a liquor of ${e.colour} that clouds when looked at`,
      (e) => say`a liquor of ${e.colour} with a skin on it`,
      (e) => say`a liquor of ${e.colour} that settles the moment it is needed`],
    oil: [
      (e) => say`a heavy oil of ${e.colour}`,
      (e) => say`a thin, restless oil of ${e.colour}`,
      (e) => say`an oil of ${e.colour} that will not mix with anything, including oil`],
    salve: [
      (e) => say`a stiff salve of ${e.colour}`,
      (e) => say`a salve of ${e.colour}, about as firm as cold porridge`],
    vapour: [
      (e) => say`a low vapour of ${e.colour}`,
      (e) => say`a vapour of ${e.colour} that keeps to the corners of the room`],
    powder: [
      (e) => say`a coarse powder of ${e.colour} that squeaks underfoot`,
      (e) => say`a powder of ${e.colour}, so light that it must be weighed with the windows shut`],
    plaster: [
      (e) => say`a thick plaster of ${e.colour} on brown paper`,
      (e) => say`a plaster of ${e.colour} spread on calico`],
    paste: [
      (e) => say`a stiff paste of ${e.colour}`,
      (e) => say`a paste of ${e.colour} that keeps the print of a thumb`],
  };

  const SMELLS = ['wet slate', 'a closed library', 'pencil shavings', 'other people’s coats', 'the inside of a cello', 'candles just put out', 'hot dust on a lamp', 'a railway platform in the rain', 'new rope', 'a school in August', 'pears', 'cold tea', 'the sea, a long way off', 'solder and burnt sugar', 'an umbrella stand', 'chalk', 'horses', 'somebody else’s kitchen', 'paraffin', 'a tent put away damp', 'nothing at all, strongly'];

  // `many` parts take a plural verb. A `snag` is a difficulty the apothecary should know about.
  const PARTS = [
    { name: 'pseudobulbs', many: true }, { name: 'pseudobulbs', many: true }, { name: 'aerial roots', many: true }, { name: 'leaves', many: true },
    { name: 'lip', at: 'Labellum (botany)' }, { name: 'column', at: 'Column (botany)' }, { name: 'velamen', at: 'Velamen' }, { name: 'flower-spikes', many: true }, { name: 'bracts', many: true }, { name: 'rhizome', at: 'Rhizome' },
    { name: 'pollinia', many: true, at: 'Pollinium' },
    { name: 'seed', at: 'Orchidaceae', snag: 'A single capsule may hold a million seeds, each lighter than the act of counting it.' },
    { name: 'spur', snag: 'Not every orchid has a spur. Those that have should be asked first.' },
    { name: 'trunk', snag: 'Orchids have no trunk. The older receipts insist on it all the same, and the apothecary is expected to make an arrangement.' },
    { name: 'bark', snag: 'The orchid has no bark, and most houses buy it in.' },
    { name: 'stomata', many: true, at: 'Stoma', snag: 'Stomata are holes, and should be packed loosely.' },
    { name: 'leaf scars', many: true, snag: 'A leaf scar is the place where a leaf used to be. Pick carefully.' },
    { name: 'thylakoids', many: true, at: 'Thylakoid', snag: 'The thylakoids cannot be seen without an electron microscope, and the older receipts call for a pound of them.' },
    { name: 'root hairs', many: true, at: 'Root hair' }, { name: 'cuticle', at: 'Plant cuticle' }, { name: 'vascular bundles', many: true, at: 'Vascular bundle' },
  ];

  // ---- How it is made ----------------------------------------------------------------

  // Real methods of separation, nearly all of them meant for something else. The first
  // thirteen are the ones the 2018 version knew.
  const PROCESSES = {
    'recrystallisation': { at: 'Recrystallization (chemistry)', needs: ['Hot spirit'], how: [
      (e) => say`Dissolve in hot spirit, filter, and leave in a cold room where nobody slams doors. Needles of ${e.V} form overnight. If plates form instead, somebody has been in.`] },
    'distillation': { at: 'Distillation', needs: ['Rain-water'], how: [
      (e) => say`Put the ${e.P} in a copper still with rain-water enough to float ${e.Pit}, and heat until the neck begins to drip. What comes over first is water. What comes over second is ${e.V}. What comes over third is the still.`] },
    'adsorption': { at: 'Adsorption', needs: ['Bone charcoal'], how: [
      (e) => say`Stir the juice with bone charcoal, which takes up the ${e.V} and will not give it back. There is nothing for it but to use the charcoal.`] },
    'filtration': { at: 'Filtration', needs: ['Felt, one yard'], how: [
      (e) => say`Pass the pulp through linen, then through felt, and then through linen again, to find out what the felt was keeping back.`] },
    'syneresis': { at: 'Syneresis (chemistry)', needs: ['Isinglass'], how: [
      (e) => say`Boil down to a jelly, turn it out on a plate, and wait. In a day or two the jelly begins to weep of its own accord. Collect the tears. Do not ask it what the matter is.`] },
    'decatation': { at: 'Decatising', needs: ['Woollen cloth, one ell'], how: [
      (e) => say`Roll the ${e.P} in a length of wool and steam on a perforated drum for a quarter of an hour, as if finishing broadcloth. The orchid comes out no different. The ${e.V} is now in the cloth, which is wrung out.`] },
    'gold cyanidation': { at: 'Gold cyanidation', needs: ['Gold, if any'], how: [
      (e) => say`Crush the ${e.P} and treat ${e.Pit} as gold ore. The cyanide is afterwards removed, with great care, by somebody else. There has never been any gold. What is left, and would in a mine be thrown on the heap, is ${e.V}.`] },
    'extraction': { at: 'Extraction (chemistry)', needs: ['Strong spirit'], how: [
      (e) => say`Steep in strong spirit for forty days in a stoppered jar, turning the jar at noon. By the fortieth day the spirit will have turned ${e.colour}, and the ${e.P} will merely be damp.`] },
    'liquid–liquid extraction': { at: 'Liquid–liquid extraction', needs: ['Olive oil'], how: [
      (e) => say`Shake the juice with its own volume of olive oil and let it stand. Two layers form, and the ${e.V} is in one of them. The older authorities say the upper and the newer the lower. A careful apothecary bottles both.`] },
    'cupellation': { at: 'Cupellation', needs: ['Lead'], how: [
      (e) => say`Melt with lead in a cup of bone-ash and blow air across it until the lead has gone. There is a flash, which assayers call the brightening and which is the only enjoyable part of the process. A bead of ${e.V} remains, about the size of a lentil.`] },
    'desorption': { at: 'Desorption', needs: ['A thin stream of air'], how: [
      (e) => say`The ${e.V} is there already. The art is in getting the ${e.P} to let go of it. Warm gently in a thin stream of air. Threats have been tried.`] },
    'electrofiltration': { at: 'Electrofiltration', needs: ['A cat, or a battery'], how: [
      (e) => say`Filter the pulp between two electrodes. Before the battery was invented this was done with a stick of amber and a cat, and purists say it still should be.`] },
    'centrifugation': { at: 'Centrifugation', needs: ['Rope, four yards'], how: [
      (e) => say`Put the ${e.P} in a bucket on four yards of rope and swing it overhead until the ${e.V} has collected at the bottom. The larger houses have a machine for this. The bucket gives a better flavour.`] },
    'winnowing': { at: 'Winnowing', needs: ['A light wind'], how: [
      (e) => say`Dry, thresh, and throw up in a light wind. The ${e.V}, which weighs almost nothing, is carried off to leeward, where an apprentice should be waiting with a sheet.`] },
    'sublimation': { at: 'Sublimation (phase transition)', needs: ['A goose feather'], how: [
      (e) => say`Heat dry in a closed dish. The ${e.V} goes straight from solid to vapour without stopping to be a liquid, and settles on the lid as a faint bloom. Take it off with a feather.`] },
    'froth flotation': { at: 'Froth flotation', needs: ['Pine oil and a little soap'], how: [
      (e) => say`Grind with water, pine oil and a little soap, and blow air through. The ${e.V} clings to the bubbles and rides over the lip of the tank, while the orchid sinks. Skim at once, as it does not care to be kept waiting.`] },
    'elutriation': { at: 'Elutriation', needs: ['A slow stream'], how: [
      (e) => say`Hold in a slow upward current of water, which carries off everything lighter than ${e.V}. This turns out to be everything.`] },
    'dialysis': { at: 'Dialysis (chemistry)', needs: ['A bladder'], how: [
      (e) => say`Hang the juice in a bladder in running water. After a week, whatever was able to leave has left. The ${e.V} is still there, being too large and too settled in its ways.`] },
    'chromatography': { at: 'Chromatography', needs: ['Blotting-paper'], how: [
      (e) => say`Let the juice climb a strip of blotting-paper. It parts into bands: one of ${e.colour}, one of ${e.colour2}, and highest of all a third with no colour, which can be found only by asking people how they feel when they look at it. Cut that one out.`] },
    'solar evaporation': { at: 'Salt evaporation pond', needs: ['Sun'], how: [
      (e) => say`Set out in shallow pans in full sun, as for sea-salt, and rake once a week. In ${e.town()} this took nine years.`] },
    'magnetic separation': { at: 'Magnetic separation', needs: ['A lodestone'], how: [
      (e) => say`Dry, powder, and draw a lodestone through it. Nothing sticks. Whatever has not stuck is ${e.V}.`] },
    'enfleurage': { at: 'Enfleurage', needs: ['Cold lard'], how: [
      (e) => say`Press the ${e.P} into cold lard between sheets of glass, and change ${e.Pit} daily until the lard has learned all it can.`] },
    'flocculation': { at: 'Flocculation', needs: ['White of one egg'], how: [
      (e) => say`Stir in the white of an egg. The ${e.V} clots, sulks for an hour near the surface, and is on the bottom by morning.`] },
    'decantation': { at: 'Decantation', needs: ['Patience'], how: [
      (e) => say`Crush in water and leave it alone. This is the whole of the method, and the part that apprentices find hardest. Pour off the top.`] },
    'zone melting': { at: 'Zone melting', needs: ['A ring of hot wire'], how: [
      (e) => say`Cast the juice into a rod and pass a hot ring along it, always in the same direction. The impurities are swept to the far end, which is cut off and sold in ${e.town()}.`] },
    'gold panning': { at: 'Gold panning', needs: ['A shallow pan'], how: [
      (e) => say`Swirl in a shallow pan in a cold stream. ${e.V} is heavier than gravel and lighter than gold, and most people stop too soon.`] },
    'fermentation': { at: 'Fermentation', only: true, needs: ['A crust of yesterday’s bread'], how: [
      (e) => say`Bruise the ${e.P}, add honey and a crust of yesterday’s bread, and stand by the stove. It will work for nine days. On the tenth it should be told to stop.`] },
    'double distillation': { at: 'Distillation', only: true, needs: ['Rain-water'], how: [
      (e) => say`Distil, admire, and distil again. The second distillation removes whatever it was that the first was for.`,
      (e) => say`Distil once for strength and once for safety. The two cancel, and the bottle should be labelled to say so.`] },
  };

  const TREATED = ['bruised', 'sliced', 'picked dry', 'well washed', 'cut small', 'picked before noon', 'picked in a temper', 'counted twice', 'chosen with care', 'chosen without care'];

  // Most of these were once on real druggists’ shelves.
  const ADJUNCTS = [
    ['Rose-water', 'oz', 2], ['Treacle', 'dr', 3], ['Liquorice root', 'dr', 2], ['Gum arabic', 'dr', 1], ['Syrup of violets', 'oz', 1], ['Orris root', 'dr', 1],
    ['Burnt hartshorn', 'scr', 2], ['Crabs’ eyes, prepared', 'scr', 1], ['Dragon’s blood (a resin)', 'gr', 9], ['Vinegar of squills', 'dr', 2], ['Barley-water', 'oz', 6],
    ['Sugar, to deceive', 'oz', 1], ['Old claret', 'oz', 4], ['Candied peel', 'dr', 4], ['Unicorn’s horn (failing this, narwhal)', 'scr', 1], ['Sealing-wax', 'gr', 4], ['One fig', null, 0], ['Oyster shell, washed', 'dr', 2], ['Salt', 'gr', 6], ['Cochineal, for confidence', 'gr', 3],
  ];

  const MIX = ['Mix, and stand well back.', 'Mix with a bone spoon, sunwise.', 'Mix, strain, and mix again.', 'Mix, and say nothing about it.', 'Mix until it stops.', 'Mix. Let nobody taste it who is not being paid.', 'Mix, and divide into twelve, or into eleven if tasting.', 'Mix in a room without clocks.'];

  const DOSE = {
    liquid: ['one wineglass at noon, standing.', 'three drops in cold tea, on alternate Thursdays.', 'a tablespoon at bedtime, and another if woken.', 'a thimble before meals, or instead of them.', 'a teaspoon every hour until somebody objects.', 'twice daily until finished, by either party.', 'once, and then we shall see.'],
    oil: ['rub in well, starting with the feet and stopping when spoken to.', 'apply to the affected part, or to a drawing of it.', 'warm, and work into the shoulders by candlelight.', 'to be rubbed on the chest at night. Any chest will do.'],
    salve: ['spread thinly on the temples. Not on toast.', 'apply to the affected part, or to a drawing of it.', 'as much as will cover a florin, on each knee.'],
    vapour: ['breathe in once and out twice.', 'inhale from a bowl under a towel, thinking of nothing.', 'uncork in a closed room, and leave. Return on Tuesday.'],
    powder: ['as much as will lie on a sixpence, dry, on the tongue.', 'a pinch in each shoe.', 'dust lightly over the patient and leave a window open.'],
    plaster: ['apply warm between the shoulders. Remove by degrees, over years.', 'to the soles of the feet at night, in thick socks.'],
    paste: ['a piece the size of a hazelnut, chewed.', 'a piece the size of a walnut. If the patient cannot say how big a walnut is, a piece the size of a hazelnut.'],
  };

  // ---- What it does ------------------------------------------------------------------

  // The 2018 remedies were all “for inducing” their disease. That turned out to be one
  // school of medicine among several.
  //
  // A complaint may be singular or plural (“gout”, “chilblains”), so nothing here lets one
  // govern a present-tense verb.
  const UNTIL = ['the harvest is in', 'the second Tuesday in March', 'the patient is abroad', 'Michaelmas', 'the house is sold', 'a quieter week', 'after the wedding'];
  const SIGHTS = ['the harbour', 'the cathedral', 'the gasworks', 'the lighthouse', 'the town hall', 'the old bridge', 'the corn exchange'];

  const SCHOOLS = [
    { key: 'induces', weight: 4, given: (e) => say`to bring on ${e.M}`,
      action: [
        (e) => say`It is no use asking ${e.R} to relieve ${e.M}. ${first(e.R)} brings ${e.Mit} on, promptly and in full, on the principle that a patient who has a thing can no longer catch it.`,
        (e) => say`The action is the reverse of what most patients expect. Taken in good health, ${e.R} produces ${e.M} by the evening. Patients who have ${e.Mit} already notice no change, and are usually the better pleased.`,
        (e) => say`The word ${em('cure')} is traditional. ${first(e.R)} induces ${e.M}, which it does better than anything else on the shelf, and there has always been a steady demand from people with engagements they would rather not keep.`],
      trial: [
        (e) => say`At ${e.town()} in ${e.yt}, ${e.n} ${e.Ts} in good health were given ${e.R} at breakfast. By supper none of them was in good health, and the report calls this a complete success.`,
        (e) => say`The infirmary at ${e.town()} tried it on ${e.n} volunteers in ${e.yt}, and had to borrow beds.`],
      caution: [
        (e) => say`Do not repeat the dose. It will not be necessary, and the patient will have begun to ask questions.`,
        (e) => say`Not to be given to anybody who is needed.`],
      witness: [
        (e) => say`I had never had ${e.M} in my life. One dose, and I have not been without ${e.Mit} since.`,
        (e) => say`My employer did not believe in ${e.M}. He does now. We took it together.`,
        (e) => say`I asked for something for my ${e.M}, and was given exactly that.`] },

    { key: 'exchanges', weight: 2, given: (e) => say`for ${e.M}, which it exchanges for ${e.M2}`,
      action: [
        (e) => say`${first(e.R)} does not abolish ${e.M}. It trades ${e.Mit}, at about par, for ${e.M2}, and patients are advised to read up on ${e.M2} beforehand.`,
        (e) => say`What leaves the patient as ${e.M} is back within the week as ${e.M2}. A second course turns it into ${e.M} again. There is seldom a third, as by then most people have formed a preference.`],
      trial: [
        (e) => say`Of ${e.n} patients treated at ${e.town()} in ${e.yt}, all lost their ${e.M} and all acquired ${e.M2}. The hospital declared the books balanced.`],
      caution: [
        (e) => say`Anyone who has ${e.M2} already should be warned that they will have ${e.M2it} twice.`,
        (e) => say`No refunds are given, though a third complaint can sometimes be arranged.`],
      witness: [
        (e) => say`It has taken my ${e.M} clean away. I should like ${e.Mit} back.`,
        (e) => say`I would not say better. I would say different.`] },

    { key: 'removes', weight: 2, given: (e) => say`for ${e.M}, which it removes to whoever is standing nearest`,
      action: [
        (e) => say`The complaint leaves the patient within the hour and settles on the nearest bystander. The range has been measured at eleven feet in still air.`,
        (e) => say`Nothing is destroyed. Under ${e.R} a case of ${e.M} simply passes to the next person in the room, who is seldom told.`],
      trial: [
        (e) => say`The ${e.town()} trial of ${e.yt} was abandoned when somebody noticed that the patients were well and the doctors were not.`],
      caution: [
        (e) => say`Not to be taken in church, on ferries, or by one of a pair of twins.`,
        (e) => say`To be taken out of doors.`],
      witness: [
        (e) => say`I have been perfectly well since Easter. I cannot say the same for my brother-in-law.`,
        (e) => say`It worked beautifully, and we are looking for a new cook.`] },

    { key: 'postpones', weight: 2, given: (e) => say`for ${e.M}, which it puts off until ${e.until}`,
      action: [
        (e) => say`${first(e.R)} does not cure ${e.M}. It makes an appointment for ${e.Mit}. The complaint comes back when it said it would, punctually, and with interest at about four per cent.`,
        (e) => say`The complaint withdraws until ${e.until}, and then presents itself again as if nothing had been said.`],
      trial: [
        (e) => say`The ${e.town()} trial began in ${e.yt} and is expected to report shortly.`],
      caution: [
        (e) => say`Keep a diary.`,
        (e) => say`A second postponement should never be taken to cover the first. Several old families were ruined this way.`],
      witness: [
        (e) => say`I am putting off my ${e.M} until the children are grown.`,
        (e) => say`I had clean forgotten about it, and there it was on the step.`] },

    { key: 'displays', weight: 1.5, given: (e) => say`in ${e.M}, which it makes visible at a distance`,
      action: [
        (e) => say`${first(e.R)} leaves ${e.M} exactly as before, but makes ${e.Mit} plain to everybody else in the room. Many sufferers say that this is all they ever wanted.`],
      trial: [
        (e) => say`Observers posted across the harbour at ${e.town()} in ${e.yt} picked out nine cases in ten by eye.`],
      caution: [
        (e) => say`Not advised before weddings.`],
      witness: [
        (e) => say`Nobody believed me before. Now they cross the road.`,
        (e) => say`At last my husband has stopped saying it is the stairs.`] },

    { key: 'reconciles', weight: 2, given: (e) => say`for ${e.M}, to which it reconciles the patient`,
      action: [
        (e) => say`After the third dose nothing whatever has happened to the ${e.M}, but the patient speaks of ${e.Mit} warmly.`,
        (e) => say`${first(e.R)} works on the patient and leaves the complaint alone. By the end of a week the two are generally on good terms.`],
      trial: [
        (e) => say`Asked at the start whether they would part with their ${e.M}, all ${e.n} patients at ${e.town()} said yes. Asked again afterwards, most of them wanted to know what was being offered.`],
      caution: [
        (e) => say`Relatives should be warned to expect anecdotes.`],
      witness: [
        (e) => say`I would not be without it now. We call it Harold.`,
        (e) => say`It is company.`] },

    { key: 'doctors', weight: 1.5, given: (e) => say`for ${e.M}, of which it cures whoever gives it`,
      action: [
        (e) => say`The benefit goes to the wrong end of the spoon. ${first(e.R)} cures ${e.M} in the person who gives it, and does nothing at all for the person who gets it. This accounts for the readiness of ${e.Ts} to nurse strangers.`],
      trial: [
        (e) => say`The ${e.n} patients at ${e.town()} in ${e.yt} were unchanged. The four nurses had never looked better.`],
      caution: [
        (e) => say`It cannot be given to oneself. Patients who pour their own dose receive both effects, which cancel.`],
      witness: [
        (e) => say`I took it for a year with no result whatever. My doctor is eighty and has taken up fencing.`] },

    { key: 'prevents', weight: 1.5, given: (e) => say`against ${e.M}, which it prevents in persons not otherwise at risk`,
      action: [
        (e) => say`As a preventive ${e.R} has never failed, provided it is given only to people who were not going to get ${e.M} in any case. Apparent failures have been traced, without exception, to the patient.`],
      trial: [
        (e) => say`Of ${e.n} ${e.Ts} dosed at ${e.town()} in ${e.yt}, none developed ${e.M}. Nor did the ${e.n} who were given nothing, but the committee did not think this relevant.`],
      caution: [
        (e) => say`Of no use to anyone who needs it.`],
      witness: [
        (e) => say`Forty years I have taken it, and never once had ${e.M}. My neighbour has never had ${e.Mit} either, but he has no idea why.`] },

    { key: 'unmakes', weight: 1.5, given: (e) => say`for ${e.M}, which it cures retrospectively`,
      action: [
        (e) => say`The patient is not made well so much as found always to have been well. The ${e.M} will be struck from the record, together with any sympathy received.`],
      trial: [
        (e) => say`The ${e.town()} trial of ${e.yt} is difficult to describe. By the end of it none of the ${e.n} patients had ever been ill, and it was ruled that there had been no trial.`],
      caution: [
        (e) => say`Settle all medical bills before the second dose. Afterwards they cannot be explained.`],
      witness: [
        (e) => say`What ${e.M}?`] },

    { key: 'local', weight: 1.5, given: (e) => say`for ${e.M}, which it cures completely within sight of ${e.sight}`,
      action: [
        (e) => say`The cure holds for exactly as long as the patient can see ${e.sight}, and not a step farther. This has done a great deal for the boarding-houses.`],
      trial: [
        (e) => say`In ${e.yt}, ${e.n} patients were discharged as cured on a Friday, and readmitted from the railway station the same afternoon.`],
      caution: [
        (e) => say`Avoid fog.`],
      witness: [
        (e) => say`I am in splendid health, and have not left the window since ${e.yt}.`] },

    { key: 'horses', weight: 1, given: (e) => say`for ${e.M} in horses`,
      action: [
        (e) => say`Though sold for human use, ${e.R} acts only on horses, which seldom have ${e.M} but seem to appreciate the attention.`],
      trial: [
        (e) => say`At ${e.town()} in ${e.yt} it was given to ${e.n} ${e.Ts} and as many horses. The horses were discharged.`],
      caution: [
        (e) => say`Anybody likely to be mistaken for a horse should say so before the second dose.`],
      witness: [
        (e) => say`I cannot speak for myself, but the horse is a different animal.`] },

    { key: 'improves', weight: 1.5, given: (e) => say`in ${e.M}, which it improves`,
      action: [
        (e) => say`What improves is the ${e.M}, not the patient. A full course gives an altogether finer case: better defined, more regular in its habits, and suitable for teaching.`],
      trial: [
        (e) => say`At the ${e.town()} exhibition of ${e.yt}, a case of ${e.M} raised on ${e.R} took second prize. The first went to a marrow.`],
      caution: [
        (e) => say`Patients who do not wish to be exhibited should say so in writing.`],
      witness: [
        (e) => say`Professors came from as far away as ${e.town()} to look at it. One of them wept.`] },

    { key: 'hastens', weight: 1.5, given: (e) => say`for ${e.M}, which it gets over with in an afternoon`,
      action: [
        (e) => say`${first(e.R)} compresses the entire course of ${e.M} into about forty minutes. They are said to be very full ones.`],
      trial: [
        (e) => say`The ${e.town()} trial of ${e.yt} began at two and was finished by tea. Nobody present would discuss it.`],
      caution: [
        (e) => say`Clear the afternoon, and take up the good rug.`],
      witness: [
        (e) => say`I had been told to expect years of it. I was home by five.`] },

    { key: 'argues', weight: 1.5, given: (e) => say`for ${e.M}, which it persuades to leave`,
      action: [
        (e) => (e.form.against
          ? say`${first(e.R)} does not attack the complaint. It takes away the ${e.V} on which the ${e.M} had been relying. Finding itself without a case, the complaint generally goes.`
          : say`${first(e.R)} does not attack the complaint. The ${e.V} in it puts the case for leaving, and in about half of patients the ${e.M} will concede.`)],
      trial: [
        (e) => say`In ${e.yt} the infirmary at ${e.town()} recorded nineteen cures, sixteen failures, and five cases in which the ${e.M} had asked for time to consider.`],
      caution: [
        (e) => say`The patient should not join in.`],
      witness: [
        (e) => say`I had the room below. It went on until three, and then it was very quiet.`] },

    { key: 'divides', weight: 1.5, given: (e) => say`for ${e.M}, which it divides equally among the household`,
      action: [
        (e) => say`Nothing is cured, but nobody has very much of it. A family of eight may take ${e.R} together and be left with an eighth part of ${e.M} each, which is hardly noticeable.`],
      trial: [
        (e) => say`At ${e.town()} in ${e.yt} one severe case was divided among ${e.n} ${e.Ts}, who reported a slight headache and sent in a bill.`],
      caution: [
        (e) => say`Guests should be told.`],
      witness: [
        (e) => say`We all have a little of it now. It has brought us closer together.`] },

    { key: 'renames', weight: 1.5, given: (e) => say`for ${e.M}, which it obliges doctors to call something else`,
      action: [
        (e) => say`No change is seen in the patient. The change is in the diagnosis: after a week of ${e.R} no two physicians will agree to call it ${e.M}, and after a fortnight none of them will call it anything.`],
      trial: [
        (e) => say`In ${e.yt} the hospital at ${e.town()} took in ${e.n} cases of ${e.M}, and sent home as many cases of something else.`],
      caution: [
        (e) => say`The patient should be careful what the doctor settles on.`],
      witness: [
        (e) => say`They tell me it was never ${e.M} at all. It still hurts in the same place.`] },

    { key: 'translates', weight: 1.5, given: (e) => say`for ${e.M}, which it moves to the other leg`,
      action: [
        (e) => say`The complaint is moved, by stages, to a part of the body where it is less in the way. The best that can be hoped for is ${e.M} in the left ear, and many have settled for the knee.`],
      trial: [
        (e) => say`At ${e.town()} in ${e.yt} the ${e.M} of ${e.n} patients had been got as far as the elbow when the money ran out.`],
      caution: [
        (e) => say`Patients should decide where they want it before they begin.`],
      witness: [
        (e) => say`I had it in the hat for a fortnight.`] },
  ];

  // What the idea has to do with it.
  const VIRTUES = [
    (e) => e.vDesc && say`What does the work is the ${e.V} (‘${e.vDesc}’), of which the ${e.P} ${e.many ? 'hold' : 'holds'} about two grains to the pound.`,
    (e) => say`All orchids contain some ${e.V}. Only in this one is it free.`,
    (e) => say`Pure ${e.V} has no colour and no smell, and is slightly heavier than it looks.`,
    (e) => say`An overdose is easily recognised: the patient begins to explain ${e.V}.`,
    (e) => e.vDesc && say`Patients report a sudden and complete understanding of ${e.V} (‘${e.vDesc}’), which has gone by the morning.`,
    (e) => say`${e.V} does not keep in tin. In glass it lasts about a year, and in conversation rather less.`,
    (e) => say`The ${e.V} settles on standing. Shake the bottle, and read the label again.`,
    (e) => e.vDesc && say`Readers new to ${e.V} will find it described as ‘${e.vDesc}’, which is also roughly how it tastes.`,
    (e) => say`Chemists have never isolated the ${e.V}, though they have isolated several ${e.Ts} who claimed to have seen it.`,
    (e) => say`How much ${e.V} a patient can stand depends on upbringing.`,
    (e) => say`The ${e.V} acts on the complaint, and the alcohol acts on the ${e.V}.`,
    (e) => say`Without the ${e.V} it would be soup.`,
  ];
  const ABSENCES = [
    (e) => say`It contains no ${e.V} whatever. It is the absence that does the work, and it is a very thorough absence.`,
    (e) => e.vDesc && say`It is meant for patients who have had too much ${e.V} (‘${e.vDesc}’), and for some who have merely heard about it.`,
    (e) => say`A patient with no ${e.V} to begin with will notice nothing. This is itself a useful test.`,
    (e) => say`It is the ${e.V} that has been left out, and patients are asked not to put it back.`,
    (e) => say`The ${e.V} that was taken out is sold separately.`,
  ];

  // ---- The plant ---------------------------------------------------------------------

  // What was going on when the plant was named, by the year in which it stopped.
  const ERAS = [
    [1770, ['when botany was mostly a matter of going outside', 'when the whole vegetable kingdom was expected to fit into two volumes']],
    [1830, ['when any gentleman with a hothouse could name an orchid, and several could not be stopped', 'when most orchids reached Europe dead, and were described accordingly', 'when it was thought unsporting to describe one that was still alive']],
    [1900, ['when orchids were changing hands in London at the price of a house', 'when people were being sent up trees on three continents to look for more', 'at the height of the orchid fever, for which nothing on this page is recommended', 'when no drawing-room was complete without one dying in the corner']],
    [1960, ['by which time botanists and apothecaries were no longer on speaking terms', 'by which time it was too late to do anything about it', 'by which time medicine had moved on and nobody had thought to tell the plant']],
    [2000, ['long after the trade in it had begun', 'by which time people had stopped asking', 'when most things the size of an orchid were thought to have been found']],
    [9999, ['which makes it younger than most of the people who say they were brought up on it', 'which has not stopped anybody claiming that their grandmother swore by it', 'by which time it could have been looked up']],
  ];

  const NAMING = [
    (e) => e.year && e.author && say`So named in ${e.year} by ${e.author}, ${e.era}.`,
    (e) => e.year && e.author && say`${e.author} published it under its present name in ${e.year}, ${e.era}.`,
    (e) => e.year && !e.author && say`It has gone by its present name since ${e.year}, ${e.era}.`,
    (e) => !e.year && e.author && say`It owes its present name to ${e.author}, and its reputation to other people.`,
  ];
  const EPITHET = {
    word: [
      (e) => say`${e.epithet} means ‘${e.gloss}’, and physicians of the older school prescribed accordingly.`,
      (e) => say`${e.epithet} means ‘${e.gloss}’. This is not thought to affect the dose.`,
      (e) => say`The second half of the name means ‘${e.gloss}’, which ${e.Ts} took personally.`,
      (e) => say`${e.epithet} means ‘${e.gloss}’. The patient need not be told.`],
    person: [
      (e) => say`${e.epithet} commemorates a person, not a property, and should not be used as a guide to dosage.`,
      (e) => say`The second half of the name honours a person. The plant has never commented.`],
    place: [
      (e) => say`${e.epithet} records a place, to which ${e.R} has never been successfully exported.`,
      (e) => say`The second half of the name is a place, and not, as many patients supposed, an instruction.`],
  };
  const COMMON = [
    (e) => say`Gardeners call it ${e.common}, and leave it at that.`,
    (e) => say`It is also called ${e.common}, mostly by people who have not had to swallow it.`,
    (e) => say`Its friends call it ${e.common}.`,
  ];
  const HOME = [
    (e) => e.range && e.plant.endemic && say`It grows ${e.range} and nowhere else, so every genuine bottle has come a long way.`,
    (e) => e.range && !e.plant.endemic && say`It grows ${e.range}, where it is not taken for anything.`,
    (e) => e.range && !e.plant.endemic && say`It grows ${e.range}, and will not be hurried.`,
    (e) => e.range && say`It grows ${e.range}, and would like to go on doing so.`,
    (e) => e.home && say`It is ${e.home}, where it is not taken for anything.`,
    (e) => e.home && say`It is ${e.home}, and every genuine bottle has come a long way.`,
    (e) => e.home && say`It is ${e.home}, and has not been consulted.`,
    (e) => e.home && say`It is ${e.home}, and is seldom at home to visitors.`,
    (e) => !e.range && !e.home && say`Wikidata does not say where it grows, and it seems better to admit this than to guess.`,
    (e) => !e.range && !e.home && say`Where it grows is a matter on which Wikidata is silent and ${e.Ts} are not.`,
  ];
  const COLOUR = [
    (e) => e.seen.length && say`The flower in the plate is ${e.colour}, which ${e.nomenclature} matches to ${e.seen[0]}. By the doctrine of signatures this ought to make it good for ${e.M}, though it takes some explaining.`,
    (e) => e.seen.length > 1 && say`The colour is ${e.colour}, for which ${e.nomenclature} gives ${e.seen[0]} and ${e.seen[1]}. For some years patients were offered the choice.`,
    (e) => e.seen.length && say`By the doctrine of signatures a plant shows on its face what it is good for. The older authorities looked at these flowers, which are ${e.colour}, and saw ${e.M} at once. Later ones have had to be told where to look.`,
  ];
  const STATUS = [
    [/critically|endangered|vulnerable/i, (e) => say`It is listed as ${e.status}, and should be left where it is. See ${em('Substitutes')}.`],
    [/near.threatened/i, (e) => say`It is listed as ${e.status}, which is as near as anybody should let it get.`],
    [/least.concern/i, (e) => say`It is listed as being of ${e.status}, a phrase the plant is understood to resent.`],
    [/data.deficient/i, (e) => say`It is listed as ${e.status}, which puts it on an equal footing with ${e.R}.`],
    [/extinct/i, (e) => say`It is listed as ${e.status}. Any bottle offered for sale is therefore either very old or something else.`],
  ];

  // ---- History -----------------------------------------------------------------------

  // The first six openings are the 2018 ones, grown up.
  const ORIGINS = [
    (e) => say`Known since antiquity, by which the trade means ${e.y1}.`,
    (e) => say`Revered since early modern times by ${e.Ts}, and since slightly later by their creditors.`,
    (e) => say`Rumoured to have been a component of pagan solstice rituals. The pagans, when asked, were vague.`,
    (e) => say`Valued initially as a varnish. It was ${e.Ts} who first took it internally, in ${e.y1}, and at the time it did them credit.`,
    (e) => say`Carried to the Old Continent in ${e.y1} by ${e.Ts}, as ballast.`,
    (e) => say`Discovered and forgotten countless times, most recently in ${e.y3}.`,
    (e) => say`First mentioned in the ${e.tome()} of ${e.who()} (${e.town()}, ${e.y1}), between a remedy for damp and a complaint about the printer.`,
    (e) => say`It was ${e.Ts} who found it. How ${e.Ts} came to be boiling orchids is not explained.`,
    (e) => say`Legend credits ${e.aT} of ${e.town()} who mistook the ${e.P} for supper.`,
    (e) => say`Nobody admits to discovering it. The earliest receipt, dated ${e.y1}, is signed ‘${first(e.aT)}’, and the signature has been crossed out.`,
    (e) => say`${e.who()} is said to have had it from a dying ${e.T} in ${e.y1}. The ${e.T} recovered and asked for it back.`,
    (e) => say`The discovery was announced at ${e.town()} in ${e.y1}, denied at ${e.town()} the same week, and patented by both the year after.`,
    (e) => say`Its origin is disputed between ${e.town()} and ${e.town()}, each of which blames the other.`,
    (e) => e.tDesc && say`It belongs to ${e.Ts} (${e.aT}, for those who have not met one: ‘${e.tDesc}’), who had it by ${e.y1} and never said how.`,
    (e) => say`Invented in ${e.y1} by ${e.who()}, to win an argument with ${e.aT}.`,
    (e) => say`The receipt was found in ${e.y1} behind a panel at ${e.town()}, where somebody had gone to some trouble to put it.`,
  ];
  const SPREAD = [
    (e) => say`By ${e.y2} no ${e.T} of any standing was without a bottle, and by ${e.y3} none was without a second.`,
    (e) => say`At ${e.town()} it was taxed first as a spirit, then as a relic, and finally as a window.`,
    (e) => say`Demand was such that in ${e.y2} the corporation of ${e.town()} employed four men to say that there was none left.`,
    (e) => say`For some years it was the only medicine that ${e.Ts} would accept in place of wages.`,
    (e) => say`In ${e.y2} the receipt was sold to a firm in ${e.town()}, which lost it.`,
    (e) => say`${e.who()} carried it to ${e.town()} in ${e.y2}, and was asked to carry it back.`,
    (e) => say`The guild of ${e.Ts} voted every member a bottle and a fortnight.`,
    (e) => say`A rival school under ${e.who()} held that it should be rubbed on the doctor.`,
    (e) => say`In ${e.y2} the faculty at ${e.town()} split over whether the ${e.P} should be picked by moonlight or merely in the dark.`,
    (e) => say`An attempt in ${e.y2} to make it out of tulips ruined several families.`,
    (e) => e.plant.year > e.y2 + 20 && say`That the plant itself had no name until ${e.year} held nobody up.`,
    (e) => say`It was banned at ${e.town()} in ${e.y2}, and sales there have never been better.`,
  ];
  const DECLINE = [
    (e) => say`It went out of use after ${e.y3}, when it was tried on somebody who kept notes.`,
    (e) => say`It went out with the ${e.Ts}.`,
    (e) => say`The last commercial batch was made at ${e.town()} in ${e.y3}, and is still for sale.`,
    (e) => say`It survives in some districts as a furniture polish.`,
    (e) => say`The pharmacopoeia of ${e.y3} lists it under ‘Other’.`,
    (e) => say`It was struck off the official list in ${e.y3}, put back the next year after representations from the ${e.Ts}, and has been struck off annually ever since.`,
    (e) => say`It is still given to ${e.Ts}, out of habit.`,
    (e) => say`Among ${e.Ts} an unopened bottle is still the usual present at a christening, and is usually returned.`,
    (e) => say`It survives in speech: to ‘take the ${e.form.short}’ is, among ${e.Ts}, to agree with somebody in order to be left alone.`,
    (e) => say`Since ${e.y3} it has been obtainable only from people who say they have never heard of it.`,
  ];

  const CAUTIONS = [
    (e) => say`Keep away from children, ${e.Ts} and direct sunlight.`,
    (e) => say`Stains linen, marble and the reputation.`,
    (e) => say`Should the patient begin to hum, the dose was too large.`,
    (e) => say`It does not agree with milk, iron or second opinions.`,
    (e) => say`May be taken with food, but not with the same food twice.`,
    (e) => say`Do not take while in charge of a ferry.`,
    (e) => say`Tie down the stopper.`,
    (e) => say`Not to be confused with the remedy for ${e.M2}, which comes in the same bottle.`,
    (e) => say`Store upright, and not beside anything of which you are fond.`,
    (e) => say`Some patients have reported feeling watched. This is normal, and they were.`,
    (e) => say`On no account read the label aloud.`,
    (e) => say`If swallowed by mistake, continue as if on purpose.`,
    (e) => say`The bottle should not be left alone with ${e.aT}.`,
  ];

  const CITES = real('CITES', wikipedia('CITES'), 'The whole orchid family is listed in the appendices of the Convention on International Trade in Endangered Species');
  const SUBSTITUTES = [
    (e) => say`International trade in wild orchids of every kind is controlled under ${CITES}, so the modern practitioner uses tap-water, with no loss of effect.`,
    (e) => say`Tap-water. It does exactly as much, and unlike the orchid it is not protected by ${CITES}.`,
    (e) => e.photo && say`A picture of the plant, held near the patient, has been found every bit as good. One is provided.`,
  ];

  // ---- Invented people and places they went -------------------------------------------

  // All of them were there by 1492, since things happen in them from then on.
  const TOWNS = ['Ghent', 'Leiden', 'Padua', 'Lübeck', 'Uppsala', 'Montpellier', 'Edinburgh', 'Malacca', 'Cartagena', 'Trieste', 'Bergen', 'Cádiz', 'Riga', 'Kraków', 'Smyrna', 'Norwich', 'Ragusa', 'Dresden', 'Basel', 'Palermo', 'Groningen', 'Penzance', 'Hull', 'Dundee', 'Cork', 'Aberdeen', 'Bruges', 'Lisbon', 'Antwerp', 'Genoa', 'Whitby', 'Leith', 'Ostend', 'Halifax', 'Tartu', 'Gdańsk'];
  const TITLES = ['Dr.', 'Dr.', 'Professor', 'Canon', 'Captain', 'Alderman', 'Sister', 'the Rev.', 'Madame', 'Brother', 'the Widow'];
  const GIVEN = ['Ambrose', 'Ottilie', 'Cornelius', 'Perpetua', 'Hepzibah', 'Lavinia', 'Barnabas', 'Clementia', 'Thaddeus', 'Septimus', 'Wilhelmina', 'Crispin', 'Euphemia', 'Lazarus', 'Horatio', 'Dorothea', 'Phineas', 'Leopold', 'Tobias', 'Rosamund', 'Casimir', 'Beatrix', 'Constance', 'Hieronymus', 'Mehitabel', 'Evander'];
  const SURNAMES = ['Quillfeather', 'Vandersloot', 'Oakapple', 'Thrupp', 'Pellicane', 'Marrowby', 'Stoatley', 'Zwickel', 'Hollowbread', 'Skelhorn', 'Achterbos', 'Loosemore', 'Sallowfield', 'Mossop', 'Brindlecombe', 'Ferrule', 'Wragg', 'Plumtree', 'Gorringe', 'Trubshaw', 'Lovibond', 'Cattermole', 'Cheeseright', 'Twelvetrees', 'Nettlefold', 'Rainbird', 'Birdwhistle', 'Haverstock'];
  const TOMES = ['Hortus Dubius', 'Herbarium Inutile', 'Compleat Apothecary, Abridged', 'Codex Vaporum', 'Reluctant Herbal', 'Materia Medica et Cetera', 'Short Way with Patients', 'Pharmacopœia for the Use of Ships', 'Invalid’s Almanack', 'Flora Improbabilis', 'Treatise on Boiling'];

  // ---- Composition -------------------------------------------------------------------

  // Wikidata's one-line descriptions, when they are worth quoting: short, and saying more
  // than “profession”.
  function quotable(text) {
    const d = (text || '')
      .replace(/^(?:historical |obsolete |archaic )?(?:profession|occupation)\s*[;:,]\s*/i, '')
      .replace(/^historical profession, /i, '').replace(/\.$/, '').trim();
    if (d.length > 118 || d.split(' ').length < 3 || /^(?:human disease|medical condition|type of |rare disease|wikimedia)/i.test(d)) return null;
    return d;
  }

  const UNITS = { oz: ['℥', 'ounce'], dr: ['ʒ', 'drachm'], scr: ['℈', 'scruple'], gr: ['gr.', 'grain'] };
  const COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const measure = (unit, n) => ({ text: `${UNITS[unit][0]} ${roman(n)}`, sign: true, note: `${COUNT[n]} ${UNITS[unit][1]}${n === 1 ? '' : 's'}` });
  const ENOUGH = { text: 'q.s.', note: 'quantum sufficit: as much as is needed' };
  const NOMENCLATURE = wikipedia('Werner’s Nomenclature of Colours'.replace('’', "'"));

  const LATIN = wikipedia('List of Latin and Greek words commonly used in systematic names');

  const join = (...sentences) => sentences.filter((s) => s && s.length).flatMap((s, i) => (i ? [' ', ...first(s)] : first(s)));

  // Write the entry for a dossier. The same dossier and seed always give the same page.
  function compose(dossier, seed) {
    const { orchid: plant, virtue, trade, malady, other, photo, colours } = dossier;
    const key = [...Object.values(dossier.ids), seed].join('.');
    // Each decision has its own run of luck, so that a fact going missing (or turning up)
    // changes the sentence it belongs to and leaves the others alone.
    const luck = (name) => Chance(`${name}/${key}`);
    const used = [];
    const e = {};

    // Take a line from a pool, passing over those that need a fact we do not have, and
    // note which it was so that the next entry can avoid it.
    const draw = (name, pool) => {
      for (const i of luck(name).shuffle(pool.keys())) {
        const text = pool[i](e);
        if (text && text.length) { used.push(`${name}:${i}`); return text; }
      }
      return [];
    };
    const choose = (name, items) => { const i = luck(name).int(0, items.length - 1); used.push(`${name}:${i}`); return items[i]; };
    const deal = (name, items) => { const left = luck(name).shuffle(items); return () => left.pop(); };

    const form = choose('form', FORMS);
    const processName = form.process || choose('process', Object.keys(PROCESSES).filter((k) => !PROCESSES[k].only));
    const process = PROCESSES[processName];
    const part = choose('part', PARTS);
    const school = (() => {
      let at = luck('school').next() * SCHOOLS.reduce((sum, s) => sum + s.weight, 0);
      return SCHOOLS.find((s) => (at -= s.weight) < 0) || SCHOOLS[0];
    })();
    used.push(`school:${school.key}`);

    const thing = (x, text) => real(text, x.url, x.desc ? `${x.label}: ${x.desc}` : x.label);
    const quoted = (x) => x.desc && real(x.desc, x.data, 'Wikidata’s own description');
    const shade = (c) => (c ? real(c.name, NOMENCLATURE, 'Measured from the picture, and matched to the nearest colour in Werner’s table') : 'no particular colour');
    const series = (items, more) => items.flatMap((x, i) => (i === 0 ? [x] : [i === items.length - 1 && !more ? ' and ' : ', ', x])).concat(more ? [' and elsewhere'] : []);

    const [genus, ...rest] = plant.name.split(' ');
    const epithet = rest.join(' '), sense = meaning(epithet);
    const bloom = colours?.bloom;
    const years = luck('years');
    const y1 = years.int(1492, 1760), y2 = y1 + years.int(14, 60), y3 = Math.max(y2 + 25, years.int(1848, 1957));
    const towns = deal('towns', TOWNS), titles = deal('titles', TITLES), given = deal('given', GIVEN), surnames = deal('surnames', SURNAMES), tomes = deal('tomes', TOMES);

    Object.assign(e, {
      plant, form, photo, many: part.many, y1, y2, y3, yt: years.int(Math.max(y2 + 5, 1790), Math.max(y3, 1850)),
      R: `the ${form.short}`, P: part.at ? real(part.name, wikipedia(part.at)) : part.name, Pit: part.many ? 'them' : 'it',
      V: thing(virtue, titleCase(virtue.label)), vDesc: quoted(virtue),
      T: thing(trade, trade.label), Ts: thing(trade, plural(trade.label)), aT: [`${article(trade.label)} `, thing(trade, trade.label)], tDesc: quoted(trade),
      M: thing(malady, malady.label), Mit: them(malady.label), M2: thing(other, other.label), M2it: them(other.label),
      epithet: { ...real(capital(epithet), plant.url), em: true }, gloss: sense?.gloss && real(sense.gloss, LATIN, 'Botanical Latin, or Greek'),
      year: plant.year && real(String(plant.year), plant.data, 'When this name was published, according to Wikidata'),
      author: plant.author && real(plant.author.label, plant.author.url, plant.author.desc),
      common: plant.common && [named(plant.common), real(titleCase(plant.common), plant.data, 'A common name, according to Wikidata')],
      range: plant.range?.length ? [`${upon(plant.range.map((r) => r.label))} `, ...series(plant.range.slice(0, 3).map((r) => real(place(r.label), plant.data, plant.endemic ? 'Endemic to, according to Wikidata' : 'Range, according to Wikidata')), plant.widespread)] : null,
      home: plant.home && real(plant.home.text, plant.home.url, 'According to Wikipedia'),
      status: plant.status && real(plant.status.label.toLowerCase().replace(/ (?:status|species)$/, ''), plant.status.url, 'Conservation status, according to Wikidata'),
      colour: shade(bloom), colour2: shade(colours?.all.find((c) => c.name !== bloom.name)),
      nomenclature: real('Werner’s Nomenclature', NOMENCLATURE, 'Patrick Syme, 1821: the colour chart Darwin took on the Beagle'),
      seen: bloom ? luck('seen').shuffle([bloom.animal, bloom.vegetable, bloom.mineral].filter(Boolean)).map((s) => say`‘${real(s, NOMENCLATURE, 'Quoted from Syme, 1821')}’`) : [],
      n: choose('n', ['forty', 'sixty', 'twenty-four', 'a hundred and twelve', 'thirty-six', 'two hundred', 'eleven', 'fifty-eight']),
      era: plant.year && choose(`era-${plant.year < 1830 ? 'old' : plant.year < 1900 ? 'mid' : 'new'}`, ERAS.find(([end]) => plant.year < end)[1]),
      until: choose('until', UNTIL),
      town: () => towns(), tome: () => em(tomes()), who: () => `${titles()} ${given()} ${surnames()}`,
    });
    e.sight = `${choose('sight', SIGHTS)} at ${towns()}`;

    // The definition.
    const O = { ...real(plant.name, plant.url, plant.desc), em: true };
    const by = real(processName, wikipedia(process.at), 'A real process, not normally used on orchids');
    const looks = draw('looks', LOOKS[form.kind]);
    const smell = choose('smell', SMELLS);
    // Nobody can be expected to know what koumpounophobia is, so the first mention explains.
    const { M, M2 } = e;
    const explain = (x, name) => {
      const what = x.desc?.length > 80 ? x.desc.split(/[,;:]/)[0] : x.desc;
      if (!/phobia$/i.test(x.label) || /^(?:acro|agora|arachno|claustro|techno)phobia$/i.test(x.label) || !what || what.length > 80 || !what.includes(' ')) return name;
      return say`${name} (‘${{ ...quoted(x), text: what }}’)`;
    };
    Object.assign(e, { M: explain(malady, M), M2: explain(other, M2) });
    const lede = draw('lede', [
      () => join(say`${looks}, got by ${by} from the ${e.P} of ${O}.`, say`It smells of ${smell}, and is given ${school.given(e)}.`),
      () => join(say`Got by ${by} from the ${e.P} of ${O}, and given ${school.given(e)}.`, say`It is ${looks}, and smells of ${smell}.`),
      () => join(say`A remedy of ${e.Ts}, made from the ${e.P} of ${O} by ${by}, and given ${school.given(e)}.`, say`It is ${looks}. The smell is of ${smell}.`),
      () => join(say`${looks}, smelling of ${smell}.`, say`It is made from the ${e.P} of ${O} by ${by}, and is given ${school.given(e)}.`),
    ]);
    Object.assign(e, { M, M2 });

    // The receipt.
    const scales = luck('scales');
    const receipt = {
      lines: [
        { what: say`${first(e.P)} of the orchid, ${choose('treated', TREATED)}`, much: measure('oz', scales.int(2, 9)) },
        { what: [process.needs[0]], much: ENOUGH },
        ...luck('adjuncts').shuffle(ADJUNCTS).slice(0, 2).map(([what, unit, n]) => ({ what: [what], much: unit ? measure(unit, n) : null })),
        { what: [e.V], much: form.against ? 'none' : scales.pick(['a trace', measure('gr', 2), measure('scr', 1), 'already present']) },
      ],
      mix: choose('mix', MIX),
      dose: choose(`dose-${form.kind}`, DOSE[form.kind]),
    };

    // The plant itself: true, apart from the asides.
    const threatened = /critically|endangered|vulnerable/i.test(plant.status?.label || '');
    const about = luck('about');
    const [tellName, tellHome, tellColour] = [about.odds(0.75), about.odds(0.4), about.odds(0.6)];
    const facts = join(
      draw('naming', NAMING),
      sense && (tellName || !e.common) ? draw(`epithet-${sense.kind}`, EPITHET[sense.kind]) : e.common ? draw('common', COMMON) : null,
      e.range || e.home || tellHome ? draw('home', HOME) : null,
      bloom && tellColour ? draw('colour', COLOUR) : null,
      plant.status && STATUS.find(([test]) => test.test(plant.status.label))?.[1](e),
    );

    const parts = {
      plant: ['The orchid', facts],
      making: ['To make it', join(part.snag && [part.snag], draw(`how-${processName}`, process.how), form.against && say`Throw the ${e.V} away. The Draught is what is left.`)],
      action: ['Action', join(draw(`action-${school.key}`, school.action), form.against ? draw('absence', ABSENCES) : draw('virtue', VIRTUES))],
      history: ['History', join(draw('origin', ORIGINS), draw('spread', SPREAD), draw('decline', DECLINE))],
      trial: ['On trial', join(draw(`trial-${school.key}`, school.trial))],
      cautions: ['Cautions', join(draw(`caution-${school.key}`, school.caution), draw('caution', CAUTIONS))],
      substitutes: ['Substitutes', join(draw('substitute', SUBSTITUTES))],
      witness: { witness: {
        words: draw(`witness-${school.key}`, school.witness),
        by: first(luck('byline').odds(0.7)
          ? say`${choose('style', ['Mrs.', 'Mr.', 'Miss', 'Capt.', 'the Rev.'])} ${String.fromCharCode(65 + luck('initial').int(0, 22))}. ${surnames()}, ${towns()}`
          : say`${choose('style', ['a retired', 'a former', 'a grateful'])} ${e.T}, ${towns()}`),
      } },
      receipt: { receipt },
    };
    const skip = luck('skip').pick(['trial', 'history', 'witness', 'none', 'none']);
    const order = luck('order').pick([
      ['plant', 'receipt', 'making', 'action', 'trial', 'history', 'cautions', 'witness', 'substitutes'],
      ['history', 'receipt', 'making', 'action', 'plant', 'trial', 'witness', 'cautions', 'substitutes'],
      ['action', 'plant', 'receipt', 'making', 'history', 'trial', 'cautions', 'witness', 'substitutes'],
      ['plant', 'history', 'witness', 'receipt', 'making', 'action', 'trial', 'cautions', 'substitutes'],
    ]).filter((k) => k !== skip && (k !== 'substitutes' || threatened || luck('substitutes').odds(0.4)) && (k !== 'plant' || facts.length));

    const the = / (?:of|against)$/.test(form.name) && unique(virtue.label) ? ' the' : '';
    const entry = {
      title: say`${form.name + the} ${e.V}`,
      latin: `${form.latin} ${genitive(plant.name)}`,
      lede,
      sections: order.map((k) => (Array.isArray(parts[k]) ? { head: parts[k][0], text: parts[k][1] } : parts[k])),
      genus, used,
    };
    return { ...entry, ...weigh(entry), both: spans(entry).some((s) => s.real === other.url) };
  }

  // How much of this is true?
  function weigh(entry) {
    const count = (s) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
    let words = 0, genuine = 0;
    for (const s of spans(entry)) {
      const n = count(typeof s === 'string' ? s : s.text);
      words += n;
      if (s.real) genuine += n;
    }
    return { words, genuine };
  }
  function spans({ title, latin, lede, sections }) {
    return [title, latin, lede, sections.map(({ head, text, receipt: r, witness: w }) => (
      r ? [r.lines.map((l) => [l.what, l.much]), r.mix, r.dose] : w ? [w.words, w.by] : [head, text]))].flat(9).filter(Boolean);
  }

  // The same entry as Markdown, laid out much as the 2018 book was.
  // What was done with a picture decides how to thank whoever made it.
  const thanks = (photo) => (photo.by.sent
    ? { engraved: 'Already engraved. Sent in by', pressed: 'Already pressed. Sent in by', found: 'Hung as found. Sent in by' }[photo.hung] || 'After a picture sent in by'
    : { engraved: 'Already engraved, by', pressed: 'Already pressed, by', found: 'Hung as found. Picture by' }[photo.hung] || 'After a picture by');

  function markdown(entry, photo) {
    const inline = (piece) => [piece].flat(9).map((s) => (typeof s === 'string' ? s : s.em ? `*${s.text}*` : s.text)).join('');
    const out = [`# ${inline(entry.title)}`, `*${entry.latin}*`];
    if (photo) out.push(`![${plain(entry.title)}](${photo.thumb})`);
    out.push(inline(entry.lede));
    for (const { head, text, receipt: r, witness: w } of entry.sections) {
      if (r) out.push(['℞', ...r.lines.map((l) => `- ${inline(l.what)}${l.much ? ` … ${inline(l.much)}` : ''}`)].join('\n\n').replace(/\n\n(?=- )/g, '\n').replace('℞\n', '℞\n\n'), `${r.mix} Dose: ${r.dose}`);
      else if (w) out.push(`> ‘${inline(w.words)}’\n>\n> — ${inline(w.by)}`);
      else out.push(`**${head}.** ${inline(text)}`);
    }
    if (photo) out.push(`*${thanks(photo)} ${[photo.by.text || 'an unrecorded hand', photo.licence?.text].filter(Boolean).join(', ')}, at Wikimedia Commons. ${photo.page}*`);
    return out.join('\n\n');
  }

  book.prose = { compose, quotable, plain, markdown, thanks };
})(globalThis.OrchidCures ||= {});
