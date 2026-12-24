/* Words: plurals, articles, orchid Latin, period colour names, what not to joke about, and
 * what a reader means by “my back’s killing me”. Pure functions and tables. Nothing here
 * touches the page or the network.
 */
(function (book) {
  'use strict';

  // ---- Capitals ----------------------------------------------------------------------

  const SMALL = new Set('a an and as at but by de del der des di du en et ex for from in la le nor of off on or per the to und van via vom von vs with without zu'.split(' '));

  // Wikidata cannot agree whether an idea takes a capital. The eighteenth century could:
  // name every Substance as a proper noun and the question goes away.
  function titleCase(label) {
    const words = label.trim().split(/\s+/);
    return words.map((word, i) => word.split('-').map((bit, j) => {
      if (/[A-Z]/.test(bit)) return bit;
      const edge = (i === 0 && j === 0) || i === words.length - 1;
      if (SMALL.has(bit) && !(edge && j === 0)) return bit;
      return bit.replace(/^([^\p{L}]*)(\p{L})/u, (_, lead, letter) => lead + letter.toUpperCase());
    }).join('-')).join(' ');
  }

  // The Fly Orchid and the Lady’s Slipper, but plain Darwin’s Orchid.
  const BEAST = /^(?:adder|angel|bear|bee|bird|bishop|butterfly|cat|crane|devil|dog|dove|dragon|duck|elf|fairy|fox|frog|goose|hare|heron|horse|hound|king|lad(?:y|ie)|lion|maiden|monk|mouse|nun|queen|serpent|shepherd|snake|soldier|swan|tiger|widow|witch|wolf)$/i;
  function named(name) {
    const owner = name.match(/^([^\s-]+?)(?:[’']s|s[’'])\s/);
    return !owner || BEAST.test(owner[1]) ? 'the ' : '';
  }

  const capital = (s) => s.replace(/^([‘“(]?)(\p{L})/u, (_, lead, letter) => lead + letter.toUpperCase());

  // ---- Plurals and articles ----------------------------------------------------------

  const ODD = {
    man: 'men', woman: 'women', person: 'people', child: 'children', foot: 'feet', goose: 'geese',
    mouse: 'mice', wife: 'wives', thief: 'thieves', magus: 'magi', haruspex: 'haruspices',
    pontifex: 'pontifices', clergy: 'clergy', staff: 'staff', samurai: 'samurai', ninja: 'ninja',
  };
  const NOT_MEN = /(?:^|[^a-z])(?:human|shaman|talisman|german|roman|norman|ottoman|brahman|caiman|ataman)$/i;

  function pluralWord(word) {
    const lower = word.toLowerCase();
    if (ODD[lower]) return word[0] + ODD[lower].slice(1);
    if (!NOT_MEN.test(lower)) {
      for (const end of ['woman', 'man', 'child', 'wife', 'thief']) {
        if (lower.endsWith(end)) return word.slice(0, -end.length) + ODD[end];
      }
    }
    if (/(?:s|x|z|ch|sh)$/i.test(word)) return word + 'es';
    if (/[^aeiou]y$/i.test(word)) return word.slice(0, -1) + 'ies';
    return word + 's';
  }

  // Pluralise the noun that matters: town criers, but Masters of the Revels.
  function plural(label) {
    const compound = label.match(/^([\p{L}’']+)(-(?:in|at|of|de|bij|à)-.+)$/u);
    if (compound) return pluralWord(compound[1]) + compound[2];
    const split = label.match(/^(.+?)( (?:of|in|to|for|at|from|on|with|de|du|des|general|extraordinary|errant)(?: .+)?)$/i);
    const head = split ? split[1] : label, tail = split ? split[2] : '';
    const words = head.split(' ');
    words.push(pluralWord(words.pop()));
    return words.join(' ') + tail;
  }

  // Some ideas are one of a kind: Tincture of Boredom, but Tincture of the Trolley Problem.
  const unique = (idea) => /(?: (?:problem|paradox|rule|wall|ratio|principle|dilemma|effect|experiment|hypothesis|fallacy|illusion|school|razor|gun|cradle|aether|will|spirit)$)|^ship of| of the /i.test(idea) && !/^the |[’']s? |^(?:free|good) will$|^team spirit$/i.test(idea);

  // Complaints come singly (gout) or in numbers (corns), and a few only sound as if they did.
  const them = (label) => {
    const head = label.replace(/ (?:of|in|on|to|from|with|by) .*$/i, '');
    return /(?:[^sui]s|teeth|feet|lice)$/i.test(head) && !/(?:rabies|scabies|caries|etes|mumps|measles|shingles|rickets)$/i.test(head) ? 'them' : 'it';
  };

  function article(phrase) {
    const w = phrase.toLowerCase().replace(/^[^\p{L}]+/u, '');
    if (/^(?:hour|honest|heir|honou?r)/.test(w)) return 'an';
    if (/^(?:uni(?!n|m)|use|usu|eu|one\b|once|ubiq|uk|ut[ei])/.test(w)) return 'a';
    return /^[aeiou]/.test(w) ? 'an' : 'a';
  }

  const THE = /^(?:Philippines|Netherlands|Bahamas|Gambia|Maldives|Comoros|Andes|Alps|Pyrenees|Amazon|Congo|Guianas|Balkans|Azores|Seychelles|Caribbean|Mediterranean|Cerrado|Caatinga|Pampas?|Pantanal|Levant|Free State|West Indies|(?:Middle|Near|Far) East|(?:Eastern|Western|Northern) Cape|(?:.+ )?(?:Himalayas?|Caucasus|Antilles)|Isle of .+|United .+|.+ (?:Islands|Republic|Mountains|Peninsula|Kingdom|States|Basin|Archipelago|Region|Provinces?|Coast|Forest|Rainforest|District|Territory|Plateau|Valley|Highlands|Subcontinent|subcontinent)|(?:Republic|Democratic|People’s|People's|Kingdom|Commonwealth|State|Union) .+)$/;
  const place = (label) => (THE.test(label) ? `the ${label}` : label);
  // In Taiwan, but on Taiwan Island.
  const upon = (labels) => (labels.every((label) => /^(?:Isle|Mount) |(?:Island|Peninsula|Plateau)$/.test(label)) ? 'on' : 'in');

  // ---- Latin -------------------------------------------------------------------------

  // Officinal names take the plant in the genitive: Tinctura Dendrobii nobilis.
  const GENUS = { Ophrys: 'Ophryos', Corybas: 'Corybantis', Calypso: 'Calypsonis', Cycnoches: 'Cycnochis', Drakaea: 'Drakaeae' };
  function genusOf(g) {
    if (GENUS[g]) return GENUS[g];
    return swap(g, [[/opsis$/, 'opsidis'], [/pogon$/, 'pogonis'], [/ax$/, 'acis'], [/(?:um|on|us)$/, 'i'], [/ceros$/, 'cerotis'], [/is$/, 'idis'], [/ys$/, 'yos'], [/es$/, 'is'], [/as$/, 'adis'], [/ma$/, 'matis'], [/a$/, 'ae'], [/e$/, 'es'], [/o$/, 'onis']]);
  }
  function epithetOf(e) {
    if (/(?:i|ae|orum|arum)$/.test(e)) return e;
    return swap(e, [[/oides$/, 'oidis'], [/odes$/, 'odis'], [/ns$/, 'ntis'], [/([ao])x$/, '$1cis'], [/ex$/, 'icis'], [/or$/, 'oris'], [/niger$/, 'nigri'], [/er$/, 'eri'], [/(?:us|um|on)$/, 'i'], [/is$/, 'is'], [/es$/, 'is'], [/e$/, 'is'], [/a$/, 'ae'], [/o$/, 'onis'], [/ys$/, 'yos']]);
  }
  function swap(word, rules) {
    for (const [end, to] of rules) if (end.test(word)) return word.replace(end, to);
    return word;
  }
  function genitive(name) {
    const [genus, ...rest] = name.split(' ');
    return [genusOf(genus), ...rest.map(epithetOf)].join(' ');
  }

  // What the second half of the name means, when it is safe to say.
  const MEANS = new Map(`
    alb white;albid whitish;albescens turning white;ater black;atr black;atropurpure dark purple;atrorubens dark red;atrosanguine dark blood-red
    aurant orange;aurantiac orange;aure golden;azure sky-blue;bicolor two-coloured;tricolor three-coloured;versicolor of changing colours
    discolor of different colours;concolor of a single colour;brunne brown;caerule blue;coerule blue;caerulescens turning blue;candid shining white;candidissim whitest
    canescens turning grey;carne flesh-coloured;cinere ash-grey;cinnabarin cinnabar-red;cinnamome cinnamon-brown;citrin lemon-yellow
    coccine scarlet;croce saffron-yellow;cruent bloodstained;cupre coppery;cyane blue;eburne ivory-white;ferrugine rust-coloured;flav yellow
    flavescens turning yellow;flavid yellowish;fulv tawny;fulgens shining;fusc dusky;fuscat darkened;glauc blue-grey;grise grey;igne fiery;incarnat flesh-pink
    lacte milk-white;lilacin lilac;livid lead-coloured;lute yellow;luteol yellowish;lutescens turning yellow;miniat vermilion;nigr black
    nigrescens turning black;nive snow-white;ochrace ochre-coloured;ochroleuc yellowish-white;olivace olive-coloured;pallid pale;pallens pale
    phoenice purple-red;purpure purple;purpurascens turning purple;purpurat robed in purple;rose rose-pink;rubr red;rubescens turning red;rubell reddish
    ruf reddish;rufescens turning reddish;sanguine blood-red;sulphure sulphur-yellow;sulfure sulphur-yellow;tigrin striped like a tiger
    violace violet;virens green;virescens turning green;virid green;viridul greenish;vitellin the yellow of egg-yolk;xanthin yellow;chrysanth golden-flowered
    maculat spotted;maculos full of spots;punctat dotted;punctatissim very dotted;guttat speckled, as with drops;lineat lined;striat striped;striatell finely striped;vittat banded;fasciat banded;zebrin striped like a zebra
    tessellat chequered;reticulat netted;variegat variegated;pict painted;marmorat marbled;pardalin spotted like a leopard;leopardin spotted like a leopard;pardin spotted like a leopard
    ocellat marked with little eyes;notat marked;undulat wavy;crisp curled;crispat curled;plicat pleated;venos full of veins;nervos full of veins
    ornat adorned;decor handsome;grand large;magn large;maxim largest;gigante gigantic;gigas giant;parv small;parvul very small;minor smaller;major larger;minim smallest;minut minute;nan dwarf
    pumil dwarf;pusill very small;pygmae dwarf;humil low-growing;exigu meagre;exil slender;alt tall;altissim tallest;elat tall;elatior taller;procer tall;excels lofty;long long;longissim longest;brev short;lat broad;angust narrow
    tenu thin;tenuissim thinnest;gracil slender;gracillim most slender;robust robust;crass thick;dens dense;lax loose;patens spreading;patul spreading;erect upright;pendul hanging;nutans nodding;cernu drooping
    repens creeping;reptans creeping;scandens climbing;flexuos zigzag;tort twisted;tortil twisted;spiral spiral;recurv bent back;recurvat bent back;reflex bent back;incurv bent inwards
    falcat shaped like a sickle;lunat shaped like a crescent;cuneat wedge-shaped;cordat heart-shaped;cordiger heart-bearing;obtus blunt;acut sharp;acutissim sharpest;acuminat tapering to a point;truncat cut off short
    emarginat notched;bifid cleft in two;bilob two-lobed;trilob three-lobed;bidentat two-toothed;tridentat three-toothed;dentat toothed;denticulat with small teeth;serrat saw-edged;serrulat finely saw-edged;fimbriat fringed;ciliat eyelashed;ciliar fringed with hairs
    barbat bearded;barbatul slightly bearded;barbiger beard-bearing;pubescens downy;villos shaggy;hirsut hairy;hispid bristly;lanat woolly;tomentos felted;glabr hairless;laev smooth;nitid shining;lucid bright
    splendens shining;splendid splendid;scabr rough;asper rough;verrucos warty;papillos pimpled;echinat prickly;spinos thorny;carinat keeled;alat winged;cristat crested;galeat helmeted;cucullat hooded
    calcarat spurred;cornut horned;corniculat with little horns;corniger horn-bearing;bicorn two-horned;rostrat beaked;labiat lipped;labios large-lipped;appendiculat with an appendage;auriculat with little ears;aurit long-eared;caudat tailed;ecalcarat without a spur
    saccat pouched;inflat blown up;ensiform sword-shaped;ensat sword-shaped;lanceolat lance-shaped;linear narrow;filiform like a thread;capillar like a hair;teres rounded like a pencil;oblong oblong;ovat egg-shaped
    elliptic elliptical;rotund round;orbicular circular;spathulat spoon-shaped;canaliculat channelled;sulcat furrowed;costat ribbed;articulat jointed;globos round as a ball;clavat club-shaped;pyramidal pyramidal;conic cone-shaped;triangular triangular;triquetr three-cornered
    aphyll leafless;monophyll one-leaved;diphyll two-leaved;bifoli two-leaved;trifoli three-leaved;planifoli flat-leaved;apifer bee-bearing;muscifer fly-bearing;insectifer insect-bearing;aranifer spider-bearing;simi ape
    vampir vampire;papilionace like a butterfly;papilio butterfly;bombyliflor bumblebee-flowered;antennifer antenna-bearing;cochleat like a snail-shell;colubrin like a snake;morio fool;mascul male;militar like a soldier;hircin smelling of goat;canin of dogs
    odorat fragrant;odoratissim most fragrant;suav sweet;suaveolens sweet-smelling;fragrans fragrant;foetid stinking;graveolens strong-smelling;moschat smelling of musk;aromatic aromatic;citrat smelling of lemon;vanill of vanilla
    montan of the mountains;alpin of the high mountains;collin of the hills;sylvatic of the woods;silvatic of the woods;nemoral of the groves;nemoros of the woods;pratens of the meadows;campestr of the fields;palustr of the marshes
    paludos of the swamps;uliginos of the marshes;litoral of the shore;maritim of the sea-coast;arenari of the sand;saxatil of the rocks;saxicol rock-dwelling;rupestr of the rocks;rupicol rock-dwelling;terrestr of the ground;rivular of the brooks
    occidental western;oriental eastern;boreal northern;austral southern;meridional southern;andin of the Andes;american American;african African;indic Indian;japonic Japanese;sinic Chinese;javanic Javan;mexican Mexican;peruvian Peruvian;ceylanic of Ceylon;zeylanic of Ceylon;himalaic Himalayan
    nobil noble;regal royal;regin of a queen;imperial imperial;elegans elegant;elegantul rather elegant;elegantissim most elegant;specios showy;speciosissim showiest;spectabil worth looking at;formos handsome;pulchell pretty;pulcherrim most beautiful;pulchr beautiful;bell beautiful;amabil lovable;amoen pleasant
    jucund agreeable;laet joyful;venust charming;insign remarkable;eximi exceptional;praestans outstanding;mirabil wonderful;admirabil admirable;superb proud;glorios glorious;magnific splendid;modest modest;simplex simple;vulgar common;commun common;rar rare
    paradox contrary to expectation;anomal irregular;ambigu doubtful;dubi doubtful;fallax deceptive;fallac deceptive;decipiens deceiving;horrid bristling;trist sad;lugubr mournful;neglect overlooked;confus confused;spuri false;mutabil changeable;fugax fleeting
    aestival of summer;autumnal of autumn;vernal of spring;vern of spring;hiemal of winter;hyemal of winter;praecox early;serotin late;virginal virginal;officinal sold by apothecaries;sativ cultivated;peregrin foreign;exotic foreign;vagans wandering;sordid dirty
    multiflor many-flowered;pauciflor few-flowered;uniflor one-flowered;biflor two-flowered;triflor three-flowered;ramos many-branched;ramosissim most branched;simplic simple;pilos hairy;setace bristly;setos bristly;viscos sticky;glutinos sticky;carnos fleshy;coriace leathery;membranace like parchment;papyrace papery
    aggregat clustered;congest crowded;confert crowded;solitari solitary;gemin twin;equitans riding;ringens gaping;hians gaping;vesiculos blistered;tuberos swollen;umbellat like a parasol;corymbos in clusters;paniculat in loose clusters;spicat in spikes;racemos in clusters;graminifoli grass-leaved;sesquipedal a foot and a half long;gutt a drop;nud naked;integr undivided;prolifer bearing offspring;vivipar bearing live young;viscidul rather sticky;alpestr of the lower Alps;scorpioid like a scorpion
  `.trim().split(/;|\n/).map((s) => s.trim()).filter(Boolean).map((s) => [s.slice(0, s.indexOf(' ')), s.slice(s.indexOf(' ') + 1)]));

  // Greek and Latin that botanists bolt together: angusti + folia, micro + chila.
  const SIZES = { grandi: 'large', macro: 'large', macr: 'large', mega: 'large', magni: 'large', micro: 'small', micr: 'small', parvi: 'small', brevi: 'short', brachy: 'short', longi: 'long', dolicho: 'long', lati: 'broad', platy: 'broad', angusti: 'narrow', steno: 'narrow', sten: 'narrow', lepto: 'slender', lept: 'slender', tenui: 'thin', pachy: 'thick', crassi: 'thick', multi: 'many', poly: 'many', pauci: 'few', oligo: 'few', uni: 'one', mono: 'one', bi: 'two', di: 'two', tri: 'three', quadri: 'four', tetra: 'four', albi: 'white', leuco: 'white', leuc: 'white', nigri: 'black', melano: 'black', melan: 'black', rubri: 'red', erythro: 'red', flavi: 'yellow', xantho: 'yellow', xanth: 'yellow', lutei: 'yellow', chryso: 'golden', aurei: 'golden', chloro: 'green', chlor: 'green', viridi: 'green', cyano: 'blue', purpurei: 'purple', porphyro: 'purple', rhodo: 'rose', rosei: 'rose', gymno: 'naked', hetero: 'odd', ovali: 'oval', lanci: 'lance', lineari: 'narrow', cordi: 'heart', rotundi: 'round', gramini: 'grass', densi: 'densely', laxi: 'loosely', curvi: 'curved', campylo: 'curved', oxy: 'sharp', acuti: 'sharp', obtusi: 'blunt', crispi: 'curly', trich: 'hairy', tricho: 'hairy', eri: 'woolly', lasio: 'woolly', plani: 'flat', tereti: 'round' };
  const PARTS = { flor: 'flowered', anth: 'flowered', foli: 'leaved', phyll: 'leaved', petal: 'petalled', sepal: 'sepalled', labi: 'lipped', labr: 'lipped', chil: 'lipped', cheil: 'lipped', gloss: 'tongued', caul: 'stemmed', bulb: 'bulbed', rhiz: 'rooted', stachy: 'spiked', carp: 'fruited', pter: 'winged', centr: 'spurred', calcar: 'spurred', cera: 'horned', pod: 'footed', lob: 'lobed', color: 'coloured', dactyl: 'fingered', nem: 'threaded' };

  function meaning(epithet) {
    if (!/^[a-z-]+$/.test(epithet) || epithet.includes('-')) return null;
    if (MEANS.has(epithet)) return { kind: 'word', gloss: MEANS.get(epithet) };
    const stem = epithet.replace(/(?:us|um|a|is|e|os|on|er)$/, '');
    if (MEANS.has(stem)) return { kind: 'word', gloss: MEANS.get(stem) };
    if (/(?:iensis|iense|ensis|ense)$/.test(epithet)) return { kind: 'place' };
    if (/(?:ii|iae|iorum|ianus|iana|ianum|anus|anum)$/.test(epithet) || /(?:[^aeiou]|o)i$/.test(epithet)) return { kind: 'person' };
    for (const part of Object.keys(PARTS)) {
      if (!stem.endsWith(part)) continue;
      const size = SIZES[stem.slice(0, -part.length)];
      if (size) return { kind: 'word', gloss: `${size}-${PARTS[part]}` };
    }
    return null;
  }

  // ---- Numbers -----------------------------------------------------------------------

  // Apothecaries wrote a final i as j, so nobody could add another.
  function roman(n) {
    let out = '';
    for (const [value, sign] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (n >= value) { out += sign; n -= value; }
    return out.replace(/i$/, 'j');
  }

  // ---- Taste -------------------------------------------------------------------------

  // The jokes need gout, not grief. Anything that would mean a real family's worst year,
  // or that punches at a people or a faith, is passed over and another drawn.
  const GRAVE = new RegExp([
    'cancer', 'carcino(?!lo)', 'tumou?r', 'sarcoma', 'lymphom', 'leuka?em', 'melanom', 'neoplas', 'blastom', 'gliom', 'metasta[st]', 'malignan', 'myelom', 'adenom',
    '\\bautis', 'asperger', 'intellectual(?:ly)? (?:disab|impair)', 'retard', 'dementia', 'alzheimer', 'parkinson', 'huntington', 'sclerosis', 'dystroph', 'cystic fibrosis', 'palsy',
    'dactyl(?:y|ia)', 'phalang', 'malform', 'hereditar', 'familial', 'genetic (?:dis|cond|anom|mut)', 'chemotherap', 'trisom', 'chromosom', 'deletion\\b', 'duplication', 'monosom', 'down syndrome', 'congenital', 'birth(?!day|mark|stone|place|right)', '\\bfoet(?:us|al)', 'fetal', 'fetus', 'neonat', 'infants?\\b', 'newborn', 'child', 'paediatr', 'pediatr', 'juvenile', 'pregnan', 'abort', 'miscarr', 'matern', 'obstetr',
    '\\bhiv\\b', '\\baids\\b', 'ebola', 'covid', 'coronavirus', '\\bsars\\b', 'smallpox', 'cholera', 'plague', 'leprosy', 'tubercul', 'malaria', 'polio', '\\brabies', 'measles', 'hepatitis',
    'suicid', 'self-harm', 'depressi', 'schizo', 'bipolar', 'delusion', 'dysmorph', '\\bherpe(?:s|tic)', '\\bpsychos[ei]', 'anorexi', 'bulimi', 'addict', 'alcohol', 'overdose', 'opioid', '\\babus(?:e|ive)', 'trauma', '\\brap(?:e|es|ed|ist|ists)\\b', 'sexual', '\\bpa?edo(?:ph|sex)', 'gender', 'homosex', 'transsex', 'genital', 'penis', '\\b(?:trans|vulvo)?vagin', 'erectil', '\\banal\\b', '\\banus\\b', 'menstr', 'orgasm', '\\berot(?:ic|o)', 'fetish', 'cuckold', 'jizz', 'coproph', '\\bfa?ec(?:es|al)', 'defecat',
    'lethal', '\\bfatal(?!is)', 'death', '\\bdead\\b', '\\bmortal', '\\bterminal(?:ly)? (?:ill|cancer|disease|condition|phase|stage)', '\\bstroke\\b', 'infarct', 'heart failure', 'cardiac', 'aneurysm', 'embol', '\\bsepsis', 'gangren', 'amputat', '\\batroph', 'hemiatroph', 'paraly', 'encephal', 'epilep', 'seizure', 'coma\\b',
    'violen', 'murder', 'homicid', '\\bkiller', 'assassin', 'witch-?(?:prick|hunt|find)', 'war crime', 'poverty', 'famine', 'starv', 'refugee', 'homeless', 'hitler', 'mussolini', '\\bstalin',
    '\\b(?:neo-?)?nazi', 'führer', 'fuhrer', 'fascis', 'genocid', 'holocaust', 'antisemit', '\\bracis', 'racial', '^races?$', 'slurs?\\b', 'apartheid', 'lynch', 'pogrom', 'colonial', 'terror', 'jihad', 'massacre', 'torture', 'execution', 'slave', 'slavery', 'traffick', 'prostitut', 'courtesan', 'concubin', 'eunuch', 'castrat', '\\bpimps?\\b', 'porn', 'camp guard',
    'diabet', 'cleft', 'clubfoot', '(?:homo|trans|bi|lesbo|xeno|islamo|judeo|negro|afro|russo|sino|gynaeco|gyneco|gyno|gyne|hoplo|queer|geronto|ephebi|sero|franco|germano|hispano|anglo|polono|turko|indo|helleno|luso|armeno|serbo|perso|arabo|ukraino|zigano|romani?|fat ?)phob', 'prejudic', 'discriminat', 'hostility', 'racialis', 'ethnic', 'supremac', 'zionis',
    'religio', 'theolog', 'sacred', '\\bdivine\\b', 'deity', '\\bgod(?:s|dess)?\\b', 'worship', '\\bprayer', 'buddh', 'confuci', 'fitna', 'krishna', 'sanskrit', 'taois', 'daois', 'trigram', 'shinto', '\\bzen\\b', 'jainis', 'zoroast', 'kabbal', 'talmud', 'torah', 'qur?[’\']?an\\b', 'koran', 'sharia', '\\bbibl(?:e|ical)', 'gospel', '\\bchrist\\b', 'jesus', '\\ballah\\b', 'vedic', 'vedant', 'karm[ae]', 'dharma', 'nirvan', 'fatwa', '\\bsufi', '\\btantr(?:a|ic)', 'catholic', '\\bsacraments?\\b', 'eucharist', 'salvation', '\\bholy\\b', 'spiritual', 'shaman', 'totem', 'ancestor',
    '\\bin (?!popular)\\S+ culture', 'indian philos', 'mental(?:ly)? (?:illness|ill\\b|health|distress)', 'insan(?:e|ity)', 'hysteri', 'aggressor', 'victim', 'cruel', 'sadis', 'incontinen', 'womani[sz]', 'motherhood', '(?:brother|sister|lolita|oedipus|electra) complex', 'stripper', 'inseminat', 'drug possession', 'underwear', 'voyeur', '\\bphall',
    '\\bjew(?:s|ish)?\\b', 'judai', 'muslim', 'islam', 'christian', 'hindu', 'sikh', 'gypsy', '\\bnegro', '\\bromani(?:pen)?\\b', '\\bromany\\b', '\\bcreationis', 'aborigin', 'indigenous', 'tribal', 'native american', '\\bcastes?\\b', 'untouchable',
  ].join('|'), 'i');
  const tasteful = (label, description = '') => !GRAVE.test(label) && !GRAVE.test(description);

  // ---- What the reader says ----------------------------------------------------------

  // “I’ve got a really sore knee” is about a knee. Most of these words add nothing to a
  // complaint, and the rest only do when it has no name of its own.
  const EMPTY = `i im ive id a an the my our your his her their this that these those it its me us you he she they we am is are was were be been being have has had having get gets getting got
    keep keeps feel feels feeling felt suffer suffers suffering so such very really quite rather bit of little lot lots some any too much many more most all every always constant constantly often never
    again still just only also and or but with from in on at for to by as about cant cannot can could wont will would dont do does stop stops stopping start day days night nights today tonight lately
    recently time times please thanks thank help cope coping stand cure fix ail ails ailing ailment complaint problem problems trouble issue issues case hurt hurts hurting painful aching bad badly
    terrible terribly horrible awful awfully nasty severe mild slight annoying killing killer sick tired hate hates afraid scared frightened terrified`.split(/\s+/);
  const FILLER = new Set([...EMPTY, 'fear', 'phobia', 'sore', 'pain', 'pains', 'ache', 'aches', 'attack', 'attacks']);
  const idle = (words) => words.every((word) => FILLER.has(word));
  const spoken = (text) => text.normalize('NFKD').toLowerCase().replace(/[\p{M}’'‘]/gu, '').match(/[\p{L}\p{N}]+/gu) || [];
  // Near enough the same word: itch, itches, itchy and itching.
  const stem = (word) => {
    let w = word.length > 3 ? word.replace(/([^s])s$/, '$1') : word;
    if (w.length > 5) w = w.replace(/(?:ness|dom)$/, '');
    if (w.length > 4) w = w.replace(/(?:ing|ed)$/, '');
    return w.length > 3 ? w.replace(/(?:ie|[eyi])$/, '') : w;
  };

  // The row of an index that somebody is talking about, if there is one, and whether that
  // is the whole of what they said. The longest name wins, and then the last, as in “back
  // acne”. But a name that is also filler, like tired or sick, gives way to any other.
  function recognise(text, rows, loosely) {
    const said = spoken(text), heard = loosely ? said.map(stem) : said;
    let best = null;
    for (const row of rows) {
      for (const name of [row.label, ...row.words]) {
        const plain = spoken(name), want = loosely ? plain.map(stem) : plain, size = want.length, vague = idle(plain);
        for (let at = 0; at + size <= heard.length; at++) {
          if (!want.every((w, i) => w === heard[at + i])) continue;
          const whole = idle([...said.slice(0, at), ...said.slice(at + size)]);
          if (!best || (whole - best.whole || best.vague - vague || (vague ? best.at - at : size - best.size || at - best.at)) > 0) best = { row, whole, vague, size, at };
        }
      }
    }
    return best;
  }
  // The same word but for one slip of the finger: a letter missed, added or changed, or two
  // the wrong way round.
  function slip(a, b) {
    if (a.length < 5) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const [x, y] = [a.slice(i), b.slice(i)];
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  }
  // The rows with a name that somebody might be in the middle of typing, or have mistyped.
  function begun(text, rows) {
    const said = spoken(text);
    while (said.length > 1 && FILLER.has(said[0])) said.shift();
    const typed = said.join(' ');
    return rows.filter((row) => [row.label, ...row.words].map((name) => spoken(name).join(' ')).some((name) => ` ${name}`.includes(` ${typed}`) || slip(typed, name)));
  }
  // One complaint at a time. “My back hurts, and I can’t sleep” is two.
  const complaints = (text) => text.split(/[,;&+]|\b(?:and|but|also|plus)\b/i).filter((part) => spoken(part).length);
  // Those, and the ones that they seem to mean. The last of several may be only half said.
  function narrow(text, rows) {
    const hear = (said) => recognise(said, rows) || recognise(said, rows, true), parts = complaints(text), last = parts.pop(), before = parts.map(hear);
    const several = before.length && before.every((found) => found?.whole), sure = several ? [...before, hear(last)] : [hear(text)];
    const near = several && idle(spoken(last)) ? [] : begun(several ? last : text, rows);
    return rows.filter((row) => near.includes(row) || sure.some((found) => found?.row === row));
  }
  // What to look up elsewhere: the same, without the preamble.
  const empty = (word) => spoken(word).every((w) => EMPTY.includes(w));
  function gist(text) {
    const words = text.trim().split(/\s+/);
    while (words.length > 1 && empty(words[0])) words.shift();
    while (words.length > 1 && empty(words[words.length - 1])) words.pop();
    return words.join(' ');
  }
  // Near enough one of these names: all of the words that matter, and none that do not.
  const PADDING = /^(?:injur|infection|infestation|disorder|syndrom|diseas|pain|ach|nos)$/;
  function same(text, names) {
    const root = (phrase) => spoken(phrase).filter((word) => !empty(word)).map(stem), want = root(text);
    const spare = names.map(root).filter((name) => want.every((w) => name.includes(w)) && name.every((w) => want.includes(w) || PADDING.test(w))).map((name) => name.length - want.length);
    return want.length && spare.length ? 1 / (1 + Math.min(...spare)) : 0;
  }
  // Where would you like me to start?
  const EVERYTHING = /^(?:(?:just |literally |almost |absolutely )?(?:every|any) ?thing|all of (?:it|them|the above|these)|the lot|the whole lot|you name it|where (?:do|should|shall|to) ?i? (?:start|begin)|(?:i )?(?:do not|dont|cant) (?:know|say|decide)(?: yet)?|dunno|idk|not sure|im not sure|no idea|who knows|whatever|surprise me|you tell me|(?:so )?(?:many|lots of|all sorts of|various) things|everywhere|all over|(?:it |that )?hurts|ou?ch|ow|(?:my )?(?:whole|entire) body)$/;
  const everything = (text) => [text, gist(text)].some((said) => EVERYTHING.test(spoken(said).join(' ')));

  // Ask people what ails them and now and then one will say. These are the answers that need
  // something better than a joke, and they are listened for first. Now and then somebody who
  // was joking gets a kind word, which does no harm.
  const either = (...signs) => new RegExp(signs.join('|'), 'i');
  const CANT = "(?:can.?t|cannot|can not)", IM = "^\\W*(?:i(?:.?m| am| feel) )?(?:(?:so|very|really|completely|totally|utterly|just) )*";
  const NEAR = '(?:husband|wife|partner|boyfriend|girlfriend|dad|father|mum|mom|mother|parents|step\\w+|brother|sister|family)(?!.in.law)';
  const CRISIS = either(
    'suicid|self.?harm|\\b(?:kill|harm|hang|cut|hurt)(?:ing)? my ?self\\b(?! (?:shaving|cooking|chopping|gardening|by accident|accidentally))|\\bkill me\\b',
    '(?:want|wanna|going|ready|wish i could|like|try|trying)(?: to)? (?:die|be dead|disappear|end it|not (?:exist|be here|wake up))\\b|wish i (?:was|were) (?:dead|never born)',
    "\\bend(?:ing)? (?:it all|my life)|(?:take|taking) my (?:own )?life|(?:don.?t|do not) want to (?:live|be here|be alive|exist|wake up)|better off (?:dead|without me)",
    "(?:no|any) (?:reason|point) (?:to|in|of) (?:live|living|life|go|going on|anything)|what.?s the point|nothing (?:matters|helps|makes me happy|makes sense|to live for|left)",
    "life is (?:over|pointless|meaningless|hell|not worth|too much)|(?:tired|sick) of (?:living|life|being alive)|hate (?:my ?self|my life)",
    `${CANT} (?:go on|carry on|cope|do this|take (?:it|this|any ?more|much more)|live like this)\\b(?! (?:with|about|at))|${CANT} stop crying`,
    "(?:not|n.t|nt|never|no longer) (?:\\w+ ){0,2}(?:ok(?:ay)?|fine|all ?right|coping)\\b|(?:it|this|everything) (?:all )?to (?:stop|end)\\b|make it (?:all )?stop",
    `${IM}(?:hopeless|worthless|unloved|empty|empty inside|numb|scared|afraid|frightened|terrified|desperate|broken|trapped|in despair|a burden|a failure|suffering in silence|ready to give up|giving up)\\W*$`,
    '\\bi(?:.?m| am) (?:just |such )?(?:nothing|nobody|no ?one|useless|a waste|unlovable|not (?:good )?enough)\\b|\\balone (?:at|this|for|on|over) (?:christmas|new year)|(?:christmas|new year)(?: \\w+)? alone',
    "^\\W*i(?:.?m| am| feel) (?:(?:so|very|really|all|always|completely|totally|utterly|terribly|desperately) )+(?:alone|lonely|sad|unhappy|miserable|down|low|lost)\\W*$",
    'feel(?:ing)? (?:so |completely |totally )?(?:hopeless|worthless|empty|numb|nothing|trapped|lost)\\b|^\\W*(?:i |i want to )?give up\\W*$|having a panic attack',
    "(?:nobody|no ?one) (?:likes|loves|cares|wants|understands|would (?:miss|care|notice))|\\b(?:no|any) friends\\b|^\\W*(?:(?:please|i need|somebody|someone|send) )*help(?: me)?(?: please)?\\W*$",
    `\\b(?:${NEAR}|he|she|they|some(?:body|one)) (?:is |are |keeps |has |have |was )?(?:been )?(?:hit|hits|hitting|beat|beats|beating|hurt|hurts|hurting|abus\\w+|threaten\\w*|rap(?:ed|es|ing)) (?:my ?self|me)\\b`,
    `(?:afraid|scared|frightened|terrified) of my ${NEAR}|\\b(?:being|been|was|get|getting) (?:abused|raped|assaulted|molested|beaten|stalked|threatened|bullied)`);
  const URGENT = either(
    'chest (?:is )?(?:pains?|hurts|tight|ache)|(?:pain|tight(?:ness)?) (?:in|across) (?:my|the) chest|heart attack|cardiac arrest|(?:heat|sun) ?stroke|\\bstroke\\b',
    `(?:${CANT}|trouble|difficulty|hard to|struggling to|unable to) (?:breathe|breathing|swallow)|short(?:ness)? of breath|\\bchok(?:e|ing)\\b|${CANT} (?:move|speak)(?: my (?:arm|leg|face|hand)s?)?\\W*$|${CANT} feel my`,
    'overdos|(?:took|taken) too many|too many (?:pills|tablets)|(?<!food )\\bpoison(?:ed|ing)|swallowed (?!a fly|my pride)|electrocut|carbon monoxide',
    'bleeding (?:heavily|badly|a lot|out)|stop (?:the )?bleeding|(?:cough|vomit|throw)(?:ing)? (?:up )?blood|blood in my|unconscious|passed out|fainted|collapsed|(?:very|seriously|gravely) (?:ill|unwell)',
    'allergic reaction|anaphyla|(?:throat|face|tongue) (?:is )?(?:closing|swelling|swollen|droop)|seizure|snake ?bite|mening|sepsis|head injury|concuss|numb\\w* (?:down|on|in) (?:one|my left|my right) (?:side|arm)');
  // Nor is it a complaint to be somebody, or to know somebody.
  const NOBODYS_BUSINESS = /\b(?:gay|lesbians?|bisexual|homosexual\w*|trans(?:gender|sexual|gendered)?|queer|asexual|intersex|non.?binary|lgbt\w*|autis\w+|asperger\w*|adhd|dyslexi\w+|dyspraxi\w*|neurodiver\w+|jew(?:s|ish)?|judaism|muslims?|islam\w*|christian\w*|catholic\w*|protestant\w*|hindu\w*|sikh\w*|buddhis\w+|atheis\w+|(?:im)?migrants?|foreigners?|refugees?|obes\w+|overweight|disab\w+|wheelchairs?|left.?handed\w*|virgin\w*)\b/i;
  const JUST_ME = /^(?:black|white|brown|asian|african|arab|indian|chinese|american|british|english|irish|scottish|welsh|french|german|(?:a )?(?:woman|man|girl|boy)|male|female|fat|thin|skinny|short|tall|ugly|deaf|blind|single|ginger|weight|body|looks|face|myself|who i am)$/i;
  const OTHERS = /^(?:other |old |young |rich |stupid |annoying )*(?:people|humans|humanity|everyone|everybody|men|women|girls|boys|family|relatives|parents|mother|father|mum|mom|dad|wife|husband|partner|girlfriend|boyfriend|ex|(?:mother|father|brother|sister)s?.in.laws?|in.laws|sisters?|brothers?|sons?|daughters?|kids?|child(?:ren)?|toddlers?|teenagers?|bab(?:y|ies)|boss(?:es)?|managers?|colleagues?|co.?workers?|clients?|customers?|neighbou?rs?|landlords?|flatmates?|roommates?|friends?|teachers?|students?|politicians?|government|lawyers?)$/i;
  // Things too heavy for this book that might be drawn as an idea, or that nobody would draw
  // but somebody might say.
  const HEAVY = either(
    '\\bdi(?:e|ed|es)\\b|\\bdying\\b|\\bgrie(?:f|v)|bereav|mourning|\\bmiss(?:ing)? my (?:gran\\w*|nan|friend|dog|cat|baby|son|daughter)|\\bmiss(?:ing)? my ' + NEAR + '(?<!family)',
    'depress|hallucinat|hearing voices|paranoi|psychiatr|\\b(?:ocd|ptsd|bpd)\\b|eating disorder|\\bbing(?:e|eing|ing)\\b|starving my ?self|stop eating|assault|bull(?:y|ied|ying)|harass|stalk(?:er|ed|ing)|\\bwars?\\b|genocid|terroris|famine|homeless',
    '\\bdrugs?\\b|cocaine|heroin|withdrawal|\\bdrinking\\b|drink too much(?! (?:coffee|tea|water))|alcohol|\\bsmok(?:e|er|ing)\\b|cigarette|nicotine|\\bvap(?:e|es|ing)\\b|gambl|addict(?!\\w* to (?:my phone|chocolate|coffee|tea|sugar|cheese|work|shopping|the internet|social media))',
    '\\bheart\\b(?!.{0,4} (?:broken|breaking|sick))|palpitat|\\bblood\\b|\\blumps?\\b|\\bbreasts?\\b|kidney|\\bliver\\b|\\blungs?\\b|bladder|asthma|\\bweight\\b|chronic|terminal|memory loss|losing my memory|chemo|radiotherap|surgery|transplant',
    '\\binfan|newborn|neonat|cradle cap|\\b(?:nappy|diaper) rash|teething|morning sickness|trying for a baby|conceive|late period|period is late|fertil|endometrios|fibromyalg|\\bst[di]s?\\b|syphilis|gonorr|chlamyd|(?:dog|cat|rat|bat|horse|animal|human) bit(?:e|es|ten)?\\b',
    'broken (?:leg|arm|hip|rib|bone|neck|back|ankle|wrist|toe|finger|nose|foot|hand|jaw)|fractur|(?:hit|bang|bump)(?:ed)? my head|\\bburn(?:s|t|ed)?\\b(?! (?:out|(?:my |the )?(?:tongue|toast|dinner)))',
    `going (?:blind|deaf)|${CANT} (?:see|hear|walk|eat|stand up)\\W*$|\\bin (?:\\w+ ){0,3}(?:pain|agony)\\b|^\\W*(?:(?:constant|severe|terrible|bad) )?(?:pains?|agony)\\W*$`,
    '\\b(?:baby|toddler|son|daughter|child|children|kids?)\\b.* (?:is|are|has|have|got|won.?t|can.?t|keeps?)\\b|\\b(?:cat|dog|puppy|kitten|rabbit|horse|pet)\\b.* (?:is|has) (?:\\w+ ){0,2}(?:ill|sick|hurt|injured|poorly|cancer)\\b',
    'divorc|(?:wife|husband|spouse|partner) (?:has |just )*left|unemploy|redundan|laid off|(?:lost|losing) my (?:job|home|house|sight|hearing|mind|mum|mom|dad|mother|father|wife|husband|partner|son|daughter|brother|sister|friend|baby|dog|cat)|evict|\\bdebts?\\b|bankrupt');
  const heavy = (text) => HEAVY.test(text) || !tasteful(text);
  // Nobody has died of boredom, though a good many people say so.
  const literally = (text) => text.replace(/[’‘]/g, "'").replace(/\b(?:to death|(?:dying|die|died) (?:of|for|from)|dead (?=tired|bored))\b/gi, ' ');
  function unfit(text) {
    const plain = literally(text), about = gist(plain).replace(/[^\p{L}\p{N} '-]/gu, '');
    if (CRISIS.test(plain)) return 'crisis';
    if (URGENT.test(plain)) return 'urgent';
    if (NOBODYS_BUSINESS.test(plain) || JUST_ME.test(about)) return 'person';
    return OTHERS.test(about) ? 'people' : heavy(plain) ? 'grave' : null;
  }

  // ---- Colour names ------------------------------------------------------------------

  // Patrick Syme, "Werner's Nomenclature of Colours" (2nd ed., 1821): name, printed colour,
  // and where to see it among animals, vegetables and minerals. Darwin took a copy on the
  // Beagle. Swatch values from the digitised plates by way of the color-name-lists package.
  // Rose Red and Bluish Lilac Purple are left out, having faded until nobody would know them.
  const WERNER = `
    Snow White|f1e9cd|Breast of the black-headed Gull|Snow-Drop|Carrara Marble and Calc Sinter
    Reddish White|f2e7cf|Egg of Grey Linnet|Back of the Christmas Rose|Porcelain Earth
    Purplish White|ece6d0|Junction of the Neck and Back of the Kittiwake Gull|White Geranium or Storks Bill|Arragonite
    Yellowish White|f2eacc|Egret|Hawthorn Blossom|Chalk and Tripoli
    Orange-coloured White|f3e9ca|Breast of White or Screech Owl|Large Wild Convolvulus|French Porcelain Clay
    Greenish White|f2ebcd|Vent Coverts of Golden-crested Wren|Polyanthus Narcissus|Calc Sinter
    Skimmed-milk White|e6e1c9|White of the Human Eyeballs|Back of the Petals of Blue Hepatica|Common Opal
    Greyish White|e2ddc6|Inside Quill-feathers of the Kittiwake|White Hamburgh Grapes|Granular Limestone
    Ash Grey|cbc8b7|Breast of long tailed Hen Titmouse|Fresh Wood Ashes|Flint
    Smoke Grey|bfbbb0|Breast of the Robin round the Red||Flint
    French Grey|bebeb3|Breast of Pied Wagtail||
    Pearl Grey|b7b5ac|Backs of black headed and Kittiwake Gulls|Back of Petals of Purple Hepatica|Porcelain Jasper
    Yellowish Grey|bab191|Vent coverts of White Rump|Stems of the Barberry|Common Calcedony
    Bluish Grey|9c9d9a|Back and tail Coverts Wood Pigeon||Limestone
    Greenish Grey|8a8d84|Quill feathers of the Robin|Bark of Ash Tree|Clay Slate Wacke
    Blackish Grey|5b5c61|Back of Nut-hatch|Old Stems of Hawthorn|Flint
    Greyish Black|555152|Water Ousel||Basalt
    Bluish Black|413f44|Largest Black Slug|Crowberry|Black Cobalt Ochre
    Greenish Black|454445|Breast of Lapwing||Hornblende
    Pitch Black|423937|Guillemot Wing Coverts of Black Cock||Yenite Mica
    Reddish Black|433635|Spots on Large Wings of Tyger Moth|Berry of Fuchsia Coccinea|Olivene Ore
    Ink Black|252024||Berry of Deadly Night Shade|Olivene Ore
    Velvet Black|241f20|Mole|Black of Red and Black West-Indian peas|Obsidian
    Scotch Blue|281f3f|Throat of Blue Titmouse|Stamina of Single Purple Anemone|Blue Copper Ore
    Prussian Blue|1c1949|Beauty Spot on Wing of Mallard Drake|Stamina of Bluish Purple Anemone|Blue Copper Ore
    Indigo Blue|4f638d|||Blue Copper Ore
    China Blue|383867|Rhynchites Nitens|Back Parts of Gentian Flower|Blue Copper Ore from Chessy
    Azure Blue|5c6b8f|Breast of Emerald-crested Manakin|Grape Hyacinth|Blue Copper Ore
    Ultramarine Blue|657abb|Upper Side of the Wings of small blue Heath Butterfly|Borage|Azure Stone or Lapis Lazuli
    Flax-flower Blue|6f88af|Light Parts of the Margin of the Wings of Devil’s Butterfly|Flax flower|Blue Copper Ore
    Berlin Blue|7994b5|Wing Feathers of Jay|Hepatica|Blue Sapphire
    Verditter Blue|6fb5a8|||Lenticular Ore
    Greenish Blue|719ba2||Great Fennel Flower|Turquoise or Fluor Spar
    Greyish Blue|8aa1a6|Back of Blue Titmouse|Small Fennel Flower|Iron Earth
    Bluish Purple|8590ae|Papilio Argeotus|Parts of White and Purple Crocus|
    Violet Purple|3a2f52||Purple Aster|Amethyst
    Pansy Purple|39334a|Chrysomela Goettingensis|Sweet-scented Violet|Derbyshire Spar
    Campanula Purple|6c6d94||Canterbury Bell|Fluor Spar
    Imperial Purple|584c77||Deep Parts of Flower of Saffron Crocus|Fluor Spar
    Auricula Purple|533552|Egg of largest Bluebottle or Flesh Fly|Largest Purple Auricula|Fluor Spar
    Plum Purple|463759||Plum|Fluor Spar
    Red Lilac Purple|bfbac0|Light Spots of the upper Wings of Peacock Butterfly|Red Lilac|Lepidolite
    Lavender Purple|77747f|Light Parts of Spots on the under Wings of Peacock Butterfly|Dried Lavender Flowers|Porcelain Jasper
    Pale Blackish Purple|4a475c|||Porcelain Jasper
    Celandine Green|b8bfaf|Phalæna Margaritaria|Back of Tussilage Leaves|Beryl
    Mountain Green|b2b599|Phalæna Viridaria|Thick-leaved Cudweed|Actynolite Beryl
    Leek Green|979c84||Sea Kale|Actynolite Prase
    Blackish Green|5d6161|Elytra of Meloe Violaceus|Dark Streaks on Leaves of Cayenne Pepper|Serpentine
    Verdigris Green|61ac86|Tail of small Long-tailed Green Parrot||Copper Green
    Bluish Green|a4b6a7|Egg of Thrush|Under Disk of Wild Rose Leaves|Beryl
    Apple Green|adba98|Under Side of Wings of Green Broom Moth||Chrysoprase
    Emerald Green|93b778|Beauty Spot on Wing of Teal Drake||Emerald
    Grass Green|7d8c55|Scarabæus Nobilis|General Appearance of Grass Fields|Uran Mica
    Duck Green|33431e|Neck of Mallard|Upper Disk of Yew Leaves|Ceylanite
    Sap Green|7c8635|Under Side of lower Wings of Orange tip Butterfly|Upper Disk of Leaves of woody Night Shade|
    Pistachio Green|8e9849|Neck of Eider Drake|Ripe Pound Pear|Chrysolite
    Asparagus Green|c2c190|Brimstone Butterfly|Variegated Horse-Shoe Geranium|Beryl
    Olive Green|67765b||Foliage of Lignum Vitæ|Epidote Olivene Ore
    Oil Green|ab924b|Animal and Shell of common Water Snail|Nonpareil Apple from the Wall|Beryl
    Siskin Green|c8c76f|Siskin|Ripe Colmar Pear|Uran Mica
    Sulphur Yellow|ccc050|Yellow Parts of large Dragon Fly|Various Coloured Snap dragon|Sulphur
    Primrose Yellow|ebdd99|Pale Canary Bird|Wild Primrose|Pale-coloured Sulphur
    Wax Yellow|ab9649|Larva of large Water Beetle|Greenish Parts of Nonpareil Apple|Semi Opal
    Lemon Yellow|dbc364|Large Wasp or Hornet|Shrubby Goldylocks|Yellow Orpiment
    Gamboge Yellow|e6d058|Wings of Goldfinch|Yellow Jasmine|High-coloured Sulphur
    King’s Yellow|ead665|Head of Golden Pheasant|Yellow Tulip|
    Saffron Yellow|d09b2c|Tail Coverts of Golden Pheasant|Anthers of Saffron Crocus|
    Gallstone Yellow|a36629|Gallstones|Marigold Apple|
    Honey Yellow|a77d35|Lower Parts of Neck of Bird of Paradise||Fluor Spar
    Straw Yellow|f0d696|Polar Bear|Oat Straw|Schorlite
    Wine Yellow|d7c485|Body of Silk Moth|White Currants|Saxon Topaz
    Sienna Yellow|f1d28c|Vent Parts of Tail of Bird of Paradise|Stamina of Honey-suckle|Pale Brazilian Topaz
    Ochre Yellow|efcc83|Vent Coverts of Redstart||Porcelain Jasper
    Cream Yellow|f3daa7|Breast of Teal Drake||Porcelain Jasper
    Dutch Orange|dfa837|Crest of Golden-crested Wren|Common Marigold|Streak of Red Orpiment
    Buff Orange|ebbc71|Streak from the Eye of the Kingfisher|Stamina of the large White Cistus|Natrolite
    Orpiment Orange|d17c3f|The Neck Ruff of the Golden Pheasant|Indian Cress|
    Brownish Orange|92462f|Eyes of the largest Flesh Fly|Style of the Orange Lily|Dark Brazilian Topaz
    Reddish Orange|be7249|Lower Wings of Tyger Moth|Hemimeris|
    Deep Reddish Orange|bb603c|Gold Fish lustre abstracted|Scarlet Leadington Apple|
    Tile Red|c76b4a|Breast of the Cock Bullfinch|Shrubby Pimpernel|Porcelain Jasper
    Hyacinth Red|a75536|Red Spots of the Lygæus Apterus Fly|Red on the golden Rennette Apple|Hyacinth
    Scarlet Red|b63e36|Scarlet Ibis or Curlew|Large red Oriental Poppy|Light red Cinnabar
    Vermilion Red|b5493a|Red Coral|Love Apple|Cinnabar
    Aurora Red|cd6d57|Vent Coverts of Pied Wood-Pecker|Red on the Naked Apple|Red Orpiment
    Arterial Blood Red|711518|Head of the Cock Gold-finch|Corn Poppy|
    Flesh Red|e9c49d||Larkspur|Heavy Spar
    Peach-blossom Red|eecfbf||Peach Blossom|Red Cobalt Ore
    Carmine Red|ce536b||Raspberry|Oriental Ruby
    Lake Red|b74a70||Red Tulip|Spinel
    Crimson Red|b7757c|||Precious Garnet
    Purplish Red|612741|Outside of Quills of Terico|Dark Crimson Officinal Garden Rose|Precious Garnet
    Cochineal Red|7a4848||Under Disk of decayed Leaves of None-so-pretty|Dark Cinnabar
    Veinous Blood Red|3f3033|Veinous Blood|Musk Flower, or dark Purple Scabious|Pyrope
    Brownish Purple Red|8d746f||Flower of deadly Nightshade|Red Antimony Ore
    Chocolate Red|4d3635|Breast of Bird of Paradise|Brown Disk of common Marigold|
    Brownish Red|6e3b31|Mark on Throat of Red-throated Diver||Iron Flint
    Deep Orange-coloured Brown|864735|Head of Pochard|Female Spike of Catstail Reed|
    Deep Reddish Brown|553d3a|Breast of Pochard, and Neck of Teal Drake|Dead Leaves of green Panic Grass|Brown Blende
    Umber Brown|613936|Moor Buzzard|Disk of Rudbeckia|
    Chestnut Brown|7a4b3a|Neck and Breast of Red Grouse|Chestnuts|Egyptian Jasper
    Yellowish Brown|946943|Light Brown Spots on Guinea-Pig||Iron Flint, and common Jasper
    Wood Brown|c39e6d|Common Weasel|Hazel Nuts|Mountain Wood
    Liver Brown|513e32|Middle Parts of Feathers of Hen Pheasant, and Wing coverts of Gosbeak||Semi Opal
    Hair Brown|8b7859|Head of Pintail Duck||Wood Tin
    Broccoli Brown|9b856b|Head of Black-headed Gull||Zircon
    Clove Brown|766051|Head and Neck of Male Kestril|Stems of Black Currant Bush|Axinite, Rock Crystal
    Blackish Brown|453b32|Stormy Petril||Mineral Pitch  `.trim().split('\n').map((row) => {
    const [name, hex, animal, vegetable, mineral] = row.trim().split('|');
    return { name, hex: `#${hex}`, animal, vegetable, mineral };
  });

  // The paper has yellowed since 1821 and the whites with it, so those go by Syme's recipes
  // instead: each is Snow White with “a very little” of something, here by its hue.
  const TINGES = [[50, 'Reddish'], [78, 'Orange-coloured'], [106, 'Yellowish'], [190, 'Greenish'], [275, 'Skimmed-milk'], [330, 'Purplish'], [360, 'Reddish']];

  // Nearest of Werner's colours to a point in OKLab. The plates have no really vivid
  // purple, so a wrong hue counts for much more than a wrong strength: an orchid that
  // outshines the book should still be called purple.
  function werner([L, a, b], oklab) {
    let best = null, near = Infinity;
    const chroma = Math.hypot(a, b);
    if (L > 0.84 && chroma < 0.03) {
      const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
      const tinge = chroma > 0.008 ? TINGES.find(([end]) => hue <= end)[1] : L > 0.9 ? 'Snow' : 'Greyish';
      return WERNER.find((c) => c.name === `${tinge} White`);
    }
    for (const c of WERNER) {
      c.lab ||= oklab(...[1, 3, 5].map((i) => parseInt(c.hex.slice(i, i + 2), 16)));
      const [l, p, q] = c.lab, strength = Math.hypot(p, q);
      const hue = Math.max(0, (a - p) ** 2 + (b - q) ** 2 - (chroma - strength) ** 2);
      const d = 0.8 * (L - l) ** 2 + 0.9 * (chroma - strength) ** 2 + 5 * hue;
      if (d < near) { near = d; best = c; }
    }
    return best;
  }

  book.words = { titleCase, named, capital, plural, them, article, unique, place, upon, genitive, meaning, roman, tasteful, spoken, idle, recognise, begun, narrow, complaints, gist, same, everything, heavy, unfit, werner };
})(globalThis.OrchidCures ||= {});
