// Every number the cat simulation uses, in seconds and per-minute rates (never ticks).
// Old values were per 400 ms tick (docs/facts.md section 5); conversions are noted where they matter.

/** Fixed simulation step, seconds. */
export const STEP = 0.1;
/** Longest stretch of time one update() may simulate (tab-switch spikes are dropped beyond it). */
export const MAX_FRAME = 0.5;
/** Creatures and the old tick-based rules advance on this beat (the old 400 ms tick). */
export const BEAT = 0.4;

export const NEED_KEYS = ['energy', 'hunger', 'thirst', 'fun', 'love'];

/** Need drift, per minute. Targets (product.md 6.1): hunger 0→75 in ~20 min, thirst 0→75 in ~12 min,
 *  awake 6–10 min, nap 2–4 min, fun 70→25 in ~5 min of drain (~10 idle min with its own pastimes, so a play or
 *  pets wish comes within ~8–12 idle minutes), love 65→25 in ~10 min. */
export const RATE = {
  hunger: 3.75,          // per min, while the world has food (or a treat is down)
  thirst: 6.25,          // per min, while the world has water
  energyIdle: 5,         // per min awake and still, × (0.85 + lazy × 0.3)
  energyWalk: 9,         // per min while walking a route
  energyPlay: 14,        // per min while playing (stalk, ball, chase, toy, zoomies)
  energyNap: 15,         // per min gained while asleep (a nap from ~55 lasts ~3 min)
  napNight: 0.55,        // nap gain multiplier at night: night sleep is long
  energyLoaf: 6.5,       // per min gained while loafing (net +1.5 over idle drain)
  nightDrain: 1.5,       // energy drain multiplier at night
  fun: 8,                // per min awake, × (0.7 + playful × 0.6)
  funAsleep: 1.3,        // per min asleep
  love: 3.7,             // per min awake, × (0.6 + affectionate × 0.8)
  loveAsleep: 1.6,       // per min asleep
};

/** Need gains from activities, per second or per event. */
export const GAIN = {
  wanderTile: 0.02,      // fun per tile walked while wandering (pastimes only slow boredom; play with you cures it)
  zoomies: 0.2,          // fun per second dashing
  toy: 0.1,              // fun per second batting a toy plant
  fish: 0.06,            // fun per second fishing
  watch: 0.04,           // fun per second watching a creature
  sniffNew: 0.6,         // fun for sniffing something new
  creaturePounce: 0.4,   // fun for pouncing at a creature
  featherPounce: 9,      // fun per feather pounce
  featherEnergy: 1.2,    // energy spent per feather pounce
  ballBat: 8,            // fun per ball bat
  ballEnergy: 1,         // energy spent per bat
  drink: 25,             // thirst drop per second drinking
  eat: 12,               // hunger drop per second eating
  bowlPerHunger: 0.4,    // bowl used per point of hunger eaten (old 4 per 10)
  treatHunger: 40,       // hunger drop for a treat
  treatLove: 6,          // love for a treat (if not too many)
  visitLove: 4,          // love when it comes to sit by you
  patLove: 12,           // love per liked pat
  patLoveFull: 3,        // ... when love is already above 85
  strokeLove: 6,         // love per liked stroke (head; back × 0.7)
  brushLove: 7,          // love every 3 brush strokes
  wishPlayAlone: 25,     // fun when a play wish runs out
  wishPetsAlone: 15,     // love when a pets wish runs out
};

/** Lines at which a need interrupts whatever the cat is doing. */
export const URGENT = { thirst: 82, hunger: 82, energyBase: 20, energyLazy: 16 };

/** Bond levels: start of each level and its label. */
export const BOND = [{ at: 0, label: 'Shy' }, { at: 20, label: 'Friendly' }, { at: 45, label: 'Close' }, { at: 75, label: 'Best friends' }];
/** Bond changes (facts 5.3). */
export const BOND_GAIN = {
  pat: 0.4, patFirst: 2, patWindow: 12,  // +0.4 for the first 2 pets in 12 s
  shy: 0.2,              // a shy refusal still counts a little
  treat: 0.8,            // per treat, only while ≤ treatMax in treatWindow
  treatMax: 3, treatWindow: 120,
  wish: 5, wishMissed: -1,
  gift: 1.5, bowlEmpty: 1.5, visit: 0.3,
  featherEvery: 3, feather: 0.6,         // every 3rd pounce
  ballEvery: 2, ball: 0.5,               // every 2nd bat
  brushEvery: 12, brush: 1.5,            // every 12 strokes
};
/** Call success per bond level, × (0.7 + affectionate × 0.5). */
export const CALL_ODDS = [0.3, 0.6, 0.85, 0.95];
export const CALL_COOLDOWN = 4.8;        // seconds ("heard you the first time")

