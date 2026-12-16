// The hand-written line bank: every sentence the old cat and status code showed, copied verbatim, keyed by
// situation. Nothing here is generated; line() only picks a variant and fills its slots.
//
// Slots: {name} the cat's name · {creature} a creature's name, lower case · {thing} a tile's name, lower case ·
// {spot} a cat spot's name · {home} the home tile's name, lower case · {gift} a gift phrase ("a leaf", see GIFT_NAMES) ·
// {total} a number · {level} a bond level name · {perk} the matching bond.perk.N line.
//
// Keys (one line or several variants each):
//   look, noCat, rename
//   go.wander go.nap go.drink go.eat {thing="food"} go.treat go.play go.sit {thing="shade"} go.fav go.favBy {thing}
//     go.fish go.sniff go.rub {thing="tree"} go.come go.visit go.askfood
//   calm, sit, sit.by {thing}, sit.garden, sit.arrive {thing}, loaf, groom, zoomies, zoomies.end, sniff, watch {creature}
//   knead, nap.start, nap.startIn {spot}, nap.startBy {thing}, wake
//   drink, eat, eat.from {thing}, bowl.wait, askfood.arrive, bowl.clean, bowl.none, bowl.full, bowl.filled
//   treat.eat, treat.plenty, treat.unreachable, treat.solid, treat.wake
//   play {thing="grass"}, fish, fish.miss, sniff.new {thing="thing"}, rub {thing="tree"}, fav.arrive, fav.arriveBy {thing}
//   come.arrive, visit.arrive
//   chase.start {creature}, pounce {creature}, chase.bored {creature}, chase.unreachable {creature}
//   feather.wake, feather.spot, feather.pounce, feather.enough, feather.bored
//   ball.chase, ball.bat, ball.over, ball.unreachable, ball.toss, ball.solid
//   pet, pet.calm, pet.grumpy, pet.shy, pet.enough, pet.asleep, pet.roll
//   call.again, call.asleep, call.busy, call.ignore, call.blocked
//   brush, brush.shy, brush.enough, brush.shine
//   shoo.scary {creature}, shoo.stare {creature}, shoo.fly / shoo.hop / shoo.walk {creature}
//   scary.spots {creature}, scary.gotAway {creature}, scary.freeze {creature}, scary.runHome {creature, home},
//     scary.runHide {creature}, scary.runAway {creature}, flee.hide, flee.hideIn {spot}, flee.hideBy {thing}
//   wish.food / wish.play / wish.pets (short labels), wish.start.*, wish.done.*, wish.expire.*
//   gift.found {gift}, gift.leave {gift}, gift.drop.you {gift}, gift.drop.home {gift, home}, gift.kept {gift, total}, gift.keptFirst {gift}
//   bond.up {level, perk}, bond.perk.1, bond.perk.2, bond.perk.3
//   cat.moveIn {name, world, was}, cat.back {name, world, was}

/** Gift kind → the phrase the lines use. */
export const GIFT_NAMES = { leaf: 'a leaf', feather: 'a feather', flower: 'a flower', pebble: 'a shiny pebble', stick: 'a little stick', shell: 'a snail shell' };

