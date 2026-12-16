# Postcards from Kedi: product and engine facts

Source of truth: the frozen app `old-index.html` (6244 lines, one file). Line references look like `old:2210-2380`.
Structure of that file: CSS `old:8-779`, HTML `old:780-1342` (six embedded WebP guide screenshots on `old:1262-1323`),
embedded JSON data `old:1343-1346`, one script IIFE `old:1347-6242`.

App constants: `APP_VERSION = "1.9"`, `APP_DATE = "December 2026"` (`old:1364`). Repository name: cat-in-a-garden.
Older product names that still appear in formats and migrations: "Cat in a Garden", "Cat Garden" (format `cat-garden`), and the cat was once called "Mochi".

This document describes what the product does and how the engine works. It deliberately says nothing about the current
interface layout or styling. Labels are quoted only when they are game terms (sprite, cat, world, palette names, tag words, status text).

---

## 1. What the product does

1. Postcards from Kedi is a single-page, offline, browser-only pixel-art simulation: a small cat lives in a tile world and you look after it.
2. The world is a grid of 8×8-pixel tiles (20×20 or 40×40 tiles) filled with plants, water, trees, a home and a food bowl, plus wandering creatures.
3. The cat (Kedi, Tama or Milo) runs its own AI: it has four personality traits, five needs, a mood, a bond level with you, wishes, gifts and favourite spots, and it explores, naps, drinks, eats, grooms, stalks creatures, gets the zoomies and is frightened by "scary" creatures.
4. You interact with a "hand": pet, drop a treat, wave a feather wand, toss a ball, or brush. You also fill the food bowl, call the cat, collect gifts and shoo creatures.
5. You keep several worlds (up to 60). Each world keeps its own map, sprites, palettes, cat spots, recipe, cat and that cat's relationship with you.
6. You can change everything: paint the map, paint "cat spots" (tagged areas), regrow the landscape from a "recipe" (a procedural generator with per-role sprite picks, abundance and clustering), switch palettes, draw your own 8×8 sprites with animation frames, and save reusable "sets" of sprites.
7. The engine reads meaning from sprite flags and tags (`solid`, `food`, `water`, `nap`, `hide`, `toy`, `home`, `fly`/`hop`/`walk`, `pond`/`flowers`/`woods`, `scary`), so custom sprites integrate with the cat's AI.
8. You can share outputs as files: a 1080×1350 PNG postcard of the cat in its world, a 4-second looping GIF clip, and a "garden QR code" for any text where the code is drawn as a pixel garden with the cat in the middle.
9. Everything stays in the browser's localStorage; there are no accounts and nothing is uploaded. Export/import of a single JSON file moves worlds between browsers.
10. Link sharing (a whole world packed into the URL hash) and visitor mode exist in the old code but are being removed (section 10).

---

## 2. Feature inventory

Ticks: the simulation runs on one fixed tick, `FRAME_MS = 400` ms (`old:2511`). All "ticks" below are 400 ms.

### 2.1 Cat interaction ("the hand")

Hands: `HANDS = ["pet", "treat", "feather", "ball", "brush"]` (`old:4061`). Default hand is `pet`. Selecting the active non-pet hand again returns to `pet` (`old:4133`). Leaving play mode resets the hand to `pet`. Escape resets to `pet` (`old:2546-2554`).

Any tap on a gift collects it, whatever the hand (`old:4663-4664`). Hit tests use fractional tile coordinates; "on the cat" means within 0.95 tiles of the cat's interpolated centre (`near`, `old:4600`).

| Capability | Input | Rules and limits | Output | Code |
|---|---|---|---|---|
| Pet the cat | tap within 0.95 tile of cat, hand `pet` | Pet log window 12 s. If scared: calms (sit 4, heart). If grumpy: refuses ("Not now"). At bond level 0 refuses with probability `1 - (0.35 + affectionate*0.5)` and still gives bond +0.2. Over-petting: more than `3 + round(affectionate*4) + bondLevel` pets in 12 s makes the cat grumpy for 15 s and it walks 4 to 8 tiles away. Otherwise love +12 (or +3 if love > 85), bond +0.4 for the first 2 pets in the window, favourite-spot +0.5, wish progress `pets` (needs 2). Napping cat keeps sleeping ("opens one eye and purrs"). At bond ≥ Close, 35% chance it rolls over (`roll` state 5 ticks); else sits 4 ticks. Pets do not interrupt feather/ball play. | heart icon 2.2 s, status line | `pet` `old:4601-4627` |
| Call the cat | tap open ground (non-solid), hand `pet` | Cooldown 12 ticks ("heard you the first time"). Ignored if scared, napping (ear twitch), eating, drinking or busy with treat/gift/feather/ball. Comes with probability `[0.3, 0.6, 0.85, 0.95][bondLevel] * (0.7 + affectionate*0.5)`. Walks to a tile beside the tap (within 40 steps). On arrival: sits 8 ticks, love +4, bond +0.3, faces you. | status line | `callCat` `old:4628-4638`, `arrive` `old:4440-4444` |
| Fill the food bowl | explicit "fill" action, or tap a `food`-tagged tile with hand `pet` | Needs at least one food cell in the world, else a message to add a bowl. If bowl ≥ 99: "already full". Sets bowl to 100. If it was empty: bond +1.5 (0 if a food wish is open, since the wish gives +5). Fulfils an open food wish. | bowl level | `fillBowl` `old:4215-4226` |
| Drop a treat | hand `treat`, tap a non-solid tile | Refused on solid tiles. Hand returns to `pet` after the drop. Wakes a napping cat; interrupts anything except fleeing. Cat walks to it (if unreachable, the treat vanishes). Eating it: hunger −40, heart 2.5 s, groom afterwards. Love +6 and bond +0.8 only if ≤ 3 treats were dropped in the last 300 ticks (2 min); otherwise "had plenty of treats". Fulfils a food wish. Treat also enables hunger rising in a world with no bowl. | treat sprite on map | `dropTreat` `old:4700-4708`, `arrive` `old:4426-4434` |
| Wave the feather wand | hand `feather`; mouse hover moves it, touch drag moves it | Feather is "live" for 4.5 s after it last moved; leaving the map ages it by 3 s. Cat stalks it if `wantsToy`. Within 1.7 tiles: 2 ticks of crouch ("wiggle"), then pounce: steps onto the feather tile if open, fun +9, energy −1.2, every 3rd pounce bond +0.6, favourite-spot +0.2, wish progress `play` (needs 3). Loses interest when feather is not live or cat no longer wants to play. | feather drawn at pointer | `featherAt` `old:4687-4691`, `startStalk`/`stalkStep` `old:4521-4554` |
| Toss the ball | hand `ball`, tap a non-solid tile | Refused on solid tiles. Cat runs to it and bats it when orthogonally adjacent: ball rolls 2 to 5 tiles away from the cat (35% random direction), stopped by solids and the cat. fun +8, energy −1, every 2nd bat bond +0.5, wish progress `play` (needs 2). After 8 bats: "sits on the ball. Game over." and the ball is removed. A ball left alone 75 ticks (30 s) disappears. Unreachable ball is removed. | ball sprite | `tossBall` `old:4692-4699`, `startBall`/`ballStep`/`ballTick` `old:4555-4594` |
| Brush the cat | hand `brush`, drag across the cat (pointer down, or mouse with button held) | A stroke counts when the pointer moved ≥ 0.35 tiles while within 0.95 tile of the cat. At bond 0 the first stroke may be refused (`1 - (0.4 + affectionate*0.5)`). Each stroke stops the cat (sit 4) unless napping or playing, sparkles 0.9 s. Every 3 strokes: love +7, heart, wish progress `pets` (needs 3). Every 12 strokes: bond +1.5. Over-brushing: more than `22 + affectionate*14` strokes in 20 s makes it grumpy for 15 s. | sparkles, status line | `brushAt` `old:4639-4657` |
| Collect a gift | tap a gift tile, any hand | Gift kind count +1 (cap 9999), bond +1.5. | gift tally | `collectGift` `old:4204-4213` |
| Shoo a creature | tap a creature | Scary creature chasing the cat: goes back to its spot. Scary creature waiting: "stares back". Other creatures flee for 3 ticks ("flutters/hops/scurries away"). | status line | `gardenTap` `old:4668-4680` |
| Pause / resume the world | toggle | Stops the 400 ms loop and animation. Mood shows "Paused". | | `setPaused` `old:4727-4739` |
| Rename the cat | text, max 24 chars | Empty name resets to "Kedi". Cat says "likes the new name". | `meta.catName` | `old:5714-5733` |

Pointer attention: every pointer move over the map records `sim.pointer = {x, y, tick}` (`old:4709-4726`). It is used by "look at you", "come visit you", "nap near you" and "bring gift to you" (section 5).

Keyboard (play mode, ignored while typing or while a dialog is open; `old:2542-2571`):
- `1`–`5`: pick hand pet, treat, feather, ball, brush.
- `T`: toggle treat hand.
- `P`: pause or resume.
- `Esc`: close any open dialog/menu and return to `pet` hand.
- Undo/redo keys are disabled in play mode.

### 2.2 Worlds

| Capability | Rules and limits | Code |
|---|---|---|
| Keep several worlds | Max `MAX_WORLDS = 60`. One is open at a time. Each saved whole under its own storage key. | `old:5831-5855` |
| Switch world | Saves the current one, keeps its undo history in memory (`undoBy`), opens the other. Message "Welcome to {name}." | `switchWorld` `old:5873-5881`, `holdWorld` `old:5856-5861` |
| New world | Generates fresh ground with the current world's recipe, sprites, palettes, cat spots and cat (new seed `floor(random*1e9)`). Zone tiles are cleared and re-placed by `settleSpots`. Name = current name made unique (e.g. "Kedi's garden 2"). Inserted after the current world and opened. | `newWorld` `old:5895-5908` |
| Save a copy / make a copy | Copies any world as it is under a unique name, inserted after the source; you stay where you are. | `copyWorld` `old:5910-5920` |
| Rename world | Max 60 chars, unique case-insensitively; clashes get " 2", " 3"... (trailing number replaced). Empty → "Untitled world". | `renameWorld` `old:5939-5957`, `uniqueWorldName` `old:5836-5842` |
| Delete world | Needs ≥ 2 worlds; asks for confirmation (with an "export everything first" option). If deleting the open world, opens the next (or previous). | `deleteWorld` `old:5922-5937` |
| Add starter worlds | Adds fresh copies of all three starters (after confirmation); existing worlds untouched; opens the first. Fails past 60 worlds. | `addStarters` `old:6115-6129` |
| Forget everything | Clears every `garden-cat:` storage key, sets and prefs, then recreates the three starters. Not undoable. | `old:6131-6142` |
| World name and note | Name ≤ 60, note ≤ 280 chars (optional line about the world). Seed of the current map is displayable. | `refreshMeta` `old:5703-5713` |
| World preview image | A 10×6-tile crop around the cat (`TW = 10, TH = 6`), rendered from stored JSON without opening the world; "edited N ago" from the `at` timestamp (`at: 0` = starter). | `thumbImage` `old:5960-5971`, `ago` `old:5984-5989` |
| Auto-save | The open world saves 800 ms after any edit, at most every 4 s for cat-life changes, and on `visibilitychange` (hidden) and `pagehide`. Skips writing if the JSON is unchanged. | `saveDraft` `old:1983-1992`, `saveLifeSoon` `old:4086` |

### 2.3 Cat choice ("who lives here")

- Three cats: `kedi`, `tama`, `milo` (section 6). Each world has exactly one cat at a time (`meta.catId`).
- Switching cat (`setCat`, `old:4826-4842`): the leaving cat's `{name, life}` is stored in `meta.cats[oldId]`; a returning cat gets its stored name and life back; a new cat starts with its preset traits and bond 12. The food bowl level belongs to the world and is kept. Undoable.
- `dressCat` (`old:4800-4825`) rewrites the colour slots `w m e h` in every palette of the world to the new cat's coat and overwrites the pixels of every cat pose sprite with the new cat's library poses (custom-drawn cat poses are lost on switch). Missing pose sprites are created (`cat_<pose>`).
- Arrow keys cycle cats while the chooser has focus (`old:4868-4876`).

