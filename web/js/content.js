// Sprout content, mirrored from ../../CONTENT-BIBLE.md and BUILD-SPEC.md. `img` names a tile in ../assets/objects/ (null = no art yet).
window.SPROUT = window.SPROUT || {};
(function (S) {
  const W = (w, g, img) => ({ w, g, img: img || null, family: w.slice(1), vowel: w[1] });
  S.WORDS = [
    // a-garden (free sample)
    W('cat','a','cat'), W('hat','a','hat'), W('bat','a','bat'), W('rat','a','rat'), W('mat','a','mat'),
    W('can','a','can'), W('fan','a','fan'), W('man','a'), W('pan','a','pan'), W('van','a','van'),
    W('cap','a','cap'), W('map','a','map'), W('tap','a','tap'), W('nap','a'), W('bag','a','bag'),
    W('tag','a','tag'), W('rag','a'), W('dad','a'), W('sad','a'), W('pad','a'),
    // i-garden
    W('pig','i','pig'), W('pin','i'), W('bin','i'), W('fin','i'), W('tin','i'), W('win','i'), W('lip','i'), W('zip','i'),
    W('hip','i'), W('dip','i'), W('dig','i'), W('big','i'), W('wig','i'), W('kid','i'), W('lid','i'), W('sit','i'),
    // o-garden
    W('dog','o'), W('log','o'), W('fog','o'), W('jog','o'), W('pot','o'), W('hot','o'), W('dot','o'), W('cot','o'),
    W('box','o'), W('fox','o'), W('top','o'), W('mop','o'), W('hop','o'), W('rod','o'), W('nod','o'),
    // u-garden
    W('sun','u','sun'), W('bun','u'), W('run','u'), W('fun','u'), W('bug','u'), W('hug','u'), W('mug','u'), W('rug','u'),
    W('jug','u'), W('nut','u'), W('hut','u'), W('cut','u'), W('bus','u','bus'), W('tub','u'), W('cub','u'), W('cup','u'), W('pup','u'),
    // e-garden
    W('hen','e'), W('pen','e'), W('ten','e'), W('den','e'), W('bed','e'), W('red','e'), W('net','e'), W('jet','e'),
    W('pet','e'), W('wet','e'), W('vet','e'), W('leg','e'), W('peg','e'), W('web','e'),
  ];
  S.GARDENS = [
    { id: 'a', name: 'Apple Garden', keyword: 'apple' },
    { id: 'i', name: 'Insect Garden', keyword: 'insect' },
    { id: 'o', name: 'Octopus Garden', keyword: 'octopus' },
    { id: 'u', name: 'Umbrella Garden', keyword: 'umbrella' },
    { id: 'e', name: 'Egg Garden', keyword: 'egg' },
  ];
  S.VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);
  S.isVowel = (ch) => S.VOWELS.has(ch);
  S.CONSONANTS = ['b','c','d','f','g','h','j','k','l','m','n','p','r','s','t','v','w','z'];
  S.CONFUSABLE = [['b','d','p'], ['m','n'], ['f','v'], ['s','z'], ['c','g','k']];
  S.confusable = (a, b) => S.CONFUSABLE.some((g) => g.includes(a) && g.includes(b));
  // Letters that spell the same sound (c and k both say /k/). One is never the wrong answer when the other is wanted.
  S.SAME_SOUND = [['c', 'k']];
  S.sameSound = (a, b) => a === b || S.SAME_SOUND.some((g) => g.includes(a) && g.includes(b));

  // The eight worlds. `screen` is the router name of the lesson; `icon` is what the path node and grown-ups show.
  S.WORLDS = [
    { id: 'e1', name: 'Sound Safari', track: 'english', icon: { letter: 's' }, screen: 'e1' },
    { id: 'm1', name: 'Count the Garden', track: 'maths', icon: { num: '3' }, screen: 'm1' },
    { id: 'e2', name: 'Blend Bridge', track: 'english', icon: { img: 'cat' }, screen: 'lesson' },
    { id: 'm2', name: 'Ten and Some More', track: 'maths', icon: { num: '13' }, screen: 'm2' },
    { id: 'e3', name: 'Say it, Build it', track: 'english', icon: { img: 'pig' }, screen: 'e3' },
    { id: 'm3', name: 'Number Builders', track: 'maths', icon: { num: '5' }, screen: 'm3' },
    { id: 'e4', name: 'Story Steps', track: 'english', icon: { letter: 'the' }, screen: 'e4' },
    { id: 'm4', name: 'Tens to a Hundred', track: 'maths', icon: { num: '100' }, screen: 'm4' },
  ];
  S.worldById = (id) => S.WORLDS.find((w) => w.id === id);

  // The Path (STORY-ARC.md §1): units of four lesson levels, each closed by a story chapter.
  S.PATH = [
    { id: 'u1', name: 'Sounds and counting', color: '#3FA45A', levels: ['e1', 'm1', 'e1', 'm1'], story: 'mango' },
    { id: 'u2', name: 'Blending and teens', color: '#3E8FD8', levels: ['e2', 'm2', 'e2', 'm2'], story: 'pebbles' },
    { id: 'u3', name: 'Building words and pairs', color: '#F5A524', levels: ['e3', 'm3', 'e3', 'm3'], story: 'picnic' },
    { id: 'u4', name: 'Sentences and tens', color: '#8A5CD1', levels: ['e4', 'm4', 'e4', 'm4'], story: 'hat' },
    { id: 'u5', name: 'All together', color: '#E8534A', levels: ['e2', 'm1', 'e4', 'm3'], story: 'bridge' },
  ];
  // Flat list of nodes in path order: { id: 'u1.0', unit, i, world } or { id: 'u1.s', unit, story }.
  S.pathNodes = () => S.PATH.flatMap((u) => [
    ...u.levels.map((w, i) => ({ id: `${u.id}.${i}`, unit: u, i, world: w })),
    { id: `${u.id}.s`, unit: u, i: u.levels.length, story: u.story },
  ]);

  S.PRAISE = ['yes1','yes2','yes3','yes4','yes5','yes6','yes7','yes8'];
  S.SLEEPY = ['sleepy1','sleepy2','sleepy3'];
  // Tiles that exist in ../assets/objects/ right now (each also has a cut-out in ../assets/cutouts/).
  S.TILES = ['cat', 'hat', 'sun', 'bus', 'pig', 'mango', 'bat', 'rat', 'mat', 'can', 'fan', 'pan', 'van', 'cap', 'map', 'tap', 'bag', 'tag',
    // art batch 1 (2026-12-05): E1 keywords for a i n d g o k. axe, ink and key are left out: E3 builds every 3-letter tile.
    'apple', 'ant', 'insect', 'igloo', 'nut', 'net', 'nest', 'dog', 'duck', 'drum', 'goat', 'gate', 'gift', 'octopus', 'otter', 'orange', 'kite', 'king'];
  // The last SOUND of a tile, as the letter she learns for it. null = not one of those sounds, so the word stays out of
  // "ends with" questions. When a new tile's last letter is not its last sound, add it here.
  S.END_SOUND = { gate: 't', kite: 't', king: null, igloo: null, mango: null, otter: null, apple: null, orange: null };
  S.endSound = (w) => (w in S.END_SOUND ? S.END_SOUND[w] : w[w.length - 1]);
  S.hasArt = (x) => !!x.img && S.TILES.includes(x.img);
  S.hasTile = (key) => S.TILES.includes(key);
  S.wordsWithArt = (garden) => S.WORDS.filter((x) => x.g === garden && S.hasArt(x));

  // ---------- E1 · Sound Safari ----------
  S.SOUND_SETS = [['s','a','t','p'], ['i','n','m','d'], ['g','o','c','k'], ['e','u','r','h'], ['b','f','l','j'], ['v','w','y','z']];
  S.KEYWORDS = { s: ['sun','sock','snake'], a: ['apple','ant','axe'], t: ['tap','tent','tiger'], p: ['pig','pan','pen'],
    i: ['insect','igloo','ink'], n: ['nut','net','nest'], m: ['mango','mat','map','moon','mug'], d: ['dog','duck','drum'],
    g: ['goat','gate','gift'], o: ['octopus','orange','otter'], c: ['cat','can','cap','cup','car'], k: ['kite','key','king'],
    e: ['egg','elephant','elbow'], u: ['umbrella','up','under'], r: ['rat','ring','rain'], h: ['hat','hen','house'],
    b: ['bus','bat','bag','ball'], f: ['fan','fox','fish'], l: ['leg','lion','lamp'], j: ['jet','jam','jug'],
    v: ['van','vase','violin'], w: ['web','watch','wall'], y: ['yak','yo-yo','yellow'], z: ['zip','zebra','zoo'] };
  // Objects with art, by first sound: the spec's keywords first, then any other tile with that first letter (all c-words here start with /k/).
  S.artFor = (snd) => { const kw = (S.KEYWORDS[snd] || []).filter(S.hasTile); return [...kw, ...S.TILES.filter((k) => k[0] === snd && !kw.includes(k))]; };
  // Teaching order: the spec's sets in order, keeping only sounds that have a picture to show.
  S.E1_ORDER = S.SOUND_SETS.flat().filter((c) => S.artFor(c).length);

  // ---------- E4 · Story Steps ----------
  S.TRICKY = ['the', 'a', 'I', 'is', 'to', 'no', 'go'];
  S.ACTORS = ['cat', 'rat', 'pig', 'bat'];
  S.BASES = { mat: ['on'], hat: ['in', 'on'], van: ['in', 'on'], bag: ['in'], bus: ['in', 'on'] };

  // ---------- numbers ----------
  const ONES = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];
  const TENS = { 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety', 100: 'one_hundred' };
  S.numWord = (n) => (n >= 0 && n <= 20 ? ONES[n] : TENS[n] || null);
  S.rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  S.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
})(window.SPROUT);
