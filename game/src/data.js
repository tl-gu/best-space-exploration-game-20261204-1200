// STARFALL FRONTIER — every named thing in the game lives here: 12 worlds, 40 relics,
// 18 anomalies, 8 ship upgrades, 24 achievements and 8 hazards. All names are original
// to this game; nothing is borrowed from another game, book or film.

// ---- The 12 worlds of the Helion system, in orbit order from the star. ----
// orbitR: distance from Helion. radius: world units. relicCount: relics hidden on it.
// yields: what a harvest pulls up (fuel / oxygen / salvage credits per haul).
export const WORLDS = [
  { name: 'Kevala Prime', color: 0x4fc3a1, css: '#4fc3a1', radius: 9, orbitR: 62, ring: false, relicCount: 2, yields: { fuel: 26, oxygen: 30, salvage: 45 }, flavor: 'Home beacon world. Green shallows, old landing fields, the last warm light.' },
  { name: 'Aurel', color: 0xd9a441, css: '#d9a441', radius: 7, orbitR: 96, ring: false, relicCount: 4, yields: { fuel: 34, oxygen: 12, salvage: 60 }, flavor: 'A desert of gold dust. The dunes sing when the wind turns.' },
  { name: 'Bexar', color: 0xc65a3c, css: '#c65a3c', radius: 8, orbitR: 132, ring: false, relicCount: 4, yields: { fuel: 30, oxygen: 10, salvage: 55 }, flavor: 'Rust-red canyons cut by rivers that dried a million years ago.' },
  { name: 'Calyndra', color: 0x2fa8b8, css: '#2fa8b8', radius: 8.5, orbitR: 168, ring: false, relicCount: 3, yields: { fuel: 14, oxygen: 38, salvage: 50 }, flavor: 'One endless teal ocean under a thin white sky.' },
  { name: 'Duskmoor', color: 0x8a6fd6, css: '#8a6fd6', radius: 7, orbitR: 204, ring: false, relicCount: 3, yields: { fuel: 22, oxygen: 22, salvage: 70 }, flavor: 'Purple moors in permanent dusk. Something glows under the peat.' },
  { name: 'Emberline', color: 0xe86a2a, css: '#e86a2a', radius: 6.5, orbitR: 238, ring: false, relicCount: 4, yields: { fuel: 44, oxygen: 8, salvage: 48 }, flavor: 'Lava rivers under a black crust. Land only where the ground is cold.' },
  { name: 'Falcor', color: 0xa8d4e8, css: '#a8d4e8', radius: 9, orbitR: 272, ring: true, relicCount: 3, yields: { fuel: 18, oxygen: 34, salvage: 58 }, flavor: 'A ringed ice giant\'s frozen moon. The rings cast long blue shadows.' },
  { name: "Galen's Rest", color: 0x6fbf5a, css: '#6fbf5a', radius: 8, orbitR: 306, ring: false, relicCount: 3, yields: { fuel: 20, oxygen: 36, salvage: 52 }, flavor: 'Meadows that never saw a winter. Old fences, no farmers.' },
  { name: 'Halcyon Deep', color: 0x2a5fd0, css: '#2a5fd0', radius: 10, orbitR: 342, ring: true, relicCount: 4, yields: { fuel: 24, oxygen: 28, salvage: 66 }, flavor: 'A deep-blue giant with a ring of bright ice. Its moons are hollow.' },
  { name: 'Iskar', color: 0xd8b25a, css: '#d8b25a', radius: 7, orbitR: 378, ring: false, relicCount: 3, yields: { fuel: 32, oxygen: 14, salvage: 62 }, flavor: 'Amber steppes and standing stones that point at nothing in the sky.' },
  { name: 'Jovann', color: 0x7a7fd0, css: '#7a7fd0', radius: 11, orbitR: 414, ring: true, relicCount: 4, yields: { fuel: 26, oxygen: 20, salvage: 74 }, flavor: 'A violet storm giant. Its lightning never stops, and neither do its winds.' },
  { name: 'Lumen Reach', color: 0xf2e6b8, css: '#f2e6b8', radius: 6, orbitR: 452, ring: false, relicCount: 3, yields: { fuel: 28, oxygen: 26, salvage: 80 }, flavor: 'The far edge. Pale light, thin air, and the oldest things in the system.' },
];

