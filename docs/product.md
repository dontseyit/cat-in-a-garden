# Postcards from Kedi: product spec for the rebuild

This is the plan the rebuild follows. `docs/facts.md` holds what the old engine did, with numbers and
old line references (`old:NNNN` points into the frozen copy at
`/private/tmp/claude-502/s/662247854211/scratchpad/old-index.html`). Where this file and the facts
disagree, this file wins.

The old interface is not a reference. Nobody building the new UI reads the old HTML/CSS/markup or
the old UI code. Engine agents may read old *logic* (simulation, generator, formats, QR) to port it.

---

## 1. The product in one paragraph

Postcards from Kedi is a small browser game. A pixel cat lives in a pixel world you own. You watch
it, pet it, feed it and play with it. It has a personality, needs, moods and a bond with you, and it
decides for itself what to do. You can change the cat and the world with ready-made choices, or open
the builder and change anything: the map, every 8×8 sprite, colours, and the recipe that grows the
landscape. Sprites carry a role (water, food bowl, bed, hiding place, toy, obstacle, creature…) so
anything you draw fits into the cat's life. You keep what you make as a downloadable postcard, or as a
QR code drawn as a tiny garden. No accounts, no links, no server: everything stays in the browser.

## 2. Decisions taken (owner, 2026-12-16)

| Topic | Decision |
|---|---|
| Link sharing, visitor mode, Copy link | Removed. Nothing about them ships. |
| GIF clip | Removed. |
| Sets, set files, palette files | Removed. Palettes inside a world stay (switch, add, rename, delete, edit colours). |
| Time | Needs persist. While away, time catches up (capped). A soft day and night from the local clock. |
| Code | ES modules, no build step, no dependencies. `index.html` + `css/` + `js/` + `fonts/`. Served over http (GitHub Pages, any static server). |
| Storage | Same localStorage keys (`garden-cat:*`) and the same world file format (`garden-cat` v1, everything file v2), so existing players keep their worlds. Old `sets` in storage/files are ignored, never deleted. |
| Postcard | One face, 1080×1350 PNG, downloaded. Carries a garden QR to the homepage `SITE = "https://dontseyit.github.io/cat-in-a-garden/"`. No note field, no back. |
| QR maker | Any text ≤ 250 bytes, three looks (Garden, Bog, Shore), PNG download. Encoder and look ported unchanged (verified logic). |
| Postcard/cat text | Lines the cat "says" are from a hand-written bank (ported from the old game). Nothing is generated at runtime. New behaviours show a short activity word ("Napping"), not invented prose. |
| Builder on phones | The builder needs a viewport ≥ 720 px wide. Below that: play, change (presets), postcard, QR, worlds. The build entry says why it is unavailable. |
| Undo | Covers edits only. The cat's life (bond, needs, gifts, favourite spots) is never rolled back. |
| Switching cats | Custom-drawn cat poses are kept per cat and come back when that cat returns. |
| Bugs to fix on the way | Import message says 8 MB (the real cap). Unused `CAT_NEEDS` dropped. Zone colour `#b08cf0` (violet) replaced. |

## 3. Who it is for, and the journey

A person who likes small, calm, handmade things: a cat on the screen to check on, a world to tinker
with, a card to send. Many will never open the builder; some will live in it.

The journey, layer by layer. Each layer stays out of sight until the player reaches for it.

1. **Arrive.** The world fills the view. The cat is already doing something. One quiet line says who
   it is and what it is doing. A small dock of care tools sits at the bottom edge. On a first visit
   the guide starts (section 8).
2. **Care.** Stroke the cat, call it by clicking the ground, fill the bowl by clicking it, drop a
   treat, wave a feather, toss a ball, brush. The cat answers with body language (poses, hearts, a
   tail flick, walking off) more than with words.
3. **Read the cat.** Open the readout to see mood, needs, bond, personality and gifts.
4. **Keep.** Make a postcard of this moment and download it. Make a garden QR for any text.
5. **Change.** Swap the cat (Kedi, Tama, Milo), rename it, grow a new world from a preset (Garden,
   Bog, Shore), regrow this one, nudge how much water, trees and flowers there are, switch palettes,
   switch between your worlds.
6. **Build.** The builder: paint the map, paint cat spots, draw sprites pixel by pixel with frames,
   give each sprite a role, edit colours, tune the recipe, resize, undo.

## 4. Feature list (what ships)

Engine numbers live in `docs/facts.md`; this list says what exists.