/** Offline catch-up (product.md 6.1). */
export const AWAY = {
  cap: 8 * 3600,         // seconds of needs catch-up at most
  chunk: 60,             // coarse step, seconds
  slow: 0.25,            // fun and love fall at this share of the awake rate
  greetAfter: 600,       // seconds away before a greeting
  fadeAfterDays: 3,      // bond fades only after this many days away
  fadePerDay: 0.5,       // bond lost per day beyond that
  eatAbove: 75,          // hunger at which it eats from the bowl while away
  drinkAbove: 75,        // thirst at which it drinks while away
  sleepBelow: 35,        // energy at which it sleeps while away (night: nightSleepBelow)
  nightSleepBelow: 80,
};

/** Brain (product.md 6.3). */
export const BRAIN = {
  inertia: 1.25,         // the current behaviour's score is multiplied by this
  margin: 0.2,           // a rival must beat the current (held) score by this much to take over
  minCommit: 3,          // seconds before a non-urgent rival may take over
  urgent: 10,            // scores at or above this interrupt at once
  temperature: 0.15,     // softmax among the top three
  memory: 6,             // behaviours remembered
  variety: 60,           // seconds during which a repeat scores lower
  repeat: 0.5,           // score multiplier for a recent repeat
  retry: 5,              // seconds a behaviour that failed or could not start is left alone
};

/** Locomotion (product.md 6.4), tiles per second. */
export const GAIT = { sneak: 1.2, walk: 2.2, trot: 3.4, dash: 6 };
export const EASE = 0.25;                // seconds to reach full speed, and to stop
export const STRIDE = 0.5;               // tiles per walk frame
export const BODY_R = 0.3;               // half-width of the cat's body for line-of-sight checks
export const PAUSE = { min: 0.5, max: 1.5, perSec: 0.15 };  // curious pauses while wandering: chance per second × curious

/** Touch (product.md 6.4). */
export const TOUCH = {
  near: 0.95,            // a tap within this many tiles of the cat's centre lands on it
  strokeLen: 0.8,        // tiles of drag over the cat that make one stroke
  brushLen: 0.35,        // tiles of drag that make one brush stroke
  warn: 0.6,             // irritation that flicks the tail
  refuse: 0.85,          // irritation that makes it swat and walk off
  tolerance: { base: 0.85, affectionate: 0.25, perLevel: 0.05, max: 1.12 },  // thresholds × this
  irritation: { pat: 0.2, head: 0.05, back: 0.07, rearLiked: 0.07, rearDisliked: 0.18, belly: 0.3, bellyRolled: 0.03, brush: 0.03 },
  asleep: 0.5,           // irritation multiplier while it sleeps
  rear: { milo: 1, kedi: 0, tama: -1 },  // how each cat feels about the base of its tail
  afterRefuse: 0.55,     // irritation left after a refusal
  shyPat: 0.35,          // shy cats accept a pat with this + affectionate × 0.5
  shyBrush: 0.4,         // ... and the first brush stroke with this + affectionate × 0.5
  rollOdds: 0.35,        // chance it rolls over when petted at bond ≥ Close
};

/** Emotion (product.md 6.2): decay and pushes. */
export const EMOTION = {
  valenceHalfLife: 90,   // seconds
  arousalHalfLife: 20,
  fearHalfLife: 8,
  irritationDecay: 0.035, // per second, linear
  arousalBase: { night: 0.1, dawn: 0.35, day: 0.2, dusk: 0.35 },
  grumpy: 15,            // seconds grumpy after a refusal
  push: {
    liked: { valence: 0.15, arousal: -0.05 },
    disliked: { valence: -0.1, arousal: 0.1 },
    fright: { valence: -0.3, arousal: 0.6, fear: 1 },
    play: { valence: 0.08, arousal: 0.15 },
    treat: { valence: 0.25 },
    wish: { valence: 0.4 },
    wishMissed: { valence: -0.3 },
    gift: { valence: 0.1 },
    bond: { valence: 0.3 },
  },
};