### 2.4 Map editing (builder)

Two layers are painted: terrain (`map`, one sprite id per cell) and cat spots (`zoneMap`, one zone id per cell). Actors (cat, creatures) are a separate list of start positions.

| Capability | Rules | Code |
|---|---|---|
| Paint | Press and drag; cells between pointer samples are filled with Bresenham lines (`lineCells`). One undo step per stroke. | `old:2161-2182`, `lineCells` `old:2153-2159` |
| Erase | Removes an actor at the cell if any, else clears the terrain cell. On the zone layer, clears the zone cell. | `setCell` `old:2131-2136` |
| Fill | 4-connected flood fill of same-id cells (terrain or zone layer). Filling with an actor sprite just places one actor. | `floodGrid`/`flood` `old:2137-2152` |
| Place actors | Painting with an actor sprite places an actor instead of a tile. There is exactly one cat: placing it moves it (and evicts a creature at the target). A stroke places at most one creature. A creature never replaces the cat. | `placeActor` `old:2112-2126` |
| Drag a sprite onto the map | Mouse: start dragging after 5 px; touch: hold 230 ms (moving > 8 px first cancels). Drop target is the cell 48 px above the finger. | `attachDrag` etc. `old:2300-2349` |
| Inspect a cell | Hover shows `x`, `y`, tile name or "ground", actor name, cat spot name. | `showCell` `old:2183-2188` |
| Grid lines | Toggle; remembered in prefs (`prefs.grid`, default on). Key `G`. | `old:2368-2369` |
| Canvas size | Square 20×20 or 40×40 only (`SIZES = [20, 40]`). Growing centres the old map in open ground. Shrinking keeps the middle and rescues: each cat spot that falls off fully comes back (up to 4 tiles, near its old centroid); for each of tags `food`, `water`, `home`, `nap`, if every tile with that tag fell off, the one nearest the old centre is placed on the nearest free tile; actors outside or on solid tiles move to the nearest free walkable tile (creatures with no free tile are dropped; the cat is clamped). Undoable. | `resizeWorld` `old:2442-2498` |
| Regrow | New seed, new ground and actors from the recipe; cat spots stay but `settleSpots` moves any spot that is now mostly unreachable. Undoable. | `regrow` `old:2412-2421` |
| Clear the map | Empties terrain and actors; cat spots and sprites stay. Undoable. | `old:2424-2427` |
| Cat spots (zones) | Create ("New spot", unique name ≤ 32, id = slug of name, colour cycles `ZONE_COLORS`); rename (id follows the slug, painted cells move with it); set tint colour (only visible while editing); tags (quick picks `nap`, `hide`, `toy`; any tag allowed); clear its area; delete; paint/erase/fill on the zone layer. Painting requires a selected spot. | `old:3729-3829` |
| Undo / redo | `UNDO_MAX = 100` snapshots per world, kept in memory per world for the session. Covers map, actors, zones, zoneMap, meta, sprites, palette slots, palettes, active palette, background, selection, cat config, size. Does not cover the recipe. Keys `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl/Cmd+Y` (edit modes only). | `snapshot` `old:1981`, `pushUndo`/`restore` `old:1994-2014` |

Library grouping (derived, not stored; `groupOf` `old:2194-2200`): "Creatures" (actor creature), "Home" (actor cat, or tag `food`/`nap`/`home`), "Water" (tag `water`), "Trees and rocks" (`solid`), "Plants" (everything else). Hidden sprites never appear in the library.

Editing modes need a viewport ≥ 720 px wide (`NARROW = 720`, `old:5736-5738`, `old:5800`); below that only play is available and file drop is refused.

Keyboard (map editing): `B` paint, `E` erase, `F` fill, `G` grid (`old:2565-2570`).

### 2.5 Sprite editor