// ---- The 40 relics: [worldIndex, relic name, one-line flavour]. ----
// Charting a relic means landing on its world and pressing F at the site.
export const RELICS = [
  [0, 'Beacon Keeper\'s Log', 'The first landing party\'s diary, still warm in its case.'],
  [0, 'Kevala Tide Bell', 'Rings once a tide, even with no sea left to answer.'],
  [1, 'Dune Singer\'s Flute', 'Carved from a single gold crystal; it hums in wind.'],
  [1, 'Aurel Sun Dial', 'Its shadow falls on a different hour than the sun says.'],
  [1, 'Merchant\'s Brass Scale', 'Weighs nothing you put on it, and everything you meant.'],
  [1, 'Sandglass of Nine Winds', 'The sand inside climbs upward when nobody watches.'],
  [2, 'Canyon Echo Horn', 'Blow it and the canyon answers in your own voice.'],
  [2, 'Red River Compass', 'Points upriver, to a river that no longer flows.'],
  [2, 'Bexar Iron Rose', 'A flower that rusted into bloom and never wilted.'],
  [2, 'Cartographer\'s Last Map', 'A map of Bexar drawn before the rivers dried.'],
  [3, 'Calyndra Pearl Choir', 'Forty pearls that sing together when the tide turns.'],
  [3, 'The Drowned Sextant', 'Still reads true, three fathoms under.'],
  [3, 'Tidecaller\'s Net', 'Catches fish that have not been born yet.'],
  [4, 'Duskmoor Lantern', 'Burns with a cold violet flame that never gutters.'],
  [4, 'Peat Bog Crown', 'A king\'s crown, sunk in the bog to keep it safe.'],
  [4, 'The Violet Key', 'Opens a door nobody has found. It is warm to the touch.'],
  [5, 'Emberline Heartstone', 'A coal that has burned for nine hundred years.'],
  [5, 'Lava Glass Mirror', 'Shows you the face you will have tomorrow.'],
  [5, 'The Black Anvil', 'A smith\'s anvil, still hot, with no smith in sight.'],
  [5, 'Firekeeper\'s Glove', 'Woven from cooled lava thread; it never burns.'],
  [6, 'Falcor Ice Lute', 'Strings of frozen light; it plays itself at dusk.'],
  [6, 'Ring Shepherd\'s Crook', 'Used to herd ring ice into safe lanes.'],
  [6, 'The Frozen Orrery', 'A model of the system, every world in place, all ice.'],
  [7, 'Galen\'s Ploughshare', 'Turns soil that was never ploughed, into furrows.'],
  [7, 'The Unfarmed Seed', 'A seed that refuses every soil but this one.'],
  [7, 'Meadow Bell Tower', 'A tower with no church, ringing for no congregation.'],
  [8, 'Halcyon Deep Bell', 'A bell the size of a house, under a kilometre of ice.'],
  [8, 'The Hollow Moon Key', 'Unlocks the hollow moon\'s airlock. The moon is listening.'],
  [8, 'Ice Ring Harp', 'Strung with ring ice; each string is a different winter.'],
  [8, 'Deep Current Chart', 'A chart of currents in an ocean with no shore.'],
  [9, 'Iskar Standing Stone', 'One stone of a circle; the rest are in the sky.'],
  [9, 'The Amber Spyglass', 'Shows the steppes as they were ten thousand years ago.'],
  [9, 'Steppe Drummer\'s Skin', 'A drum that beats when the wind crosses the stones.'],
  [10, 'Jovann Storm Jar', 'A jar of captured lightning, still crackling.'],
  [10, 'The Violet Barometer', 'Predicts storms a week out, and has never been wrong.'],
  [10, 'Windrider\'s Sail', 'A sail that catches wind in the vacuum between worlds.'],
  [10, 'Stormcaller\'s Staff', 'Humms louder the closer the storm comes.'],
  [11, 'Lumen Reach Astrolabe', 'The oldest instrument in the system. It still works.'],
  [11, 'The Pale Atlas', 'An atlas of worlds that do not exist yet.'],
  [11, 'Far Edge Lantern', 'Lit once, long ago, and never gone out since.'],
];