/** @type {Record<string, string[]>} */
export const LINES = {
  look: ['{name} is looking around.'],
  noCat: ['This garden has no cat yet. Place one in Build.'],
  rename: ['{name} likes the new name.'],

  'go.wander': ['{name} is exploring.', "{name} wanders off to see what's around.", '{name} goes for a stroll.', '{name} trots off, tail up.'],
  'go.nap': ['{name} is sleepy and looks for a nap spot.'],
  'go.drink': ['{name} is thirsty and heads for the water.'],
  'go.eat': ['{name} is hungry and heads for the {thing}.'],
  'go.treat': ['{name} spotted the treat!'],
  'go.play': ['{name} spotted something to play with.'],
  'go.sit': ['{name} wanders over to the {thing}.'],
  'go.fav': ['{name} heads to a favorite spot.'],
  'go.favBy': ['{name} heads to a favorite spot by the {thing}.'],
  'go.fish': ["{name} creeps up to the water's edge."],
  'go.sniff': ['{name} noticed something new and goes to sniff it.'],
  'go.rub': ['{name} goes to rub its cheek on the {thing}.'],
  'go.come': ['{name} trots over to you.'],
  'go.visit': ["{name} comes to see what you're doing."],
  'go.askfood': ["{name} heads to the bowl, but it's empty."],

  calm: ['{name} calms down.'],
  sit: ['{name} sits and watches the garden.', '{name} sits and listens.', '{name} blinks slowly.', '{name} gazes at nothing in particular.'],
  'sit.by': ['{name} sits by the {thing} and watches the garden.'],
  'sit.garden': ['{name} sits and watches the garden.'],
  'sit.arrive': ['{name} settles down by the {thing}.'],
  loaf: ['{name} tucks its paws in and loafs.', '{name} settles into a cozy loaf.', '{name} sits like a little bread loaf.'],
  groom: ['{name} is washing a paw.', '{name} grooms its fur.', '{name} licks its chest, very thorough.'],
  zoomies: ['{name} has the zoomies!', '{name} suddenly races across the garden!'],
  'zoomies.end': ['{name} skids to a stop and pretends nothing happened.'],
  sniff: ['{name} sniffs around.', '{name} investigates a smell.', '{name} pokes its nose into the grass.'],
  watch: ['{name} watches the {creature}, tail twitching.', '{name} chatters at the {creature}.'],

  knead: ['{name} kneads the ground, purring.'],
  'nap.start': ['{name} curls up for a nap.'],
  'nap.startIn': ['{name} curls up for a nap in {spot}.'],
  'nap.startBy': ['{name} curls up for a nap by the {thing}.'],
  wake: ['{name} wakes up and stretches.'],

  drink: ['{name} is drinking.'],
  eat: ['{name} is eating.'],
  'eat.from': ['{name} is eating from the {thing}.'],
  'bowl.wait': ['{name} meows at the empty bowl.', '{name} paws at the empty bowl.', '{name} looks at you, then at the bowl.'],
  'askfood.arrive': ['{name} sits by the empty bowl and meows.'],
  'bowl.clean': ['{name} licks the bowl clean.'],
  'bowl.none': ['This world has no food bowl. Add one in Build, or give {name} treats.'],
  'bowl.full': ['The bowl is already full.'],
  'bowl.filled': ['You fill the bowl. {name} watches with interest.'],

  'treat.eat': ['{name} found the treat. Yum.'],
  'treat.plenty': ["{name} eats the treat, but it's had plenty of treats for now."],
  'treat.unreachable': ["{name} can't reach the treat, so it's gone."],
  'treat.solid': ["{name} can't get there. Drop the treat on open ground."],
  'treat.wake': ['{name} smells the treat and wakes up.'],

  play: ['{name} is batting at the {thing}.'],
  fish: ['{name} paws at the ripples in the water.'],
  'fish.miss': ['{name} misses the ripple and shakes a wet paw.', '{name} gives up on the water for now.'],
  'sniff.new': ['{name} sniffs the new {thing} curiously.'],
  rub: ['{name} rubs its cheek on the {thing}, marking it as its own.'],
  'fav.arrive': ['{name} settles into its favorite spot.'],
  'fav.arriveBy': ['{name} settles into its favorite spot by the {thing}.'],
  'come.arrive': ['{name} comes over and sits by you.'],
  'visit.arrive': ['{name} sits next to you and purrs.', '{name} winds around your hand.'],

  'chase.start': ['{name} is stalking the {creature}.'],
  pounce: ['{name} pounces at the {creature}. It gets away.', '{name} leaps at the {creature} and misses.', '{name} almost catches the {creature}.'],
  'chase.bored': ['{name} loses interest in the {creature}.'],
  'chase.unreachable': ['The {creature} is out of reach.'],

  'feather.wake': ['{name} wakes up to the feather!'],
  'feather.spot': ['{name} spots the feather and crouches.', "{name}'s eyes go wide. The feather!"],
  'feather.pounce': ['{name} pounces on the feather!', '{name} swats the feather.', '{name} leaps and almost catches it!', '{name} pounces, then pretends it meant to miss.'],
  'feather.enough': ['{name} has had enough play for now.'],
  'feather.bored': ['{name} loses interest in the feather.'],

  'ball.chase': ['{name} chases after the ball.'],
  'ball.bat': ['{name} bats the ball!', '{name} swats the ball and it rolls away.', '{name} sends the ball spinning.'],
  'ball.over': ['{name} sits on the ball. Game over.'],
  'ball.unreachable': ['The ball is out of reach.'],
  'ball.toss': ['You toss the ball. {name} perks up.'],
  'ball.solid': ['Toss the ball onto open ground.'],

  pet: ['{name} purrs.', '{name} leans into your hand and purrs.', '{name} headbutts your hand.', "{name} blinks slowly at you. That's a cat kiss."],
  'pet.calm': ['{name} stops trembling and purrs.'],
  'pet.grumpy': ['{name} flattens its ears. Not now.'],
  'pet.shy': ['{name} sniffs your hand, then steps back. Still a little shy.'],
  'pet.enough': ['{name} has had enough petting and walks off, tail swishing.'],
  'pet.asleep': ['{name} opens one eye and purrs.'],
  'pet.roll': ['{name} rolls over for a belly rub.'],

  'call.again': ['{name} heard you the first time.'],
  'call.asleep': ["{name}'s ear twitches, but it keeps sleeping."],
  'call.busy': ['{name} glances at you but is busy.'],
  'call.ignore': ['{name} looks at you and stays put.', '{name} pretends not to hear you.'],
  'call.blocked': ["{name} can't get there."],

  brush: ['{name} purrs while you brush.', '{name} arches into the brush.', "{name}'s fur is getting glossy."],
  'brush.shy': ["{name} isn't sure about the brush yet."],
  'brush.enough': ['{name} has had enough brushing and shakes out its fur.'],
  'brush.shine': ["{name}'s coat shines. It looks very pleased."],

  'shoo.scary': ['You shoo the {creature}. It slinks back to its spot.'],
  'shoo.stare': ['The {creature} stares back at you.'],
  'shoo.fly': ['The {creature} flutters away.'],
  'shoo.hop': ['The {creature} hops away.'],
  'shoo.walk': ['The {creature} scurries away.'],

  'scary.spots': ['The {creature} spots {name} and creeps closer.'],
  'scary.gotAway': ['{name} got away. The {creature} goes back to its spot.'],
  'scary.freeze': ['The {creature} gives {name} a fright! {name} freezes.'],
  'scary.runHome': ['The {creature} gives {name} a fright! {name} runs home to the {home}.'],
  'scary.runHide': ['The {creature} gives {name} a fright! {name} runs off to hide.'],
  'scary.runAway': ['The {creature} gives {name} a fright! {name} runs away.'],
  'flee.hide': ['{name} hides, ears flat.'],
  'flee.hideIn': ['{name} hides in {spot}, ears flat.'],
  'flee.hideBy': ['{name} hides by the {thing}, ears flat.'],

  'wish.food': ['{name} wants food'],
  'wish.play': ['{name} wants to play'],
  'wish.pets': ['{name} wants some love'],
  'wish.start.food': ['{name} meows at you. The food bowl is empty.'],
  'wish.start.play': ['{name} looks at you and flicks its tail. Play?'],
  'wish.start.pets': ['{name} meows softly and looks at you.'],
  'wish.done.food': ['{name} purrs. Thank you for the food!'],
  'wish.done.play': ['{name} is so happy you played together.'],
  'wish.done.pets': ['{name} melts into a puddle of purrs.'],
  'wish.expire.food': ['{name} gives up on the bowl for now.'],
  'wish.expire.play': ['{name} gives up waiting and plays alone.'],
  'wish.expire.pets': ['{name} sighs and curls up alone.'],

  'gift.found': ['{name} found {gift} and trots off with it.'],
  'gift.leave': ['{name} leaves {gift} here for you.'],
  'gift.drop.you': ['{name} drops {gift} right by you. A gift for you! Tap it to keep it.'],
  'gift.drop.home': ['{name} drops {gift} by the {home}. A gift for you! Tap it to keep it.'],
  'gift.kept': ["You keep {gift} from {name}. That's {total} gifts so far."],
  'gift.keptFirst': ["You keep {gift} from {name}. That's 1 gift so far."],

  'bond.up': ['{name} trusts you more: {level}! {perk}'],
  'bond.perk.1': ['{name} comes when you call and enjoys being petted.'],
  'bond.perk.2': ['{name} may follow you around, roll over for belly rubs and bring you gifts.'],
  'bond.perk.3': ['{name} greets you, brings more gifts and naps near you.'],

  'cat.moveIn': ['{name} moves into {world}. {was} keeps its bond here for when you switch back.'],
  'cat.back': ['{name} is back in {world}. {was} keeps its bond here too.'],
};

/* the words the old code used when a slot had nothing to say */
const DEFAULTS = { 'go.eat': { thing: 'food' }, 'go.sit': { thing: 'shade' }, 'go.rub': { thing: 'tree' }, play: { thing: 'grass' }, 'sniff.new': { thing: 'thing' }, rub: { thing: 'tree' } };

/**
 * One line for a situation, with its slots filled. Unknown keys give ''. Empty slots take the key's default
 * (see DEFAULTS above), else ''.
 * @param {string} key e.g. 'go.wander'
 * @param {Record<string, string|number>} [vars] e.g. {name: 'Kedi', creature: 'butterfly'}
 * @param {() => number} [rnd=Math.random] picks among variants
 * @returns {string}
 */
export function line(key, vars = {}, rnd = Math.random) {
  const list = LINES[key];
  if (!list) return '';
  const text = list[Math.floor(rnd() * list.length) % list.length];
  const fill = (k) => (vars[k] != null && vars[k] !== '' ? vars[k] : DEFAULTS[key]?.[k] ?? '');
  return text.replace(/\{(\w+)\}/g, (_, k) => String(fill(k)));
}