| Capability | Rules | Code |
|---|---|---|
| Draw pixels | 8×8 grid; pencil with the selected palette key, or "transparent" (null). Press-drag paints. One undo step per press. | `paintPix` `old:2743-2757` |
| Pick a colour from the drawing | Eyedropper: next tap selects that pixel's key (may be transparent). | `setPick` `old:2759-2764` |
| Flip | Horizontal and vertical. | `transform` `old:2767-2769` |
| Shift one pixel | Left, right, up, down with wrap-around. | `old:2770-2773` |
| Clear | All pixels transparent. | `old:2774` |
| New sprite | id `custom_N`, name "New element" (made unique), blank, not solid, inserted after the last visible sprite; prompts to name it. | `newElement` `old:2244-2259` |
| Duplicate | id `<base>_copyN`, unique name; copies pixels, solid, tags; drops actor and frames. | `old:2777-2785` |
| Delete | Refused when locked (a cat pose, or a frame of another sprite). Deletes its own frames unless used elsewhere; clears its map cells and actors. | `old:2786-2794` |
| Rename | Max 24; empty → "Untitled"; duplicate names get a 3-char tag suffix (e.g. "Grass k3f"). | `old:2795-2806`, `uniqueIn` `old:3188-3195` |
| Solid flag | Toggle "the cat can't walk through it". Disabled for actors and hidden sprites. | `old:2725-2728`, `old:2775` |
| Tags | Free tags with suggestions; quick-add `food water nap hide toy` for things, `fly hop walk pond flowers woods scary` for creatures, none for the cat. Comma or Enter commits; spaces become `-`; Backspace on empty input removes the last tag. | `renderTagBox` `old:3685-3716`, `renderSpriteTags` `old:3717-3728` |
| Role explanation | A computed sentence list of what the sprite means to the engine (`roleOf`, `old:1548-1570`). | |
| Tiled preview | 3×3 repeat of the sprite on the ground colour. | `renderPreview` `old:2714-2718` |
| Animation frames | Add frame: copies the selected frame, new hidden sprite `<owner>_N` named "{owner}, frame N", inserted after the current frame. Delete frame (not the owner's first frame). Owner's `frames` list becomes null when only itself remains. Hidden sprites cannot be animated. Preview cycles at 400 ms. | `old:2808-2962` |
| Cat poses | Selecting the cat or any pose shows all poses (Start, Sit, Walk 1..n, Sleep, Bubble, Groom, Stretch, Loaf, Crouch, Pounce, Roll); each pose sprite is edited like any sprite. Add walk step (`cat_walkN`, copy of the selected/last step) and delete walk step (needs ≥ 2). | `catPoseList` `old:2829-2839`, `addWalkStep`/`delWalkStep` `old:2863-2888` |

Pixel editor canvas: `PZ = 40` screen px per sprite pixel (320×320) (`old:1349`, `old:2698`).

### 2.6 Palette

A world has a list of colour slots (`palette`: key + name) and one or more palettes that each give every slot a hex. Switching palette recolours the whole world.

| Capability | Rules | Code |
|---|---|---|
| Switch palette | Recolours everything; undoable. Missing slot colour → `#ff00ff`. | `usePalette` `old:2988-2996` |
| New palette | Duplicate of the active palette, unique name. | `old:3046-3057` |
| Rename palette | ≤ 24 chars, unique. | `old:3075-3091` |
| Delete palette | Keeps at least one; two-step confirmation (3 s window). | `old:3058-3073` |
| Edit a slot colour | Changes the active palette only. | `old:3156-3168` |
| Add a colour slot | New key from `freeKey()` alphabet `"abcefhijmqstuvxzACDEFHIJKMNOPQRSTUVWXYZ0123456789"` (first not used in any palette), named "Color N", added to every palette. | `freeKey`/`addColor` `old:3130-3155` |
| Remove a colour slot | Refused for the background key, any key used by a sprite, or the last slot; removed from every palette. | `old:3145-3155` |
| Save palette file / save all | See section 3.7. | `old:3402-3417` |
| Open palette file | Palette, palette collection, or a garden file (its colours). Colours line up by key; keys the world lacks become new slots (re-keyed if taken). One palette opened becomes active. Max 64 palettes per file. | `addPaletteFromFile`/`importPaletteData` `old:3418-3458` |
| Palette preview | A 12×8 (or 18×8) tile crop around the cat rendered in each palette. | `drawChip` `old:2998-3011` |

### 2.7 Generator and recipes (the "shortcuts")

Per-world recipe (`old:1589-1670`, UI logic `old:3459-3671`):
- Roles (`GEN_ROLES`, `old:1607-1618`), each a list of sprite ids; several ids in one role are mixed in noise patches.

| key | name | area | default abundance % | max | default clustering | hint |
|---|---|---|---|---|---|---|
| water | Water | map | 14 | 60 | 75 | lowest ground becomes ponds and lakes |
| edge | Forest | map | 12 | 60 | 75 | highest ground, a step back from water |
| grove | Groves | map | 10 | 60 | 55 | patches mixed into the forest |
| flower | Flowers | meadow | 8 | 100 | 60 | patches in the meadow |
| grass | Grass | meadow | 10 | 100 | 45 | tufts across the meadow |
| speck | Specks | meadow | 16 | 100 | 15 | small details filling the meadow |
| rock | Rocks | meadow | 2 | 100 | 45 | a few, here and there |
| home | Cat's home | (none) | | | | sunny clearing near the middle, a few steps from water, cat just below it; always one |
| food | Food | (none) | | | | right beside the cat |

- `MAP_CAP = 90`: water + forest + groves never take more than 90% of the map; over-full groups are scaled proportionally; meadow roles are scaled to 100% of the meadow (`effectiveShares`, `old:1655-1665`).
- Clustering words: ≤15 "Scattered", ≤40 "Loose patches", ≤70 "Patches", ≤90 "Clumps", else "Tight clumps" (`old:1625`). Slider step 5.
- Creatures are not recipe ids: they are sprites flagged `actor: "creature"`. `CREATURES_DEFAULT = 3`, `CREATURES_MAX = 30`; `scaryCount` 0..`SCARY_MAX = 10` (`old:1620`).
- Picking a sprite as a creature sets `actor = "creature"`, `solid = false` and removes it from the map; un-picking sets `actor = null` and removes its actors. Picking as scary also adds tag `scary` (and `walk` if it has no movement tag); un-picking scary removes only the tag (`roleAdapter`, `old:3582-3631`). The cat cannot be a creature.
- Role picks offer only visible, non-actor sprites; `roleIds` ignores hidden or missing ids (`old:1666`).
- "Starter recipe" reset: the starter recipe whose ids best match the current world's sprites (`starterRecipe`, `old:1650-1653`). Two-step confirmation.
- A summary text lists every role, its share and clustering, creatures and scary creatures (`genSummary`, `old:3485-3494`).
- Warnings: roles asking for more than room ("scales them down"), roles whose ids are all missing, counts of 0, and an empty recipe (then generation only places the cat and creatures).

Generator algorithm (`generate(seed)`, `old:1759-1963`; helpers `old:1590-1758`). Deterministic per seed with `mulberry32` (`old:1590`).
1. Height map: fractal value noise `fbm(rng, max(W,H)/2.6, 3)` (`old:1682-1687`, `valueNoise` `old:1592-1602`, smoothstep interpolation).
2. Per role "detail": `sign*height + lerp(0.6, 0.12, c) * (noise(lerp(1.6, 4.5, c)) - 0.5)`, `c = clustering/100`.
3. Water: lowest `N*share.water` cells, then `tidyShape` with min part `round(lerp(3,7,c))`, max hole 3.
4. Forest (edge + grove share): highest cells not water and not within 1 tile of water (a meadow strip on every shore), then `tidyShape` with min part `round(lerp(2,6,c))`, max hole 2.
5. `tidyShape` (`old:1705-1758`): two smoothing passes (cell on if ≥ 5 of 8 neighbours, off if ≤ 2), remove parts smaller than `minPart` (4-connected) if a big part exists, fill enclosed holes smaller than `maxHole`, then grow/shrink along the edge by score to the exact target (≤ 400 iterations).
6. Groves: `patches("grove", n, forestCells)` inside the forest, rest is edge.
7. Home: scan `x, y ∈ [2, W-3] × [2, H-3]` where home cell and the cell below are free, one side of the cell below is open, and the 3×4 block around is free. Cost = distance to centre `*2`, water distance penalty (`toWater < 3` → `(3-toWater)*0.35`, `> 6` → `(toWater-6)*0.15`, none reachable → 6), pocket penalty `max(0, 0.6 - reached/meadow)*4`, near-tree penalty `(3 - forestD)*0.25` within 2 tiles, jitter `rng()*0.15`. Fallback: clear a block at the centre.
8. Cat actor at `(hx, hy+1)`; food sprite at `hx+1` or `hx-1` on the cat's row. A clearing `x ∈ hx±2, y ∈ hy-1..hy+2` is kept free of everything but specks.
9. Meadow roles in order `rock, flower, grass, speck`, each with `patches(key, round(M*share), candidates)`: centres `nC = max(1, round(count / (1 + c²*14)))` spread by best-of-4 tries, Gaussian falloff `sigma = 0.6 + (1-c)*1.4 + sqrt(per)*0.35`, jitter `0.08 + (1-c)*0.55` (`old:1937-1962`).
10. Reachability repair: if the cat cannot reach a tile beside water, Dijkstra from the cat (cost 1 open, 5 blocked, water impassable) carves a path through trees/rocks (`carveTo`). Then up to 6 passes connect enclosed meadow pockets of ≥ 4 cells.
11. Creatures: shuffled creature kinds, `creatureCount` placed round-robin. Spot candidates: within 2 tiles of their habitat (`pond`/`flowers`/`woods`; distance 0 allowed for flowers and for flyers over water), else open meadow/speck/grass cells; walkers must be reachable from the cat; never in the clearing; flyers may not sit on a home tile. Best of 6 random tries maximising Chebyshev distance to other actors.
12. Scary creatures: `scaryCount` placed far from the cat's home (Chebyshev ≥ `min(9, big/2-1)` from the cat and ≥ `min(8, big/2-2)` from other scary posts, relaxed ×0.6 then 0) with a score that prefers woods edges for `woods`, open water for flying `pond` ones ("a sea spirit waits out in the water"), else habitat within 2.

`settleSpots` (`old:2374-2411`): a cat spot whose cells are less than half reachable from the cat (or has no cells) is moved to open plain meadow (no `food/home/nap` tags) at walking distance ~5 from the cat, away from water (penalty within 1 tile) and other spots (penalty within 4), as a compact block of `clamp(cells, 3, 6)` tiles (4 for a new world). Uses `Math.random` (not seeded).

### 2.8 Sets (reusable sprite packs)

- Make a set: name ≤ 32 (default "My set"), pick any visible non-cat sprites; their animation frames and the colours they use come along (`makeSet`, `old:3222-3240`).
- Add a set to the current world (`addSetToGarden`, `old:3242-3286`): colours match by same key and name, then by exact hex, else a new slot from `freeKey()` added to every palette (unmapped if no key is free → transparent). Sprites identical to existing ones (same id, solid, pixels) are skipped. Id clashes get `_2`, `_3`... Names are made unique. Actor `cat` becomes plain. Undoable.
- Save one set file, save all sets, delete (two-step), open a set file (a set, a set collection, or a garden file opened as a set = every sprite except the cat and its poses; `setFromGarden`, `old:3216-3221`).
- Sets live in browser storage shared by all worlds and are included in "export everything". Imported world files can also carry `sets` that are merged (duplicates by name + identical sprites skipped; `mergeSets`, `old:2663-2674`).

### 2.9 Postcard, QR, clip

See section 7. Capabilities: make and download a postcard PNG; record and download a 4-second clip GIF; type any text (1..250 UTF-8 bytes), choose one of three looks, download a garden QR PNG.

### 2.10 Saving, loading, import, export

- Export everything: one JSON file with every world and all sets (`everythingJSON`, `old:1538-1546`); downloadable, also shown as text that can be copied to the clipboard. Filename `postcards-from-kedi-YYYY-MM-DD.kedi.json`.
- Import: one entry point accepts garden files (single world or "everything"), set files and palette files (`fileKind`/`importAny`, `old:2637-2651`). Files can also be dropped anywhere on the page (≥ 720 px wide only). Imported worlds are added (never replace), inserted after the current one; the first added opens. Size check `MAX_FILE = 8 MiB` (the message wrongly says "over 2 MB").
- Saving uses a host "downloads" capability when running inside Claude (`window.claude.use("downloads")`), otherwise a normal `<a download>` (`saveFile`, `old:2573-2611`).
- Before destructive actions (delete world, forget everything, add starters) a confirmation offers "export everything first".

### 2.11 Settings and preferences

`prefs` in storage (`old:1408`): `grid` (grid lines on), `tour` (guide has been shown), `tips` (dismissed hint ids: `needs`, `build`, `spots`, `draw`), `intro` (legacy, read only), `kedi` (Mochi→Kedi rename migration done).
Other behaviours: respects `prefers-reduced-motion` (no interpolation, no bobbing, no per-frame redraw; `REDUCED`, `old:3834`); the loop stops while the page is hidden; screen-reader announcements of the cat's status are throttled to one per 8 s (`say`, `old:4741-4749`).

### 2.12 Help / tutorial

- A 6-step guide opens automatically on a first visit (900 ms after load) and on demand (`old:6147-6189`). Step topics: welcome and premise; playing with the cat (hands, wishes, bowl, gifts, cat choice, postcard/clip, QR, scary creatures); worlds and colours; changing the map (tools, cat spots, size, regrow/recipe); drawing your own (8×8 grid, frames, tag meanings); keeping your worlds (autosave, export/import, starters, about). Steps 4 and 5 are skipped on narrow screens.
- Tag meanings taught by the guide (`old:1306-1319`): `food` eats here, `water` drinks beside it, `nap` naps on or beside it, `hide` sits beside it, `toy` plays with it; creatures move by `fly`/`hop`/`walk`; `pond`/`flowers`/`woods` gives a home ground; `scary` waits then creeps up.
- Four dismissible contextual hints (`needs`, `build`, `spots`, `draw`), each hidden for good once dismissed; they can all be restored.
- An "about and privacy" text with credits and version; contains the keyboard list.

---

## 3. Data model

### 3.1 World file (format `garden-cat`, version 1)

Written by `worldObject()` (`old:1488-1512`) and pretty-printed by `layoutWorld()` (`old:1514-1536`: one palette entry, sprite row and map row per line). Read by `fromJSON()` (`old:1423-1486`), which validates and normalises.

| Field | Type | Rules / defaults on read |
|---|---|---|
| `format` | `"garden-cat"` | Also accepts legacy `"cat-garden"` (versions 1 and 2). Anything else is rejected. |
| `version` | `1` | `FORMAT_VERSION = 1`. Higher is rejected (legacy max 2). |
| `meta` | object | see 3.2 |
| `tileSize` | `8` | Must equal 8, else rejected. |
| `width`, `height` | int | 4..64 accepted on read; the editor offers only 20 or 40 (square). |
| `background` | palette key | Defaults to the first palette key if not a valid key. Cannot be removed from the palette. |
| `palette` | `[{key, name, hex}]` | `key`: exactly 1 char, not `"."`; `hex`: `#rgb` or `#rrggbb` (normalised to 6). `name` ≤ 24. Invalid entries dropped; at least one required. Missing cat keys `w m e h` are added from the cat's coat. |
| `sprites` | `[Sprite]` | ≤ `MAX_SPRITES = 256`. Deduplicated by id (first wins). See 3.3. |
| `cat` | object | Cat pose config, see 3.4. |
| `zones` | `[{id, name, color, tags}]` | `name` ≤ 32; `color` `#rrggbb` else `ZONE_COLORS[i % 8]`; tags normalised. |
| `zoneMap` | `H` rows × `W` | zone id or `null`; ids not in `zones` dropped. |
| `actors` | `[{type, sprite, x, y}]` | `type` `"cat"` or `"creature"`; sprite must be an actor sprite; in bounds; one cat only; one actor per cell. |
| `map` | `H` rows × `W` | sprite id or `null`. Ids of actor sprites found in the map become actors (legacy v1). Unknown ids dropped. |
| `palettes` | `[{name, colors:[{key,name,hex}]}]` | ≤ 64; each palette fills every slot (missing → the file's `palette` hex). |
| `activePalette` | string | Name of the palette matching `palette`; if none matches, the file's colours become a palette named `activePalette` or "Original". |
| `recipe` | object | see 3.6; missing → best-matching starter recipe. |
| `sets` | array | Optional; present in starters (`[]`). Sets inside are merged into the browser's sets on import. |

`ZONE_COLORS = ["#f0c040", "#5c7acc", "#e878ac", "#70c0a0", "#e27c28", "#b08cf0", "#9c362c", "#40b8d8"]` (`old:1372`).

### 3.2 `meta` and the cat record

| Field | Type | Rules / defaults |
|---|---|---|
| `name` | string ≤ 60 | world name; "Untitled world" shown when empty; unique among worlds |
| `note` | string ≤ 280 | also read from legacy `description` |
| `seed` | number or null | seed of the last generated map |
| `catName` | string ≤ 24 | default "Kedi" (trimmed; empty → "Kedi") |
| `catId` | `"kedi" \| "tama" \| "milo"` | default `kedi` |
| `life` | object | normalised by `normLife` (`old:4071-4084`) |
| `life.traits` | `{curious, playful, lazy, affectionate}` | numbers clamped 0..1, defaults 0.6, 0.6, 0.4, 0.6 |
| `life.bond` | number | 0..100, default 12, kept to 0.1 precision |
| `life.bowl` | number | 0..100, default 100 (belongs to the world, not the cat) |
| `life.gifts` | `{leaf, feather, flower, pebble, stick, shell}` | integer counts 1..9999; other keys dropped |
| `life.favs` | `[{x, y, s}]` | ≤ 5 favourite spots, integer x/y, score `s` 0..999, sorted by score |
| `cats` | `{[catId]: {name, life}}` | cats that lived here before (not the current one); `normCats` `old:4063-4070` |

Not stored: the five needs (energy, thirst, hunger, fun, love), mood, wishes, gifts on the ground, ball, feather, treat, creature positions. They exist only in the running simulation (section 5.11).

### 3.3 Sprite

On file: `{id, name, solid?, hidden?, actor?, frames?, tags?, rows}`. In memory: `px` is a 64-entry array of palette key or `null` (`rowsToPx`/`pxToRows`, `old:1412-1421`).

| Field | Meaning |
|---|---|
| `id` | unique string. Conventions: `custom_N` (new), `<id>_copyN` (duplicate), `<owner>_N` (frame), `cat_walkN`, `cat_<pose>`. |
| `name` | ≤ 24; unique per world (enforced on edit, not on read) |
| `rows` | 8 strings of 8 chars; `.` is transparent; each other char is a palette key. Short rows padded with `.`; unknown keys become transparent. |
| `solid` | blocks the cat and walking/hopping creatures (section 4) |
| `hidden` | not offered in the library or recipe; used for animation frames, cat poses, the sleep bubble |
| `actor` | `"cat"` or `"creature"`; legacy `"butterfly"` → `"creature"` + tag `fly` |
| `frames` | array of sprite ids, owner first, cycled one per tick; frame sprites are hidden sprites |
| `tags` | normalised list (section 4.1) |

### 3.4 Cat pose config (`cat` field)

`{sit, walk[], sleep, zzz, groom, stretch, loaf, crouch, pounce, roll}`, each a sprite id (walk is an ordered array).
Starter value: `{"sit": "cat", "walk": ["cat_walk1", "cat_walk2"], "sleep": "cat_sleep", "zzz": "zzz", "groom": "cat_groom", "stretch": "cat_stretch", "loaf": "cat_loaf", "crouch": "cat_crouch", "pounce": "cat_pounce", "roll": "cat_roll"}`.
The `sit` sprite is also the cat actor sprite `cat` (`actor: "cat"`). `zzz` is the sleep bubble drawn above a napping cat.
Pose fallbacks when a pose is missing (`POSE_FALLBACK`, `old:4945-4946`): groom→sit; stretch→sit; loaf→sleep→sit; crouch→loaf→sit; pounce→crouch→sit; roll→sleep→sit; sleep→sit; finally the actor sprite.

### 3.5 Cat library (embedded JSON `cats`, `old:1346`)

`{keys: ["w","m","e","h"], slotNames: {w: "Cat coat", m: "Cat markings", e: "Cat eyes", h: "Cat light"}, poses: ["sit","walk","sleep","groom","stretch","loaf","crouch","pounce","roll"], cats: {kedi, tama, milo}}`.
Each cat: `{name, about, coat: {w,m,e,h}, traits, poses: {pose: rows[8]} (walk: array of 2 row sets)}`. The library has no `zzz`; the bubble is a world sprite.
The keys `w m e h` are reserved colour slots: every world has them, and switching cat rewrites them in every palette.

### 3.6 Recipe

`{water, edge, grove, flower, grass, speck, rock, home, food: string[] (≤ 64 ids each), creatureCount: 0..30 (default 3), scaryCount: 0..10 (default 0), abundance: {water..rock: int 0..max}, clustering: {water..rock: int 0..100}}` (`applyRecipe` `old:1626-1647`). Missing or invalid values fall back to defaults in `GEN_ROLES`.

### 3.7 Other file formats

| Format | Shape | Filename |
|---|---|---|
| Everything (`FILE_VERSION = 2`) | `{format: "garden-cat", version: 2, app: "Postcards from Kedi 1.9", active: <index>, worlds: [World...], sets: [Set without id]}` | `postcards-from-kedi-YYYY-MM-DD.kedi.json` |
| Single world | World object (version 1) | (only produced inside "everything") |
| Set | `{format: "garden-cat-set", version: 1, name, tileSize: 8, palette: [{key, name, hex}], sprites: [Sprite]}`; set hex accepts `#rgb` to `#rrggbbaa` | `<slug>-set.json` |
| Set collection | `{format: "garden-cat-sets", version: 1, sets: [{name, tileSize, palette, sprites}]}` | `postcards-from-kedi-sets.json` |
| Palette | `{format: "garden-cat-palette", version: 1, name, colors: [{key, name, hex}]}` | `<slug>-palette.json` |
| Palette collection | `{format: "garden-cat-palettes", version: 1, palettes: [{name, colors}]}` | `postcards-from-kedi-palettes.json` |

Legacy `cat-garden-set(s)` and `cat-garden-palette(s)` formats are accepted. Imported filenames have `.catinagarden`, `.kedi`, `.gardencat` stripped for default names.

### 3.8 Browser storage (localStorage, prefix `garden-cat:`; `old:1387-1409`)

| Key | Value |
|---|---|
| `garden-cat:worlds` | `{v: 1, active: <worldId>, list: [{id, name, at}]}`; `id` = `"w" + base36(Date.now()) + 4 random chars`; `at` = last edit ms (0 for starters) |
| `garden-cat:world:<id>` | the world object JSON (section 3.1) |
| `garden-cat:sets` | `{v: 1, list: [Set with id "s..."]}` |
| `garden-cat:prefs` | `{grid, tour, tips, intro, kedi}` |
| `garden-cat:draft`, `garden-cat:palettes`, `garden-cat:recipe` | legacy (≤ v1.2 single garden); migrated once into a world, then removed |
| `garden-cat:draft-unreadable` | copy of a legacy draft that failed to migrate |
| `garden-cat:test` | write probe |

If storage is unavailable, worlds live in an in-memory cache for the visit and a warning is shown. Write failures (quota) show an out-of-room warning at most once a minute.

In-memory palettes: `{id, name, hex: {key: "#rrggbb"}}` (ids are not saved).

---

## 4. Engine rules for sprites ("terms and rules")

### 4.1 Tags

- Normalisation (`normTag`, `old:1370`): trim, lowercase, whitespace → `-`, keep only `[a-z0-9_:-]`, max 32 chars; deduplicated.
- `CAT_TAGS = ["food", "water", "nap", "hide", "toy"]`; `MOVE_TAGS = ["fly", "hop", "walk"]`; `CREATURE_TAGS = [...MOVE_TAGS, "pond", "flowers", "woods", "scary"]`; `HABITAT_TAGS = ["pond", "flowers", "woods"]` (`old:1369`, `old:1678`).
- `home` is not in `CAT_TAGS` but is read by the engine (flee target, gift destination, generator role, library group, resize rescue).
- Any other tag is kept and suggested but has no engine meaning.

### 4.2 What the engine reads

| Rule | Exact behaviour | Code |
|---|---|---|
| Walkable | A cell is open if in bounds and its terrain sprite is missing or not `solid`. Actors never block the cat. | `solidAt`/`openAt` `old:3838-3839`, `walkable` `old:1603` |
| Cells that serve a tag (`cellsFor(tag)`) | (a) every non-solid cell inside a cat spot whose tags include it; (b) every non-solid tile with the tag; (c) for a solid tile with the tag, its open 4-neighbours. | `old:3851-3863` |
| Drinkable | `cellsFor("water")`. Starter water is solid + `water`, so the cat drinks from the shore. A non-solid water tile would be walked onto. No water cells → thirst is pinned at 0 and the water need reads "No water here". | |
| Food | `cellsFor("food")`. The bowl is not solid, so the cat stands on it to eat. No food cells → hunger pinned at 0 unless a treat is on the map; need reads "Treats only"; filling the bowl is refused; food wishes never occur. | `old:4234-4235` |
| Nap | `cellsFor("nap")`; none → naps where it stands. Home sprites carry `home` + `nap`. | `napNow` `old:4377-4384` |
| Hide | `cellsFor("hide")`: places it sits by or rubs its cheek on; flee target when no home is reachable. Trees, rocks, reeds, dune grass carry `hide`. | |
| Toy | `cellsFor("toy")`: things it bats at (flowers). | |
| Home | `cellsFor("home")`: flee destination (if > 5 tiles from the scary creature), gift destination. Gift text hard-codes "by the hut". | `scare` `old:4032-4053`, `maybeGift` `old:4187-4203` |
| Cat actor | Exactly one sprite with `actor: "cat"` is used; one cat actor on the map. Without it the world has no cat (only creatures run). | `resetSim` `old:3889-3909` |
| Creature actor | `actor: "creature"`; moves by `fly` (crosses anything), `hop` (jumps 2 tiles, ignoring what is between), else walks. Habitat tag keeps it within 2 tiles of water (`pond`), flower-role tiles (`flowers`) or solid forest-role tiles (`woods`), or moving back towards it. `scary` changes behaviour entirely (section 5.9). | `moveOf` `old:3843`, `critterStep` `old:3966-3980` |
| Habitat sources | Computed from the recipe, not only tags: `pond` = recipe water ids or any `water`-tagged tile; `flowers` = recipe flower ids; `woods` = recipe edge/grove ids that are solid. A world whose recipe lacks those roles gives the creature no habitat (it roams freely). | `habitatFields` `old:3949-3959` |
| Animation | `frames` cycles at tick rate (400 ms) for terrain and creatures; scary creatures show frame 1 while waiting. A frame id with no baked canvas falls back to the owner. | `frameOf` `old:2070-2075` |
| Cat poses | Only sprites referenced by the `cat` config are poses; they are hidden. | |
| Reserved palette keys | `w m e h` (cat coat slots). The background key cannot be removed. | |

### 4.3 Validation and protection

- Sprites used as a cat pose or as a frame of another sprite are "locked": cannot be deleted (`isLocked`, `old:1573`).
- `solid` cannot be set on actors or hidden sprites (UI-enforced; files can still carry it).
- Picking a sprite as a creature forces `solid = false` and removes it from the map.
- Only the owner (first frame) can be animated; hidden owners cannot get frames.
- Names are made unique (sprites, palettes, zones, sets, worlds); ids are made unique (`_2`, `_copyN`, `custom_N`, zone slug `-2`).
- `fromJSON` rejects wrong format/version/tile size, missing arrays, > 256 sprites, sizes outside 4..64, no usable colours (section 3.1).

### 4.4 What breaks when rules are violated

- A solid tile with no open neighbour that carries `food`/`water` gives no usable cell: the cat never eats/drinks there.
- Water drawn without `solid` becomes floor: the cat walks across ponds.
- Solid decorations around the home can wall the cat in; the generator carves paths, but hand-painted maps are not checked.
- Removing all `food` sprites silently disables hunger and food wishes; removing all `water` disables thirst.
- A creature without a habitat tag, or whose habitat role is empty in the recipe, roams the whole map.
- Renaming or deleting starter sprite ids breaks nothing in play, but QR looks read starter sprites by id from the embedded starters (not the world), so they are unaffected.
- No validation that a world has a cat, a home, a bowl or water; the UI only warns in a few places.

---

## 5. Cat simulation

All in `old:3830-4795`. One `setInterval(simTick, 400)` (`runLoop`, `old:5037-5047`); a separate `requestAnimationFrame` loop draws interpolated positions. `tick` is a global counter.

### 5.1 Traits

`TRAITS = {curious: "Curious", playful: "Playful", lazy: "Lazy", affectionate: "Cuddly"}` (`old:4058`), values 0..1, stored per cat per world. The two highest are shown as the cat's personality words (`traitWords`, `old:4100`). Traits never change during play.

### 5.2 Needs (per tick, `catStep` `old:4228-4239`)

Initial on every simulation reset: energy 85, thirst 25, hunger 20, fun 70, love 65 (carried over only within the same session when the sim resets; `old:3894-3896`). Range 0..100.

| Need | Drift per tick |
|---|---|
| energy | napping: +1.1. Awake: −k × (0.85 + lazy×0.3), k = 0.4 while playing, 0.28 while walking a path, 0.13 otherwise. Loafing adds +0.25. |
| thirst | +0.2 if the world has water cells, else forced to 0 |
| hunger | +0.1 if the world has food cells or a treat is down, else forced to 0 |
| fun | −0.02 napping, else −0.11 × (0.7 + playful×0.6) |
| love | −0.015 napping, else −0.035 × (0.6 + affectionate×0.8) |

Rates in real time: thirst 0→100 in ~200 s, hunger in ~400 s. A nap from 25 to 100 energy takes ~68 ticks (~27 s).
Other gains: wander step fun +0.25; zoomies step fun +2.5; `play` fun +2.5/tick; `fish` fun +1.5/tick; `watch` fun +0.6/tick; sniffing something new fun +6; pouncing at a creature fun +12; drinking thirst −12/tick (7 ticks, stops at 0); eating hunger −10/tick and bowl −4/tick (only when eating at a `food` tile with no treat out; stops when full or bowl empty; "licks the bowl clean").
`CAT_NEEDS = {napBelow: 25, thirstAbove: 70, hungerAbove: 75}` is defined but unused (`old:3844`).

### 5.3 Bond

`BOND = [{at: 0, "Shy"}, {at: 20, "Friendly"}, {at: 45, "Close"}, {at: 75, "Best friends"}]` (`old:4059`). Start 12. Bond never decays over time.
Changes (`addBond`, `old:4088-4099`): pet +0.4 (first 2 in 12 s), shy refusal +0.2, treat +0.8 (≤ 3 per 2 min), wish fulfilled +5, wish expired −1, gift collected +1.5, filling an empty bowl +1.5, come/visit arrival +0.3, feather every 3rd pounce +0.6, ball every 2nd bat +0.5, brush every 12 strokes +1.5.
Level-up messages: Friendly "comes when you call and enjoys being petted"; Close "may follow you around, roll over for belly rubs and bring you gifts"; Best friends "greets you, brings more gifts and naps near you". Level-up shows a heart for 3 s.
What each level unlocks: Friendly: gifts (odds ×0.5), comes to the pointer when lonely, kneads before naps, can wake for the feather. Close: gift odds ×1, gifts carried to you, visits the pointer, rolls over when petted. Best friends: gift odds ×1.6, 50% chance to nap beside the pointer. Shy: may refuse pets and the brush. Call success `[0.3, 0.6, 0.85, 0.95]`.

### 5.4 Mood (`moodOf`, `old:4750-4765`)

First match wins: Paused (calm) → Scared (bad) → Grumpy (bad) → Asleep (calm) → Hungry (hunger > 85 and bowl empty or no food; warn) → Thirsty (thirst > 85; warn) → Sleepy (energy < 20; calm) → Lonely (love < 25; warn) → Bored (fun < 25; warn) → Happy (heart showing; good) → Playful (playing; good) → by average of (energy, 100−thirst, 100−hunger, fun, love): > 72 Happy, > 50 Content, else Restless.
Mood is derived every tick; there is no persistent emotional state beyond the timers below.

Emotional timers: `grumpyUntil` 15 s (over-petting, over-brushing); `frightUntil` 2.6 s (icon); `heartUntil` (various, 1.5–3 s); `sparkleUntil` 0.9 s; `wary` 225 ticks (90 s) avoidance of a scary creature's post; `scared` state 25 ticks (10 s).

### 5.5 Decision loop (`catStep` → `decide`, `old:4228-4376`)

Per tick, in order:
1. Drift needs; run wishes (5.7).
2. Continue goal-driven behaviours: `chase`, `stalk` (feather), `ball`. Fleeing and zoomies dash 2 tiles per tick; other paths 1 tile per tick. A path step into a now-solid cell aborts.
3. Toys win: if `wantsToy` and a live feather → stalk; if a resting ball → chase ball (not while eating).
   `wantsToy` (`old:4271-4276`): false if scared, eating, drinking, heading to treat/gift, or grumpy; while napping only if energy > 55, bond ≥ Friendly and 25% per tick; otherwise fun < 97 and energy > 12.
4. If an activity timer is running, decrement and animate (`activity`, `old:4463-4499`).
5. Else `decide`:
   - Scared → calms ("calms down"), sit 3.
   - Carrying a gift → drops it beside itself, sit 3.
   - Wary filter: after a fright, targets within `SCARY.sees + 1` of the creature's post are avoided (nap/water/food only if alternatives exist; toy/hide/wander strictly).
   - Treat on the map → go to it (or it vanishes if unreachable).
   - Open food wish → walk to the bowl and wait, meowing (sit 6).
   - Urgent: energy < `20 + lazy*16` → nap; thirst > 82 → drink; hunger > 82 with bowl > 0 and a bowl → eat.
   - Weighted random pick among options (weights below; zero-weight options skipped); if the picked option fails, sit.

`content = fun > 50 && love > 45 && hunger < 60 && thirst < 60`.

| Option | Weight | Action |
|---|---|---|
| drink | thirst > 45 ? thirst/100 | walk to one of 3 nearest water cells |
| eat | hunger > 55, bowl > 0, food exists ? hunger/100 | walk to food |
| nap | energy < 55 ? (1 − energy/100) × (0.25 + lazy) | nap (5.6) |
| chase a creature | non-scary creature within Manhattan 6 and energy > 30 ? (1 − fun/100) × (0.35 + playful) | stalk it |
| watch a creature | same creatures ? 0.12 + curious×0.2 | crouch and watch 6–11 ticks; at the end chance 0.3 + playful×0.4 to chase |
| play with a toy | toy cells and energy > 25 ? (1 − fun/100) × (0.25 + playful) × 0.8 | walk to a toy within 12 |
| fish | water cell within 10 and energy > 30 ? (0.15 + curious×playful) × (1 − fun/120) | walk to the shore, paw at ripples 8–13 ticks |
| wander | 0.2 + curious×0.55 | random reachable cell at distance 3..(8 + round(curious×8)) |
| sniff something new | tiles placed since last look exist ? 0.6 + curious | walk beside a newly placed tile (up to 3 remembered) |
| groom | groomSoon ? 0.7 : 0.1 | groom 6–10 ticks (`groomSoon` set after eating, treats, sometimes after naps) |
| zoomies | energy > 70 and fun < 75 ? playful×0.18 | dash to a cell 8–16 away, 2 tiles/tick |
| favourite spot | reachable favs within 25 ? (content ? 0.3 : 0.15) | go there and loaf |
| loaf | content ? 0.25 + lazy×0.4 : 0.1 | loaf 12–23 ticks |
| hide spot | hide cells ? 0.12 + affectionate×0.12 | walk to a hide cell within 10; 50% rub its cheek, else sit by it |
| sit | 0.15 | sit 5–14 ticks |
| visit you | pointer moved in last 8 ticks and bond ≥ Close ? 0.25 + affectionate×0.4 | walk beside the pointer |
| come to you when lonely | pointer recent, bond ≥ Friendly, love < 45 ? (1 − love/100) × affectionate | walk beside the pointer |

Arrival outcomes (`arrive`, `old:4416-4462`): nap (or knead first), drink 7, eat 7, ask for food (sit 6), treat (eat 5), play 7 (alternates crouch/pounce, flips facing), fish, sniff 4, rub 4 (+fav spot), fav (loaf), sit-by 8–17, come/visit (sit 8, love +4, bond +0.3), gift (drop, sit 6, heart 2 s), flee (scared 25), zoomies end ("skids to a stop", sit 4), wander end (gift chance 0.08, else sniff 3 with chance 0.3 + curious×0.3, else sit 1–4).

### 5.6 Sleep

- `napNow` (`old:4377-4384`): at Best friends with a recent pointer (40 ticks), 50% chance to nap beside the pointer; else 50% chance to use a favourite spot; else one of the 3 nearest `nap` cells; else where it is.
- On arrival at bond ≥ Friendly, 50% chance to knead (4 ticks, alternating crouch/loaf) before sleeping (not twice in a row).
- Nap lasts until energy reaches 100 (timer 999), then stretches 3 ticks ("wakes up and stretches"), 50% chance to groom soon. A nap adds a favourite-spot point.
- Petting a sleeping cat does not wake it; a treat or (sometimes) the feather does.

### 5.7 Wishes (`WISH`, `wishTick`, `old:4141-4185`)

- Kinds: `food` ("{n} wants food"; bowl empty; icon bowl), `play` ("{n} wants to play"; icon feather), `pets` ("{n} wants some love"; icon heart).
- Start conditions (checked each tick when no wish is open, not before `wishCool`, not while napping, scared or going for a treat): food if a bowl exists, bowl ≤ 0 and hunger > 60; else play if fun < 28 and energy > 35; else pets if love < 28.
- A wish lasts 160 ticks (64 s). First wish no earlier than 60 ticks after reset.
- Fulfilment: food when the bowl is filled; pets when love > 80 or after enough pet/brush progress (2 pets or 3 brush beats); play only by progress (3 feather pounces or 2 ball bats). Gives bond +5, heart, favourite-spot +2; next wish after 140 ticks.
- Expiry: bond −1, next wish after 120 ticks; play adds fun +25 ("plays alone"), pets adds love +15 ("curls up alone").
- While a wish is open, a thought bubble with the wish icon floats above the cat (unless a heart is showing, napping or scared).

### 5.8 Gifts (`maybeGift`, `old:4187-4203`)

- Requires bond ≥ Friendly, nothing carried, < 3 gifts on the ground, and `giftCool` passed (first at 120 ticks after reset, then 180 ticks after each gift).
- Triggered with probability `odds × [0, 0.5, 1, 1.6][bondLevel]`: odds 0.08 at the end of a wander, 0.25 at the end of fishing.
- Kinds: `GIFT_KINDS = {leaf: "a leaf", feather: "a feather", flower: "a flower", pebble: "a shiny pebble", stick: "a little stick", shell: "a snail shell"}` (shell only if the world has water).
- Carried (drawn at the cat's mouth) to you (if bond ≥ Close and the pointer moved within 25 ticks; within 30 steps), else to the nearest home cell within 40, else dropped in place. Interrupted (fright or a new decision) → dropped where it is. Gifts bob and must be tapped to keep.

### 5.9 Creatures (`old:3938-4054`)

- Friendly creatures: fly moves on 55% of ticks one step in any of 8 directions (or none); hop on every 3rd tick with 50% chance jumps 2 tiles in a 4-direction; walk on every 2nd tick with 45% chance steps 1 tile. Walkers and hoppers cannot land on solid tiles; no creature enters the cat's tile. They stay within 2 tiles of their habitat or move towards it. After a pounce they flee for 4 ticks (3 after a tap) directly away from the cat.
- Scary creatures (`SCARY = {sees: 5, loses: 7, calm: 25, wary: 225}`, `old:3847`): wait at their post (unanimated, turning to watch the cat within 14 tiles every 4 ticks). When the cat is within Chebyshev 5, not already scared, and reachable (flyers always; walkers within 14 path steps of a tile beside the cat), it creeps towards the cat on 2 of every 3 ticks. Gives up beyond 7 tiles or after 4 failed steps ("got away"). On reaching an orthogonally adjacent tile it frightens the cat, then returns home (2 of 3 ticks), cools down 8 ticks; if its way back is blocked for 9 tries its current tile becomes its new post.
- The fright (`scare`): the cat drops any gift, shows a "!" icon 2.6 s, runs (2 tiles/tick) to the nearest home cell more than 5 tiles from both the creature and its post (within 30), else a hide cell under the same rule, else the farthest cell from the creature within 14 steps, else freezes. On arrival it is `scared` for 25 ticks (ears flat), then calms. It avoids the creature's post (± 6) for 225 ticks. Petting a scared cat calms it at once. Tapping a chasing scary creature sends it back.

### 5.10 Navigation

- Grid: tile cells, 4-neighbour moves only (`N4`), cost 1. Diagonals are not used by the cat.
- `flow(sx, sy)` (`old:3864-3875`): breadth-first search over open cells from the cat, giving distance, predecessor and visit order. Recomputed at every decision and every chase/stalk/ball step.
- `nearest(f, set, within, among = 3)` (`old:3878-3881`): picks randomly among the 3 nearest reachable target cells (1 for chases, treats, flee).
- Paths are lists of cell indices; editing the world clears the cat's path (`syncSim`, `old:3910-3925`).
- Speed: 1 tile per 400 ms (2.5 tiles/s); dashes 2 tiles per tick. Movement is interpolated linearly over 400 ms for drawing (`livePos`, `old:4933-4936`).
- Facing: only left/right (`face = ±1`), set by horizontal movement or by looking at the pointer, a creature, the feather or the ball. Sprites are drawn mirrored when facing left.
- Idle look-at: while sitting or loafing, the cat turns towards the pointer if it moved within 5 ticks and is within 6 tiles.

### 5.11 Persistence, time and offline

- Persisted per world: traits, bond, bowl, gift counts, favourite spots, previous cats. Saved at most every 4 s.
- Not persisted: needs, wishes, ground gifts, positions, moods. Every load resets needs to the initial values and the cat to its start position.
- No time-of-day, day/night or calendar logic anywhere (no `Date` use in the simulation). No offline progression: the loop stops when the tab is hidden or paused, and nothing is computed for elapsed time.
- The bowl level only drops while the cat eats in a running session.

### 5.12 Text lines (status)

All status lines are fixed, hand-written templates with the cat's name inserted (`say`, `walkWords`, `old:4277-4295` and throughout); there is no generated text. Only one line is shown at a time; repeating the same line is suppressed. Examples by situation: wander ("is exploring.", "trots off, tail up."), nap ("curls up for a nap in {spot}."), fish ("paws at the ripples in the water."), chase ("is stalking the {creature}."), pounce ("pounces at the {creature}. It gets away."), gift ("found a shiny pebble and trots off with it."), scare ("The {creature} gives {n} a fright! {n} runs home to the {home}.").

### 5.13 Animations and poses

Poses used per state (`catPose`, `old:4951-4958`; `activity` `old:4463-4499`): moving → walk steps cycling per tile step (not while pouncing); nap → sleep (+ `zzz` bubble, blinking 3 of 4 ticks); play/fish alternate crouch and pounce; groom alternates groom/sit; knead alternates crouch/loaf; rub alternates loaf/sit; roll (flips facing every 3 ticks); sniff and watch crouch; stretch; loaf; sit (4% chance per tick of a one-tick groom glance); chase crouches once when within 3 tiles, pounces on reach.
Overlay icons drawn by the engine (`bakeIcon`, `old:4960-4988`): treat, "!" fright, heart (rises and fades), thought bubble with wish icon, ball, feather, brush cursor, sparkle, six gift icons. Their pixel rows and colours are inline constants.

### 5.14 Weaknesses that hurt believability (concrete)

1. Needs reset to fixed values on every load and nothing happens while you are away: the cat never missed you, never got hungry overnight, never slept.
2. Time is compressed and flat: thirst every ~3 minutes, a full nap in under 30 s, no day/night rhythm, no longer sleep cycles.
3. Movement is robotic: 4-way tile steps at one constant speed, BFS shortest paths (L-shaped routes along grid lines), no acceleration, pauses or curiosity detours mid-path.
4. Facing is only left/right; there are no up/down or three-quarter poses, and walk has 2 frames.
5. Tama's `sit` and `walk` poses are drawn in a different style from her other poses (sit is a small figure at the left of the tile with the eye colour used as outline; walk has no eye pixels), so her silhouette jumps between poses.
6. Decisions are memoryless weighted dice rolls each time a timer ends, with no commitment, hysteresis or routine; the cat can flip between unrelated activities, and timed activities (loaf up to 23 ticks) are not interrupted by rising needs.
7. Emotion has almost no carry-over: mood is recomputed from needs each tick; grumpiness lasts 15 s, wariness 90 s; there is no memory of how you treated it beyond the bond number and five favourite spots.
8. The bond only rises (except missed wishes); it never decays with neglect, so there is no long-term consequence.
9. Petting has no notion of where you touch (head, back, belly) or of approach; a click within 0.95 tile counts. Over-petting thresholds are simple counts.
10. Chases never succeed; creatures random-walk and ignore the cat except when pounced; scary creatures only approach along fixed rules.
11. The cat ignores the physical layer: it cannot climb or sit on solid things (trees, huts), there is no depth sorting, and actors are drawn in a fixed order (creatures, then cat).
12. A world without water or food silently turns those needs off, which hides the care loop.
13. One status line narrates everything and is overwritten each decision, so behaviour reads as a log rather than body language; some text is hard-coded ("by the hut", "grass", "tree", "shade" fallbacks).
14. Switching cats overwrites the world's cat pose pixels, so custom cat drawings are lost.
15. Undo snapshots include `meta.life`, so undoing a map edit also rolls back bond, gifts and favourite spots earned since that edit (bug).

---

## 6. Built-in content

### 6.1 Starter worlds (`old:1343-1345`)

All: `format "garden-cat"`, version 1, `tileSize 8`, 20×20, `background "k"`, `sets []`, one palette (same as `palette`), one nap cat spot, bond 12, bowl 100, no gifts or favs.

| | Kedi's garden (`starter`) | Misty bog (`starter-swamp`) | Ukiyo-e shore (`starter-shore`) |
|---|---|---|---|
| seed | 2009 | 3008 | 4009 |
| cat | Kedi (`kedi`) | Milo (`milo`) | Tama (`tama`) |
| traits (curious, playful, lazy, affectionate) | 0.7, 0.65, 0.35, 0.6 | 0.4, 0.9, 0.15, 0.7 | 0.45, 0.35, 0.65, 0.85 |
| palette | Lost Century | EPHEMERA | Japanese Woodblock |
| cat spot | `sunny-patch` "Sunny patch" `#f0c040` [nap], 6 tiles | `dry-hummock` "Dry hummock" `#e27c28` [nap], 6 tiles | `warm-sand` "Warm sand" `#e27c28` [nap], 4 tiles |
| actors | cat (10,10); flyPink (1,4); fly (19,17) | cat (10,9); frog (1,3); dragonfly (1,18); firefly (18,17); skeleton (14,18) | cat (10,11); swallowtail (7,0); crab (19,18); heron (6,5); umibozu (17,0) |
| sprites | 27 | 37 | 35 |
| creatureCount / scaryCount | 2 / 0 | 3 / 1 | 3 / 1 |

Palettes (17 slots each; keys `k d g G o y r n b B p l L w m e h`):
- Lost Century: k Parchment #d1b187, d Speck #ba9158, g Leaf #77743b, G Moss #4d4539, o Terracotta #c77b58, y Olive gold #b3a555, r Rust #ae5d40, n Bark #79444a, b Ripple #8caba1, B Deep water #4b726e, p Petal #ae5d40, l Stone #ab9b8e, L Stone shade #847875, w Cat coat #f1f6f0, m Cat markings #c9cfc6, e Cat eyes #3d3333, h Cat light #ffffff.
- EPHEMERA: k Bog soil #4a3c4a, d Silt #392c31, g Reed #83918b, G Moss #62696a, o Cattail #a49da4, y Glow #e6eaee, r Toadstool #d5becd, n Bark #392c31, b Ripple #a49da4, B Bog water #73817b, p Lily #c5b2bd, l Mist #ded6de, L Mist shade #83898b, w/m/e/h Milo's coat (#e8954a, #b45a2c, #3f2a22, #f6ead4).
- Japanese Woodblock: k Paper #e3cfb4, d Sand #d9ac8b, g Pine #3e6958, G Ink #2b2821, o Persimmon #d4804d, y Ochre #e0c872, r Vermilion #b03a48, n Wood #624c3c, b Spray #5c8b93, B Indigo #243d5c, p Straw #b1a58d, l Foam #e3cfb4, L Slate #5d7275, w/m/e/h Tama's coat (#dbc9b4, #c3a79c, #9d807e, #fcecd1).

Credits (stated in the about text, `old:1240-1248`): palettes from Lospec. "Lost Century" by SurrealEmber, after the Bestiarium of Aloys Zötl (1835), used for Kedi's garden; "EPHEMERA" by K C, Misty bog; "Japanese Woodblock" by Polyducks, sampled from old Japanese woodblock prints, Ukiyo-e shore. No licence text is present in the file.

Recipes:
- Kedi's garden: water [water], edge [pine], grove [roundO, roundY, roundR], flower [flower], grass [grass], speck [dot], rock [rock], home [house], food [bowl]; abundance water 14, edge 12, grove 10, flower 8, grass 10, speck 16, rock 2; clustering 75, 75, 55, 60, 45, 15, 45.
- Misty bog: water [bog, murk, lilypad], edge [willow], grove [cypress, snag], flower [lily, cattail, toadstool], grass [reeds], speck [silt, mud], rock [stump], home [hut], food [dish]; abundance 26, 10, 10, 5, 14, 16, 3; clustering 60, 70, 50, 55, 70, 20, 35.
- Ukiyo-e shore: water [sea, wave], edge [pine], grove [maple, ginkgo], flower [iris, spiderlily], grass [dunegrass], speck [pebble, shell], rock [rock, lantern], home [hut], food [fishplate]; abundance 30, 11, 7, 5, 12, 12, 3; clustering 85, 75, 55, 55, 60, 15, 50.

### 6.2 Sprites per starter (id, name, flags, tags)

Every starter also contains the cat sprites: `cat` "Cat" (actor cat), hidden `cat_walk1` "Cat walking 1", `cat_walk2` "Cat walking 2", `cat_sleep` "Cat sleeping", `zzz` "Sleep bubble", `cat_groom` "Cat grooming", `cat_stretch` "Cat stretching", `cat_loaf` "Cat loafing", `cat_crouch` "Cat crouching", `cat_pounce` "Cat pouncing", `cat_roll` "Cat rolling over".

Kedi's garden: `grass` Grass; `dot` Speck; `flower` Flower [toy]; `rock` Rock solid [hide]; `pine` Pine solid [hide]; `roundO` Amber tree solid [hide]; `roundY` Gold tree solid [hide]; `roundR` Rust tree solid [hide]; `water` Pond solid [water] frames [water, water_2]; `house` Cat hut solid [home, nap]; `bowl` Food bowl [food]; `fly` Butterfly creature [fly, flowers] frames [fly, fly_2]; `flyPink` Pink butterfly creature [fly, flowers] frames [flyPink, flyPink_2]; hidden frames `water_2`, `fly_2`, `flyPink_2`.

Misty bog: `reeds` Reeds [hide]; `silt` Silt; `mud` Mud; `lily` Swamp lily [toy]; `cattail` Cattails [toy]; `toadstool` Toadstools [toy]; `stump` Stump solid [hide]; `willow` Willow solid [hide]; `cypress` Cypress solid [hide]; `snag` Old snag solid [hide]; `bog` Bog water solid [water] animated; `murk` Misty water solid [water] animated; `lilypad` Lily pads solid [water] animated; `hut` Stilt hut solid [home, nap]; `dish` Fish dish [food]; `firefly` Firefly creature [fly, woods]; `frog` Frog creature [hop, pond]; `dragonfly` Dragonfly creature [fly, pond]; `skeleton` Skeleton creature [walk, woods, scary]; each animated with a hidden `_2` frame.

Ukiyo-e shore: `sea` Sea solid [water] animated; `wave` Breaking wave solid [water] animated; `pine` Black pine solid [hide]; `maple` Maple solid [hide]; `ginkgo` Ginkgo solid [hide]; `iris` Iris [toy]; `spiderlily` Spider lily [toy]; `dunegrass` Dune grass [hide]; `pebble` Pebbles; `shell` Shell; `rock` Shore rock solid [hide]; `lantern` Stone lantern solid [hide]; `hut` Fishing hut solid [home, nap]; `fishplate` Fish plate [food]; `crab` Crab creature [walk, pond]; `heron` Heron creature [walk, pond]; `swallowtail` Swallowtail creature [fly, flowers]; `umibozu` Umibōzu creature [fly, pond, scary]; creatures and water animated with hidden `_2` frames.

### 6.3 Cats (`old:1346`)

| id | name | about | coat w / m / e / h | traits (curious, playful, lazy, affectionate) | top words |
|---|---|---|---|---|---|
| kedi | Kedi | "A white cat who has to see everything." | #f1f6f0 / #c9cfc6 / #3d3333 / #ffffff | 0.7, 0.65, 0.35, 0.6 | Curious · Playful |
| tama | Tama | "A cream cat with mauve stripes who loves a lap and a long nap." | #dbc9b4 / #c3a79c / #9d807e / #fcecd1 | 0.45, 0.35, 0.65, 0.85 | Cuddly · Lazy |
| milo | Milo | "An orange tabby with a white chest who never stops playing." | #e8954a / #b45a2c / #3f2a22 / #f6ead4 | 0.4, 0.9, 0.15, 0.7 | Playful · Cuddly |

Each cat has all 9 poses (walk with 2 frames), drawn facing right, 8×8. The starter `cat` sprite equals Kedi's `sit` pose.

### 6.4 Other built-in art

Gift icons, wish icons, treat, ball, feather, brush, sparkle, heart, thought bubble, fright mark (`old:4966-4988`); a 5×7 pixel font with only the glyphs needed for "POSTCARDS FROM KEDI" (`GLYPHS`, `old:5807-5830`). Six WebP screenshots of the old interface embedded in the guide (`old:1262-1323`).

---

## 7. Sharing outputs

### 7.1 Postcard (`postcardCanvas`, `old:5108-5140`)

- PNG, 1080 × 1350 px. Filename `<world-name-slug>-postcard.png` (`fileStem`, default `my-garden`).
- Content: the whole world width as a window across the top (tile size `floor((1080 − 2×60) / max(W, H))` px, height limited to the room above the QR, vertically following the cat), drawn live from the running simulation if the cat exists (with treat, gifts, ball, creatures, cat pose, hearts and wish bubble, but without the hand cursor), else from start positions.
- Text printed: the cat's name; "lives in {world name}" (or "an untitled world"); the two top trait words joined by " · "; bond hearts (filled = level + 1 of 4) and the bond level name; "Scan the garden to play"; the pixel-font signature "POSTCARDS FROM KEDI".
- A garden QR code (section 7.2) in a corner, encoding the homepage `SITE = "https://dontseyit.github.io/cat-in-a-garden/"` (44 bytes → version 5 → 37 modules → 424 px at 1 px per sprite pixel). Its look is the starter world closest to this world (found through the link-payload code, `homeQrImage` `old:5098-5107`), and the cat in its middle is this world's cat `sit` sprite in this world's colours. Cached until look or cat colours change.

### 7.2 Garden QR code (`old:5494-5701`)

VERIFIED LOGIC TO PORT AS-IS. The encoder and the look were verified bit for bit and with several decoders; port both unchanged.

Encoder (`qrRaw`, `gfMul`, `rsEcc`, `qrCodewords`, `qrPenalty`, `qrMatrix`, `old:5496-5596`):
- Byte mode (`0100`), error-correction level H only (format bits level code 2), UTF-8 input (`TextEncoder`).
- Input cap `QR_MAX = 250` bytes; versions 5..40 (starts at 5 so even short text leaves room for a cat). Too long → error.
- `QR_BLOCKS` and `QR_ECC` tables are level-H block counts and check bytes per block, indexed by version (`old:5497-5498`).
- Reed-Solomon over GF(256) with polynomial 0x11D; pad bytes 0xEC/0x11; short blocks first; interleaving; terminator up to 4 bits.
- Format info BCH 0x537 XOR 0x5412; version info (v ≥ 7) BCH 0x1F25; alignment pattern positions with the version-32 step special case (26).
- All 8 masks (`QR_MASKS`) scored by the standard penalty (`qrPenalty`, finder-like pattern `QR_FINDER` +40); lowest wins. `qrMatrix(bytes, force)` can force a mask for cross-checking.
- The matrix carries `own` (which codeword each module belongs to), `blk` (which block each codeword is in) and `fix = QR_ECC[v] >> 1` (bytes a block can repair).

Look (`qrPixels`, `old:5597-5667`):
- One module = one 8×8 tile = 8×8 image px. Border `Q = 8` modules on every side; image width `w = (n + 2Q) × 8` px.
- Constants: `YD = 64` (pond brightness), `RIPPLE = 14` (pond brightness spread), `DROP = 22` (max darkening of meadow pixels below ground), `CHROMA = 3` (meadow colour boost), `LIGHTEST = 205` (minimum ground luma).
- Dark modules: water/dark sprites from the look's `dark` list, keeping hue (YIQ) but with luma squeezed to `YD..YD+RIPPLE`; transparent pond pixels use `darkGround` at `YD`.
- Light modules: the look's `light` sprites (or `null` = plain ground) on the ground colour lifted to luma ≥ 205, each pixel at most `DROP` darker than the ground (darkest natural pixels drop most), chroma pushed by `CHROMA` while keeping luma within 4.
- Tile choice per module: deterministic hash of module coordinates (`Math.imul(x+99, 2654435761) ^ Math.imul(y+99, 40503)`), so the same text always gives the same picture.
- The quiet zone (4 modules round the code) and the cat's square are plain ground. Outside that, the border shows the look's `border` sprites in their own colours (2 of 3 tiles; the rest plain frame colour).
- The cat: drawn in the middle, `k` modules wide (each sprite pixel = k × k image px), inside a plain square one module wider all round, with a 1 px outline in the darkest pond colour. `k` starts at 1 and grows by 2 while `k + 4 ≤ n` and no RS block would lose more than half of what it can repair (`spoils(k+4) ≤ fix/2`).
- The cat colours: from the `cat` sprite of the look's starter world (Kedi white, Milo orange, Tama cream), or the current world's cat for the postcard.
- `QR_LOOKS` (`old:5598-5609`):
  - "Garden": world 0, ground `k`, frame `k`, darkGround null, dark [water], light [house, roundY, roundO, roundR, pine, flower, flower, grass, rock, fly, flyPink, null], border [pine, roundO, roundY, roundR, flower, flower, grass, rock, house].
  - "Bog": world 1, ground `l`, frame `k`, darkGround `k`, dark [stump, willow, cypress, bog, murk, lilypad, snag], light [lily, toadstool, reeds, cattail, firefly, dragonfly, null], border [willow, cypress, reeds, reeds, lily, toadstool, cattail, stump, hut].
  - "Shore": world 2, ground `k`, frame `k`, darkGround null, dark [sea, sea, wave], light [hut, maple, ginkgo, pine, lantern, iris, spiderlily, dunegrass, pebble, shell, crab, swallowtail, null], border [pine, maple, ginkgo, iris, spiderlily, dunegrass, rock, lantern, hut].
- Looks read sprites and colours from the embedded starter worlds by id, not from the user's world.
- Default look for the standalone QR tool: the last one ("Shore").
- Export scale `qrScale(w) = [8, 4, 2, 1].find(f => w*f <= 4096)` (4096 px is the largest canvas phones allow); nearest-neighbour upscale. Filename `postcards-from-kedi-qr.png`.
- The QR tool works on its own whatever world is open; guidance asks the user to test-scan before printing.

### 7.3 Clip (`old:5142-5269`)

- `CLIP = {tiles: 12, P: 32, band: 46, frames: 40, ms: 100}`: a 12×12-tile close-up at 32 px per tile (384 px) plus a 46 px band = 384 × 430 px; 40 frames at 100 ms = 4 s; loops for ever.
- Camera: centred on the cat, moves only when the cat gets within 2.5 tiles of the view edge, clamped to the world.
- Band text: cat name and "in {world name}" (truncated to 34 chars).
- Recording unpauses the world and re-pauses afterwards; closing the share view stops a recording.
- Custom GIF89a encoder (`encodeGIF`, `old:5206-5268`): one global palette of the 256 most frequent colours (others mapped to nearest), NETSCAPE2.0 infinite loop, frame 1 full, later frames only the bounding box of changed pixels (disposal "do not dispose"), unchanged frames lengthen the previous delay, LZW with 12-bit code reset. Delay 10 cs per frame.
- Filename `<world-name-slug>-clip.gif`.

---

## 8. Rendering

- Tile = `T = 8` sprite pixels. Sprites are "baked" once per palette into 8×8 offscreen canvases (`bake`, `old:1577-1583`) and redrawn on palette or pixel changes.
- Map canvas: tile size in device pixels `MP = max(4, floor(avail × devicePixelRatio / max(W, H)))`, a whole number so every tile and grid line is identical (`sizeMap`, `old:2046-2057`); CSS size = device size / DPR. `S = 4` is only the initial value. Image smoothing off everywhere.
- Layers bottom to top (`drawMapTo` `old:2077-2086`, `drawGarden`/`drawLive` `old:4989-5036`):
  1. Ground colour fill (`palette[background]`).
  2. Terrain sprites, using the animation frame for the current tick (play mode caches this layer per tick).
  3. Editing only: cat-spot tints (alpha 0.5 on the spot layer, 0.18 otherwise), actors at start positions, grid lines, hover/drop marker.
  4. Play only: treat; gifts (shadow ellipse, gentle bob); ball; creatures (scary ones unanimated while waiting); cat (pose, mirrored when facing left); carried gift; `zzz` bubble; fright mark; sparkles; rising heart or wish bubble; hand overlays (treat preview, feather, brush cursor).
- No y-sorting; actors are drawn in list order (creatures before the cat).
- Animation: terrain/creature frames advance once per 400 ms tick; positions interpolate between ticks via rAF; reduced motion disables interpolation, bobbing and the rAF loop.
- Cat pose choice: section 5.13. The walk step index advances once per tile moved.
- Close-up renderer `drawFocus` (`old:5053-5076`) draws any rectangle or circle of the world at any whole-number tile size centred on a tile point; used by postcard and clip.
- Previews: world crop 10×6 tiles around the cat; palette crops 12×8 or 18×8 tiles around the cat; 3×3 tiled sprite preview.

---

## 9. Code map

| Module | Lines | Functions / contents | Kind | Recommendation |
|---|---|---|---|---|
| Constants and embedded data | old:1347-1386, 1343-1346 | `T S PZ`, world state vars, `FORMAT*`, `APP_*`, `MAX_*`, tag lists, `normTag`, `cleanTags`, `ZONE_COLORS`, `STARTERS`, `CATS` | data | port with cleanup (move JSON to data files/modules) |
| Storage | old:1387-1409 | `store` (`ok raw get set remove forget`), `KEYS`, `prefs`, `savePrefs` | pure-ish | port with cleanup |
| World file in/out | old:1411-1546 | `rowsToPx`, `pxToRows`, `fromJSON`, `worldObject`, `layoutWorld`, `everythingJSON` | pure (uses globals) | port with cleanup: make pure functions over a world value; drop legacy formats if agreed |
| Sprite roles | old:1548-1574 | `roleOf`, `catUses`, `frameElsewhere`, `isLocked` | pure | port with cleanup (`roleOf` text is UI copy) |
| Sprite bake, colour maths | old:1575-1588 | `bake`, `rebakeAll`, `lum`, `contrast` | render | port |
| Recipe model | old:1589-1670 | `mulberry32`, `valueNoise`, `walkable`, `GEN_ROLES`, `MAP_CAP`, `applyRecipe`, `recipeData`, `starterRecipe`, `effectiveShares`, `roleIds`, `isScary`, `creatureIds`, `scaryIds` | pure | port as-is (into a module) |
| Landscape generator | old:1671-1963 | `HABITAT_*`, `habitatOf`, `fbm`, `N8`, `distField`, `tidyShape`, `generate` (+ `variants`, `detail`, `reach`, `carveTo`, `walkFrom`, `spotsFor`, `pick`, `patches`) | pure (globals W,H,sprites) | port with cleanup: pass world in, keep algorithm |
| Undo and autosave | old:1965-2025 | `snapshot`, `saveDraft`, `pushUndo`, `restore`, `undo`, `redo`, `updateUndo`, `fileStem`, `exportName`, `setsData`, `firstPick` | mixed | rewrite (exclude cat life from undo) |
| Map canvas and painting | old:2026-2189 | `mapRoom`, `sizeMap`, `resizeMap`, `frameOf`, `drawMapTo`, `renderMap`, `cellAt`, `placeActor`, `placeAt`, `setCell`, `floodGrid`, `flood`, `lineCells`, pointer handlers, `showCell` | UI-coupled | rewrite UI; port `placeActor`, `floodGrid`, `lineCells`, `frameOf` logic |
| Library / drag | old:2190-2356 | `GROUPS`, `groupOf`, `buildTray`, `newElement`, `drawThumb`, `refreshThumbs`, `attachDrag`, `startDrag`, `moveGhost`, `finishDrag`, `selectElement` | UI | rewrite; keep `groupOf` |
| Map tools, spots, regrow | old:2357-2427 | `setTool`, `rolesEmpty`, `onlyPlaces`, `settleSpots`, `regrow`, clear map | mixed | port `settleSpots`/`regrow` logic; rewrite UI |
| Resize | old:2428-2511 | `SIZES`, `nearestCell`, `resizeWorld`, `syncSizeButtons`, `FRAME_MS` | mostly pure | port with cleanup |
| Messages, dialogs, keys | old:2513-2572 | `toast`, `warnStorage`, `warnFull`, `NO_ROOM`, `openSheet`, global keydown | UI | rewrite |
| File save / import | old:2573-2696 | `saveFile`, export handlers, `readJSONFile`, `fileKind`, `importAny`, drop handler, `mergeSets`, `importWorlds` | mixed | port with cleanup (fix 2 MB message) |
| Sprite editor | old:2697-2807 | `renderPix`, `renderPreview`, `loadSprite`, `spriteChanged`, `pixIndex`, `paintPix`, `setPick`, `transform`, dup/delete/rename handlers | UI + small logic | rewrite UI; port transforms and delete rules |
| Frames and cat poses | old:2808-2962 | `animOwner`, `framesOf`, `drawAnimPrev`, `catSprite`, `inCatPoses`, `POSE_LABEL`, `catPoseList`, `walkSteps`, `renderCatPoses`, `addWalkStep`, `delWalkStep`, `renderFrames`, add/delete frame | mixed | port logic with cleanup; rewrite UI |
| Palette | old:2963-3169 | `colorName`, `activeP`, `syncPalettes`, `usePalette`, `drawChip`, `buildPalChips`, `buildPalettes`, `buildSwatches`, `toHex6`, `spritesUsing`, `freeKey`, `addColor`, palette CRUD handlers | mixed | port model (`syncPalettes`, `freeKey`, add/remove slot rules); rewrite UI |
| Sets | old:3170-3401 | `SET_FMT`, `isSet`, `saveSets`, `catOnly`, `HASH_TAIL`, `nameTag`, `uniqueIn`, `setOwners`, `cleanSet`, `setFromGarden`, `makeSet`, `addSetToGarden`, `drawRows`, `setFileData`, `exportSet`, `slug`, `renderSets`, `openMake`, `importSetData` | mixed | port model with cleanup; rewrite UI (or drop feature, see 11) |
| Palette files | old:3402-3458 | `colorsOf`, save handlers, `goodColors`, `addPaletteFromFile`, `importPaletteData` | mostly pure | port with cleanup |
| Recipe UI | old:3459-3671 | `chipFor`, `roleRow`, `genSummary`, `countStepper`, `abundanceSlider`, `clusterSlider`, `roleKnobs`, `updateFitNote`, `renderRecipe`, `roleAdapter`, `creaturesChanged`, `openRolePick`, `updateRolePick`, `showRecipe` | UI + rules | rewrite UI; port `roleAdapter` toggle rules |
| Tags | old:3672-3728 | `allTags`, `refreshTagSuggest`, `renderTagBox`, `renderSpriteTags` | UI | rewrite |
| Cat spots | old:3729-3829 | `zoneById`, `zoneCells`, `uniqueZoneId`, `buildZones`, zone handlers, `setLayer` | mixed | port model; rewrite UI |
| Sim core and navigation | old:3830-3937 | `REDUCED`, `N4`, `inMap`, `solidAt`, `openAt`, `rand`, `chance`, `oneOf`, `moveOf`, `SCARY`, `reach`, `cellsFor`, `flow`, `pathTo`, `nearest`, `mover`, `stepTo`, `resetSim`, `syncSim`, `simTick` | pure-ish (calls UI `say`, `updateNeeds`) | port with cleanup: decouple from DOM; candidate for improvement |
| Creatures | old:3938-3981 | `tryMove`, `habitatFields`, `habitatOK`, `critterStep` | pure | port with cleanup |
| Scary creatures | old:3982-4054 | `scaredNow`, `creepTo`, `canCreep`, `scaryStep`, `scare` | pure (calls `say`) | port with cleanup |
| Cat life model | old:4055-4139 | `TRAITS`, `BOND`, `GIFT_KINDS`, `HANDS`, `normCats`, `normLife`, `life`, `saveLifeSoon`, `bondLevel`, `addBond`, `traitWords`, `likeSpot`, `favCells`, `setHand`, `showHandHint`, `setTreat`, `playing`, `n4open`, `cellName` | mixed | port model; rewrite hand UI |
| Wishes | old:4140-4185 | `WISH`, `wishTick`, `fulfillWish`, `wishProgress` | logic | port with cleanup |
| Gifts and care | old:4186-4226 | `maybeGift`, `collectGift`, `fillBowl` | logic | port with cleanup |
| Cat AI | old:4227-4594 | `catStep`, `featherLive`, `wantsToy`, `walkWords`, `go`, `thingBy`, `spotBy`, `besideName`, `decide`, `napNow`, `comeTo`, `startChase`, `watch`, `startGroom`, `loaf`, `zoomies`, `sitHere`, `arrive`, `activity`, `chaseStep`, `startStalk`, `stalkStep`, `startBall`, `ballStep`, `ballTick` | logic (text inline) | port with cleanup, then extend (section 5.14); separate text from logic |
| Player interactions | old:4595-4739 | `tileAt`, `near`, `pet`, `callCat`, `brushAt`, `gardenTap`, `gardenUp`, `featherAt`, `tossBall`, `dropTreat`, `gardenHover`, `setPaused` | mixed | port rules; rewrite input layer |
| Status, mood, needs view | old:4740-4795 | `say`, `moodOf`, `drawPortrait`, `updateNeeds` | mixed | port `moodOf`; rewrite rest |
| Cat choice | old:4796-4919 | `catRows`, `dressCat`, `setCat`, `catPortrait`, `drawCatPick`, `updateLifePanel`, `GIFT_IMGS` | mixed | port `setCat`/`dressCat` (preserve custom poses?); rewrite UI |
| Live renderer | old:4920-5048 | `drawTerrainTo`, `livePos`, `drawSprite`, `POSE_FALLBACK`, `poseId`, `catPose`, `bakeIcon`, icon constants, `drawLive`, `drawGarden`, `runLoop` | render | port with cleanup |
| Close-ups | old:5049-5081 | `clampTo`, `drawFocus`, `catSpot` | render | port as-is |
| Postcard | old:5082-5141 | `uiFont`, `rrect`, `fitFont`, `homeQrImage`, `postcardCanvas` | render | rewrite layout; keep content and the QR call; replace `linkPayload(...).b` with a direct closest-starter helper |
| Clip and GIF encoder | old:5142-5269 | `CLIP`, `clipCam`, `drawClipFrame`, `clipCanvas`, `stopClip`, `dropClip`, `recordClip`, `encodeGIF` | pure encoder + UI | port `encodeGIF` as-is; rewrite recording UI |
| Share view | old:5270-5315 | `syncShare`, `showShare`, handlers | UI | rewrite |
| World links | old:5316-5446 | `LINK_*`, `CELL0`, `SITE`, `spriteRows`, `spriteHead`, `catPoseRows`, `palCode`, `basePalette`, `linkPayload`, `linkWorld`, `b64url`, `squeeze`, `worldLink`, `readLink`, `linkCode`, `dropHash`, copy-link handler | logic | drop (keep `SITE` constant and a closest-starter helper) |
| Visitor mode | old:5447-5493 | `newcomer`, `visitFromHash`, `endVisit`, `leaveVisit` | UI | drop |
| QR encoder | old:5494-5596 | `QR_MAX`, `QR_BLOCKS`, `QR_ECC`, `QR_MASKS`, `QR_FINDER`, `qrRaw`, `gfMul`, `rsEcc`, `qrCodewords`, `qrPenalty`, `qrMatrix` | pure | port as-is (verified) |
| QR look | old:5597-5667 | `YD`, `RIPPLE`, `DROP`, `CHROMA`, `LIGHTEST`, `QR_LOOKS`, `qrScale`, `qrPixels` | pure | port as-is (verified) |
| QR tool view | old:5668-5701 | `qrLook`, `qrSync`, save handler | UI | rewrite |
| World details | old:5702-5734 | `refreshMeta`, name/note/catName handlers | UI | rewrite |
| Views and menus | old:5735-5805 | `NARROW`, `setView`, `closeMenu`, `openMenu`, `renderAll` | UI | rewrite |
| Pixel font | old:5806-5830 | `GLYPHS`, `drawPixelText`, `drawTitle` | render | port `drawPixelText` if the signature stays |
| Worlds | old:5831-6075 | `worldKey`, `newWorldId`, `worldEntry`, `tooMany`, `uniqueWorldName`, `saveIndex`, `readWorld`, `writeWorld`, `dropWorld`, `holdWorld`, `openWorld`, `switchWorld`, `addWorldFrom`, `newWorld`, `copyWorld`, `deleteWorld`, `renameWorld`, `thumbImage`, `liveThumb`, `storedThumb`, `ago`, `drawWorldList`, world menu | mixed | port the repository logic; rewrite UI |
| Loading and confirmations | old:6076-6146 | `start`, `confirmReplace`, `startFresh`, `addStarters`, forget, about | mixed | port `start` with cleanup; rewrite UI |
| Guide and hints | old:6147-6189 | `gSteps`, `showStep`, `openGuide`, `showTips` | UI | rewrite (new tutorial) |
| Start-up and migration | old:6190-6242 | index load, ≤ v1.2 draft migration, Mochi→Kedi rename, first-visit guide, `visitFromHash` | mixed | rewrite; drop link parts; decide on migrations |

---

## 10. Removed or to drop

Link sharing (being removed, by owner decision):
- World links `#w=<base64url(deflate-raw(JSON))>` (`old:5316-5446`): payload `{v: 1, b: starterIndex, n, c, k, w, h, m, a, t?, o?, pn?, p?, bg?, s?, q?, z?, zm?}` with map cells encoded as `CELL0 = 48` + sprite index; sprites matching a starter sent by index; caps `LINK_MAX = 64 KiB` code, `LINK_MAX_TEXT = 1 MiB` unpacked. Copy link used the Web Share API on touch devices or the clipboard.
- Visitor mode (`old:5447-5493`, plus `visiting` guards in `saveDraft`/`setView`, start-up `newcomer`, `hashchange` listener `old:6239-6240`): opened a linked world read-only (cat choice hidden, name read-only) with "keep a copy" / "back" (or "grow your own" for first-time visitors).
- Share-view text mentioning "Copy link".
- Dependency to replace: the postcard QR look is chosen via `linkPayload(worldObject()).b`. Replace with a small "closest starter by matching sprites" helper.
- Keep: `SITE` (homepage URL encoded on the postcard), unless the postcard QR is also reconsidered (section 11).

Dead or duplicated code:
- `CAT_NEEDS` constant is unused (`old:3844`).
- `prefs.intro` is only read (legacy); `prefs.kedi` exists only for the Mochi→Kedi migration.
- Legacy migration of the ≤ v1.2 single-garden storage (`draft`, `palettes`, `recipe` keys) and legacy `cat-garden` format v1/v2, `actor: "butterfly"`, actors stored in map cells, `meta.description`.
- `S = 4` only seeds `MP`.
- Several near-identical BFS/flood implementations: `distField`, `reach` and `walkFrom` inside `generate`, `flow`, the BFS in `settleSpots`, `floodGrid`, `parts` in `tidyShape`.
- Two "corner of the world" renderers (`drawChip`, `thumbImage`) and two hex→rgb helpers.
- `WISH_IMGS.heart` duplicates `HEART_IMG`; `WISH_IMGS.feather` reuses the gift icon.
- Custom JSON pretty-printers (`layoutWorld`, `setFileData`, palette writers) duplicate structure knowledge.
- `saveRecipe` is an alias of `saveDraft`.
- `readJSONFile` says "over 2 MB" while the cap is 8 MiB.
- The embedded guide screenshots (six WebP images, ~280 KB of base64) show the old interface.
- `window.claude` downloads path: only relevant when hosted inside Claude.
- `catStep` shadows the tile-size constant `T` with the traits object (readability hazard).

---

## 11. Open questions

1. Palette licences: the file credits Lospec palettes (Lost Century, EPHEMERA, Japanese Woodblock) but states no licence. Confirm terms before shipping them as defaults.
2. Postcard QR: with link sharing removed, should the postcard still carry a QR to the homepage `SITE` (`https://dontseyit.github.io/cat-in-a-garden/`)? Is that URL final?
3. Git history mentions "Postcard v2: a front and a back, the back opening the world" (commit f23b62c), but the frozen file renders a single 1080 × 1350 face. Which version is the reference?
4. Is the 4-second GIF clip in scope? The owner's journey mentions postcards and QR codes but not clips.
5. Are sets, palette files and per-world palette management in scope, or are they "builder" depth to keep behind progressive disclosure?
6. Which legacy formats and migrations must still be read (`cat-garden`, ≤ v1.2 storage, Mochi)? Can old exports be declared unsupported?
7. Imports accept maps from 4×4 to 64×64 and non-square sizes, but the editor offers only 20×20 and 40×40. Which sizes does the new product support?
8. Should needs persist and should time pass while away (offline progression, day/night)? The old engine does neither.
9. Is Tama's differently drawn `sit`/`walk` art intentional?
10. Should switching cats preserve custom-drawn cat poses per cat, instead of overwriting them?
11. Should undo exclude the cat's life (bond, gifts, favourite spots)? Today it rolls them back.
12. Are the three QR looks fixed to the starter worlds, or should a look be derivable from any world (its own water and meadow sprites)?
13. "Shortcuts (like recipes)" in the owner's journey: the old app's shortcuts are starter worlds, cat presets, palettes, recipes and sets. Which of these become first-class presets?
14. Is the Claude-hosted downloads path (`window.claude.use("downloads")`) still a deployment target?
15. Is the 720 px minimum width for editing a product rule to keep, or an artefact of the old layout?