// ---- The 18 anomalies: strange points in space worth flying through. ----
export const ANOMALIES = [
  { name: 'Whispering Nebula', kind: 'boon', effect: '+20 oxygen, the mist breathes for you', flavor: 'A cloud that whispers your name in a language you almost know.' },
  { name: 'Gold Vein Drift', kind: 'boon', effect: '+80 credits of raw salvage', flavor: 'A slow river of gold-flecked rock, drifting sunward.' },
  { name: 'Quiet Beacon', kind: 'boon', effect: '+25 fuel, a dead station still refuels the polite', flavor: 'A beacon with no owner, blinking a welcome in old code.' },
  { name: 'Mirror Field', kind: 'hazard', effect: '-10 hull, the reflections bite', flavor: 'Shards of mirror-glass that show you flying somewhere else.' },
  { name: 'Sleeping Minefield', kind: 'hazard', effect: '-15 hull, old mines wake hungry', flavor: 'Mines from a war nobody remembers, still on duty.' },
  { name: 'Ion Bloom', kind: 'boon', effect: 'Scanner recharged: +2 survey probes', flavor: 'A flower of ionised gas, opening once a century.' },
  { name: 'Gravity Well', kind: 'hazard', effect: 'Flung off course: velocity scrambled', flavor: 'A point of mass with no body, tugging at everything.' },
  { name: 'Relic Echo', kind: 'boon', effect: 'Reveals one uncharted relic on the nearest world', flavor: 'A ghost signal repeating a relic\'s signature.' },
  { name: 'Comet Tail', kind: 'boon', effect: '+30 fuel, scooped ice and volatiles', flavor: 'A comet\'s bright tail, thick with harvestable ice.' },
  { name: 'Static Choir', kind: 'hazard', effect: '-12 oxygen, the choir sings your air away', flavor: 'Radio static that harmonises, then steals your breath.' },
  { name: 'Lost Cargo Pod', kind: 'boon', effect: '+60 credits of sealed cargo', flavor: 'A pod with no manifest and no owner, drifting patiently.' },
  { name: 'Dark Patch', kind: 'hazard', effect: 'Sensors blind for 10 s, fly by feel', flavor: 'A patch of sky where the stars simply are not.' },
  { name: 'Solar Sail Wreck', kind: 'boon', effect: '+1 repair kit, salvaged from the wreck', flavor: 'A sail-ship torn open, its stores still sealed.' },
  { name: 'Time Ripple', kind: 'hazard', effect: 'Storm timer jumps 30 s closer', flavor: 'A ripple where time runs a little faster than it should.' },
  { name: 'Crystal Bloom', kind: 'boon', effect: '+40 credits of cut crystal', flavor: 'Crystals growing in the void, drinking starlight.' },
  { name: 'Pirate Cache', kind: 'boon', effect: '+100 credits, the pirates hid it well', flavor: 'A cache under a false rock, marked with a skull and a wink.' },
  { name: 'Void Maw', kind: 'hazard', effect: '-18 hull, something in the dark takes a bite', flavor: 'A mouth-shaped absence. Do not fly into the mouth.' },
  { name: 'First Light Shard', kind: 'boon', effect: '+1 of every hotbar item', flavor: 'A shard of the system\'s first sunrise, still warm.' },
];

// ---- The 8 ship upgrades, bought at the Home Beacon with credits. ----
// apply() names the stat it changes; scan.js applies it to the live ship.
export const UPGRADES = [
  { id: 'tank', name: 'Fuel Tank Mk II', cost: 150, desc: '+40 max fuel. More room to burn on corrections.' },
  { id: 'scanner', name: 'Ion Scanner', cost: 140, desc: 'Scan twice as fast, and from 40% further away.' },
  { id: 'plating', name: 'Ablative Plating', cost: 160, desc: '+30 max hull. Crashes and storms hurt less.' },
  { id: 'recycler', name: 'O2 Recycler', cost: 120, desc: 'Oxygen drains half as fast. Breathe easy.' },
  { id: 'fins', name: 'Gravitic Fins', cost: 130, desc: '+25% thrust and tighter turns. Slingshots feel effortless.' },
  { id: 'probes', name: 'Survey Probe Bay', cost: 110, desc: '+3 survey probes now, and probes reveal two relics.' },
  { id: 'nanites', name: 'Repair Nanites', cost: 170, desc: 'Hull slowly repairs itself, 0.5 per second.' },
  { id: 'shield', name: 'Storm Shield', cost: 200, desc: 'The solar storm drains hull half as fast.' },
];

