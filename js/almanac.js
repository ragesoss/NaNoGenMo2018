/* Almanac: things worth having to hand.
 *
 * Wikidata drawn entirely at random is often dull and sometimes grim, so half of each deck
 * is dealt from here. These are ordinary Wikidata items, chosen by hand: only the number
 * matters, and everything else is looked up when it is needed. The names are for people
 * reading this file, and overrule Wikidata where its label would not fit in a sentence
 * (“wart”). To add something, find it on wikidata.org and copy its number.
 */
(function (book) {
  'use strict';

  const TRADES = `
    Q179985 actuary; Q15954519 alchemist; Q635734 archivist; Q155647 astrologer; Q2743689 auctioneer;
    Q4848450 bailiff; Q107198 barber; Q852389 beekeeper; Q474306 bell founder; Q1413170 bookbinder;
    Q833899 butler; Q3303330 calligrapher; Q1734662 cartographer; Q1114448 cartoonist; Q13219637 cellist;
    Q19945412 cheesemaker; Q10873124 chess player; Q506126 chimney sweep; Q2700922 clockmaker; Q7358 clown;
    Q19828939 contortionist; Q38883 cooper; Q5175106 costermonger; Q219184 croupier; Q28001428 falconer;
    Q372391 ferryman; Q550594 fishmonger; Q8011724 fortune teller; Q1413824 glassblower; Q211423 goldsmith;
    Q1537035 gondolier; Q537575 gravedigger; Q17305512 haberdasher; Q189829 hermit; Q16746942 hypnotist;
    Q215548 jester; Q2414466 lamplighter; Q14972848 lexicographer; Q182436 librarian;
    Q1766113 lighthouse keeper; Q3479990 locksmith; Q1124183 lumberjack; Q762707 luthier;
    Q2310145 meteorologist; Q278138 milkman; Q694116 miller; Q674067 mime; Q819677 mountain guide;
    Q7973168 night watchman; Q189010 notary; Q2004963 numismatist; Q18224494 organ grinder; Q765778 organist;
    Q176637 pawnbroker; Q579021 perfumer; Q1475726 philatelist; Q62523648 phrenologist; Q1191329 piano tuner;
    Q252924 plumber; Q356139 proofreader; Q2629392 puppeteer; Q1674312 rag-and-bone man; Q1760988 saddler;
    Q916292 scribe; Q4129937 sexton; Q81710 shepherd; Q578478 sheriff; Q191493 sommelier;
    Q16742175 speleologist; Q328325 stonemason; Q7658473 swineherd; Q242468 tailor; Q365461 tanner;
    Q2114844 taxidermist; Q2024200 telegraphist; Q12339980 thatcher; Q3090865 tightrope walker; Q338221 tinker;
    Q1500389 town crier; Q99521081 Trappist; Q4108101 typesetter; Q2236354 umbrella maker;
    Q23754740 upholsterer; Q15618890 ventriloquist; Q965417 water carrier; Q437512 weaver; Q28466165 whaler;
    Q833418 wheelwright; Q1437754 xylographer; Q322898 zookeeper
  `;

  const MALADIES = `
    Q79928 acne; Q1822031 aibohphobia; Q272436 allergic rhinitis; Q2157183 anthophobia;
    Q220783 arachnophobia; Q5609817 athlete’s foot; Q16838175 barophobia; Q856396 bibliomania;
    Q276469 blisters; Q1338786 blushing; Q994942 bruxism; Q852574 bunions; Q2141001 chilblains;
    Q5114244 chronophobia; Q133696 colour blindness; Q167844 conjunctivitis; Q154558 corns;
    Q2140711 dancing mania; Q117484 dandruff; Q5249152 decidophobia; Q3106901 exploding head syndrome;
    Q160184 flatulence; Q187882 freckles; Q1350326 frostbite; Q1981315 geographic tongue;
    Q684782 goose-flesh; Q133087 gout; Q1084600 hairy tongue; Q537297 heartburn; Q58952 hiccups;
    Q187440 hives; Q6137278 housemaid’s knee; Q935781 hyperhidrosis; Q653971 indigestion; Q1869874 insomnia;
    Q212021 kleptomania; Q85774959 koumpounophobia; Q1194557 laryngitis; Q30314092 mageirocophobia;
    Q769595 meibomian cyst; Q192077 melancholia; Q309067 motion sickness; Q168403 myopia;
    Q1367423 nail-biting; Q31172799 nephophobia; Q510236 neurasthenia; Q202013 nosebleeds;
    Q17624380 papyrophobia; Q1644478 phobophobia; Q52851 plantar fasciitis; Q16379771 pogonophobia;
    Q1269276 pompholyx; Q319595 presbyopia; Q565276 sciatica; Q163865 scurvy; Q388626 sleepwalking;
    Q35830 sneezing; Q8363 Stendhal syndrome; Q202173 styes; Q649717 sunburn; Q13258 synesthesia;
    Q2754884 tarantism; Q736776 tennis elbow; Q192309 tinnitus; Q615363 torticollis; Q1660072 trench foot;
    Q2093127 trigger finger; Q13 triskaidekaphobia; Q10686316 vertigo; Q101971 warts; Q182180 yawning;
    Q1786851 yellow nail syndrome
  `;

  const VIRTUES = `
    Q34255 boredom; Q72468 bureaucracy; Q340003 Buridan’s ass; Q190273 Carpe diem; Q1077064 charity;
    Q1056721 chivalry; Q209722 cognitive dissonance; Q1297822 copyright; Q366791 curiosity; Q216774 destiny;
    Q131133 determinism; Q203698 deus ex machina; Q1889 diplomacy; Q34302 doubt; Q158103 déjà vu;
    Q1761451 embarrassment; Q45003 entropy; Q188739 envy; Q138045 eternity; Q188907 etiquette;
    Q1771260 eudaimonia; Q186150 fallacy; Q605035 fortitude; Q741726 fourth wall; Q9476 free will;
    Q181022 gluttony; Q41690 golden ratio; Q189573 Golden Rule; Q854648 gossip; Q12819497 greed; Q7064 hedonism;
    Q1595931 homesickness; Q815825 hospitality; Q735766 hubris; Q1186677 humility; Q311045 hygge;
    Q3148420 ikigai; Q193942 immortality; Q205 infinity; Q131361 irony; Q131711 kitsch; Q484 laziness;
    Q180910 leisure; Q1970348 luck; Q208702 luminiferous aether; Q273383 memento mori; Q1542815 monomyth;
    Q198835 Monty Hall problem; Q2914277 moral panic; Q80968 nihilism; Q600499 nonsense; Q12151852 nostalgia;
    Q154242 nothing; Q140732 numerology; Q131012 Occam’s razor; Q483372 paradox; Q12846123 patience;
    Q113129622 perpetual motion; Q182053 philosopher’s stone; Q120999319 phlogiston; Q269829 placebo;
    Q1967458 planned obsolescence; Q281287 politeness; Q3071551 pride; Q41693 prisoner’s dilemma;
    Q188728 privacy; Q330104 procrastination; Q1165788 prudence; Q153487 punctuality; Q191359 Pythagoreanism;
    Q4729246 regret; Q878352 rumour; Q1163717 schadenfreude; Q166039 serendipity; Q1050837 Ship of Theseus;
    Q502261 silence; Q7541428 sloth; Q6010868 solitude; Q193394 squaring the circle; Q48235 stoicism;
    Q132 Sunday; Q133182 superstition; Q333173 surprise; Q1121101 synchronicity; Q1147795 temperance;
    Q182154 time travel; Q334622 tragedy of the commons; Q1753199 trolley problem; Q844664 uncanny valley;
    Q44746 uncertainty principle; Q131156 utopia; Q733095 vanitas; Q1321250 vanity; Q211679 zeitgeist;
    Q33378 Zeno’s paradoxes
  `;

  // Orchids that have sat for a good photograph. The first page of a visit comes from here, since
  // somebody is waiting for it, and so does every page if no search is answering at all.
  const ORCHIDS = `
    Q158118 Anacamptis pyramidalis; Q133818 Angraecum sesquipedale; Q15111744 Arundina graminifolia;
    Q159003 Bletilla striata; Q500618 Brassavola nodosa; Q1595652 Bulbophyllum lobbii;
    Q1610215 Bulbophyllum medusae; Q5368589 Caladenia brunonis; Q2855342 Caladenia flava;
    Q2933761 Caleana major; Q5051525 Catasetum pileatum; Q5054128 Cattleya coccinea;
    Q935165 Cattleya labiata; Q369006 Cattleya trianae; Q2673410 Coelogyne cristata;
    Q5191071 Cryptostylis subulata; Q2212913 Cymbidium ensifolium; Q744706 Cypripedium acaule;
    Q977605 Cypripedium reginae; Q3387434 Dendrobium kingianum; Q636713 Dendrobium nobile;
    Q2743970 Dendrophylax lindenii; Q1601353 Disa uniflora; Q3015993 Diuris corymbosa;
    Q5304734 Dracula vampira; Q5382801 Epidendrum radicans; Q158922 Epipogium aphyllum;
    Q3006235 Grammatophyllum speciosum; Q157442 Gymnadenia conopsea; Q142443 Laelia anceps;
    Q5230920 Lepanthes stenophylla; Q6782943 Masdevallia veitchiana; Q6795542 Maxillaria tenuifolia;
    Q159291 Ophrys apifera; Q828375 Ophrys bertolonii; Q1260073 Ophrys bombyliflora; Q900777 Ophrys fusca;
    Q158927 Ophrys insectifera; Q1974931 Ophrys speculum; Q1315197 Orchis italica; Q157435 Orchis mascula;
    Q161518 Orchis simia; Q1944119 Paphiopedilum callosum; Q2700671 Paphiopedilum rothschildianum;
    Q2245154 Paphiopedilum villosum; Q1069597 Phalaenopsis amabilis; Q1312983 Phragmipedium besseae;
    Q157433 Platanthera bifolia; Q1314648 Prosthechea cochleata; Q9064087 Psychopsis papilio;
    Q7256922 Pterostylis curta; Q1055281 Renanthera imschootiana; Q5224297 Restrepia antennifera;
    Q2214916 Rhynchostylis gigantea; Q1235327 Serapias lingua; Q7550191 Sobralia macrantha;
    Q2212462 Spathoglottis plicata; Q1615552 Stanhopea tigrina; Q7781137 Thelymitra crinita;
    Q6615695 Thelymitra ixioides; Q159284 Traunsteinera globosa; Q135323 Vanda coerulea;
    Q22062147 Vanda falcata; Q7224923 Vanilla planifolia; Q15475631 Zygopetalum maculatum
  `;

  // Orchid genera, with roughly how many of their species have been photographed. A random
  // orchid is a random genus, then a random species in it. The last part is the name of the
  // drawer at Wikimedia Commons, where that is not simply the name of the genus.
  const GENERA = `
    Q20813 Acampe 9; Q28095 Acianthera 25; Q20948 Acianthus 7; Q20946 Acineta 8 Acineta (Orchidaceae);
    Q20955 Acriopsis 4; Q20810 Aerangis 26; Q20809 Aeranthes 8; Q21107 Aerides 26; Q20954 Aganisia 6;
    Q28099 Agrostophyllum 55; Q20820 Amerorchis 0; Q28107 Anacamptis 35; Q20952 Anathallis 44;
    Q5943464 Andinia 8 Andinia (Orchidaceae); Q21139 Angraecum 54; Q20956 Anguloa 15; Q20846 Anoectochilus 17;
    Q9385262 Ansellia 2; Q20815 Aplectrum 2; Q133794 Appendicula 74; Q133781 Arachnis 8 Arachnis (Orchidaceae);
    Q133789 Arethusa 8 Arethusa (Orchidaceae); Q292743 Arpophyllum 3; Q133736 Arundina 5; Q133788 Ascocentrum 0;
    Q311012 Aspasia 5 Aspasia (Orchidaceae); Q2670159 Barbosella 10; Q133758 Barkeria 15; Q2670129 Bartholina 2;
    Q1318738 Batemannia 4; Q133784 Bifrenaria 24; Q311069 Bletia 16; Q133743 Bletilla 10;
    Q2813943 Bonatea 8 Bonatea (Orchidaceae); Q3291962 Brachionidium 3; Q258238 Brachycorythis 10;
    Q8251703 Brasiliorchis 12; Q94815 Brassavola 13; Q133793 Brassia 21; Q1955380 Bromheadia 7;
    Q133759 Broughtonia 7; Q134091 Bulbophyllum 35; Q2139126 Cadetia 0; Q2720020 Caladenia 32;
    Q133768 Calanthe 99; Q3291981 Caleana 12; Q1304801 Calochilus 16; Q386935 Calopogon 9;
    Q13398625 Calypso 8 Calypso (Orchidaceae); Q8256041 Camaridium 14; Q2670102 Campylocentrum 24;
    Q1304752 Capanemia 6; Q133751 Catasetum 69; Q133733 Cattleya 35; Q311010 Caularthron 3;
    Q162001 Cephalanthera 29; Q1303832 Ceratandra 8; Q3285537 Ceratostylis 71; Q429883 Chiloglottis 22;
    Q2248680 Chiloschista 26; Q1303818 Chloraea 8 Chloraea (Orchidaceae); Q8457415 Christensonella 7;
    Q134242 Chysis 7; Q2670114 Cirrhaea 6; Q1319349 Cischweinfia 9; Q2670141 Cleisostoma 41;
    Q134020 Cleistes 20; Q1301224 Clowesia 6; Q2068974 Cochleanthes 5; Q310936 Codonorchis 2; Q3292007 Coelia 4;
    Q2206870 Coelogyne 75; Q2670098 Comparettia 10; Q163537 Corallorhiza 22; Q3484449 Coryanthes 21;
    Q2670152 Corybas 8 Corybas (Orchidaceae); Q2160162 Corycium 11; Q133281 Corymborkis 4; Q311026 Cranichis 8;
    Q1301242 Cremastra 5; Q1301631 Cryptochilus 4; Q1955406 Cryptostylis 15; Q1621993 Cuitlauzina 5;
    Q1621793 Cyanicula 0; Q133797 Cyclopogon 16; Q2326403 Cycnoches 17; Q843914 Cymbidium 46;
    Q1318743 Cynorkis 29; Q133773 Cypripedium 51; Q8353041 Cyrtochilum 41; Q2018910 Cyrtopodium 30;
    Q1621804 Cyrtorchis 9; Q291548 Cyrtosia 8 Cyrtosia (Orchidaceae); Q1319321 Cyrtostylis 8;
    Q311044 Dactylorhiza 60; Q133778 Dendrobium 38; Q2720025 Dendrochilum 0; Q1301232 Dendrophylax 4;
    Q8355276 Diaphananthe 6; Q2248259 Dichaea 28; Q2159150 Didymoplexis 7; Q2269160 Dienia 2;
    Q3906540 Dimerandra 3; Q1621777 Dimorphorchis 8; Q2062901 Dipodium 22; Q599025 Disa 8 Disa (Orchidaceae);
    Q2279982 Disperis 29; Q2720016 Diuris 80; Q1301777 Domingoa 3; Q311763 Dossinia 3;
    Q133719 Dracula 13 Dracula (Orchidaceae); Q2670090 Dryadella 7; Q3299946 Earina 5; Q134033 Elleanthus 19;
    Q133786 Encyclia 59; Q133728 Epidendrum 35; Q1948936 Epigeneium 0; Q161844 Epipactis 48;
    Q162104 Epipogium 10; Q2170639 Eria 8 Eria (Orchidaceae); Q751477 Eriochilus 10; Q1304773 Eriopsis 5;
    Q16916703 Erycina 8 Erycina (Orchidaceae); Q1301809 Esmeralda 8 Esmeralda (Orchidaceae);
    Q281862 Eulophia 30; Q1301264 Eulophiella 3; Q3906022 Eurychone 3; Q3906027 Fernandezia 13;
    Q2110941 Galeandra 19; Q2673673 Galearis 12; Q133726 Galeola 3; Q133277 Gastrochilus 36;
    Q133278 Gastrodia 19; Q3906323 Gavilea 10; Q1309069 Genoplesium 26; Q1301963 Geodorum 4;
    Q2670108 Glossodia 8 Glossodia (Orchidaceae); Q1309039 Gomesa 68; Q2390653 Gongora 1 Gongora (Orchidaceae);
    Q163556 Goodyera 38; Q1890526 Govenia 10; Q1304087 Grammangis 2; Q2372901 Grammatophyllum 13;
    Q1309105 Grobya 3; Q134721 Guarianthe 7; Q162057 Gymnadenia 38; Q133724 Habenaria 31; Q13091385 Hammarbya 4;
    Q2670070 Hemipilia 17; Q163975 Herminium 11; Q9003374 Heterotaxis 11; Q3291967 Hexalectris 2;
    Q163991 Himantoglossum 22; Q136694 Holcoglossum 22; Q1309047 Homalopetalum 1; Q3308405 Houlletia 6;
    Q1303812 Huntleya 9; Q3906198 Ionopsis 3; Q2603754 Isabelia 4; Q3308369 Isochilus 5; Q309485 Isotria 3;
    Q3906162 Jacquiniella 2; Q2673663 Jumellea 16; Q1303731 Kefersteinia 15; Q2673793 Kegeliella 3;
    Q1318697 Koellensteinia 10; Q2673830 Lacaena 3; Q133101 Laelia 8 Laelia (Orchidaceae);
    Q150436 Lankesterella 5; Q9021479 Leochilus 6; Q1955302 Lepanthes 77; Q3300050 Lepanthopsis 5;
    Q137039 Leptotes 8 Leptotes (Orchidaceae); Q159414 Limodorum 9; Q162097 Liparis 8 Liparis (Orchidaceae);
    Q2673646 Lockhartia 10; Q1920024 Ludisia 2; Q539146 Lueddemannia 2; Q2456301 Luisia 35; Q2319547 Lycaste 27;
    Q1303825 Lycomormium 5; Q3906562 Lyperanthus 3; Q1486024 Macodes 6; Q3906537 Macradenia 5;
    Q3906564 Macroclinium 7; Q163994 Malaxis 25; Q132700 Masdevallia 29; Q2719986 Maxillaria 94;
    Q9030758 Maxillariella 6; Q1304331 Mediocalcar 12; Q311896 Meiracyllium 5; Q14698671 Mexipedium 2;
    Q2707461 Microcoelia 8; Q3241818 Microtis 8 Microtis (Orchidaceae); Q2347758 Miltonia 20;
    Q2344941 Miltoniopsis 9; Q2344964 Mormodes 28; Q1300752 Mormolyca 3; Q3308433 Myoxanthus 13;
    Q1151122 Myrmecophila 8 Myrmecophila (Orchidaceae); Q2673777 Mystacidium 7; Q1319270 Neobenthamia 0;
    Q2390707 Neofinetia 0; Q1303503 Neogardneria 2; Q163988 Neottia 28; Q2900972 Neottianthe 0;
    Q1948922 Nervilia 25; Q3906429 Nidema 2; Q2673828 Notylia 18; Q1300361 Oberonia 108; Q3292005 Octomeria 59;
    Q1304012 Oeceoclades 15; Q1602878 Oeonia 4; Q1319694 Oeoniella 3; Q3906352 Oerstedella 0;
    Q133754 Oncidium 33; Q157544 Ophrys 130; Q161714 Orchis 45; Q1303609 Oreorchis 5; Q9053179 Ornithidium 7;
    Q1319337 Ornithocephalus 8 Ornithocephalus (Orchidaceae); Q3906531 Orthoceras 3 Orthoceras (Orchidaceae);
    Q1303532 Otochilus 0; Q3906248 Otoglossum 7; Q1304222 Pabstia 4; Q7121833 Pabstiella 40;
    Q2473744 Paphinia 11; Q131523 Paphiopedilum 30; Q736215 Papilionanthe 10; Q7133767 Paracaleana 0;
    Q1301654 Paraphalaenopsis 5; Q1303559 Pecteilis 5; Q291060 Pelexia 12;
    Q2333104 Peristeria 8 Peristeria (Orchidaceae); Q1309468 Peristylus 38; Q3906345 Pescatoria 19;
    Q2719951 Phaius 24; Q133897 Phalaenopsis 36; Q1300407 Pholidota 4 Pholidota (Orchidaceae);
    Q132709 Phragmipedium 30; Q1249117 Phreatia 44; Q3283496 Pinalia 45; Q161849 Platanthera 36;
    Q3308350 Platystele 17; Q3906285 Plectrelminthus 2; Q1989603 Pleione 8 Pleione (Orchidaceae);
    Q29979 Pleurothallis 99; Q1301639 Podangis 1; Q2258658 Podochilus 24; Q134023 Pogonia 8;
    Q628073 Polycycnis 7; Q2333118 Polystachya 60; Q1319675 Pomatocalpa 11; Q2719981 Ponerorchis 4;
    Q137032 Ponthieva 15; Q2673857 Porroglossum 8; Q3308356 Prasophyllum 66; Q1309357 Promenaea 8;
    Q1955309 Prosthechea 26; Q3308313 Pseudolaelia 6; Q162048 Pseudorchis 8; Q311899 Psilochilus 2;
    Q1319329 Psychilis 8; Q2673653 Psychopsis 8 Psychopsis (Orchidaceae); Q134246 Pterostylis 166;
    Q1320329 Pterygodium 14; Q3292546 Rangaeris 1; Q2719935 Renanthera 21; Q376622 Restrepia 35;
    Q137012 Rhizanthella 6; Q136683 Rhyncholaelia 3; Q1319432 Rhynchostele 18; Q1300371 Rhynchostylis 8;
    Q1955317 Robiquetia 37; Q973187 Rodriguezia 17; Q2042623 Rossioglossum 11; Q2673814 Rudolfiella 4;
    Q150407 Sacoila 6; Q2719962 Sarcochilus 18; Q137051 Sarcoglottis 14;
    Q646860 Satyrium 54 Satyrium (Orchidaceae); Q3308291 Scaphosepalum 18; Q1922368 Scaphyglottis 26;
    Q1601203 Schoenorchis 13; Q3308426 Schomburgkia 1; Q3308362 Scuticaria 8 Scuticaria (Orchidaceae);
    Q138016 Selenipedium 5; Q230118 Serapias 28; Q2673853 Sievekingia 7; Q7512441 Sigmatostalix 0;
    Q133231 Sobralia 38; Q2719996 Spathoglottis 41; Q10373662 Specklinia 26; Q163541 Spiranthes 47;
    Q2719974 Stanhopea 28; Q2720003 Stelis 8 Stelis (Orchidaceae); Q1587099 Stenia 8 Stenia (Orchidaceae);
    Q1601314 Stenoglottis 6; Q310649 Stenorrhynchos 3; Q6135132 Sudamerlycaste 20; Q1601232 Taeniophyllum 162;
    Q2867938 Tainia 14; Q5475363 Telipogon 18; Q1319259 Tetramicra 3; Q3299954 Thelymitra 98;
    Q3238488 Thrixspermum 73; Q2390693 Thunia 7; Q3238180 Tipularia 5; Q1300463 Tolumnia 15;
    Q159338 Traunsteinera 9; Q3308278 Trevoria 3; Q2603797 Trichocentrum 32; Q7840728 Trichoceros 6;
    Q2391468 Trichoglottis 42; Q2249054 Trichopilia 17; Q2673800 Trichosalpinx 13;
    Q265684 Trigonidium 8 Trigonidium (Orchidaceae); Q135769 Triphora 8 Triphora (Orchidaceae);
    Q1955392 Trisetella 8; Q6826234 Trizeuxis 2; Q2670134 Tropidia 8 Tropidia (Orchidaceae);
    Q286061 Vanda 8 Vanda (Orchidaceae); Q2473676 Vandopsis 5; Q162044 Vanilla 50; Q14517826 Warczewiczella 8;
    Q1955398 Warmingia 3; Q1307243 Warrea 2; Q2670066 Xylobium 9; Q3906031 Zelenkoa 2; Q782311 Zeuxine 26;
    Q2673839 Zootrophion 12; Q133749 Zygopetalum 15; Q585555 Zygosepalum 2; Q518963 Zygostates 13
  `;

  const rows = (text) => text.split(';').map((row) => row.trim().match(/^(Q\d+) (.+)$/)).map(([, id, label]) => ({ id, label }));
  const almanac = { trade: rows(TRADES), malady: rows(MALADIES), virtue: rows(VIRTUES), orchids: rows(ORCHIDS) };
  almanac.genera = rows(GENERA).map(({ id, label }) => {
    const [, name, size, drawer] = label.match(/^(\S+) (\d+) ?(.*)$/);
    return { id, name, weight: Math.sqrt(Number(size) + 2), drawer: drawer || name };
  });
  almanac.known = new Map([...almanac.trade, ...almanac.malady, ...almanac.virtue].map((x) => [x.id, x.label]));
  book.almanac = almanac;
})(globalThis.OrchidCures ||= {});