/** Mood (product.md 6.2). */
export const MOOD = {
  hold: 4,               // seconds a mood holds at least
  margin: 0.1,           // a mood stays while its activation is above 1 - margin
  avgMargin: 4,          // points of slack on the Happy/Content/Restless average
};

/** Heart and other marks, seconds. */
export const MARK = { heart: 2.2, heartLong: 3, fright: 2.6, sparkle: 0.9, greet: 2.5, zzzCycle: 2, tailCycle: 0.8, wishCycle: 1.6 };

/** Wishes (facts 5.7), seconds. */
export const WISH = {
  first: 24, lasts: 64, coolDone: 56, coolMissed: 48,
  foodHunger: 60, playFun: 28, playEnergy: 35, petsLove: 28,
  petsDoneLove: 80, progress: { pets: 2, brush: 3, feather: 3, ball: 2 },
};

/** Gifts (facts 5.8). */
export const GIFT = {
  first: 48, cool: 72, maxOnGround: 3,
  levelOdds: [0, 0.5, 1, 1.6], wanderOdds: 0.08, fishOdds: 0.25,
  toYouWithin: 30, homeWithin: 40, pointerFresh: 10,
  kinds: ['leaf', 'feather', 'flower', 'pebble', 'stick', 'shell'],
};

/** Toys and items. */
export const TOY = {
  featherLive: 4.5,      // seconds the feather stays interesting after it last moved
  featherLeave: 3,       // seconds of interest lost when the pointer leaves the world
  featherReach: 1.7,     // tiles: close enough to pounce
  wiggle: 0.8,           // seconds crouched before a pounce
  pounce: 0.5,           // seconds in the pounce pose
  ballRoll: [2, 5],      // tiles a bat sends it
  ballRandom: 0.35,      // chance a bat goes in a random direction
  ballSpeed: 4,          // tiles per second while rolling
  ballMaxBats: 8,        // then it sits on the ball
  ballIdle: 30,          // seconds a ball left alone stays
  sleepWake: 0.7,        // per-second chance the feather wakes a rested friendly cat (old 25% per tick)
  sleepWakeEnergy: 55,
  wantFun: 97, wantEnergy: 12,
};

/** Creatures (facts 5.9). */
export const SCARY = { sees: 5, loses: 7, calm: 10, wary: 90, watch: 14, homeBeats: 8, stuck: 8 };
export const CREATURE = {
  flyOdds: 0.55, hopEvery: 3, hopOdds: 0.5, walkEvery: 2, walkOdds: 0.45,
  fleeBeats: 4, shooBeats: 3,
  habitat: 2,            // tiles from its habitat it roams freely
  speed: { fly: 3, hop: 6, walk: 2.5 },  // tiles per second between cells (drawing only)
};

/** Behaviour timings, seconds (old ticks × 0.4, lengthened where the slower clock asks for it). */
export const TIME = {
  drinkMax: 6, eatMax: 10, knead: 1.6, stretch: 1.2, groom: [2.4, 4], loaf: [8, 20], sit: [2, 6],
  sitBy: [3.2, 7], rub: 1.6, toy: 2.8, fish: [3.2, 5.2], watch: [2.4, 4.4], sniff: 1.6, sniffShort: 1.2,
  petted: 1.6, roll: 2, brushed: 1.6, visit: 3.2, scared: 10, calm: 1.2, swat: 0.6, askFood: 20,
  meowEvery: 5, chaseGiveUp: 5.6, chaseRepath: 0.4, pounce: 1.2, gift: 2.4, greet: 2.4, treatEat: 2,
  zoomiesStop: 1.6, wanderEnd: [0.4, 1.6], napMax: 600,
};

/** Distances, tiles (BFS steps unless noted). */
export const RANGE = {
  wanderMin: 3, wanderMax: 8, wanderCurious: 8, creature: 6, toy: 12, shore: 10, hide: 10, fav: 25,
  zoomies: [8, 16], away: [4, 8], napNearYou: 25, comeWithin: 40, crouchAt: 3, pointerLook: 6,
};

/** Recent-pointer windows, seconds. */
export const POINTER = { visit: 3.2, napNear: 16, look: 2 };

/** Day phase effects. */
export const DAY = {
  napNight: 1.5,         // nap score × at night
  playDawnDusk: 1.6,     // play and zoomies score × at dawn and dusk
};