**Cat care (play view)**
- Tools: Pet (default), Treat, Feather, Ball, Brush. Keys `1`–`5`. `Esc` returns to Pet.
- Pet: click the cat for a pat, drag across it for a stroke. Where you touch matters (section 6.4).
- Call: click open ground with Pet; the cat may come (bond and trait odds).
- Fill bowl: click a food tile, or the bowl action in the readout, or key `F`.
- Treat: click open ground to drop one.
- Feather: move the pointer (touch: drag) to wave it; the cat stalks and pounces.
- Ball: click open ground to toss it; the cat chases and bats it.
- Brush: drag across the cat.
- Collect a gift: click it (any tool).
- Shoo a creature: click it.
- Pause/resume: key `P` and a control in the menu.
- Rename the cat.

**Worlds**
- Up to 60 worlds, one open. Switch, new (from a preset), copy, rename, delete (needs ≥ 2, confirm),
  add the starter worlds again, export everything to one file, import a file (worlds are added, never
  replace), forget everything (confirm, offer export first). Autosave as today.
- Each world in the list shows a small live preview crop around the cat and "edited … ago".

**Change (presets and shortcuts)**
- Cat: Kedi, Tama, Milo with portrait and two personality words; rename.
- Grow a new world from a preset: Garden, Bog, Shore (the three starters' recipe, sprites, palette).
- Regrow this world (new seed, same recipe), with three plain knobs: Water, Trees, Flowers
  (each Less / As is / More, mapped onto recipe abundance), and Creatures (count).
- Palette: pick one of this world's palettes (preview crops).

**Builder** (≥ 720 px)
- Map: paint, erase, fill, place the cat and creatures, grid toggle, size 20×20 / 40×40, regrow,
  clear, undo/redo (100 steps, `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl/Cmd+Y`), keys `B` paint,
  `E` erase, `F` fill, `G` grid.
- Cat spots: a second layer of named areas with tags (nap, hide, toy …); create, rename, recolour,
  paint, erase, fill, clear, delete.
- Library: every visible sprite grouped (Creatures, Home, Water, Trees and rocks, Plants).
- Sprite editor: 8×8 pixels, pencil, transparent, eyedropper, flip H/V, shift with wrap, clear,
  frames (add, delete, preview), cat poses (all poses, add/remove walk steps), new, duplicate,
  rename, delete (locked sprites refused), **role** (section 5).
- Colours: slots and palettes of this world; switch, new (duplicate), rename, delete (keep ≥ 1),
  edit a slot's colour, add a slot, remove a slot (rules in facts 2.6).
- Recipe: per role sprite picks, abundance, clustering, creatures and scary creatures, reset to the
  closest starter recipe, plain-language summary and warnings.
- World check: a live list of problems that change the cat's life (section 5.3).

**Keep**
- Postcard: preview, download PNG.
- QR maker: text, look, preview, download PNG, a line asking to test-scan before printing.

**Help**
- The guide (section 8), replayable from the menu.
- About: what this is, privacy (nothing leaves the browser), palette credits, version, keys.

## 5. Roles: the terms and rules the engine enforces

The old engine read meaning from free tags and a `solid` flag. Players had to know the words. The new
builder gives each sprite exactly one **role** from a fixed list; the role sets the flags and tags.
Free tags stay available under "More tags" for experts and for old files.

### 5.1 Role table

| Role id | Shown as | Sets | Engine meaning |
|---|---|---|---|
| `ground` | Ground detail | not solid, no cat tags | The cat walks over it. |
| `plant` | Plant | not solid | The cat walks over it. Can be picked for meadow recipe roles. |
| `toy` | Toy plant | not solid, tag `toy` | The cat bats at it. |
| `obstacle` | Obstacle | solid | Blocks walking. |
| `cover` | Hiding place | solid, tag `hide` | Blocks walking; the cat sits beside it, rubs its cheek on it, flees to it. |
| `water` | Water | solid, tag `water` | The cat drinks from its edge and fishes beside it. Never walked on. |
| `food` | Food bowl | not solid, tag `food` | The cat eats standing on it; the bowl level applies. |
| `bed` | Bed | not solid, tag `nap` | The cat naps on it. |
| `home` | Home | solid, tags `home`, `nap` | Naps beside it, flees to it, brings gifts to it. |
| `creature` | Creature | `actor: "creature"`, not solid, one move tag (`fly`/`hop`/`walk`), optional habitat (`pond`/`flowers`/`woods`), optional `scary` | Lives on the map as an animal. |
| `cat` | The cat | `actor: "cat"` | Exactly one. Not selectable for other sprites. |

`roleOf(sprite)` reads a role back from flags and tags of any old file (first match in the order
`cat, creature, home, water, food, bed, cover, toy, obstacle, plant, ground`; `plant` vs `ground` is
a stored hint `meta`-free: default `ground` unless the sprite is in a meadow recipe role other than
`speck`). Changing a role rewrites flags and the role's tags, keeping unrelated free tags.

Hidden sprites (frames, poses, the sleep bubble) have no role; they follow their owner.

### 5.2 Rules enforced when editing

- Locked sprites (a cat pose, a frame of another sprite) cannot be deleted.
- `solid` follows the role; there is no separate solid toggle.
- Creatures cannot be painted as terrain; painting one places an actor (one per stroke).
- One cat actor: placing it moves it.
- Names unique per kind; ids unique.
- Reserved colour slots `w m e h` (cat coat) and the background slot cannot be removed.

### 5.3 World check (live, in the builder and as a dot on the build entry)

Plain sentences, each with the fix. Examples of what is checked:
- No cat on the map → "There is no cat on the map. Place the cat from the library."
- No food bowl → "There is no food bowl. {Cat} can only eat treats here."
- No water → "There is no water. {Cat} never gets thirsty here, and never drinks."
- Water or food that the cat cannot reach (every serving cell unreachable from the cat).
- Cat walled in (fewer than 12 reachable cells).
- No home or bed → "{Cat} naps wherever it stands."
- A creature with a habitat the recipe has no tiles for → it roams the whole map.

## 6. The cat: a believable agent

The old simulation is ported, then extended. All numbers in one tuning table
(`js/sim/cat/tuning.js`), in seconds and per-minute rates, never in ticks.

### 6.1 Time

- Fixed simulation step 100 ms (`STEP = 0.1` s). Decisions are evaluated every step but switch only by
  the rules in 6.3. Rendering interpolates between steps.
- Old rates were per 400 ms tick; convert, then retune to these targets for a played session:
  hunger reaches "hungry" (75) about 20 min after a full meal; thirst about 12 min after drinking;
  an awake stretch lasts 6–10 min, a nap 2–4 min; fun falls to "bored" in about 10–15 min of idling (self-play barely lifts it), so a play wish comes after about 6–10 min;
  love falls to "lonely" in about 10 min without contact.
- **Day phase** from the local clock (`js/sim/clock.js`): night 22:00–06:00, dawn 06:00–08:00, day,
  dusk 18:00–22:00. Phase drives (a) a light value for the renderer (a cool dim at night, warm at dusk
  and dawn, none by day; always subtle, never below ~70% brightness), (b) the cat: energy drains
  1.5× at night and naps score higher; play and zoomies score higher at dawn and dusk (cats are
  crepuscular).
- **Persistence:** `meta.life.needs` `{energy, hunger, thirst, fun, love}` and `meta.life.at` (ms of
  last save) are saved with the life record.
- **Catch-up on load:** `elapsed = min(now − at, 8 h)`. Simulate coarsely (no rendering, no events):
  the cat sleeps the share of time its energy needs and more at night; it eats from the bowl when
  hungry and the bowl has food (bowl goes down; hunger goes down), drinks if water exists; fun and
  love fall at a quarter of the awake rate. The cat never dies, leaves or gets sick. If away > 10 min
  and bond ≥ Friendly, it starts with a **greeting** (walks towards the middle of the view or the
  pointer, a heart, a short line from the bank). Bond fades by 0.5 a day only after 3 days away,
  never below the start of the level it reached.

### 6.2 Needs, emotion, bond

- Needs: energy, hunger, thirst, fun, love (0–100), with the old meanings and pins (no water → thirst
  pinned at 0; no food and no treat → hunger pinned at 0). Personality traits (curious, playful, lazy,
  affectionate; 0–1) modulate rates and choices as in the old code.
- **Emotion** (`js/sim/cat/emotion.js`): two continuous values with slow decay, `valence` (−1…1) and
  `arousal` (0…1), plus `irritation` (0…1, petting tolerance) and `fear` (0…1). Events push them
  (a good stroke +valence, over-petting +irritation, a fright +fear +arousal, play +arousal +valence,
  a missed wish −valence). Mood is derived from needs and emotion **with hysteresis**: a mood holds for
  at least 4 s and changes only when the new one wins by a margin. Moods: Asleep, Scared, Grumpy,
  Hungry, Thirsty, Sleepy, Lonely, Bored, Playful, Happy, Content, Restless, Paused (old priority
  order, facts 5.4).
- Bond: levels Shy 0, Friendly 20, Close 45, Best friends 75; all old gains (facts 5.3); wish
  expiry −1; the slow fade above.
- Wishes (food, play, pets) and gifts as in the old code (facts 5.7, 5.8).

### 6.3 Brain: utility with commitment

`js/sim/cat/brain.js` keeps a list of behaviours, each
`{ id, label, score(ctx) → number, start(ctx), step(ctx, dt) → 'running'|'done'|'failed', interruptible }`.

- Each step, score every behaviour. The current one gets an inertia bonus (+25%) so the cat commits.
  Switch when the current one finishes, fails, or is beaten by a margin; urgent needs (energy, thirst,
  hunger past their urgent lines), a fright, a treat, a live feather or ball interrupt at once
  (interruptible behaviours only; sleep is interrupted only by a treat, sometimes the feather, a fright).
- Pick among the top three by softmax on score (temperature ~0.15), so the cat is not a dice roll
  and not a robot.
- Short memory: the last 6 behaviours with times; a behaviour done in the last 60 s scores lower
  (variety), except needs.
- Behaviours (port each from facts 5.5–5.9 and keep their arrivals and poses): wander, sniff something
  new, nap (with knead before, stretch after), eat, drink, ask for food (wish), groom, loaf, sit, sit
  by / rub on a hiding place, favourite spot, play with a toy plant, fish at the shore, watch a
  creature, chase a creature, zoomies, visit you, come to you when lonely, greet (new), stalk the
  feather, chase the ball, go to a treat, carry a gift, flee, scared.
- Activity labels are one or two plain words for the readout ("Napping", "Stalking the butterfly",
  "Drinking"). Longer lines come only from the ported line bank (`js/content/lines.js`), keyed by
  event, with `{name}` slots.

### 6.4 Body: movement and touch

- **Navigation** (`js/sim/nav.js`): A* on the tile grid, 8 directions, no corner cutting past solid
  tiles, octile cost; then string-pull the path (line of sight over open cells) so routes are not
  L-shaped. Return a polyline in tile-centre coordinates.
- **Locomotion** (`js/sim/cat/body.js`): continuous position in tiles. Gaits: sneak 1.2, walk 2.2,
  trot 3.4, dash 6 tiles/s; ease in and out over ~0.25 s; curious cats sometimes pause mid-route
  (0.5–1.5 s, a sniff) when wandering. Facing left/right follows horizontal motion; look-at turns as
  in the old code. Walk frames advance by distance travelled, not by tick.
- **Touch zones:** a stroke is a drag over the cat's tile area. Split the cat's 8×8 box by its facing
  into head (front third), back (middle), rear (back third, tail base). Head strokes please most;
  back is fine; rear depends on the cat (Milo likes it, Tama does not); belly only when it has rolled
  over at bond ≥ Close, otherwise a sharp irritation jump. Each stroke adds irritation; it decays over
  time. **Warning signals before refusal:** above 0.6 irritation the readout says "Tail flicking"
  and a small tail-flick mark shows over the cat; above 0.85 it swats once (pounce pose toward the
  pointer) and walks 4–8 tiles away, grumpy for 15 s. Thresholds scale with affection and bond.
- A pat (click without drag) is a light pet with the old rules.
- **Depth:** actors are drawn sorted by y (creatures and cat interleave correctly).

### 6.5 Sim interface (used by UI and renderer)

```js
// js/sim/sim.js
export function createSim(world, { now = () => Date.now(), random = Math.random } = {})
sim.update(dtSeconds)        // fixed-step inside; called by the app loop
sim.paused                   // boolean, settable
sim.state                    // read-only view for the renderer (below)
sim.cat                      // read-only view for the UI (below)
sim.pointer(x, y | null)     // tile coords (float); null when the pointer leaves
sim.pat(x, y) → bool         // true if it landed on the cat
sim.stroke(x0, y0, x1, y1) → bool
sim.call(x, y) → bool
sim.dropTreat(x, y) → bool
sim.feather(x, y | null)
sim.tossBall(x, y) → bool
sim.brush(x0, y0, x1, y1) → bool
sim.fillBowl() → 'filled' | 'full' | 'no-bowl'
sim.tapAt(x, y) → 'gift' | 'creature' | 'cat' | 'food' | 'ground' | 'blocked'  // what is there, no side effects
sim.collectAt(x, y) → bool
sim.shooAt(x, y) → bool
sim.worldChanged()           // after any edit
sim.life()                   // the meta.life record to persist (needs, at, bond, bowl, gifts, favs, traits)
sim.on(event, fn) → off      // events below
```

`sim.state`:
```js
{ t,                                     // seconds of sim time
  light: { phase: 'night'|'dawn'|'day'|'dusk', tint: '#rrggbb', alpha: 0..0.35 },
  cat: { x, y, face: 1|-1, sprite: id, step: n, marks: [{ kind, t }] } | null,
        // kind: 'heart'|'fright'|'zzz'|'sparkle'|'tail'|'wish-food'|'wish-play'|'wish-pets'|'greet'
        // t: 0..1 progress for rising/fading marks
  carrying: giftKind | null,
  creatures: [{ sprite, x, y, face, frame }],
  treat: { x, y } | null, ball: { x, y } | null, feather: { x, y } | null,
  gifts: [{ kind, x, y }] }
```

`sim.cat`:
```js
{ name, catId,
  mood: { id, label, tone: 'good'|'calm'|'warn'|'bad' },
  activity: { id, label },
  needs: { energy, hunger, thirst, fun, love },     // 0..100
  pins: { thirst: bool, hunger: bool },              // need switched off by the world
  bond: { value, level: 0..3, label },
  traits: { curious, playful, lazy, affectionate }, words: [w1, w2],
  wish: { kind, left } | null,                       // left: seconds
  bowl: 0..100, gifts: { leaf: n, … } }
```

Events (`sim.on`): `say` {text} (from the bank, throttled, also for the screen-reader live region),
`mood`, `activity`, `wish` {kind|null}, `wishDone` {kind}, `bond` {level, label} on level change,
`pet` {zone, liked}, `refuse`, `fed`, `treat`, `pounce`, `bat`, `gift`, `collect` {kind}, `fright`,
`greet`.

## 7. The interface

### 7.1 Concept: a field notebook around a living window

The world is the only colourful thing on screen: a window into the cat's life. Around it the page is
paper: warm off-white, ink lines, small mono labels like an instrument panel or a specimen sheet.
The chrome reads like a printed technical document, quiet enough that the eye goes to the cat.

Mood references (for feeling, not layout): a printed technical spec sheet with hairline frames, ruler
ticks and mono readouts; a monochrome concept sheet with tracked caps labels and thin gauges; an LCD
handheld; a 1-bit card game panel. Take from them: hairlines, ruler ticks, mono numerals, gauges as
thin bars, one signal colour, pixel glyphs. Do not copy any of their layouts, marks or text.

### 7.2 Tokens (`css/tokens.css`)

```css
:root{
  --paper:#EFEBE2;   /* page ground */
  --paper-2:#F7F5F0; /* sheets, raised surfaces */
  --paper-3:#E4DFD3; /* wells, inactive tracks */
  --ink:#1C1B19;     /* text, lines, filled buttons */
  --ink-2:#4A4741;   /* secondary text (≥ 7:1 on paper) */
  --muted:#6B675F;   /* labels, meta (≥ 4.5:1 on paper) */
  --line:rgba(28,27,25,.14);   /* hairlines */
  --line-2:rgba(28,27,25,.32); /* strong hairlines, frames */
  --signal:#F2C230;  /* the one signal colour: active tool mark, cat-wants-this dot, guide ring, focus fill accents. Ink on it, never text on paper */
  --alert:#C8452E;   /* destructive confirmations only */
  --focus:#1C1B19;   /* 2px focus ring, 2px offset, plus signal halo */
  --r-sm:4px; --r-md:8px; --r-lg:12px;
  --s-1:4px; --s-2:8px; --s-3:12px; --s-4:16px; --s-5:24px; --s-6:32px; --s-7:48px; --s-8:64px;
  --f-ui:"Urbanist", system-ui, sans-serif;
  --f-mono:"DM Mono", ui-monospace, "SF Mono", Menlo, monospace;
  --t-label:12px;   /* mono, uppercase, letter-spacing .12em: labels and readouts only */
  --t-small:14px; --t-body:16px; --t-title:20px; --t-display:28px;
  --ease:cubic-bezier(.2,.8,.2,1); --ease-enter:cubic-bezier(.22,1,.36,1);
  --m-in:150ms; --m-out:120ms; --m-press:90ms; --m-panel:200ms;
}
```

No violet anywhere. No gradients, no shadows except one soft shadow under floating sheets on desktop
(blur 24px, 10% ink). Dark mode is not planned.

Type: **Urbanist** (UI text, 400/500/600) + **DM Mono** (labels, numbers, readouts, 400/500), both
OFL, vendored into `fonts/` as woff2 with `font-display: swap`. Labels are DM Mono 12px uppercase with
0.12em tracking (a deliberate choice from the mood board; the taste-skill rule against tracked caps is
overridden for labels only). Sentences are sentence case Urbanist, 16px, never below 14px.

Icons: pixel glyphs (8×8 or 12×12 grids, 1-bit, ink), drawn from the game's own icon art where it
exists (treat, feather, ball, brush, heart, bowl, gift kinds), scaled by whole numbers, crisp
(`image-rendering: pixelated`). One icon style everywhere. No emoji.

### 7.3 Layout

**Desktop (≥ 900 px wide)**
- The world sits centred at the largest whole-number tile scale that fits, with room for a 48 px top
  bar and an 80 px bottom dock. A 1px `--line-2` frame 8px outside the world, with ruler ticks every
  tile on the left and top edges (every 5th tick longer), and small mono coordinates at two corners.
- Top bar (no ground of its own, on paper): left, the mark (the cat's sit sprite, 2×) and
  "Postcards from Kedi"; then the world's name as a button that opens Worlds. Right: the local time and
  the day phase in mono ("13:35 · DAY"), the Change button, the Build button, the menu button.
- Readout (bottom left, over paper, under the frame): cat name in Urbanist 20px, then one mono line
  `MOOD · ACTIVITY`. Click/tap or `R` expands it into the cat card: five thin gauges (energy, hunger,
  thirst, fun, love: 2px tracks, ink fill, label left, number right), bond with its level, two trait
  words, gifts kept, the bowl level with "Fill the bowl" and "Rename". Collapsed by default.
- Dock (bottom centre): five tool buttons (Pet, Treat, Feather, Ball, Brush) as 48×48 pixel glyphs
  with mono key numbers; the active one has an ink box and a 3px `--signal` bar under it; a tooltip
  label on hover/focus. A divider, then the Postcard button (glyph + "Postcard"). When the cat has a
  wish, the matching tool (feather for play, pet for pets) or the bowl action gets an 8px `--signal`
  dot.
- Sheets open on the right, 400px, `--paper-2`, 1px left line, over the paper (the world stays
  visible and alive). One sheet at a time. `Esc` closes. Sheets: Worlds, Change, Postcard, QR code,
  Menu (Guide, Pause, Export everything, Import, Add starter worlds, Forget everything, About).

**Tablet (720–899)**: same, the world scales down; sheets 360px over the world's right edge.

**Phone (< 720)**: the world fills the width at the top (whole-number scale; letterboxed on paper if
needed). Top bar compresses to mark + world name + menu. The readout sits under the world. The dock
is fixed at the bottom (safe-area aware), 5 tools + Postcard; Change lives in the menu. Sheets come up
from the bottom, full width, max 85vh, with a grab line. Every target ≥ 44px.

**Builder (≥ 720)**: a separate mode in the same page. The sim pauses; actors show at their start
positions. Left rail: tools (Paint, Erase, Fill, Cat spots layer, Grid) as pixel glyphs with keys.
Centre: the world with grid lines and a hover readout (`X 12 · Y 04 · Pine · Shade spot`). Right panel
(360px), tabs: Library, Sprite, Colours, Recipe, Spots. Top bar in builder: "Building {world}", undo,
redo, size (20 / 40), Regrow, World check (count badge), "Done" (primary) returns to play. Pixel
editor 8×8 at 32–40px a pixel, with frames strip and pose strip.

### 7.4 Components (one system)

- Buttons: primary = ink fill, paper text, 44px high, radius `--r-sm`, Urbanist 16/500; secondary =
  1px `--line-2` outline, ink text; icon button = 44×44 square, no border until hover. Hover: fill
  steps 14% toward lighter/darker, 1px up; press: 1px down, scale .985 (taste-skill motion numbers).
  One primary per view.
- Labels and readouts: DM Mono 12px caps, `--muted`.
- Gauges: 2px track `--paper-3`, ink fill; a need in its warning range keeps the ink fill and its
  label gets a `--signal` dot. Numbers in mono.
- Segmented choices (look, size, Less/As is/More): mono labels in a 1px outlined row, the chosen
  segment ink-filled.
- Lists (worlds, palettes): rows with a hairline between, a preview crop on the left (pixelated),
  name, meta in mono.
- Tooltips: ink box, paper text, mono 12px, after 400ms hover, instant on focus.
- Toasts: one line at the bottom of the frame, ink box, 3 s, `role="status"`.
- Confirmations: inline in the sheet (two-step button: "Delete world" → "Delete for good"
  in `--alert`), never `window.confirm`, never a modal on a modal.
- Focus: 2px ink ring, 2px offset, never animated.

### 7.5 Motion

- First load: the world fades up from the paper in 400ms; the top bar and dock rise 8px and fade in,
  60ms apart; once per visit.
- Sheets slide 16px and fade in 200ms (`--ease`), out 120ms.
- Hover/press as 7.4. Tool change: the signal bar slides to the new tool (transform only, 240ms).
- Gauges move with the sim (no extra animation); mood/activity text swaps without animation.
- `prefers-reduced-motion`: no slides, no rises, the cat moves tile to tile without interpolation,
  marks don't bob (as the old game did).
- Nothing tilts, bounces, glows or blinks at random.

### 7.6 Pointer and cursor cues

- Over the cat with Pet: a hand cursor (pixel glyph as a CSS cursor). Over the bowl: a bowl cursor
  and the tooltip "Fill the bowl" (if not full). Over a gift: the gift's name. Over open ground with
  Pet: a small target cursor ("Call {cat}"). Feather: the feather follows the pointer (drawn by the
  renderer) and the system cursor hides over the world.
- Touch: the same actions by tap and drag; a long press on the cat shows its name and mood.

## 8. The guide (tutorial)

Learn by doing; coach marks, not slides. A coach mark is a small ink card with one sentence, a
`--signal` ring around its target, and Skip. Each step completes when the player does the thing.

1. **The cat.** Ring on the cat. "This is {name}. Drag across {name}'s back to stroke it." Done on
   the first liked stroke (or a pat).
2. **Tools.** Ring on the Feather tool. "Pick the feather and wave it near {Kedi}." Done on the first
   pounce, or after 20 s with a "Next".
3. **The bowl.** Ring on the bowl in the world (or the bowl action). "Click the bowl to fill it." If it
   is full: "The bowl is full. Click it when it runs low." Next.
4. **Postcard.** Ring on Postcard. "Make a postcard of this moment." Done when the sheet opens; a
   one-line tip inside the sheet about Download.
5. **Change and build.** Ring on Change (phone: the menu). "Swap the cat, grow a new world or build
   your own from here." Finish.

Runs on first visit after the entrance; `prefs.tour` marks it done. Replay from the menu. Plus
one-shot hints, each shown once and dismissible: first time in the builder ("Every element has a role
that tells {Kedi} what it is."), first wish ("{Kedi} wants something. The yellow dot shows what."),
first gift, first fright.

Writing rule for every line in the UI and guide: plain, short, sentence case, verbs with objects on
buttons ("Download postcard", "Grow a new world", "Fill the bowl"), no exclamation marks, no
"Learn more", no slop words (taste-skill `copy.md`, Banned). Avoid pronouns for the cat; use its
name.

## 9. Postcard design

1080×1350 PNG on `--paper`, drawn in canvas with the same type (fonts loaded before drawing).
- A 1px ink frame inset 40px with ruler ticks on the top edge.
- The world window: the whole world width (or a crop centred on the cat for 40×40), whole-number scale,
  live from the sim (cat pose, marks, creatures, gifts; no cursor or tool art), with the day light.
- Under it, a specimen block: cat name (Urbanist 64/500), "lives in {world}" (Urbanist 28), mono
  labels with values: `PERSONALITY` two words, `BOND` four pixel hearts and the level, `MOOD`,
  `DATE` (local date, e.g. 16 DEC 2026), `TIME`.
- Bottom right: the garden QR to `SITE` (look = closest starter, cat = this world's cat). Next to it
  in mono: `SCAN THE GARDEN TO PLAY`. Bottom left: the pixel-font signature "POSTCARDS FROM KEDI".
- Filename `<world-slug>-postcard.png`.

## 10. Architecture

No build, no dependencies. ES modules. Each file has one job and a short header comment. Pure logic
never touches the DOM; UI never reaches into sim internals (only the interface in 6.5).

```
index.html                 shell markup, loads css and js/main.js
css/tokens.css             tokens (7.2)
css/app.css                play view, components, sheets, guide
css/builder.css            builder mode
fonts/                     Urbanist + DM Mono woff2 (OFL) and their licence files
js/main.js                 boot: storage → open world → sim → renderer → ui; the app loop
js/app.js                  app state: current world, mode (play|build), save scheduling, switching worlds
js/core/rng.js             mulberry32, chance, pick, shuffle
js/core/grid.js            idx/xy, neighbours, bfs (dist/prev/order), floodSame, lineCells — the one BFS
js/core/emitter.js         tiny on/off/emit
js/core/download.js        save a Blob/canvas/text as a file (`<a download>`, plus window.claude downloads if present)
js/world/format.js         fromJSON/toJSON (world v1, everything v2), legacy cat-garden, normalisers
js/world/query.js          spriteAt, isSolid, isOpen, cellsFor, habitat fields, poseSprite (+ fallbacks), roleOf
js/world/roles.js          ROLES table, applyRole, checkWorld
js/world/palette.js        slots, palettes, freeKey, add/remove slot, switch, duplicate, rename, delete
js/world/generator.js      recipe model + generate + settleSpots (ported algorithm, deterministic)
js/world/edit.js           paint, erase, fill, placeActor, zones, resize, regrow, clear, sprite CRUD, frames, poses
js/world/history.js        undo/redo snapshots (edits only, never meta.life), UNDO_MAX 100
js/world/cats.js           cat library, setCat (keeps per-cat poses), traitWords
js/world/store.js          localStorage repository (index, worlds, prefs), starters seeding, migrations, export/import
js/content/starters.js     the three starter worlds (data)
js/content/catlib.js       the cat library (data)
js/content/lines.js        the hand-written line bank (ported strings) keyed by event
js/content/icons.js        overlay and UI pixel icon art (ported rows + colours)
js/sim/sim.js              createSim (6.5): fixed step, owns runtime items, creatures, events
js/sim/clock.js            day phase and light
js/sim/nav.js              A* 8-dir + string pulling
js/sim/creatures.js        creatures and scary creatures (ported)
js/sim/cat/tuning.js       every number
js/sim/cat/needs.js        drift, pins, catch-up
js/sim/cat/emotion.js      valence, arousal, irritation, fear, mood with hysteresis
js/sim/cat/life.js         bond, wishes, gifts, favourite spots, persistence record
js/sim/cat/brain.js        utility selection with commitment and memory
js/sim/cat/behaviours.js   the behaviours
js/sim/cat/body.js         locomotion, facing, pose choice, touch zones
js/render/bake.js          sprite → 8×8 canvas per palette, cache
js/render/renderer.js      createRenderer(canvas): size, draw(world, state, opts), cellAt
js/render/closeup.js       drawFocus (ported)
js/share/qr.js             QR encoder (ported unchanged)
js/share/qrlook.js         QR_LOOKS, qrPixels, qrScale, closestLook(world) (ported unchanged + helper)
js/share/pixelfont.js      5×7 glyphs for the signature
js/share/postcard.js       renderPostcard(world, sim) → canvas (section 9)
js/ui/shell.js             top bar, frame, readout, dock, toasts, live region
js/ui/input.js             pointer/keyboard on the world → sim calls, cursors
js/ui/sheet.js             sheet open/close/focus trap
js/ui/sheets/worlds.js, change.js, postcard.js, qr.js, menu.js, about.js
js/ui/guide.js             coach marks and one-shot hints
js/ui/builder/*.js         builder mode: tools, library, sprite editor, colours, recipe, spots, check
tests/run.mjs              node tests/run.mjs — asserts, no framework
```

Renderer contract:
```js
const r = createRenderer(canvas)
r.fit(world, availCssW, availCssH, dpr) → { cssW, cssH, tilePx }   // whole-number tile scale
r.draw(world, state /* sim.state or null */, {
  editing: false, grid: false, spots: 'off'|'faint'|'strong', hover: {x,y}|null,
  marker: {x,y}|null, light: state?.light, cursor: null })
r.cellAt(clientX, clientY) → { x, y }   // float tile coords
r.invalidate()                            // after palette/pixel edits (rebake)
```

World in memory (format.js converts files to this and back):
```js
{ meta: { name, note, seed, catName, catId, life: {traits, bond, bowl, gifts, favs, needs, at}, cats },
  width, height, background,                // background = slot key
  slots: [{ key, name }],
  palettes: [{ id, name, hex: { key: '#rrggbb' } }], activePalette: id,
  sprites: [{ id, name, px: Array(64) /* key|null */, solid, hidden, actor, frames, tags }],
  byId: Map,                                // derived; rebuilt by format/edit helpers
  cat: { sit, walk: [], sleep, zzz, groom, stretch, loaf, crouch, pounce, roll },
  zones: [{ id, name, color, tags }], zoneMap: Array(W*H),   // zone id|null
  map: Array(W*H),                          // sprite id|null, idx = y*W + x
  actors: [{ type: 'cat'|'creature', sprite, x, y }],
  recipe: { … } }
```

Tests (`node tests/run.mjs`, must pass): format round trip of the three starters (load → save →
load equal); generator determinism (same seed → same map); `cellsFor` rules a/b/c; A* finds a path
around a wall and never cuts a solid corner; QR: the encoder's matrix for a fixed text equals a stored
expected string; needs catch-up never exceeds caps and never sets bond below the level floor;
history never restores `meta.life`.

## 11. Quality bar and checks

- Taste-skill rules that apply to an app screen: one system (one button pair, one radius family, one
  hairline), copy rules (plain, verbs with objects, no slop words; run
  `node /Users/zor/Developer/cat-in-a-garden/.claude/skills/taste-skill/scripts/copy-lint.mjs index.html --kind gaming` and fix its FAILs),
  motion numbers, access rules (names on every control, focus ring, headings in order, labels on
  fields, 44px targets outside running text, text contrast), perf
  (`node /Users/zor/Developer/cat-in-a-garden/.claude/skills/taste-skill/scripts/perf.mjs index.html --profile .taste-skill/chrome-check`).
  Its marketing-page rules (hero, one section per screen, photographs, dealt moments, the finish gate)
  do not apply to a full-screen game interface and are not used.
- Screenshots with `node /Users/zor/Developer/cat-in-a-garden/.claude/skills/taste-skill/scripts/shoot.mjs --url index.html --w <W> --out shots/<name>.png --profile .taste-skill/chrome-check`
  at 1440, 1024, 768 and 390, read against sections 7–9.
- No console errors. Works in current Chrome, Safari and Firefox.
- `node tests/run.mjs` passes.