// ---- The 24 achievements: milestones the log celebrates when they unlock. ----
export const ACHIEVEMENTS = [
  { id: 'first-scan', name: 'First Light', desc: 'Scan your first world.' },
  { id: 'first-relic', name: 'Relic Hunter', desc: 'Chart your first relic.' },
  { id: 'first-sling', name: 'Free Ride', desc: 'Ride your first gravity slingshot.' },
  { id: 'first-land', name: 'Touchdown', desc: 'Land on a world.' },
  { id: 'first-dock', name: 'Home Again', desc: 'Dock at the Home Beacon.' },
  { id: 'first-anomaly', name: 'What Was That?', desc: 'Fly through your first anomaly.' },
  { id: 'first-buy', name: 'Outfitted', desc: 'Buy your first upgrade.' },
  { id: 'relics-5', name: 'Five Finds', desc: 'Chart 5 relics.' },
  { id: 'relics-10', name: 'Dozen Bound', desc: 'Chart 10 relics.' },
  { id: 'relics-20', name: 'Half the Chart', desc: 'Chart 20 relics.' },
  { id: 'relics-30', name: 'Almost There', desc: 'Chart 30 relics.' },
  { id: 'relics-40', name: 'Full Chart', desc: 'Chart all 40 relics.' },
  { id: 'scan-6', name: 'Half the Sky', desc: 'Scan 6 worlds.' },
  { id: 'scan-12', name: 'Whole System', desc: 'Scan all 12 worlds.' },
  { id: 'visit-6', name: 'Well Travelled', desc: 'Land on 6 different worlds.' },
  { id: 'sling-3', name: 'Slingshot Ace', desc: 'Ride 3 gravity slingshots.' },
  { id: 'sling-8', name: 'Gravity Dancer', desc: 'Ride 8 gravity slingshots.' },
  { id: 'credits-500', name: 'Salvage Baron', desc: 'Hold 500 credits at once.' },
  { id: 'harvest-100', name: 'Fuel Farmer', desc: 'Harvest 100 fuel in one flight.' },
  { id: 'storm-survive', name: 'Storm Rider', desc: 'Survive 60 seconds inside the solar storm.' },
  { id: 'no-crash', name: 'Soft Hands', desc: 'Chart 10 relics without ever crashing.' },
  { id: 'fast-10', name: 'Quick Study', desc: 'Chart 10 relics in under 5 minutes.' },
  { id: 'anomaly-9', name: 'Anomaly Chaser', desc: 'Trigger 9 anomalies.' },
  { id: 'win', name: 'Starfall Legend', desc: 'Complete the chart and bring it home.' },
];

// ---- The 8 hazards: each has a name, a rule and a counter, shown in the codex. ----
// effect() is applied by world.js when the ship is inside the hazard's radius.
export const HAZARDS = [
  { id: 'flare', name: 'Solar Flare', rule: 'Erupts from Helion without warning; burns hull fast.', counter: 'Keep a world between you and the star, or ride it out landed.', color: '#ff9a3c', radius: 26 },
  { id: 'pirates', name: 'Dust Pirates', rule: 'Raid parties that strip credits and fuel from slow ships.', counter: 'Stay fast (over 40 u/s) or stay near the beacon.', color: '#ff5d5d', radius: 30 },
  { id: 'mites', name: 'Void Mites', rule: 'Swarm the hull and chew it, 1 per second while attached.', counter: 'Thrust hard to shake them off, or land to scrape them.', color: '#c9ff5d', radius: 22 },
  { id: 'shear', name: 'Gravity Shear', rule: 'A tearing current between two worlds; scrambles your heading.', counter: 'Cut thrust and drift straight through, nose first.', color: '#b48cff', radius: 28 },
  { id: 'ion', name: 'Ion Storm', rule: 'A crackling cloud that blinds the scanner and drains oxygen.', counter: 'Fly around it, or punch through fast with full tanks.', color: '#5eeaff', radius: 30 },
  { id: 'debris', name: 'Debris Field', rule: 'Shattered hulls drifting; every hit costs 6 hull.', counter: 'Slow down below 20 u/s and pick a lane through.', color: '#9aa5b5', radius: 34 },
  { id: 'radiation', name: 'Radiation Belt', rule: 'A glowing belt that eats oxygen while you are inside.', counter: 'Cross it at full thrust; never linger to scan inside.', color: '#7dff9e', radius: 26 },
  { id: 'comets', name: 'Comet Swarm', rule: 'A pack of comets on crossing orbits; impacts cost 10 hull.', counter: 'Match their drift and slip between them, or wait them out.', color: '#a8d4e8', radius: 32 },
];

/** The opening quest list, shown in the HUD until each one is done. */
export function initialQuests() {
  return [
    { id: 'chart', text: 'Chart the frontier relics', count: 0, target: 40, done: false },
    { id: 'scan', text: 'Scan worlds', count: 0, target: 12, done: false },
    { id: 'sling', text: 'Ride gravity slingshots', count: 0, target: 3, done: false },
    { id: 'beacon', text: 'Bring the full chart home to the beacon', count: 0, target: 1, done: false },
    { id: 'storm', text: 'Survive the solar storm', count: 0, target: 1, done: false },
  ];
}
