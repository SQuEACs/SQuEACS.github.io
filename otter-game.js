/* ============================================================
   OTTER EVOLUTION  ·  SQuEACs Lab
   Play one season as an otter, then watch natural selection,
   inheritance, mutation, and drift reshape the population over
   generations. Habitat optima below are illustrative, not data.
   ============================================================ */
(function () {
  const $ = id => document.getElementById(id);
  // Safari on iPhone/iPad caps total canvas memory; shrinking old canvases to 0x0 releases it right away
  const freeCanvases = el => { if (el) el.querySelectorAll("canvas").forEach(c => { c.width = 0; c.height = 0; }); };
  const canvas = $("og-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Constants and helpers ---------- */
  const VIEW_H = 360, GROUND = 262, SEABED = 338, WORLD_W = 2600, SEASON = 75, POP = 12, QUEST = 8;
  let GENS = 8;   // the classroom edition's Short game option plays 4
  const CL = !!window.OG_CLASSROOM;   // classroom edition: set by otter-classroom.html
  const SAVE_KEY = CL ? "squeacs-otter-evo-classroom" : "squeacs-otter-evo";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const degOf = v => Math.round(65 + v * 0.35);          // canal trait 0-100 -> 65°-100°
  const valOfDeg = d => (d - 65) / 0.35;

  const TRAITS = [
    { k: "size",    name: "Body size",     color: "#ff5fa2" },
    { k: "fur",     name: "Fur thickness", color: "#a47bff" },
    { k: "ext",     name: "Ears and tail", color: "#2ed3c6" },
    { k: "cochlea", name: "Cochlea shape", color: "#ffb347" },
    { k: "canal",   name: "Canal angle",   color: "#7fd1ff" },
    { k: "brain",   name: "Brain size",    color: "#f4f2fa" },
  ];

  /* ---------- Habitats (optima are illustrative) ---------- */
  const HAB = {
    snow:   { name: "Snowy North",      blurb: "Bitter winters. Fish wait under the ice.", land: true,  sky: ["#2a2a55", "#6f6aa8", "#d9d4f2"], ground: "#eef0fb", ground2: "#c8cbe6",
              opt: { size: 82, fur: 90, ext: 18, cochlea: 45, canal: valOfDeg(86), brain: 50 }, facts: ["bergmann", "allen"], hazard: "eagle" },
    desert: { name: "Desert River",     blurb: "Scorching sun and scarce food along a thin river.", land: true, sky: ["#ff8a5c", "#ff5fa2", "#6b3f8f"], ground: "#d9a15b", ground2: "#b97f3f",
              opt: { size: 30, fur: 14, ext: 86, cochlea: 35, canal: valOfDeg(86), brain: 35 }, facts: ["allen", "tissue"], hazard: "eagle" },
    fast:   { name: "Fast Mountain River", blurb: "Roaring rapids and tumbling logs.", water: { flow: 110, murk: 0, top: "rgba(120,220,235,0.88)", deep: "rgba(20,70,95,0.97)" }, sky: ["#2b4f7a", "#3f7fa8", "#9be3f0"],
              opt: { size: 55, fur: 50, ext: 50, cochlea: 75, canal: valOfDeg(93), brain: 66 }, facts: ["agility", "buffer"], hazard: "logs" },
    slow:   { name: "Slow Marsh Stream", blurb: "Calm, weedy water that barely moves.", water: { flow: 18, murk: 0.15, top: "rgba(120,180,120,0.85)", deep: "rgba(30,60,45,0.97)" }, sky: ["#3b4a3a", "#5f7f5a", "#c8e0a8"],
              opt: { size: 55, fur: 45, ext: 55, cochlea: 75, canal: valOfDeg(74), brain: 50 }, facts: ["relaxed", "cochlea"], hazard: "logs" },
    murky:  { name: "Murky Pond",       blurb: "Muddy water. You can barely see your own whiskers.", water: { flow: 0, murk: 0.9, top: "rgba(150,115,70,0.94)", deep: "rgba(55,40,25,0.99)" }, sky: ["#3a2f2a", "#6b5640", "#c9b089"],
              opt: { size: 50, fur: 45, ext: 50, cochlea: 86, canal: valOfDeg(82), brain: 60 }, facts: ["sensory", "cochlea"], hazard: "none" },
    lake:   { name: "Deep Clear Lake",  blurb: "Plenty of fish and plenty of otter friends.", water: { flow: 0, murk: 0, top: "rgba(88,198,224,0.85)", deep: "rgba(20,40,90,0.97)" }, sky: ["#20305f", "#2b5c8f", "#58c6e0"],
              opt: { size: 64, fur: 55, ext: 45, cochlea: 92, canal: valOfDeg(86), brain: 76 }, facts: ["social", "tissue"], hazard: "eagle" },
  };
  const ORDER = ["snow", "desert", "fast", "slow", "murky", "lake"];

  /* ---------- Science cards ---------- */
  const R = "research.html";
  const FACTS = {
    plasticity: { t: "Plasticity is not evolution", k: "Phenotypic plasticity", x: "Your otter's fur changed during this season. Changes within one lifetime are plasticity, and its pups won't inherit them. Evolution only happens across generations.", h: R, l: "Our research" },
    fitness:    { t: "What fitness means", k: "Darwinian fitness", x: "In evolution, fitness means surviving and leaving offspring. The more food your otter found, the more pups it raised.", h: R, l: "Our research" },
    selection:  { t: "Natural selection", k: "Natural selection (Darwin & Wallace, 1858)", x: "Otters whose traits suited this habitat survived more often and left more pups. Repeat that over many generations and the whole population changes.", h: R, l: "Our research" },
    inherit:    { t: "Passing traits on", k: "Heredity and heritability", x: "Pups resemble their parents. Each pup's traits land near its parents' average, so traits that helped parents survive become more common.", h: R, l: "Our research" },
    mutation:   { t: "Brand-new variation", k: "Mutation and genetic variation", x: "Sometimes a pup is born noticeably different from both parents. Mutation supplies the variation that selection acts on.", h: R, l: "Our research" },
    drift:      { t: "Luck matters too", k: "Genetic drift (Wright, 1931)", x: "A well-suited otter did not survive this time. In small populations, chance alone can change which traits get passed on.", h: R, l: "Our research" },
    fluct:      { t: "Some years are harder than others", k: "Fluctuating selection (Grant & Grant, 2002)", x: "In good years most animals survive. In hard years, such as droughts or long winters, only the best-suited survive, so selection is stronger. Studies of Darwin's finches showed populations shifting after droughts.", h: R, l: "Our research" },
    adapt:      { t: "One species, many forms", k: "Local adaptation and intraspecific variation", x: "Populations of one species living in different places can evolve different traits. Which forces drive that variation is the big question our lab studies.", h: "index.html#what-we-do", l: "The big question" },
    bergmann:   { t: "Hypothesis: big bodies in the cold", k: "Bergmann's rule (Bergmann, 1847)", x: "Bigger bodies lose heat more slowly for their size, so this rule predicts larger animals in colder places. We tested it in pine martens.", h: R + "#limb", l: "Limb research" },
    allen:      { t: "Hypothesis: ears and tails track climate", k: "Allen's rule (Allen, 1877)", x: "Long ears and tails shed heat; short ones conserve it. The rule predicts shorter extremities in the cold and longer ones in the heat. We tested it in pine martens.", h: R + "#limb", l: "Limb research" },
    tissue:     { t: "Hypothesis: diet quality and brain size", k: "Expensive tissue hypothesis (Aiello & Wheeler, 1995)", x: "Brains burn a lot of energy. This hypothesis links energy-rich diets with the ability to afford a larger brain. Our work across carnivorans suggests the link differs among groups.", h: R + "#brain", l: "Brain research" },
    buffer:     { t: "Hypothesis: complex habitats and brain size", k: "Cognitive buffer hypothesis (Allman et al., 1993; Sol, 2009)", x: "Larger brains may help animals cope with complex, changing environments. We test whether otters from more demanding habitats have larger brains by comparing endocasts.", h: R + "#brain", l: "Brain research" },
    social:     { t: "Hypothesis: sociality and brain size", k: "Social brain hypothesis (Dunbar, 1998)", x: "Keeping track of others may favor larger brains. We test whether social behavior helps explain brain size and shape among musteloids, from solitary mink to more social otters.", h: R + "#brain", l: "Brain research" },
    agility:    { t: "Hypothesis: fast water and the canals", k: "Agility hypothesis (Spoor et al., 2007); canal orthogonality (Malinzak et al., 2012)", x: "Rapids spin and toss a swimming otter. Canals set close to right angles may sense head rotation more evenly. We test whether canal shape and orientation differ among otters from different waters.", h: R + "#inner-ear", l: "Inner ear research" },
    relaxed:    { t: "Hypothesis: calm water and the canals", k: "Relaxed selection (Lahti et al., 2009)", x: "In slow, calm water the demands on balance may ease, so canals can drift away from right angles without cost. We test this by comparing otters from different water systems.", h: R + "#inner-ear", l: "Inner ear research" },
    sensory:    { t: "Hypothesis: murky water and the senses", k: "Sensory drive hypothesis (Endler, 1992)", x: "When water is too muddy to see through, senses tuned to local conditions matter more, such as hearing and whiskers. We test how environment shapes otter sensory anatomy.", h: R + "#inner-ear", l: "Inner ear research" },
    den:        { t: "Otter dens", k: "Dens and natal dens", x: "River otters rarely dig their own dens. They move into burrows dug by beavers, muskrats, or woodchucks, or hide in tree roots and log piles near the water. They line the den with grass, leaves, and moss. A mother gives birth to her pups in a dry, hidden den called a natal den.", h: R, l: "Our research" },
    slide:      { t: "Why otters slide", k: "Play behavior", x: "River otters slide down muddy or snowy banks on their bellies. Sliding is a fast way to travel, especially over snow. Scientists think it may also be play, which can help young animals practice moves they need later.", h: R, l: "Our research" },
    cochlea:    { t: "Hypothesis: water and the cochlea", k: "Cochlear shape and hearing range (West, 1985; Manoussaki et al., 2008)", x: "Sound travels differently in water than in air. One prediction is that aquatic life favors a flatter, longer cochlear spiral. We test whether cochlear shape differs among otters from different environments.", h: R + "#inner-ear", l: "Inner ear research" },
  };

  /* ---------- Outfits (achievements) ---------- */
  const OUTFITS = {
    beanie:     { name: "Snow beanie",      slot: "hat",  hint: "Evolve thick fur (population average)." },
    scarf:      { name: "Striped scarf",    slot: "neck", hint: "Play a season in the Snowy North." },
    sunglasses: { name: "Sunglasses",       slot: "eyes", hint: "Evolve thin fur (population average)." },
    goggles:    { name: "Swim goggles",     slot: "eyes", hint: "Evolve a flat, long cochlea." },
    chef:       { name: "Chef's hat",       slot: "hat",  hint: "Find 12 food in one season." },
    crown:      { name: "Crayfish crown",   slot: "hat",  hint: "Finish a season without getting hit." },
    gradcap:    { name: "Thinking cap",     slot: "hat",  hint: "Evolve a big brain." },
    labcoat:    { name: "SQuEACs lab coat", slot: "body", hint: "Reach generation 8." },
  };

  /* ---------- Otter Collection: offspring phenotypes to discover ---------- */
  const DEX = [
    { id: "classic",  name: "Classic River Otter", hint: "Raise any pup with middle-of-the-road traits.", why: "Average in every trait, like the starting population.", test: t => TRAITS.every(({ k }) => k === "canal" || (t[k] >= 38 && t[k] <= 62)) },
    { id: "mutant",   name: "Mighty Mutant",       hint: "Raise a pup born with a mutation.",          why: "Carries a new mutation that neither parent had.", test: (t, p) => p.mut },
    { id: "fluff",    name: "Fluffball",           hint: "Evolve very thick fur.",                     why: "Fur thickness 80 or more.", test: t => t.fur >= 80 },
    { id: "giant",    name: "Snow Giant",          hint: "Big body and thick fur. Try the Snowy North.", why: "Large body and thick fur hold in heat (Bergmann's rule).", test: t => t.size >= 70 && t.fur >= 70 },
    { id: "sprinter", name: "Desert Sprinter",     hint: "Small, thin-furred, long ears and tail. Try the Desert River.", why: "Small body, thin fur, and long extremities shed heat (Allen's rule).", test: t => t.size <= 36 && t.fur <= 32 && t.ext >= 66 },
    { id: "racer",    name: "Rapids Racer",        hint: "Canals near right angles. Try the Fast Mountain River.", why: "Canal angle 90° or more for sensing quick turns.", test: t => degOf(t.canal) >= 90 },
    { id: "drifter",  name: "Marsh Drifter",       hint: "Narrow canal angle. Try the Slow Marsh Stream.", why: "Canal angle 77° or less, where calm water relaxes selection.", test: t => degOf(t.canal) <= 77 },
    { id: "listener", name: "Mud Listener",        hint: "Flat, long cochlea. Try the Murky Pond.", why: "Cochlea score 82 or more for hearing in murky water.", test: t => t.cochlea >= 82 },
    { id: "thinker",  name: "Big Thinker",         hint: "Evolve a big brain. Try the Deep Clear Lake.", why: "Brain size 72 or more.", test: t => t.brain >= 72 },
    { id: "saver",    name: "Energy Saver",        hint: "Evolve a small brain where food is scarce.", why: "Brain size 32 or less saves energy (expensive tissue hypothesis).", test: t => t.brain <= 32 },
  ];

  /* ---------- Surprise treasures ---------- */
  const TREASURE = [
    { id: "pebble",    name: "Smooth river pebble", color: "#b8b0a0", shape: "pebble",  rarity: "Common",    w: 30 },
    { id: "quartz",    name: "Quartz crystal",      color: "#f4f2fa", shape: "crystal", rarity: "Common",    w: 22 },
    { id: "agate",     name: "Banded agate",        color: "#ff8a5c", shape: "pebble",  rarity: "Uncommon",  w: 14 },
    { id: "jasper",    name: "Red jasper",          color: "#d8434b", shape: "gem",     rarity: "Uncommon",  w: 12 },
    { id: "geode",     name: "Amethyst geode",      color: "#a47bff", shape: "crystal", rarity: "Rare",      w: 8 },
    { id: "turquoise", name: "Turquoise nugget",    color: "#2ed3c6", shape: "gem",     rarity: "Rare",      w: 7 },
    { id: "fossil",    name: "Fossil shell",        color: "#e0c9a0", shape: "fossil",  rarity: "Rare",      w: 5 },
    { id: "nugget",    name: "Golden nugget",       color: "#ffd23f", shape: "gem",     rarity: "Legendary", w: 2 },
  ];
  /* ---------- Nature finds: plants and natural objects unique to each habitat ---------- */
  const NATURE = {
    snow: [
      { id: "sprucecone", name: "Spruce cone", shape: "cone", c: "#8a5a32", c2: "#5a3a1e", fact: "Spruce cones hang down from the branches. Fir cones stand straight up." },
      { id: "lichen", name: "Reindeer lichen", shape: "lichen", c: "#d8e4c8", c2: "#a8b898", fact: "Not a plant! Lichen is a fungus and an alga living together." },
      { id: "wintergreen", name: "Wintergreen berries", shape: "berries", c: "#d8263c", c2: "#2f6b3f", fact: "Bright red berries that stay on the plant all winter." },
      { id: "antler", name: "Moose antler", shape: "antler", c: "#e8dcc4", c2: "#b8a888", fact: "Moose drop their antlers every winter and grow new ones." },
    ],
    desert: [
      { id: "saguaro", name: "Saguaro flower", shape: "flower", c: "#fbfaf2", c2: "#ffd23f", fact: "Arizona's state flower. It opens at night and closes the next afternoon." },
      { id: "pricklypear", name: "Prickly pear fruit", shape: "fruit", c: "#c2185b", c2: "#3f8f5a", fact: "Also called a tuna. People and many animals eat it." },
      { id: "marigold", name: "Desert marigold", shape: "flower", c: "#ffd23f", c2: "#e09a1a", fact: "Its yellow flowers bloom for much of the year." },
      { id: "ocotillo", name: "Ocotillo bloom", shape: "spike", c: "#ff4a2a", c2: "#6b5a3a", fact: "Red flowers at the tips of tall, spiny stems. Hummingbirds love them." },
    ],
    fast: [
      { id: "aspen", name: "Aspen leaf", shape: "leaf", c: "#ffd23f", c2: "#c99a1a", fact: "Flat leaf stems make aspen leaves flutter in the slightest breeze." },
      { id: "watermoss", name: "Water moss", shape: "lichen", c: "#3f8a3a", c2: "#2a5a2a", fact: "It grips rocks so tightly the rushing current can't wash it away." },
      { id: "columbine", name: "Columbine flower", shape: "flower", c: "#8fa8ff", c2: "#fbfaf2", fact: "Long spurs on the petals hold nectar for hummingbirds and moths." },
      { id: "caddis", name: "Caddisfly case", shape: "tube", c: "#9a8f80", c2: "#6b6058", fact: "A young caddisfly builds this tube out of pebbles and silk." },
    ],
    slow: [
      { id: "cattail", name: "Cattail", shape: "cattail", c: "#6b4226", c2: "#5f8a3a", fact: "One fluffy seed head can hold hundreds of thousands of seeds." },
      { id: "marshmarigold", name: "Marsh marigold", shape: "flower", c: "#ffd23f", c2: "#ff9a1a", fact: "Glossy yellow flowers that brighten marshes in early spring." },
      { id: "pickerel", name: "Pickerelweed", shape: "spike", c: "#8a5ad8", c2: "#3f7a3a", fact: "Purple flower spikes grow up out of shallow water." },
      { id: "dragonfly", name: "Dragonfly shed skin", shape: "shed", c: "#c9a86a", c2: "#8a6a3a", fact: "Young dragonflies live underwater, then climb out and shed this skin." },
    ],
    murky: [
      { id: "waterlily", name: "White water lily", shape: "lily", c: "#fbfaf2", c2: "#4f8a3a", fact: "Air pockets in its long stems help the leaves float flat on the water." },
      { id: "duckweed", name: "Duckweed", shape: "duckweed", c: "#6fbf3a", c2: "#3f8a2a", fact: "One of the smallest flowering plants in the world." },
      { id: "mussel", name: "Mussel shell", shape: "shell", c: "#4a4060", c2: "#c8c0e0", fact: "Freshwater mussels filter and clean the water. Otters crack them open to eat." },
      { id: "arrowhead", name: "Arrowhead leaf", shape: "arrow", c: "#3f8a3a", c2: "#2a6a2a", fact: "Named for its arrow-shaped leaves. Its roots were an important food for many peoples." },
    ],
    lake: [
      { id: "iris", name: "Blue flag iris", shape: "flower", c: "#6a5ad8", c2: "#ffd23f", fact: "A wild iris that grows along lake shores and marshes." },
      { id: "wildrice", name: "Wild rice", shape: "grain", c: "#c9a86a", c2: "#6f8a3a", fact: "A native grass that grows in shallow lakes. It isn't true rice." },
      { id: "loon", name: "Loon feather", shape: "feather", c: "#2a2a35", c2: "#fbfaf2", fact: "Loons have heavier, less hollow bones than most birds, which helps them dive deep." },
      { id: "snail", name: "Pond snail shell", shape: "snail", c: "#b88a5a", c2: "#7a5a3a", fact: "Pond snails scrape algae off rocks and plants with a tongue full of tiny teeth." },
    ],
  };
  const ALL_NATURE = Object.entries(NATURE).flatMap(([h, list]) => list.map(n => ({ ...n, hab: h })));
  function pickTreasure() { let r = Math.random() * TREASURE.reduce((a, b) => a + b.w, 0); for (const tr of TREASURE) { r -= tr.w; if (r <= 0) return tr; } return TREASURE[0]; }

  /* ---------- Game state ---------- */
  let G = { screen: "title", hab: "lake", gen: 1, pop: [], history: [], runs: [], seen: {}, unlocked: {}, worn: {}, habSeasons: {}, dex: {}, treasure: {}, opts: { preds: true, timer: false, pred: true }, gallery: [], inRun: false, nature: {}, life: [], runCount: 0, runId: 0 };
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || "{}"); if (s.unlocked) { G.unlocked = s.unlocked; G.worn = s.worn || {}; G.runs = s.runs || []; G.dex = s.dex || {}; G.treasure = s.treasure || {}; if (s.opts) G.opts = s.opts; G.opts.timer = false; G.gallery = s.gallery || []; G.seen = s.seen || {}; G.runCount = s.runCount || 0; G.nature = s.nature || {};   // timer mode retired: seasons end when goals are done
    G.met = !!s.met; G.intro = !!s.intro; if (s.run && s.run.pop && s.run.pop.length) { Object.assign(G, s.run); G.inRun = true; if (s.run.gens) GENS = s.run.gens; } } } catch (e) {}
  const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ unlocked: G.unlocked, worn: G.worn, runs: G.runs.slice(-4), dex: G.dex, treasure: G.treasure, opts: G.opts, gallery: G.gallery.slice(-90), seen: G.seen, runCount: G.runCount, nature: G.nature, met: G.met, intro: G.intro,
    run: G.inRun && G.pop.length ? { pop: G.pop, gen: G.gen, hab: G.hab, history: G.history, startHab: G.startHab, habSeasons: G.habSeasons, life: G.life, contrib: G.contrib, runId: G.runId, gens: GENS } : null })); } catch (e) {} };

  const startTraits = () => ({ size: 50 + gauss() * 14, fur: 50 + gauss() * 14, ext: 50 + gauss() * 14, cochlea: 50 + gauss() * 14, canal: valOfDeg(84) + gauss() * 11, brain: 50 + gauss() * 14 });
  const clampT = t => { const o = {}; for (const k in t) o[k] = clamp(t[k], 0, 100); return o; };
  function newPopulation() { return Array.from({ length: POP }, (_, i) => ({ t: clampT(startTraits()), lead: i === 0 })); }
  const meanTraits = pop => { const m = {}; TRAITS.forEach(({ k }) => m[k] = pop.reduce((s, o) => s + o.t[k], 0) / pop.length); return m; };
  const lead = () => G.pop.find(o => o.lead) || G.pop[0];
  function fitness(t, hab) {
    const opt = HAB[hab].opt, w = { size: 1, fur: 1, ext: 1, cochlea: 1, canal: 1, brain: 0.7 };
    let s = 0, ws = 0; for (const k in w) { s += w[k] * (t[k] - opt[k]) ** 2; ws += w[k]; }
    return Math.exp(-(s / ws) / (2 * 12 * 12));   // narrower curve = stronger selection
  }

  /* ---------- Sizing ---------- */
  let scale = 1, viewW = 640, dpr = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    scale = r.height / VIEW_H; viewW = r.width / scale;
  }

  /* ---------- Sound (starts after a click) ---------- */
  let ac = null, muted = false;
  function beep(f, d = 0.09, type = "square", vol = 0.05) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f; g.gain.value = vol;
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
    } catch (e) {}
  }
  function audio() { if (muted) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); return ac; } catch (e) { return null; } }
  let noiseBuf = null;
  function noise(a) { if (noiseBuf) return noiseBuf; const b = a.createBuffer(1, Math.floor(a.sampleRate * 0.8), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (noiseBuf = b); }
  function env(a, g, vol, att, dur) { const t = a.currentTime; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function sfx(kind, vol = 0.1) {
    const a = audio(); if (!a) return;
    vol = clamp(vol, 0.005, 0.25); const t = a.currentTime, g = a.createGain(); g.connect(a.destination);
    const osc = (type, f) => { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); return o; };
    const lfoTo = (param, rate, depth, dur) => { const l = osc("sine", rate), lg = a.createGain(); lg.gain.value = depth; l.connect(lg); lg.connect(param); l.start(t); l.stop(t + dur); };
    if (kind === "eagle") {           // red-tailed-hawk style "kee-eeer", pitched down (~900 -> 400 Hz) so it's not shrill
      const o = osc("sawtooth", 620);
      o.frequency.linearRampToValueAtTime(900, t + 0.12);
      o.frequency.exponentialRampToValueAtTime(420, t + 0.95);
      lfoTo(o.frequency, 22, 28, 1.0);                       // raspy flutter
      const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1400; f.Q.value = 3;
      o.connect(f); f.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.08); g.gain.setValueAtTime(vol, t + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
      o.start(t); o.stop(t + 1.05);
      const n = a.createBufferSource(); n.buffer = noise(a); const bp = a.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 700; bp.Q.value = 1.2;
      const gn = a.createGain(); n.connect(bp); bp.connect(gn); gn.connect(a.destination); env(a, gn, vol * 0.35, 0.08, 0.9); n.start(t); n.stop(t + 0.95);
    } else if (kind === "growl") {    // low coyote growl
      const o = osc("sawtooth", 80); lfoTo(o.frequency, 13, 22, 0.7);
      const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 450; o.connect(f); f.connect(g);
      env(a, g, vol, 0.05, 0.65); o.start(t); o.stop(t + 0.7);
    } else if (kind === "howl") {     // distant coyote howl
      const o = osc("sine", 420); o.frequency.exponentialRampToValueAtTime(720, t + 0.45); o.frequency.exponentialRampToValueAtTime(520, t + 1.2); lfoTo(o.frequency, 6, 12, 1.3);
      o.connect(g); env(a, g, vol, 0.12, 1.25); o.start(t); o.stop(t + 1.3);
    } else if (kind === "gator") {    // hiss over a deep rumble
      const n = a.createBufferSource(); n.buffer = noise(a); const f = a.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 2200; n.connect(f); f.connect(g);
      env(a, g, vol * 0.8, 0.04, 0.6); n.start(t); n.stop(t + 0.65);
      const g2 = a.createGain(); g2.connect(a.destination); const r = osc("sine", 52); r.connect(g2); env(a, g2, vol, 0.05, 0.7); r.start(t); r.stop(t + 0.75);
    } else if (kind === "splash") {
      const n = a.createBufferSource(); n.buffer = noise(a); const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900; n.connect(f); f.connect(g);
      env(a, g, vol, 0.02, 0.4); n.start(t); n.stop(t + 0.45);
    } else if (kind === "sparkle") {
      [1320, 1760, 2093, 2637].forEach((fr, i) => { const o = a.createOscillator(), gg = a.createGain(); o.type = "triangle"; o.frequency.value = fr; gg.connect(a.destination); o.connect(gg); const st = t + i * 0.07; gg.gain.setValueAtTime(0.0001, st); gg.gain.exponentialRampToValueAtTime(vol, st + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, st + 0.25); o.start(st); o.stop(st + 0.3); });
    }
  }
  const jingle = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.12, "triangle", 0.06), i * 90));

  /* ---------- Science card panel ---------- */
  function renderFact(key) {
    const f = FACTS[key], found = Object.keys(FACTS).filter(k => G.seen[k]);
    const box = $("og-fact");
    box.innerHTML = `<p class="og-kicker">Science card</p><h3>${f.t}</h3>
      <p class="og-known"><span>Known as</span> ${f.k}</p><p>${f.x}</p><a href="${f.h}">${f.l} →</a>
      <div class="fact-log"><p class="label">Cards found: ${found.length} of ${Object.keys(FACTS).length}</p>
      <div class="fact-chips">${found.map(k => `<button type="button" class="fact-chip" data-fact="${k}" aria-pressed="${k === key}">${FACTS[k].t.replace(/^Hypothesis: /, "").replace(/^./, c => c.toUpperCase())}</button>`).join("")}</div></div>`;
    box.querySelectorAll(".fact-chip").forEach(b => b.addEventListener("click", () => renderFact(b.dataset.fact)));
  }
  function showFact(key) {
    if (G.seen[key]) return;
    G.seen[key] = true; renderFact(key); flag("journal");
    const box = $("og-fact"); box.classList.remove("pulse"); void box.offsetWidth; box.classList.add("pulse");
    toast("New science card in your Journal (J): " + FACTS[key].t.replace(/^Hypothesis: /, ""));
  }
  let toastT = 0;
  function toast(msg) { const el = $("og-toast"); el.textContent = msg; el.hidden = false; toastT = 3; }

  function unlock(id) {
    if (G.unlocked[id]) return;
    G.unlocked[id] = true;
    const slot = OUTFITS[id].slot;
    Object.keys(G.worn).forEach(k => { if (OUTFITS[k].slot === slot) G.worn[k] = false; });
    G.worn[id] = true; save(); renderCloset(); jingle(); flag("wardrobe");
    setTimeout(() => toast("Outfit unlocked: " + OUTFITS[id].name + "! See your Wardrobe (O)."), 400);
  }
  const BASE = { size: 50, fur: 50, ext: 50, cochlea: 50, canal: 50, brain: 50 };
  function paintTile(cv, t, worn, locked) {
    const c = cv.getContext("2d"); c.clearRect(0, 0, cv.width, cv.height); c.save();
    drawOtter(c, 64, 94, t, { k: 1.0, worn: worn || {} });
    if (locked) {
      c.globalCompositeOperation = "source-in"; c.fillStyle = "#2b2540"; c.fillRect(0, 0, cv.width, cv.height);
      c.globalCompositeOperation = "source-over"; c.fillStyle = "#ff5fa2"; c.font = "700 34px Fredoka, Arial, sans-serif"; c.textAlign = "center"; c.fillText("?", 70, 62);
    }
    c.restore();
  }
  function tile(id, name, sub, unlocked, extra = "") {
    const tag = unlocked && extra.includes("data-wear") ? "button" : "div";
    return `<${tag} ${tag === "button" ? 'type="button" ' : ""}class="og-tile${unlocked ? "" : " locked"}" data-id="${id}" ${extra}>
      <canvas width="140" height="100" data-tile="${id}" aria-hidden="true"></canvas>
      <b>${unlocked ? name : "???"}</b><span>${sub}</span></${tag}>`;
  }
  function renderCloset() {
    const box = $("og-closet");
    freeCanvases(box);
    box.innerHTML = Object.entries(OUTFITS).map(([id, o]) => G.unlocked[id]
      ? tile(id, o.name, G.worn[id] ? "Wearing · tap to remove" : "Tap to wear", true, `data-wear aria-pressed="${!!G.worn[id]}"`)
      : tile(id, o.name, o.hint, false)).join("");
    box.querySelectorAll("canvas[data-tile]").forEach(cv => { const id = cv.dataset.tile; paintTile(cv, BASE, { [id]: true }, !G.unlocked[id]); });
    box.querySelectorAll("button.og-tile").forEach(b => b.addEventListener("click", () => {
      const id = b.dataset.id, slot = OUTFITS[id].slot, on = !G.worn[id];
      Object.keys(G.worn).forEach(k => { if (OUTFITS[k].slot === slot) G.worn[k] = false; });
      G.worn[id] = on; save(); renderCloset(); if (G.screen !== "season") drawIdle();
    }));
    $("og-outfit-count").textContent = `${Object.keys(OUTFITS).filter(k => G.unlocked[k]).length} of ${Object.keys(OUTFITS).length}`;
  }
  function drawGem(c, tr, locked, w = 140, h = 100) {
    c.clearRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2 + 4);
    const col = locked ? "#2b2540" : tr.color, edge = locked ? "#3a3350" : "#0b0a10";
    c.lineWidth = 3; c.strokeStyle = edge; c.lineJoin = "round"; c.fillStyle = col;
    if (tr.shape === "pebble") {
      c.beginPath(); c.ellipse(0, 0, 34, 24, -0.2, 0, 7); c.fill(); c.stroke();
      if (!locked && tr.id === "agate") { c.strokeStyle = "rgba(255,255,255,0.6)"; c.lineWidth = 3; [14, 22].forEach(r => { c.beginPath(); c.ellipse(0, 0, r, r * 0.65, -0.2, 0, 7); c.stroke(); }); }
    } else if (tr.shape === "crystal") {
      const pts = [[-26, 22], [-30, -2], [-12, -30], [0, -6], [10, -34], [28, -4], [24, 22]];
      c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); c.stroke();
      if (!locked) { c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 2; c.beginPath(); c.moveTo(-12, -30); c.lineTo(-10, 20); c.moveTo(10, -34); c.lineTo(8, 20); c.stroke(); }
    } else if (tr.shape === "gem") {
      c.beginPath(); c.moveTo(-30, -10); c.lineTo(-16, -26); c.lineTo(16, -26); c.lineTo(30, -10); c.lineTo(0, 28); c.closePath(); c.fill(); c.stroke();
      if (!locked) { c.strokeStyle = "rgba(255,255,255,0.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(-30, -10); c.lineTo(30, -10); c.moveTo(-8, -26); c.lineTo(0, 28); c.lineTo(8, -26); c.stroke(); }
    } else {
      c.beginPath(); c.arc(0, 0, 30, 0, 7); c.fill(); c.stroke();
      if (!locked) { c.strokeStyle = "rgba(90,60,30,0.75)"; c.lineWidth = 2.5; c.beginPath(); for (let a = 0; a < 12; a += 0.15) { const r = 2 + a * 2.3; const x = Math.cos(a) * r, y = Math.sin(a) * r; a ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    }
    if (locked) { c.fillStyle = "#ff5fa2"; c.font = "700 30px Fredoka, Arial, sans-serif"; c.textAlign = "center"; c.fillText("?", 0, 10); }
    else { c.fillStyle = "rgba(255,255,255,0.85)"; c.beginPath(); c.arc(-12, -10, 4, 0, 7); c.fill(); }
    c.restore();
  }
  function drawNature(c, n, locked, w = 140, h = 100) {
    c.clearRect(0, 0, w, h); c.save(); c.translate(w / 2, h / 2 + 6);
    const C1 = locked ? "#3a3350" : n.c, C2 = locked ? "#2b2540" : n.c2;
    c.lineWidth = 2.5; c.strokeStyle = locked ? "#3a3350" : "#0b0a10"; c.lineJoin = c.lineCap = "round";
    const blob = (x, y, rx, ry, rot, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, 7); c.fill(); c.stroke(); };
    const stem = (x1, y1, x2, y2, col) => { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.strokeStyle = locked ? "#3a3350" : "#0b0a10"; c.lineWidth = 2.5; };
    switch (n.shape) {
      case "flower": stem(0, 34, 0, 0, locked ? C2 : "#3f8a3a"); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; blob(Math.cos(a) * 14, -6 + Math.sin(a) * 14, 11, 7, a, C1); } blob(0, -6, 7, 7, 0, C2); break;
      case "cone": c.fillStyle = C1; c.beginPath(); c.ellipse(0, 0, 16, 30, 0, 0, 7); c.fill(); c.stroke(); if (!locked) { c.strokeStyle = C2; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(-15, i * 8); c.quadraticCurveTo(0, i * 8 + 6, 15, i * 8); c.stroke(); } } break;
      case "lichen": for (let i = 0; i < 9; i++) blob(Math.cos(i * 2.4) * (6 + i * 2), Math.sin(i * 2.4) * (4 + i * 1.5), 9, 8, 0, i % 2 ? C1 : C2); break;
      case "berries": blob(-14, 10, 16, 8, -0.5, C2); blob(14, 10, 16, 8, 0.5, C2); blob(-8, -4, 9, 9, 0, C1); blob(8, -6, 9, 9, 0, C1); blob(0, 6, 9, 9, 0, C1); break;
      case "antler": c.strokeStyle = C1; c.lineWidth = 9; c.beginPath(); c.moveTo(-26, 26); c.quadraticCurveTo(-6, 0, 22, -4); c.moveTo(-10, 10); c.lineTo(-18, -18); c.moveTo(4, 2); c.lineTo(0, -26); c.moveTo(14, -2); c.lineTo(20, -24); c.stroke(); break;
      case "fruit": blob(0, 4, 18, 22, 0, C1); if (!locked) { c.fillStyle = "#ffd23f"; [[-8, -4], [6, 2], [-2, 12], [8, -10]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fill(); }); } blob(0, -20, 6, 4, 0, C2); break;
      case "spike": stem(0, 36, 0, -6, C2); for (let i = 0; i < 6; i++) { blob(-5, -2 - i * 6, 5, 4, 0, C1); blob(5, -5 - i * 6, 5, 4, 0, C1); } break;
      case "leaf": stem(0, 34, 0, 16, C2); c.fillStyle = C1; c.beginPath(); c.moveTo(0, 18); c.bezierCurveTo(-30, 4, -18, -30, 0, -30); c.bezierCurveTo(18, -30, 30, 4, 0, 18); c.fill(); c.stroke(); if (!locked) { c.strokeStyle = C2; c.beginPath(); c.moveTo(0, 16); c.lineTo(0, -26); c.stroke(); } break;
      case "tube": c.fillStyle = C1; c.beginPath(); c.roundRect ? c.roundRect(-30, -9, 60, 18, 9) : c.rect(-30, -9, 60, 18); c.fill(); c.stroke(); if (!locked) { c.fillStyle = C2; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(-24 + (i % 6) * 10, i < 6 ? -3 : 4, 2.6, 0, 7); c.fill(); } } break;
      case "cattail": stem(0, 38, 0, -34, C2); c.fillStyle = C1; c.beginPath(); c.roundRect ? c.roundRect(-6, -24, 12, 30, 6) : c.rect(-6, -24, 12, 30); c.fill(); c.stroke(); stem(-4, 38, -20, 0, C2); break;
      case "shed": blob(0, 0, 9, 22, 0, C1); blob(0, -22, 9, 7, 0, C1); [-1, 1].forEach(sd => { for (let i = 0; i < 3; i++) { c.strokeStyle = C2; c.beginPath(); c.moveTo(sd * 6, -8 + i * 8); c.lineTo(sd * 20, -14 + i * 12); c.stroke(); } }); break;
      case "lily": blob(0, 14, 34, 11, 0, C2); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; blob(Math.cos(a) * 11, 2 + Math.sin(a) * 6, 10, 5, a, C1); } blob(0, 2, 5, 4, 0, "#ffd23f"); break;
      case "duckweed": for (let i = 0; i < 7; i++) blob(Math.cos(i * 2.2) * (4 + i * 3), Math.sin(i * 2.2) * (3 + i * 2), 7, 5, i, i % 2 ? C1 : C2); break;
      case "shell": blob(0, 0, 30, 18, 0, C1); if (!locked) { c.strokeStyle = C2; [24, 16, 8].forEach(r => { c.beginPath(); c.ellipse(-4, 2, r, r * 0.6, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }); } break;
      case "arrow": stem(0, 36, 0, 10, C2); c.fillStyle = C1; c.beginPath(); c.moveTo(0, -30); c.lineTo(20, 10); c.lineTo(8, 4); c.lineTo(14, 22); c.lineTo(0, 10); c.lineTo(-14, 22); c.lineTo(-8, 4); c.lineTo(-20, 10); c.closePath(); c.fill(); c.stroke(); break;
      case "grain": for (let i = -2; i <= 2; i++) { stem(i * 9, 38, i * 11, -24, C2); for (let k = 0; k < 4; k++) blob(i * 11 + 3, -20 + k * 7, 2.5, 5, 0.4, C1); } break;
      case "feather": c.fillStyle = C1; c.beginPath(); c.ellipse(0, -4, 11, 32, 0.35, 0, 7); c.fill(); c.stroke(); if (!locked) { c.fillStyle = C2; [[-2, -16], [4, -2], [-4, 8], [2, -26]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }); c.strokeStyle = "#8a8a99"; c.beginPath(); c.moveTo(-12, 30); c.lineTo(10, -34); c.stroke(); } break;
      case "snail": blob(4, 14, 26, 7, 0, C2); c.fillStyle = C1; c.beginPath(); c.arc(-2, -2, 18, 0, 7); c.fill(); c.stroke(); if (!locked) { c.strokeStyle = C2; c.beginPath(); for (let a = 0; a < 12; a += 0.2) { const r = 1 + a * 1.4; const x = -2 + Math.cos(a) * r, y = -2 + Math.sin(a) * r; a ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } break;
    }
    if (locked) { c.fillStyle = "#ff5fa2"; c.font = "700 26px Fredoka, Arial, sans-serif"; c.textAlign = "center"; c.fillText("?", 0, 8); }
    c.restore();
  }
  function renderNature() {
    const box = $("og-nature"); if (!box) return;
    freeCanvases(box);
    box.innerHTML = ORDER.map(h => `<div class="og-nat-hab og-g-${h}"><h4>${HAB[h].name}</h4><div class="og-tiles">${NATURE[h].map(n => { const k = G.nature[n.id] || 0;
      return `<div class="og-tile og-ntile${k ? "" : " locked"}"><canvas width="140" height="100" data-nat="${n.id}" aria-hidden="true"></canvas><b>${k ? n.name : "???"}</b><span>${k ? n.fact : "Explore the " + HAB[h].name + " to find it."}</span></div>`; }).join("")}</div></div>`).join("");
    box.querySelectorAll("canvas[data-nat]").forEach(cv => { const n = ALL_NATURE.find(x => x.id === cv.dataset.nat); drawNature(cv.getContext("2d"), n, !G.nature[n.id]); });
    $("og-nature-count").textContent = `${ALL_NATURE.filter(n => G.nature[n.id]).length} of ${ALL_NATURE.length}`;
  }
  function renderTreasure() {
    const box = $("og-treasure");
    freeCanvases(box);
    box.innerHTML = TREASURE.map(tr => { const n = G.treasure[tr.id] || 0; return `<div class="og-tile${n ? "" : " locked"}"><canvas width="140" height="100" data-gem="${tr.id}" aria-hidden="true"></canvas><b>${n ? tr.name : "???"}</b><span>${tr.rarity}${n ? ` · found ${n}` : ""}</span></div>`; }).join("");
    box.querySelectorAll("canvas[data-gem]").forEach(cv => { const tr = TREASURE.find(x => x.id === cv.dataset.gem); drawGem(cv.getContext("2d"), tr, !G.treasure[tr.id]); });
    $("og-treasure-count").textContent = `${TREASURE.filter(tr => G.treasure[tr.id]).length} of ${TREASURE.length}`;
    renderNature();
  }
  const LOOK = {
    classic:  { t: { size: 50, fur: 50, ext: 50, brain: 50 },  bg: "#cdeefa", icon: "star" },
    mutant:   { t: { size: 38, fur: 25, ext: 120, brain: 95 }, bg: "#fff1a8", icon: "bolt", sparkle: true },
    fluff:    { t: { size: 55, fur: 150, ext: 30, brain: 50 }, bg: "#eadcff", icon: "cloud" },
    giant:    { t: { size: 105, fur: 100, ext: 5, brain: 55 }, bg: "#e8eefc", icon: "snow" },
    sprinter: { t: { size: 5, fur: 0, ext: 140, brain: 40 },   bg: "#ffd9a8", icon: "sun", speed: true },
    racer:    { t: { size: 55, fur: 35, ext: 50, brain: 60 },  bg: "#bfeaf5", icon: "canalWide", speed: true, waves: true },
    drifter:  { t: { size: 60, fur: 55, ext: 55, brain: 50 },  bg: "#d6ecc4", icon: "canalNarrow", reeds: true, waves: true },
    listener: { t: { size: 50, fur: 45, ext: 85, brain: 60 },  bg: "#e6d3b3", icon: "spiral", mud: true },
    thinker:  { t: { size: 52, fur: 50, ext: 45, brain: 190 }, bg: "#f7d6ea", icon: "bulb" },
    saver:    { t: { size: 48, fur: 45, ext: 50, brain: -60 }, bg: "#d9f2df", icon: "battery" },
  };
  function tileIcon(c, kind, x, y) {
    c.save(); c.translate(x, y); c.lineWidth = 2.5; c.strokeStyle = "#0b0a10"; c.lineJoin = c.lineCap = "round";
    const circle = (r, col) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.stroke(); };
    if (kind === "star") { c.fillStyle = "#ffd23f"; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 13, a = i / 10 * Math.PI * 2 - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); }
    if (kind === "bolt") { c.fillStyle = "#ffd23f"; c.beginPath(); c.moveTo(3, -14); c.lineTo(-8, 2); c.lineTo(0, 2); c.lineTo(-3, 14); c.lineTo(8, -3); c.lineTo(0, -3); c.closePath(); c.fill(); c.stroke(); }
    if (kind === "cloud") { c.fillStyle = "#fff"; c.beginPath(); c.arc(-6, 2, 7, 0, 7); c.arc(3, -3, 8, 0, 7); c.arc(10, 3, 6, 0, 7); c.fill(); c.stroke(); }
    if (kind === "snow") { c.strokeStyle = "#5a7fd8"; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 12); c.moveTo(-4, -9); c.lineTo(0, -6); c.lineTo(4, -9); c.moveTo(-4, 9); c.lineTo(0, 6); c.lineTo(4, 9); c.stroke(); c.restore(); } }
    if (kind === "sun") { c.strokeStyle = "#ff8a00"; c.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * 10, Math.sin(a) * 10); c.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); c.stroke(); } c.strokeStyle = "#0b0a10"; c.lineWidth = 2.5; circle(7.5, "#ffd23f"); }
    if (kind === "canalWide" || kind === "canalNarrow") { const half = (kind === "canalWide" ? 48 : 26) * Math.PI / 180; [["#ff5fa2", -half], ["#a47bff", half]].forEach(([col, r]) => { c.save(); c.rotate(r); c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -7, 4.5, 8, 0, 0, 7); c.stroke(); c.restore(); }); c.fillStyle = "#e0b43a"; c.beginPath(); c.arc(0, 3, 4, 0, 7); c.fill(); }
    if (kind === "spiral") { c.strokeStyle = "#e09a1a"; c.lineWidth = 3.5; c.beginPath(); for (let a = 0; a < 15; a += 0.2) { const r = 1 + a * 0.85, px = Math.cos(a) * r, py = Math.sin(a) * r * 0.65; a ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
    if (kind === "bulb") { circle(9, "#ffe066"); c.fillStyle = "#9a93ad"; c.fillRect(-4.5, 8, 9, 6); c.strokeRect(-4.5, 8, 9, 6); }
    if (kind === "battery") { c.fillStyle = "#fff"; c.fillRect(-12, -7, 22, 14); c.strokeRect(-12, -7, 22, 14); c.fillStyle = "#3ddc6f"; c.fillRect(-10, -5, 8, 10); c.fillStyle = "#0b0a10"; c.fillRect(10, -3, 3, 6); }
    c.restore();
  }
  function paintDexTile(cv, id, locked) {
    const L = LOOK[id], c = cv.getContext("2d"), w = cv.width, h = cv.height;
    c.clearRect(0, 0, w, h); c.save();
    if (!locked) { c.fillStyle = L.bg; c.fillRect(0, 0, w, h); }
    if (!locked) {
      if (L.waves) { c.fillStyle = "rgba(46,150,200,0.35)"; c.fillRect(0, h * 0.68, w, h); c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= w; x += 4) c.lineTo(x, h * 0.68 + Math.sin(x * 0.15) * 2); c.stroke(); }
      if (L.mud) { c.fillStyle = "rgba(110,80,40,0.35)"; c.fillRect(0, h * 0.7, w, h); }
      if (L.reeds) { c.strokeStyle = "#4f8a3a"; c.lineWidth = 2.5; [10, 18, 124, 131].forEach(x => { c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + 4, h * 0.6, x + 2, h * 0.3); c.stroke(); }); }
      if (id === "giant") { c.fillStyle = "#fff"; [[16, 18], [40, 32], [30, 60], [110, 70], [90, 40]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }); }
      if (L.speed) { c.strokeStyle = "rgba(11,10,16,0.35)"; c.lineWidth = 2.5; [[6, 52], [2, 62], [8, 72]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16, y); c.stroke(); }); }
      if (L.sparkle) { c.fillStyle = "#a47bff"; [[18, 20], [60, 14], [118, 58]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 2, y); c.lineTo(x, y + 6); c.lineTo(x - 2, y); c.closePath(); c.fill(); c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x, y + 2); c.lineTo(x + 6, y); c.lineTo(x, y - 2); c.closePath(); c.fill(); }); }
    }
    const t = { cochlea: 50, canal: 50, ...L.t };
    drawOtter(c, 62, 92, t, { k: 0.82, swim: !!L.waves, time: 0.3 });
    if (locked) {
      c.globalCompositeOperation = "source-in"; c.fillStyle = "#3a3350"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#15121e"; c.globalCompositeOperation = "destination-over"; c.fillRect(0, 0, w, h); c.globalCompositeOperation = "source-over";
      c.fillStyle = "#ff5fa2"; c.font = "700 30px Fredoka, Arial, sans-serif"; c.textAlign = "center"; c.fillText("?", 70, 44);
    } else tileIcon(c, L.icon, w - 18, 18);
    c.restore();
  }
  function renderDex() {
    const box = $("og-dex");
    freeCanvases(box);
    box.innerHTML = DEX.map(d => G.dex[d.id] ? tile(d.id, d.name, d.why, true) : tile(d.id, d.name, d.hint, false)).join("");
    box.querySelectorAll("canvas[data-tile]").forEach(cv => paintDexTile(cv, cv.dataset.tile, !G.dex[cv.dataset.tile]));
    $("og-dex-count").textContent = `${DEX.filter(d => G.dex[d.id]).length} of ${DEX.length}`;
  }
  function checkDex(pups) {
    const found = [];
    pups.forEach(p => DEX.forEach(d => {
      if (!G.dex[d.id] && d.test(p.t, p)) { G.dex[d.id] = { t: p.t }; p.newDex = d.name; found.push(d.name); }
    }));
    if (found.length) { save(); renderDex(); flag("dex"); setTimeout(() => { jingle(); toast((found.length > 1 ? "New otters discovered: " : "New otter discovered: ") + found.join(", ") + "!"); }, 900); }
  }

  /* ---------- Otter drawing (shared by game and portraits) ---------- */
  function drawOtter(c, x, y, t, o = {}) {
    const mass = 20 + t.size * 0.8, fur = Math.max(0, t.fur + (o.plastic || 0)), fF = fur / 100;
    const L = 54 + mass * 0.42, H = 18 + mass * 0.2 + fur * 0.05;
    const earR = 3.8 * (0.6 + t.ext * 0.008), tailL = 34 * (0.65 + t.ext * 0.006);
    const swim = !!o.swim, face = o.face || 1, tt = o.time || 0, moving = !!o.moving;
    const legH = swim ? 0 : 7, bob = moving && !reduce && !swim ? Math.sin(tt * 14) * 1.5 : 0;
    const worn = o.worn || {};
    c.save(); c.translate(x, y - legH - H / 2 + bob); if (o.tilt) c.rotate(o.tilt * face); c.scale(face * (o.k || 1), o.k || 1);
    if (o.ghost) c.globalAlpha = 0.28;
    const furC = "#7a4a2c", belly = "#c99a6b", dark = "#4e2e1a";
    c.fillStyle = dark; c.beginPath(); c.moveTo(-L * 0.45, -H * 0.15); c.quadraticCurveTo(-L * 0.45 - tailL * 0.6, H * 0.1, -L * 0.45 - tailL, H * 0.35); c.quadraticCurveTo(-L * 0.45 - tailL * 0.5, H * 0.45, -L * 0.45, H * 0.25); c.fill();
    if (!swim) { const s = moving && !reduce ? Math.sin(tt * 14) * 4 : 0; [[-L * 0.3, s], [-L * 0.15, -s], [L * 0.22, -s], [L * 0.35, s]].forEach(([lx, d]) => c.fillRect(lx + d - 3, H * 0.3, 6, legH + 2)); }
    else { c.beginPath(); c.ellipse(-L * 0.3, H * 0.45, 8, 3, 0.4 + Math.sin(tt * 8) * 0.3, 0, 7); c.fill(); }
    c.fillStyle = furC; c.beginPath();
    const n = fF > 1 ? 40 : 28, fl = Math.max(0, fF - 0.45) * (fF > 1 ? 16 : 5);
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, r = 1 + (i % 2 ? fl / Math.max(L, H) * 2 : 0); const px = Math.cos(a) * L / 2 * r, py = Math.sin(a) * H / 2 * r; i ? c.lineTo(px, py) : c.moveTo(px, py); }
    c.fill();
    if (fF > 1) { for (let i = 0; i < 22; i++) { const an = i / 22 * Math.PI * 2; c.beginPath(); c.arc(Math.cos(an) * L * 0.5, Math.sin(an) * H * 0.5, 4 + (fF - 1) * 8, 0, 7); c.fill(); } }
    c.fillStyle = belly; c.beginPath(); c.ellipse(L * 0.05, H * 0.2, L * 0.32, H * 0.22, 0, 0, 7); c.fill();
    if (worn.labcoat) {
      c.fillStyle = "#f4f2fa"; c.strokeStyle = "#c9c2dc"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(-L * 0.02, -H * 0.47); c.lineTo(L * 0.4, -H * 0.36); c.quadraticCurveTo(L * 0.5, 0, L * 0.38, H * 0.42); c.lineTo(-L * 0.05, H * 0.47); c.quadraticCurveTo(-L * 0.12, 0, -L * 0.02, -H * 0.47); c.fill(); c.stroke();
      c.fillStyle = "#ff5fa2"; c.fillRect(L * 0.02, -H * 0.12, 6, 5);
    }
    const hx = L * 0.5, hy = -H * 0.32, hr = 9 + mass * 0.04 + t.brain * 0.05;
    c.fillStyle = furC; c.beginPath(); c.arc(hx, hy, hr, 0, 7); c.fill();
    c.fillStyle = belly; c.beginPath(); c.ellipse(hx + hr * 0.45, hy + hr * 0.35, hr * 0.42, hr * 0.32, 0, 0, 7); c.fill();
    c.fillStyle = dark; c.beginPath(); c.arc(hx - hr * 0.35, hy - hr * 0.85, earR, 0, 7); c.fill();
    c.fillStyle = "#0b0a10"; c.beginPath(); c.arc(hx + hr * 0.3, hy - hr * 0.2, 1.9, 0, 7); c.fill();
    c.beginPath(); c.arc(hx + hr * 0.95, hy + hr * 0.15, 2.4, 0, 7); c.fill();
    c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 0.8; c.beginPath();
    c.moveTo(hx + hr * 0.8, hy + hr * 0.3); c.lineTo(hx + hr * 1.6, hy + hr * 0.1); c.moveTo(hx + hr * 0.8, hy + hr * 0.4); c.lineTo(hx + hr * 1.6, hy + hr * 0.5); c.stroke();
    if (worn.scarf) { c.fillStyle = "#2ed3c6"; c.fillRect(hx - hr * 0.9, hy + hr * 0.55, hr * 1.4, 5); c.fillStyle = "#ff5fa2"; c.fillRect(hx - hr * 0.5, hy + hr * 0.55, 4, 5); c.fillRect(hx, hy + hr * 0.55, 4, 5); c.fillStyle = "#2ed3c6"; c.fillRect(hx - hr * 0.9, hy + hr * 0.55, 5, 13); }
    if (worn.sunglasses) { c.fillStyle = "#a47bff"; c.fillRect(hx + hr * 0.05, hy - hr * 0.42, hr * 0.62, hr * 0.38); c.fillStyle = "#0b0a10"; c.fillRect(hx + hr * 0.1, hy - hr * 0.37, hr * 0.52, hr * 0.28); }
    else if (worn.goggles) { c.strokeStyle = "#2ed3c6"; c.lineWidth = 2.5; c.beginPath(); c.arc(hx + hr * 0.33, hy - hr * 0.2, hr * 0.32, 0, 7); c.stroke(); c.fillStyle = "rgba(180,240,255,0.4)"; c.fill(); c.beginPath(); c.moveTo(hx + hr * 0.02, hy - hr * 0.25); c.lineTo(hx - hr * 0.9, hy - hr * 0.3); c.stroke(); }
    if (worn.beanie) { c.fillStyle = "#ff5fa2"; c.beginPath(); c.arc(hx, hy - hr * 0.35, hr * 0.85, Math.PI, 0); c.fill(); c.fillStyle = "#efeaf6"; c.fillRect(hx - hr * 0.9, hy - hr * 0.45, hr * 1.8, 4); c.beginPath(); c.arc(hx, hy - hr * 1.25, 3.5, 0, 7); c.fill(); }
    else if (worn.chef) { c.fillStyle = "#fff"; c.fillRect(hx - hr * 0.6, hy - hr * 1.5, hr * 1.2, hr * 0.8); c.beginPath(); c.arc(hx - hr * 0.35, hy - hr * 1.6, hr * 0.42, 0, 7); c.arc(hx + hr * 0.35, hy - hr * 1.6, hr * 0.42, 0, 7); c.fill(); }
    else if (worn.gradcap) { c.fillStyle = "#15121e"; c.fillRect(hx - hr * 0.55, hy - hr * 1.05, hr * 1.1, hr * 0.35); c.beginPath(); c.moveTo(hx - hr * 1.05, hy - hr * 1.1); c.lineTo(hx, hy - hr * 1.45); c.lineTo(hx + hr * 1.05, hy - hr * 1.1); c.lineTo(hx, hy - hr * 0.8); c.fill(); c.strokeStyle = "#ff5fa2"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(hx, hy - hr * 1.12); c.lineTo(hx + hr * 0.95, hy - hr * 0.95); c.lineTo(hx + hr * 0.95, hy - hr * 0.55); c.stroke(); }
    else if (worn.crown) { c.fillStyle = "#ffb347"; c.beginPath(); c.moveTo(hx - hr * 0.6, hy - hr * 0.75); c.lineTo(hx - hr * 0.6, hy - hr * 1.35); c.lineTo(hx - hr * 0.3, hy - hr); c.lineTo(hx, hy - hr * 1.45); c.lineTo(hx + hr * 0.3, hy - hr); c.lineTo(hx + hr * 0.6, hy - hr * 1.35); c.lineTo(hx + hr * 0.6, hy - hr * 0.75); c.fill(); }
    c.restore();
    return { L, H };
  }

  /* ---------- 3D season (the playable part) ---------- */
  const T3 = window.THREE;
  const glc = $("og-3d");
  const ARENA = 66;
  let S = null, keys = {}, running = false, lastT = 0, R3 = null;
  const stick = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 };
  let look = null, touchMode = matchMedia("(pointer: coarse)").matches;
  const lerpAngle = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

  // Water layout per habitat: lakes are ellipses, rivers are sine-wave channels
  const WATER = {
    snow:   { shape: "lake",  rx: 26, rz: 18, cx: 10, cz: 6,  color: 0x6fb7d8, op: 0.78, deep: 0x1d3f63, vis: 45, cold: true },
    desert: { shape: "river", w: 5,  a: 6,  p: 16, color: 0x58c6e0, op: 0.75, deep: 0x1e5566, vis: 40 },
    fast:   { shape: "river", w: 11, a: 7,  p: 24, color: 0x6fd0e4, op: 0.72, deep: 0x154a64, vis: 40, flow: 4.2 },
    slow:   { shape: "river", w: 15, a: 13, p: 18, color: 0x6f9f74, op: 0.82, deep: 0x23402f, vis: 28 },
    murky:  { shape: "lake",  rx: 44, rz: 36, cx: 0,  cz: 0,  color: 0x8a6a3e, op: 0.94, deep: 0x3a2a18, vis: 9, murky: true },
    lake:   { shape: "lake",  rx: 50, rz: 42, cx: 0,  cz: 0,  color: 0x4fb8dc, op: 0.75, deep: 0x163a7a, vis: 55 },
  };
  const LAND = {
    snow:   { ground: 0xeef1fb, ground2: 0xcfd6ee, sky: 0xbfc8ee, fog: 0xd9def5 },
    desert: { ground: 0xdca867, ground2: 0xc28a4a, sky: 0xffb58a, fog: 0xf5c9a0 },
    fast:   { ground: 0x4f8f4f, ground2: 0x6b7f5a, sky: 0x9bd8f0, fog: 0xc8eaf5 },
    slow:   { ground: 0x5f8f45, ground2: 0x7a8f50, sky: 0xc8e0a8, fog: 0xd8e8c0 },
    murky:  { ground: 0x6b7a3a, ground2: 0x7a6440, sky: 0xc9b089, fog: 0xc0aa88 },
    lake:   { ground: 0x4f9f55, ground2: 0x6f8f4a, sky: 0x8fd0f0, fog: 0xc0e4f5 },
  };
  const PREDS = {
    snow: ["eagle", "coyote"], desert: ["eagle", "coyote"], fast: ["eagle", "logs"],
    slow: ["eagle", "gator"], murky: ["gator"], lake: ["eagle", "coyote"],
  };
  const FOODS = {
    trout:    { name: "trout",    color: 0xff8fb0, size: 1.0, energy: 16, water: true },
    minnow:   { name: "minnow",   color: 0xc9d6e8, size: 0.6, energy: 9,  water: true },
    catfish:  { name: "catfish",  color: 0x4a3a2a, size: 1.2, energy: 22, water: true, bottom: true },
    crayfish: { name: "crayfish", color: 0xff5a3a, size: 0.8, energy: 12, crawl: true },
    golden:   { name: "golden fish", color: 0xffd23f, size: 1.0, energy: 40, water: true, rare: true },
  };
  const MENU = {
    snow:   { trout: 10, minnow: 8 },
    desert: { crayfish: 12, minnow: 8 },
    fast:   { trout: 14, minnow: 8 },
    slow:   { catfish: 7, minnow: 10, crayfish: 6 },
    murky:  { catfish: 10, crayfish: 8, minnow: 6 },
    lake:   { trout: 14, minnow: 10, crayfish: 4 },
  };
  const PLACE = {
    snow: "ice cave", desert: "old cottonwood", fast: "waterfall rock",
    slow: "beaver lodge", murky: "sunken boat", lake: "otter slide",
  };
  const YEARS = {
    good:   { name: "Good year",   icon: "sun",   food: 1.35, drain: 0.8, eat: -1, other: -1, pred: 1.4, surv: 0.1 },
    normal: { name: "Normal year", icon: "water", food: 1,    drain: 1,   eat: 0,  other: 0,  pred: 1,   surv: 0 },
    hard:   { name: "Hard year",   icon: "storm", food: 0.6,  drain: 1.3, eat: 2,  other: 1,  pred: 0.7, surv: -0.1 },
  };
  const YEAR_TEXT = {
    good: { snow: "A mild winter. Fish are easy to find.", desert: "Rainy spring! The river runs full.", fast: "Gentle runoff and lots of trout.", slow: "A wet year. The marsh is full of food.", murky: "Clearer water this year. Fish are plentiful.", lake: "A warm spring brought lots of fish." },
    hard: { snow: "A long, bitter winter. Fish are scarce.", desert: "Drought! The river is low and food is scarce.", fast: "Spring floods make the rapids wild.", slow: "A dry summer shrank the marsh.", murky: "An algae bloom left few fish.", lake: "A cold spring means fewer fish." },
  };
  const ALT_FOOD = { snow: ["trout", "minnow"], desert: ["crayfish", "minnow"], fast: ["trout", "minnow"], slow: ["catfish", "crayfish", "minnow"], murky: ["catfish", "crayfish"], lake: ["trout", "minnow", "crayfish"] };
  const BASE_N = { trout: 4, minnow: 6, catfish: 3, crayfish: 5 };
  function planSeason() {
    const key = G.gen + ":" + G.hab;
    if (G.plan && G.plan.key === key) return G.plan;
    const repeat = (G.habSeasons[G.hab] || 0) > 0, r = Math.random();
    const year = !repeat ? "normal" : r < 0.3 ? "good" : r < 0.62 ? "normal" : "hard";
    G.plan = { key, year, tasks: makeTasks(G.hab, year, repeat) };
    return G.plan;
  }
  const yr = () => YEARS[(G.plan && G.plan.year) || "normal"];
  function makeTasks(hab, year = "normal", repeat = false) {
    const L = PLACE[hab];
    let t = {
      snow:   [["eat", "trout", 4], ["dodge", "eagle", 2], ["visit", L, 1]],
      desert: [["eat", "crayfish", 5], ["escape", "coyote", 1], ["visit", L, 1]],
      fast:   [["eat", "trout", 4], ["under", "logs", 3], ["visit", L, 1]],
      slow:   [["eat", "catfish", 2], ["escape", "alligator", 1], ["visit", L, 1]],
      murky:  [["eat", "catfish", 3], ["escape", "alligator", 1], ["visit", L, 1]],
      lake:   [["eat", "trout", 4], ["friends", "otter friends", 2], ["dodge", "eagle", 2]],
    }[hab];
    const label = ([k, what, n]) => k === "eat" ? `Eat ${n} ${what}` : k === "dodge" ? `Dodge ${n} ${what} attacks` : k === "escape" ? `Escape the ${what}` :
      k === "under" ? `Dive under ${n} logs` : k === "friends" ? `Play with ${n} otter friends` : `Find the ${what}`;
    const Y = YEARS[year];
    if (repeat) t = t.map(x => {
      if (x[0] === "eat" && Math.random() < 0.6) { const opts = ALT_FOOD[hab].filter(f => f !== x[1]); const f = opts[Math.floor(Math.random() * opts.length)]; return ["eat", f, BASE_N[f]]; }
      if (x[0] === "visit" && Math.random() < 0.4) return ["treasure", "sparkly treasure", 2];
      return x;
    });
    if (!G.opts.preds) t = t.map(x => ["dodge", "escape", "under"].includes(x[0]) ? ["treasure", "sparkly treasure", 1] : x);
    t = t.map(x => x[0] === "eat" ? ["eat", x[1], Math.max(2, x[2] + Y.eat)] : ["dodge", "under", "friends"].includes(x[0]) ? [x[0], x[1], clamp(x[2] + Y.other, 1, 3)] : x);
    t.push(G.gen % 2 ? ["den", "den", 3] : ["slide", "slide", 2]);
    const slideWord = hab === "snow" ? "snow slide" : "mud slide";
    const lab = x => x[0] === "treasure" ? (x[2] > 1 ? `Grab ${x[2]} sparkly treasures` : "Grab a sparkly treasure") :
      x[0] === "den" ? `Line your den with ${x[2]} bundles of grass` : x[0] === "slide" ? `Slide down the ${slideWord} ${x[2]} times` : label(x);
    return t.map(x => ({ kind: x[0], what: x[1], need: x[2], have: 0, label: lab(x) }));
  }

  // Signed distance to the shore: negative in water
  function sdf(x, z) {
    const w = WATER[G.hab];
    if (w.shape === "lake") { const dx = (x - w.cx) / w.rx, dz = (z - w.cz) / w.rz; return (Math.sqrt(dx * dx + dz * dz) - 1) * Math.min(w.rx, w.rz); }
    return Math.abs(z - w.a * Math.sin(x / w.p)) - w.w;
  }
  const isWater = (x, z) => sdf(x, z) < 0;
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  function groundY(x, z) {
    const d = sdf(x, z), r = Math.max(Math.abs(x), Math.abs(z));
    const deep = -Math.min(4.2, 0.6 - Math.min(d, 0) * 0.55);
    const land = 0.35 + Math.min(Math.max(d, 0), 3) * 0.05 + Math.max(0, r - 56) * 0.35 + Math.sin(x * 0.21) * Math.cos(z * 0.17) * 0.25;
    return lerp(deep, land, smooth(-2.5, 1.5, d));
  }
  function randLand(minD = 4) { for (let i = 0; i < 200; i++) { const x = rand(-60, 60), z = rand(-60, 60); if (sdf(x, z) > minD) return [x, z]; } return [50, 50]; }
  function randWater(minD = 1.5) { for (let i = 0; i < 300; i++) { const x = rand(-60, 60), z = rand(-60, 60); if (sdf(x, z) < -minD) return [x, z]; } return [0, 0]; }
  function shorePoint() { for (let i = 0; i < 400; i++) { const x = rand(-58, 58), z = rand(-58, 58), d = sdf(x, z); if (d > 1.5 && d < 4 && Math.hypot(x, z) > 25) return [x, z]; } return randLand(); }

  /* ----- Mesh builders ----- */
  const M = (c, o = {}) => new T3.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...o });
  const ball = (r, c, sx = 1, sy = 1, sz = 1) => { const m = new T3.Mesh(new T3.SphereGeometry(r, 22, 16), M(c)); m.scale.set(sx, sy, sz); return m; };
  const lathe = (pts, seg = 22) => new T3.LatheGeometry(pts.map(([r, y]) => new T3.Vector2(r, y)), seg);
  function buildOtter(t, worn = {}, plastic = 0) {
    const g = new T3.Group(), body = new T3.Group(); g.add(body);
    const fur = clamp(t.fur + plastic, 0, 100), s = 0.75 + t.size / 100 * 0.6, puff = 1 + fur / 100 * 0.25;
    const furC = 0x7a4a2c, belly = 0xd2a878, dark = 0x4a2b18;
    // Sleek torpedo-shaped body with a soft, lighter belly
    const bg = lathe([[0.001, -1.15], [0.2, -1.05], [0.36, -0.8], [0.46, -0.4], [0.5, 0], [0.47, 0.4], [0.38, 0.75], [0.27, 1.0], [0.001, 1.12]], 26);
    bg.rotateX(Math.PI / 2);
    const cols = [], cF = new T3.Color(furC), cBl = new T3.Color(belly), tmp = new T3.Color(), bp = bg.attributes.position;
    for (let i = 0; i < bp.count; i++) { const k = smooth(0.05, 0.38, -bp.getY(i)); tmp.copy(cF).lerp(cBl, k); cols.push(tmp.r, tmp.g, tmp.b); }
    bg.setAttribute("color", new T3.Float32BufferAttribute(cols, 3));
    const bm = new T3.Mesh(bg, new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })); bm.scale.set(puff, 0.9 * puff, 1); body.add(bm);
    const head = new T3.Group(); head.position.set(0, 0.3, 1.15); body.add(head);
    const hr = 0.34 + t.brain / 100 * 0.12;
    head.add(ball(hr, furC, 1, 0.84, 1.1));
    const muz = ball(hr * 0.58, belly, 1.15, 0.72, 0.9); muz.position.set(0, -hr * 0.28, hr * 0.62); head.add(muz);
    const gloss = new T3.MeshStandardMaterial({ color: 0x0b0a10, roughness: 0.25 });
    const nose = new T3.Mesh(new T3.SphereGeometry(0.075, 14, 10), gloss); nose.scale.set(1.35, 0.8, 0.9); nose.position.set(0, -hr * 0.12, hr * 1.12); head.add(nose);
    const wl = [];
    [-1, 1].forEach(sd => {
      const eye = new T3.Mesh(new T3.SphereGeometry(0.062, 14, 10), gloss); eye.position.set(sd * hr * 0.42, hr * 0.17, hr * 0.8); head.add(eye);
      const hi = new T3.Mesh(new T3.SphereGeometry(0.018, 8, 6), new T3.MeshBasicMaterial({ color: 0xffffff })); hi.position.set(sd * hr * 0.42 + 0.02, hr * 0.17 + 0.03, hr * 0.8 + 0.05); head.add(hi);
      const ear = ball(0.075 + t.ext / 100 * 0.08, dark, 1, 0.8, 0.6); ear.position.set(sd * hr * 0.72, hr * 0.52, -hr * 0.12); head.add(ear);
      for (let i = 0; i < 3; i++) wl.push(sd * hr * 0.45, -hr * 0.25, hr * 0.9, sd * hr * 1.35, -hr * 0.3 + (i - 1) * 0.07, hr * 0.75);
    });
    const wg = new T3.BufferGeometry(); wg.setAttribute("position", new T3.Float32BufferAttribute(wl, 3));
    head.add(new T3.LineSegments(wg, new T3.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })));
    const tl = 0.9 + t.ext / 100 * 0.9;
    const tg = lathe([[0.001, 0], [0.24, 0.04], [0.21, 0.3 * tl], [0.13, 0.7 * tl], [0.001, tl]], 16); tg.rotateX(-Math.PI / 2);
    const tail = new T3.Mesh(tg, M(dark, { roughness: 0.75 })); tail.position.set(0, -0.02, -0.98); tail.rotation.x = 0.12; body.add(tail); g.userData.tail = tail;
    const legs = [];
    [[-0.3, 0.55], [0.3, 0.55], [-0.3, -0.55], [0.3, -0.55]].forEach(([x, z]) => {
      const lg = new T3.Group(); lg.position.set(x, -0.25, z);
      const shin = new T3.Mesh(new T3.CylinderGeometry(0.1, 0.09, 0.36, 10), M(dark)); shin.position.y = -0.16; lg.add(shin);
      const foot = ball(0.11, dark, 1, 0.45, 1.4); foot.position.set(0, -0.35, 0.05); lg.add(foot);
      body.add(lg); legs.push(lg);
    });
    g.userData.legs = legs;
    // Outfits
    if (worn.beanie) { const b = new T3.Mesh(new T3.SphereGeometry(hr * 1.02, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xff5fa2)); b.position.y = hr * 0.25; head.add(b); const pom = ball(0.09, 0xefeaf6); pom.position.y = hr * 1.3; head.add(pom); }
    else if (worn.chef) { const c = new T3.Mesh(new T3.CylinderGeometry(hr * 0.6, hr * 0.55, hr * 0.8, 14), M(0xffffff)); c.position.y = hr * 1.1; head.add(c); const p = ball(hr * 0.65, 0xffffff, 1, 0.6, 1); p.position.y = hr * 1.55; head.add(p); }
    else if (worn.gradcap) { const c = new T3.Mesh(new T3.BoxGeometry(hr * 1.9, 0.06, hr * 1.9), M(0x15121e)); c.position.y = hr * 1.05; c.rotation.y = Math.PI / 4; head.add(c); const k = new T3.Mesh(new T3.CylinderGeometry(hr * 0.55, hr * 0.6, hr * 0.4, 12), M(0x15121e)); k.position.y = hr * 0.85; head.add(k); }
    else if (worn.crown) { const c = new T3.Mesh(new T3.CylinderGeometry(hr * 0.55, hr * 0.5, hr * 0.45, 8, 1, true), M(0xffb347, { side: T3.DoubleSide })); c.position.y = hr * 1.05; head.add(c); }
    if (worn.goggles) { [-1, 1].forEach(sd => { const r = new T3.Mesh(new T3.TorusGeometry(0.1, 0.03, 8, 16), M(0x2ed3c6)); r.position.set(sd * hr * 0.45, hr * 0.2, hr * 0.9); head.add(r); }); }
    else if (worn.sunglasses) { const sg = new T3.Mesh(new T3.BoxGeometry(hr * 1.4, 0.12, 0.05), M(0x0b0a10)); sg.position.set(0, hr * 0.2, hr * 0.92); head.add(sg); }
    if (worn.scarf) { const sc = new T3.Mesh(new T3.TorusGeometry(hr * 0.8, 0.09, 8, 20), M(0x2ed3c6)); sc.position.set(0, 0.15, 0.85); sc.rotation.x = Math.PI / 2.3; body.add(sc); }
    if (worn.labcoat) { const lc = new T3.Mesh(new T3.CylinderGeometry(0.52 * puff, 0.55 * puff, 1.1, 14, 1, true), M(0xf4f2fa, { side: T3.DoubleSide })); lc.rotation.x = Math.PI / 2; lc.position.z = 0.25; lc.scale.set(1, 1, 0.92); body.add(lc); }
    g.scale.setScalar(s); g.userData.scale = s;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    return g;
  }
  function buildFish(f) {
    const g = new T3.Group(), mat = M(f.color, { roughness: f.crawl ? 0.6 : 0.35, metalness: f.rare ? 0.5 : 0.1 });
    if (f.crawl) {
      const b = new T3.Mesh(new T3.SphereGeometry(0.25, 16, 12), mat); b.scale.set(1, 0.55, 1.3); g.add(b);
      for (let i = 0; i < 3; i++) { const seg = new T3.Mesh(new T3.SphereGeometry(0.17 - i * 0.03, 12, 8), mat); seg.scale.set(1, 0.6, 1); seg.position.z = -0.3 - i * 0.18; g.add(seg); }
      [-1, 1].forEach(sd => { const cl = new T3.Mesh(new T3.SphereGeometry(0.13, 12, 8), mat); cl.scale.set(0.8, 0.5, 1.4); cl.position.set(sd * 0.25, 0, 0.42); cl.rotation.y = -sd * 0.4; g.add(cl); });
    } else {
      const b = new T3.Mesh(new T3.SphereGeometry(0.3, 18, 12), mat); b.scale.set(0.55, 0.8, 1.55); g.add(b);
      const tail = new T3.Mesh(new T3.ConeGeometry(0.26, 0.42, 3), mat); tail.rotation.x = Math.PI / 2; tail.scale.set(1, 0.25, 1); tail.position.z = -0.16;
      const pivot = new T3.Group(); pivot.position.z = -0.44; pivot.add(tail); g.add(pivot); g.userData.tail = pivot;
      const fin = new T3.Mesh(new T3.ConeGeometry(0.12, 0.3, 3), mat); fin.scale.set(0.25, 1, 1); fin.position.set(0, 0.26, -0.05); g.add(fin);
      const eye = new T3.Mesh(new T3.SphereGeometry(0.04, 8, 6), new T3.MeshBasicMaterial({ color: 0x0b0a10 })); eye.position.set(0.13, 0.06, 0.32); g.add(eye); const eye2 = eye.clone(); eye2.position.x = -0.13; g.add(eye2);
      if (f.rare) { const glow = new T3.Mesh(new T3.SphereGeometry(0.75, 14, 10), new T3.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.25 })); g.add(glow); }
    }
    g.scale.setScalar(f.size * 1.2);
    return g;
  }
  const GREENS = [0x2f7a45, 0x3a8a4a, 0x2a6b3f, 0x4a9a50];
  function tree(x, z, snowy, h = rand(4, 7)) {
    const g = new T3.Group(), y = groundY(x, z);
    const tr = new T3.Mesh(new T3.CylinderGeometry(0.2, 0.32, 1.7, 9), M(0x5a3d2b)); tr.position.y = 0.85; g.add(tr);
    if (!snowy && Math.random() < 0.45) {
      const leaf = M(GREENS[Math.floor(Math.random() * GREENS.length)], { flatShading: true, roughness: 0.9 });
      [[0, 2.9, 0, 1.7], [0.9, 2.4, 0.3, 1.2], [-0.8, 2.5, -0.2, 1.25], [0.1, 3.6, -0.3, 1.15]].forEach(([dx, dy, dz, r]) => { const l = new T3.Mesh(new T3.IcosahedronGeometry(r * rand(0.9, 1.1), 1), leaf); l.position.set(dx, dy * h / 5.5, dz); g.add(l); });
    } else {
      const col = snowy ? 0x3f6a5a : GREENS[Math.floor(Math.random() * GREENS.length)];
      for (let i = 0; i < 4; i++) { const c = new T3.Mesh(new T3.ConeGeometry(1.9 - i * 0.42, h * 0.36, 12), M(col, { flatShading: true })); c.position.y = 1.3 + i * h * 0.19 + h * 0.17; c.rotation.y = i; g.add(c); }
      if (snowy) { for (let i = 0; i < 4; i++) { const cap = new T3.Mesh(new T3.ConeGeometry(0.9 - i * 0.18, 0.5, 12), M(0xffffff)); cap.position.y = 1.3 + i * h * 0.19 + h * 0.17 + h * 0.13; g.add(cap); } }
    }
    g.rotation.y = rand(0, 6); g.position.set(x, y, z); return g;
  }
  function cactus(x, z) {
    const g = new T3.Group(), mat = M(0x3f8f5a);
    const m = new T3.Mesh(new T3.CylinderGeometry(0.35, 0.4, 3.2, 8), mat); m.position.y = 1.6; g.add(m);
    [-1, 1].forEach(sd => { const a = new T3.Mesh(new T3.CylinderGeometry(0.22, 0.22, 1.2, 8), mat); a.position.set(sd * 0.7, 1.9 + sd * 0.3, 0); g.add(a); const j = new T3.Mesh(new T3.CylinderGeometry(0.2, 0.2, 0.7, 8), mat); j.rotation.z = Math.PI / 2; j.position.set(sd * 0.4, 1.4 + sd * 0.3, 0); g.add(j); });
    g.position.set(x, groundY(x, z), z); return g;
  }
  function rock(x, z, s = rand(0.6, 1.6)) { const r = new T3.Mesh(new T3.DodecahedronGeometry(s, 0), M(0x8a8494)); r.position.set(x, groundY(x, z) + s * 0.3, z); r.rotation.set(rand(0, 3), rand(0, 3), 0); return r; }
  function landmark(hab, x, z) {
    const g = new T3.Group(), y = groundY(x, z);
    if (hab === "snow") { const c = new T3.Mesh(new T3.SphereGeometry(3.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), M(0xdff3ff)); g.add(c); const d = new T3.Mesh(new T3.CircleGeometry(1.3, 16), M(0x2a3a5a)); d.position.set(0, 1.1, 3.1); g.add(d); }
    else if (hab === "desert") { g.add(new T3.Mesh(new T3.CylinderGeometry(0.6, 0.9, 5, 8), M(0x6b4a2b))); for (let i = 0; i < 5; i++) { const l = ball(rand(1.6, 2.4), 0x6f9f3a); l.position.set(rand(-1.5, 1.5), 5 + rand(-0.5, 1), rand(-1.5, 1.5)); g.add(l); } g.children[0].position.y = 2.5; }
    else if (hab === "fast") { const r = new T3.Mesh(new T3.DodecahedronGeometry(3, 0), M(0x7a7486)); r.position.y = 2; g.add(r); const fall = new T3.Mesh(new T3.PlaneGeometry(2.4, 4), new T3.MeshBasicMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.8, side: T3.DoubleSide })); fall.position.set(0, 2, 2.6); g.add(fall); }
    else if (hab === "slow") {
      // Beaver lodge: a low, lumpy dome of mud and sticks at the water's edge, with a food cache of branches nearby
      const dome = new T3.IcosahedronGeometry(1, 3), dp = dome.attributes.position;
      for (let i = 0; i < dp.count; i++) { const k = 1 + (Math.random() - 0.5) * 0.18; dp.setXYZ(i, dp.getX(i) * k, Math.max(dp.getY(i), -0.2) * k, dp.getZ(i) * k); }
      dome.computeVertexNormals();
      const mud = new T3.Mesh(dome, M(0x4f3a28, { flatShading: true, roughness: 1 })); mud.scale.set(3.4, 2.4, 3.0); mud.position.y = -0.35; g.add(mud);
      const up = new T3.Vector3(0, 1, 0), tmp = new T3.Vector3(), q = new T3.Quaternion();
      const stickMats = [M(0xc8b48a, { roughness: 0.9 }), M(0x6b4a30, { roughness: 0.9 }), M(0x8a6a48, { roughness: 0.9 })];
      for (let i = 0; i < 110; i++) {
        const th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * 0.95);                 // upper part of the dome
        const nx = Math.sin(ph) * Math.cos(th), ny = Math.cos(ph), nz = Math.sin(ph) * Math.sin(th);
        const px = nx * 3.4, py = ny * 2.4 - 0.35, pz = nz * 3.0;
        const len = rand(0.9, 2.4), st = new T3.Mesh(new T3.CylinderGeometry(rand(0.035, 0.075), rand(0.05, 0.09), len, 6), stickMats[i % 3]);
        const n = new T3.Vector3(nx / 3.4, ny / 2.4, nz / 3.0).normalize();
        const dir = tmp.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).cross(n).normalize();
        q.setFromUnitVectors(up, dir); st.quaternion.copy(q);
        st.position.set(px + n.x * 0.06, py + n.y * 0.06, pz + n.z * 0.06); g.add(st);
      }
      for (let i = 0; i < 7; i++) {                                                                   // a few branches poking out of the top
        const br = new T3.Mesh(new T3.CylinderGeometry(0.04, 0.07, rand(1.2, 2), 6), stickMats[1]);
        br.position.set(rand(-1, 1), 1.95, rand(-0.9, 0.9)); br.rotation.set(rand(-0.9, 0.9), rand(0, 6), rand(-0.9, 0.9)); g.add(br);
      }
      for (let i = 0; i < 14; i++) {                                                                  // food cache of cut branches in the water
        const br = new T3.Mesh(new T3.CylinderGeometry(0.05, 0.06, rand(1.4, 2.6), 6), stickMats[i % 3]);
        br.position.set(rand(3.0, 5.0), -0.05 + rand(-0.05, 0.12), rand(-1.6, 1.6)); br.rotation.set(Math.PI / 2 + rand(-0.3, 0.3), rand(0, 6), rand(-0.2, 0.2)); g.add(br);
        if (i % 3 === 0) { const leaf = new T3.Mesh(new T3.IcosahedronGeometry(0.25, 0), M(0x5f8a3a, { flatShading: true })); leaf.position.copy(br.position).add(new T3.Vector3(0, 0.1, 0)); g.add(leaf); }
      }
    }
    else if (hab === "murky") { const hull = new T3.Mesh(new T3.BoxGeometry(2.4, 1, 5), M(0x6b4a2b)); hull.rotation.set(0.25, 0.4, 0.2); g.add(hull); }
    else { const sl = new T3.Mesh(new T3.BoxGeometry(2.2, 0.3, 8), M(0x8a6440)); sl.rotation.x = 0.35; sl.position.y = 1.4; g.add(sl); }
    g.position.set(x, y, z); return g;
  }
  // Den: an earthen bank burrow under tree roots, like the old beaver or muskrat burrows river otters move into
  function denMesh(hab) {
    const g = new T3.Group(), earth = hab === "snow" ? 0xeef4ff : hab === "desert" ? 0xa8784a : 0x5a3f2a;
    const dome = new T3.IcosahedronGeometry(1, 2), dp = dome.attributes.position;
    for (let i = 0; i < dp.count; i++) { const x = dp.getX(i), y = dp.getY(i), z = dp.getZ(i), k = 1 + 0.07 * Math.sin(x * 5.1 + z * 2.3) * Math.cos(z * 4.3 - y * 3.1); dp.setXYZ(i, x * k, Math.max(y, -0.3) * k, z * k); }   // same bump for shared corners, so no cracks
    dome.computeVertexNormals();
    const mound = new T3.Mesh(dome, M(earth, { roughness: 1 })); mound.scale.set(2.6, 1.8, 2.4); mound.position.y = 0.35; g.add(mound);
    const hole = new T3.Mesh(new T3.CircleGeometry(0.75, 18), new T3.MeshBasicMaterial({ color: 0x120c08 })); hole.scale.y = 0.85; hole.position.set(0, 0.85, 2.2); hole.rotation.x = -0.3; g.add(hole);
    const root = M(0x4a3020, { roughness: 0.9 });
    for (let i = 0; i < 6; i++) { const r = new T3.Mesh(new T3.TorusGeometry(rand(0.9, 1.5), 0.07, 5, 10, Math.PI * rand(0.5, 0.8)), root); r.position.set(rand(-1, 1), rand(1.0, 1.5), rand(1.4, 2.1)); r.rotation.set(rand(-0.4, 0.4), rand(-0.6, 0.6), rand(0, 3)); g.add(r); }
    if (hab !== "desert") { const tr = tree(0, 0, hab === "snow", 6); tr.position.set(0.4, 0, -1.2); g.add(tr); }
    const lining = [], straw = M(0xd8c070, { roughness: 1 });
    for (let i = 0; i < 3; i++) { const b = beddingMesh(true, straw); b.position.set((i - 1) * 0.45, 0.6, 2.3); b.scale.setScalar(0.75); b.visible = false; g.add(b); lining.push(b); }
    g.userData.lining = lining; return g;
  }
  function beddingMesh(bare, mat = M(0xcdbb5f, { roughness: 1 })) {
    const g = new T3.Group();
    for (let i = 0; i < 9; i++) { const bl = new T3.Mesh(new T3.CylinderGeometry(0.02, 0.035, 1, 4), mat); bl.position.set(rand(-0.12, 0.12), 0.18, 0); bl.rotation.set(rand(-0.25, 0.25), 0, Math.PI / 2 + rand(-0.3, 0.3)); g.add(bl); }
    const band = new T3.Mesh(new T3.TorusGeometry(0.11, 0.035, 5, 10), M(0x6b4a2b)); band.rotation.y = Math.PI / 2; band.position.y = 0.18; g.add(band);
    if (!bare) { const ring = new T3.Mesh(new T3.TorusGeometry(0.75, 0.035, 6, 24), new T3.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.85 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; g.add(ring); g.userData.ring = ring; }
    return g;
  }
  // Slide: a slick chute worn into the bank, following the ground down into the water
  function slideMesh(pts, hab) {
    const g = new T3.Group(), mat = M(hab === "snow" ? 0xf6faff : 0x4a3220, { roughness: hab === "snow" ? 0.25 : 0.3, metalness: 0.05 }), rim = M(hab === "snow" ? 0xdfe8f6 : 0x6b4a30, { roughness: 1 });
    // A raised bank at the top, so there's a real drop
    const bank = new T3.Mesh(new T3.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(hab === "snow" ? 0xeef4ff : 0x6b4a30, { flatShading: true, roughness: 1 }));
    bank.scale.set(2.6, 2.0, 2.6); bank.position.set(pts[0][0], pts[0][1] - 1.95, pts[0][2]); g.add(bank);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
      const seg = new T3.Group(); seg.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      seg.rotation.order = "YXZ"; seg.rotation.y = Math.atan2(dx, dz); seg.rotation.x = -Math.atan2(dy, Math.hypot(dx, dz));
      const strip = new T3.Mesh(new T3.BoxGeometry(1.7, 0.12, len + 0.08), mat); seg.add(strip);
      [-1, 1].forEach(sd => { const r = new T3.Mesh(new T3.BoxGeometry(0.25, 0.3, len + 0.08), rim); r.position.set(sd * 0.95, 0.08, 0); seg.add(r); });
      g.add(seg);
    }
    return g;
  }
  function eagleMesh() {
    const g = new T3.Group(), br = M(0x3b2a1e);
    g.add(ball(0.5, 0x3b2a1e, 1, 0.8, 2));
    const head = ball(0.35, 0xffffff); head.position.set(0, 0.2, 0.95); g.add(head);
    const beak = new T3.Mesh(new T3.ConeGeometry(0.12, 0.35, 6), M(0xffb347)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.15, 1.35); g.add(beak);
    const wings = [-1, 1].map(sd => { const w = new T3.Mesh(new T3.BoxGeometry(3, 0.08, 1.1), br); w.position.x = sd * 1.6; const p = new T3.Group(); p.add(w); g.add(p); return p; });
    g.userData.wings = wings; g.scale.setScalar(1.3); return g;
  }
  function coyoteMesh() {
    const g = new T3.Group(), c = 0xb08a5a;
    g.add(ball(0.5, c, 1, 0.9, 2.1));
    const head = ball(0.4, c, 0.9, 0.9, 1.2); head.position.set(0, 0.45, 1.2); g.add(head);
    const snout = new T3.Mesh(new T3.ConeGeometry(0.22, 0.6, 8), M(c)); snout.rotation.x = Math.PI / 2; snout.position.set(0, 0.38, 1.7); g.add(snout);
    [-1, 1].forEach(sd => { const e = new T3.Mesh(new T3.ConeGeometry(0.13, 0.35, 6), M(0x8a6a40)); e.position.set(sd * 0.22, 0.85, 1.05); g.add(e); });
    const legs = [[-0.3, 0.7], [0.3, 0.7], [-0.3, -0.7], [0.3, -0.7]].map(([x, z]) => { const l = new T3.Mesh(new T3.CylinderGeometry(0.1, 0.1, 0.9, 6), M(0x8a6a40)); l.position.set(x, -0.6, z); g.add(l); return l; });
    const tail = new T3.Mesh(new T3.ConeGeometry(0.2, 1, 8), M(0x8a6a40)); tail.rotation.x = -Math.PI / 1.6; tail.position.set(0, 0.1, -1.4); g.add(tail);
    g.userData.legs = legs; g.scale.setScalar(1.25); return g;
  }
  function gatorMesh() {
    const g = new T3.Group(), c = 0x3f5a2f;
    g.add(ball(0.5, c, 1.1, 0.5, 3.2));
    const jaw = new T3.Mesh(new T3.BoxGeometry(0.7, 0.25, 1.4), M(c)); jaw.position.set(0, 0, 2.1); g.add(jaw);
    [-1, 1].forEach(sd => { const e = ball(0.13, 0xd8e04a); e.position.set(sd * 0.25, 0.28, 1.4); g.add(e); });
    const tail = new T3.Mesh(new T3.ConeGeometry(0.4, 2.6, 6), M(c)); tail.rotation.x = -Math.PI / 2; tail.position.z = -2.6; g.add(tail);
    g.scale.setScalar(1.3); return g;
  }
  function treasureMesh(tr) {
    const g = new T3.Group(), col = new T3.Color(tr.color);
    const mat = new T3.MeshPhongMaterial({ color: col, emissive: col.clone().multiplyScalar(0.35), shininess: 90, flatShading: true });
    const geo = tr.shape === "crystal" ? new T3.OctahedronGeometry(0.55, 0) : tr.shape === "gem" ? new T3.OctahedronGeometry(0.5, 0) : tr.shape === "fossil" ? new T3.TorusGeometry(0.35, 0.18, 8, 16) : new T3.DodecahedronGeometry(0.45, 0);
    const m = new T3.Mesh(geo, mat); if (tr.shape === "crystal") m.scale.set(0.8, 1.4, 0.8); if (tr.shape === "pebble") m.scale.set(1.2, 0.7, 1); g.add(m);
    const ring = new T3.Mesh(new T3.TorusGeometry(0.95, 0.05, 6, 24), new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); ring.rotation.x = Math.PI / 2; g.add(ring);
    const beam = new T3.Mesh(new T3.CylinderGeometry(0.15, 0.15, 12, 6, 1, true), new T3.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false })); beam.position.y = 6; g.add(beam);
    g.userData = { gem: m, ring }; return g;
  }
  function natureMesh(n) {
    const g = new T3.Group(), m1 = M(n.c, { roughness: 0.6 }), m2 = M(n.c2, { roughness: 0.7 }), green = M(0x3f8a3a);
    const add = (geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { const o = new T3.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); g.add(o); return o; };
    const sph = r => new T3.SphereGeometry(r, 12, 8), cyl = (r, h) => new T3.CylinderGeometry(r, r, h, 8);
    switch (n.shape) {
      case "flower": add(cyl(0.04, 0.8), green, 0, 0.4); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(sph(0.16), m1, Math.cos(a) * 0.2, 0.85, Math.sin(a) * 0.2, 1, 0.35, 0.6, 0, -a); } add(sph(0.1), m2, 0, 0.88); break;
      case "cone": add(new T3.ConeGeometry(0.25, 0.7, 9), M(n.c, { flatShading: true }), 0, 0.35, 0, 1, 1, 1, Math.PI); break;
      case "lichen": case "duckweed": for (let i = 0; i < 9; i++) add(new T3.IcosahedronGeometry(0.14, 0), i % 2 ? m1 : m2, Math.cos(i * 2.4) * 0.3, 0.1, Math.sin(i * 2.4) * 0.3); break;
      case "berries": add(sph(0.22), m2, -0.2, 0.08, 0, 1, 0.2, 0.6); add(sph(0.22), m2, 0.2, 0.08, 0, 1, 0.2, 0.6); [[-0.08, 0], [0.1, 0.06], [0, -0.1]].forEach(([x, z]) => add(sph(0.11), m1, x, 0.2, z)); break;
      case "antler": add(cyl(0.07, 1.2), m1, 0, 0.12, 0, 1, 1, 1, 0, 0, Math.PI / 2.2); [-0.3, 0, 0.3].forEach(x => add(cyl(0.05, 0.5), m1, x, 0.35, 0, 1, 1, 1, 0, 0, 0.3)); break;
      case "fruit": add(sph(0.25), m1, 0, 0.3, 0, 0.85, 1.1, 0.85); break;
      case "spike": add(cyl(0.04, 1.1), m2, 0, 0.55); for (let i = 0; i < 6; i++) add(sph(0.08), m1, (i % 2 ? 0.06 : -0.06), 0.75 + i * 0.09, 0); break;
      case "leaf": case "arrow": add(sph(0.35), m1, 0, 0.08, 0, 0.7, 0.08, 1, 0, 0.6); break;
      case "tube": add(cyl(0.12, 0.6), m1, 0, 0.12, 0, 1, 1, 1, 0, 0, Math.PI / 2); break;
      case "cattail": add(cyl(0.035, 1.6), m2, 0, 0.8); add(cyl(0.1, 0.45), m1, 0, 1.25); break;
      case "shed": add(sph(0.12), m1, 0, 0.15, 0, 0.8, 0.8, 2); break;
      case "lily": add(new T3.CircleGeometry(0.5, 16), m2, 0, 0.05, 0, 1, 1, 1, -Math.PI / 2); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(sph(0.12), m1, Math.cos(a) * 0.14, 0.14, Math.sin(a) * 0.14, 1, 0.5, 0.5, 0, -a); } break;
      case "shell": add(sph(0.3), m1, 0, 0.08, 0, 1, 0.35, 0.65); break;
      case "grain": for (let i = -1; i <= 1; i++) { add(cyl(0.025, 1.2), m2, i * 0.15, 0.6); add(sph(0.06), m1, i * 0.15, 1.15, 0, 1, 2, 1); } break;
      case "feather": add(sph(0.3), m1, 0, 0.06, 0, 0.3, 0.05, 1.1, 0, 0.5); break;
      case "snail": add(sph(0.22), m1, 0, 0.22); add(sph(0.18), m2, 0.15, 0.08, 0, 1.4, 0.4, 0.7); break;
    }
    const ring = new T3.Mesh(new T3.TorusGeometry(0.7, 0.035, 6, 24), new T3.MeshBasicMaterial({ color: 0x9dff7a, transparent: true, opacity: 0.85 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.05; g.add(ring);
    g.userData.ring = ring; g.scale.setScalar(1.25); return g;
  }
  function logMesh() { const l = new T3.Mesh(new T3.CylinderGeometry(0.45, 0.45, 5, 10), M(0x6b4a2b)); l.rotation.z = Math.PI / 2; const g = new T3.Group(); g.add(l); return g; }

  function init3D() {
    if (R3) return R3;
    if (!T3) return null;
    try {
      const renderer = new T3.WebGLRenderer({ canvas: glc, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = T3.PCFSoftShadowMap;
      R3 = { renderer, cam: new T3.PerspectiveCamera(58, 1, 0.1, 400) };
    } catch (e) { R3 = null; }
    return R3;
  }
  function size3D() {
    if (!R3) return;
    const r = glc.getBoundingClientRect();
    R3.renderer.setSize(r.width, r.height, false);
    R3.cam.aspect = r.width / Math.max(1, r.height); R3.cam.updateProjectionMatrix();
  }

  /* ----- Building one season's world ----- */
  function buildWorld() {
    const hab = G.hab, W = WATER[hab], Lc = LAND[hab];
    const scene = new T3.Scene();
    scene.background = new T3.Color(Lc.fog);
    scene.fog = new T3.Fog(Lc.fog, 45, 150);
    // Gradient sky dome
    const SKYTOP = { snow: 0x7f8fd8, desert: 0xff7fa8, fast: 0x4fa8e0, slow: 0x7fb8e0, murky: 0xa88a68, lake: 0x3f98e0 };
    const skyG = new T3.SphereGeometry(260, 32, 16), sp = skyG.attributes.position, sc = [], top = new T3.Color(SKYTOP[hab]), hor = new T3.Color(Lc.fog), sk = new T3.Color();
    for (let i = 0; i < sp.count; i++) { sk.copy(hor).lerp(top, smooth(0, 160, sp.getY(i))); sc.push(sk.r, sk.g, sk.b); }
    skyG.setAttribute("color", new T3.Float32BufferAttribute(sc, 3));
    const sky = new T3.Mesh(skyG, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.BackSide, fog: false, depthWrite: false })); sky.userData.noShadow = true; scene.add(sky);
    scene.add(new T3.HemisphereLight(0xffffff, 0x6b5a48, 0.7));
    const sun = new T3.DirectionalLight(hab === "desert" ? 0xffe2c0 : 0xfff4e0, 1.05);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 120 });
    scene.add(sun); scene.add(sun.target);
    // Terrain
    const geo = new T3.PlaneGeometry(150, 150, 150, 150); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, cols = [], cA = new T3.Color(Lc.ground), cB = new T3.Color(Lc.ground2), sand = new T3.Color(hab === "snow" ? 0xdfe6f5 : 0xd9c08a), bed = new T3.Color(W.deep).lerp(new T3.Color(0x6b5a40), 0.35), tmp = new T3.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), d = sdf(x, z);
      pos.setY(i, groundY(x, z));
      if (d < 0) tmp.copy(sand).lerp(bed, smooth(0, 2.5, -d));
      else tmp.copy(cA).lerp(cB, 0.5 + 0.5 * Math.sin(x * 0.13 + z * 0.09) * Math.cos(z * 0.07)).lerp(sand, 1 - smooth(1, 3.4, d));
      cols.push(tmp.r, tmp.g, tmp.b);
    }
    geo.setAttribute("color", new T3.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const terrain = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); terrain.receiveShadow = true; terrain.userData.noShadow = true; scene.add(terrain);
    // Water surface with gentle waves
    const wgeo = new T3.PlaneGeometry(150, 150, 75, 75); wgeo.rotateX(-Math.PI / 2);
    const water = new T3.Mesh(wgeo, new T3.MeshPhongMaterial({ color: W.color, transparent: true, opacity: W.op, shininess: 110, specular: 0xbfeaff, side: T3.DoubleSide }));
    water.position.y = -0.05; water.receiveShadow = true; water.userData.noShadow = true; scene.add(water);
    // Grass, flowers, and shrubs
    const dummy = new T3.Object3D();
    const scatter = (geom, mat, n, ok, scale, colors) => {
      const im = new T3.InstancedMesh(geom, mat, n); let k = 0;
      for (let i = 0; i < n * 4 && k < n; i++) {
        const x = rand(-62, 62), z = rand(-62, 62), d = sdf(x, z); if (!ok(d)) continue;
        dummy.position.set(x, groundY(x, z), z); dummy.rotation.set(rand(-0.15, 0.15), rand(0, 6), rand(-0.15, 0.15)); dummy.scale.setScalar(rand(scale[0], scale[1])); dummy.updateMatrix();
        im.setMatrixAt(k, dummy.matrix); if (colors) im.setColorAt(k, new T3.Color(colors[k % colors.length])); k++;
      }
      im.count = k; im.userData.noShadow = true; scene.add(im);
    };
    if (["lake", "fast", "slow", "murky"].includes(hab)) {
      // Soft grass tufts: five thin blades leaning outward, merged into one shape
      const tuft = [];
      for (let i = 0; i < 5; i++) { const bl = new T3.ConeGeometry(0.035, rand(0.28, 0.42), 3).toNonIndexed(); bl.translate(0, 0.17, 0); bl.rotateZ(rand(-0.35, 0.35)); bl.rotateY(i * 1.26); bl.translate(Math.cos(i * 1.26) * 0.06, 0, Math.sin(i * 1.26) * 0.06); tuft.push(...bl.attributes.position.array); }
      const tg = new T3.BufferGeometry(); tg.setAttribute("position", new T3.Float32BufferAttribute(tuft, 3)); tg.computeVertexNormals();
      scatter(tg, M(new T3.Color(Lc.ground).lerp(new T3.Color(0x2f6b2f), 0.35).getHex(), { side: T3.DoubleSide }), 2600, d => d > 1.8, [0.8, 1.5]);
      if (hab !== "murky") scatter(new T3.SphereGeometry(0.1, 8, 6).translate(0, 0.35, 0), M(0xffffff), 220, d => d > 3, [0.8, 1.3], [0xff8fc8, 0xffe066, 0xffffff, 0xc9a8ff]);
    }
    if (hab === "desert") scatter(new T3.IcosahedronGeometry(0.35, 0).translate(0, 0.2, 0), M(0x9a8a4a, { flatShading: true }), 160, d => d > 3, [0.6, 1.4]);
    if (hab === "snow") scatter(new T3.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffffff), 120, d => d > 3, [0.6, 1.6]);
    // Props
    const props = new T3.Group(); scene.add(props);
    const cover = [];
    for (let i = 0; i < (hab === "desert" ? 18 : 34); i++) { const [x, z] = randLand(5); if (hab === "desert") props.add(cactus(x, z)); else { props.add(tree(x, z, hab === "snow")); cover.push([x, z]); } }
    for (let i = 0; i < 16; i++) { const [x, z] = randLand(2); props.add(rock(x, z)); }
    if (hab === "slow" || hab === "murky") for (let i = 0; i < 70; i++) { const x = rand(-60, 60), z = rand(-60, 60), d = sdf(x, z); if (d > -2.5 && d < 1.5) { const r = new T3.Mesh(new T3.CylinderGeometry(0.05, 0.05, rand(1.5, 2.6), 4), M(0x5f8a3a)); r.position.set(x, groundY(x, z) + 1, z); props.add(r); } }
    if (hab === "murky") for (let i = 0; i < 20; i++) { const [x, z] = randWater(2); const p = new T3.Mesh(new T3.CircleGeometry(rand(0.6, 1.1), 10), M(0x4f7a3a)); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.02, z); props.add(p); }
    if (hab === "snow") for (let i = 0; i < 14; i++) { const [x, z] = randWater(3); const ice = new T3.Mesh(new T3.CircleGeometry(rand(2, 4), 7), M(0xf2f8ff)); ice.rotation.x = -Math.PI / 2; ice.position.set(x, 0.03, z); props.add(ice); }
    // Distant hills fade into the haze, so the world feels bigger
    const HILL = { snow: 0xdde6f6, desert: 0xc98a5a, fast: 0x4f7f5a, slow: 0x6f8f5a, murky: 0x5f6a48, lake: 0x4f8a5f };
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2 + rand(-0.1, 0.1), r = rand(100, 125), h = rand(12, 30);
      const hill = new T3.Mesh(new T3.ConeGeometry(rand(18, 30), h, 7), M(HILL[hab], { flatShading: true, roughness: 1 }));
      hill.position.set(Math.cos(a) * r, h / 2 - 4, Math.sin(a) * r); hill.rotation.y = rand(0, 6); hill.userData.noShadow = true; scene.add(hill);
    }
    // Puffy clouds drift slowly overhead
    const clouds = new T3.Group(), cmat = new T3.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9aa4b8, transparent: true, opacity: hab === "murky" ? 0.7 : 0.92, fog: false });
    for (let i = 0; i < (hab === "desert" ? 5 : 11); i++) {
      const cg = new T3.Group(), a = rand(0, 6.28), r = rand(20, 85);
      for (let j = 0; j < 5; j++) { const b = new T3.Mesh(new T3.SphereGeometry(rand(2.5, 4.5), 12, 8), cmat); b.position.set((j - 2) * rand(2.5, 3.5), rand(-0.5, 1.5), rand(-1.5, 1.5)); b.scale.y = 0.6; cg.add(b); }
      cg.position.set(Math.cos(a) * r, rand(38, 52), Math.sin(a) * r); cg.rotation.y = rand(0, 6); clouds.add(cg);
    }
    clouds.traverse(o => o.userData.noShadow = true); scene.add(clouds);
    // Swaying water plants on the riverbed, seen when you dive
    {
      const blade = new T3.PlaneGeometry(0.16, 1.4, 1, 4).translate(0, 0.7, 0), n = 900;
      const im = new T3.InstancedMesh(blade, M(hab === "murky" ? 0x5a6a2a : 0x3f8a4a, { side: T3.DoubleSide, roughness: 0.8 }), n); let k = 0;
      for (let i = 0; i < n * 6 && k < n; i++) {
        const x = rand(-62, 62), z = rand(-62, 62), gy = groundY(x, z); if (sdf(x, z) > -1.5 || gy > -1.6) continue;
        const sc = Math.min(rand(0.6, 1.3), (-gy - 0.3) / 1.4);
        dummy.position.set(x, gy, z); dummy.rotation.set(rand(-0.25, 0.25), rand(0, 6), rand(-0.25, 0.25)); dummy.scale.set(1, sc, 1); dummy.updateMatrix(); im.setMatrixAt(k++, dummy.matrix);
      }
      im.count = k; im.userData.noShadow = true; scene.add(im);
    }
    return { scene, water, cover, sky, sun, clouds, wbase: wgeo.attributes.position.array.slice() };
  }

  function startSeason() {
    if (!init3D()) { toast("Your browser can't show the 3D world, so this season was skipped."); S = { food: 0, hits: 0, dead: false, tasks: [], counts: {}, quick: true }; endSeason(); return; }
    const h = HAB[G.hab], W = WATER[G.hab], me = lead();
    G.habSeasons[G.hab] = (G.habSeasons[G.hab] || 0) + 1;
    const world = buildWorld(), scene = world.scene;
    const [sx, sz] = (() => { for (let i = 0; i < 300; i++) { const x = rand(-40, 40), z = rand(-40, 40), d = sdf(x, z); if (d > 1 && d < 6) return [x, z]; } return randLand(); })();
    const otter = buildOtter(me.t, G.worn); scene.add(otter);
    S = { scene, world, otter, t: 0, x: sx, z: sz, y: groundY(sx, sz) + 0.5, vy: 0, heading: Math.atan2(-sx, -sz), speed: 0,
          inWater: false, depth: 0, hearts: 3, energy: 100, inv: 0, food: 0, counts: {}, hits: 0, dead: false, cause: "", plastic: 0, plasticRebuilt: 0, starve: 0,
          tasks: planSeason().tasks.map(t => ({ ...t, have: 0 })), items: [], bonus: [], bonusT: rand(5, 9), sndT: 0, preds: [], logs: [], friends: [], ending: 0, golden: false, camPos: new T3.Vector3(), tipT: 0,
          fx: [], fxT: 0, dy: 0, carry: 0, bedding: [], den: null, slide: null };
    S.camYaw = S.heading;
    // Food
    Object.entries(MENU[G.hab]).forEach(([k, n]) => { for (let i = 0; i < Math.round(n * yr().food); i++) spawnFood(k); });
    if (G.plan.year !== "normal") setTimeout(() => showFact("fluct"), 4000);
    spawnFood("golden");
    // Three nature finds per season, favoring ones the player hasn't found yet
    S.nature = []; S.finds = []; S.ev = {};
    const pool = NATURE[G.hab].slice().sort((a, b) => (G.nature[a.id] ? 1 : 0) - (G.nature[b.id] ? 1 : 0) || Math.random() - 0.5);
    pool.slice(0, 3).forEach(n => {
      let x, z; for (let i = 0; i < 300; i++) { x = rand(-58, 58); z = rand(-58, 58); const d = sdf(x, z); if (["lily", "duckweed", "shell", "snail", "shed", "tube"].includes(n.shape) ? d > -2.5 && d < 1 : d > 2 && d < 30) break; }
      const m = natureMesh(n); m.position.set(x, Math.max(groundY(x, z), ["lily", "duckweed"].includes(n.shape) ? -0.03 : -9), z); scene.add(m);
      S.nature.push({ n, m, x, z, found: false });
    });
    // Landmark or friends
    if (G.hab === "lake") {
      for (let i = 0; i < 3; i++) { const [x, z] = randWater(4); const f = buildOtter({ size: 55, fur: 55, ext: 45, brain: 60, cochlea: 50, canal: 50 }); scene.add(f); S.friends.push({ m: f, x, z, hx: x, hz: z, a: rand(0, 6), met: false }); }
    } else {
      let [lx, lz] = shorePoint();
      if (G.hab === "slow") { for (let i = 0; i < 600; i++) { const x = rand(-50, 50), z = rand(-50, 50), d = sdf(x, z); if (d > -0.6 && d < 0.4 && Math.hypot(x, z) > 20) { lx = x; lz = z; break; } } }
      const lm = landmark(G.hab, lx, lz);
      if (G.hab === "slow") { lm.position.y = Math.max(groundY(lx, lz), -0.6); let wx = 0, wz = 0; for (let a = 0; a < 6.28; a += 0.3) { const dd = sdf(lx + Math.cos(a) * 4, lz + Math.sin(a) * 4); if (dd < 0) { wx += Math.cos(a); wz += Math.sin(a); } } lm.rotation.y = Math.atan2(wz, wx) * -1; }
      scene.add(lm);
      const beacon = new T3.Mesh(new T3.CylinderGeometry(0.4, 0.4, 30, 8, 1, true), new T3.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.35, side: T3.DoubleSide, depthWrite: false }));
      beacon.position.set(lx, 15, lz); scene.add(beacon);
      S.place = { x: lx, z: lz, beacon, found: false }; beacon.visible = S.tasks.some(t => t.kind === "visit");
    }
    const beam = (x, z, color) => { const b = new T3.Mesh(new T3.CylinderGeometry(0.4, 0.4, 30, 8, 1, true), new T3.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, side: T3.DoubleSide, depthWrite: false })); b.position.set(x, 15, z); scene.add(b); return b; };
    const toWater = (x, z) => { let wx = 0, wz = 0; for (let a = 0; a < 6.28; a += 0.3) if (sdf(x + Math.cos(a) * 5, z + Math.sin(a) * 5) < 0) { wx += Math.cos(a); wz += Math.sin(a); } const d = Math.hypot(wx, wz) || 1; return [wx / d, wz / d]; };
    const awayFrom = (pts, minD) => { let best = shorePoint(), bd = -1; for (let i = 0; i < 25; i++) { const p = shorePoint(), d = Math.min(...pts.map(([x, z]) => Math.hypot(p[0] - x, p[1] - z))); if (d > bd) { bd = d; best = p; } if (d > minD) break; } return best; };
    const taken = [[sx, sz]].concat(S.place ? [[S.place.x, S.place.z]] : []);
    if (S.tasks.some(t => t.kind === "den")) {
      const [dx, dz] = awayFrom(taken, 22), [wx, wz] = toWater(dx, dz), m = denMesh(G.hab);
      m.position.set(dx, groundY(dx, dz), dz); m.rotation.y = Math.atan2(wx, wz); scene.add(m);
      S.den = { x: dx + wx * 1.6, z: dz + wz * 1.6, m, beacon: beam(dx, dz, 0xffa64d), lined: 0 };
      // Bundles of dry grass scattered on land between the start and the den
      for (let i = 0; i < 6; i++) {
        let x, z; for (let j = 0; j < 200; j++) { [x, z] = randLand(2.5); if (Math.hypot(x - dx, z - dz) > 8 && Math.hypot(x - dx, z - dz) < 40) break; }
        const b = beddingMesh(false); b.position.set(x, groundY(x, z), z); b.rotation.y = rand(0, 6); scene.add(b); S.bedding.push({ m: b, x, z, got: false });
      }
      S.carryM = beddingMesh(true); S.carryM.scale.setScalar(0.7); S.carryM.visible = false; scene.add(S.carryM);
    }
    if (S.tasks.some(t => t.kind === "slide")) {
      let pts = null;
      for (let i = 0; i < 60 && !pts; i++) {
        const [px, pz] = awayFrom(taken, 18), [wx, wz] = toWater(px, pz), ax = px - wx * 6, az = pz - wz * 6, bx = px + wx * 4, bz = pz + wz * 4;
        if (sdf(ax, az) < 3 || sdf(bx, bz) > -1) continue;
        pts = Array.from({ length: 11 }, (_, j) => { const k = j / 10, x = lerp(ax, bx, k), z = lerp(az, bz, k); return [x, Math.max(groundY(x, z), -0.7) + 0.1 + 1.9 * (1 - k) ** 2, z]; });
      }
      if (pts) { scene.add(slideMesh(pts, G.hab)); S.slide = { pts, beacon: beam(pts[0][0], pts[0][2], 0x6fe0ff), armed: true, t: -1 }; }
      else S.tasks = S.tasks.filter(t => t.kind !== "slide");
    }
    // Predators
    (G.opts.preds ? PREDS[G.hab] : []).forEach(p => {
      if (p === "eagle") { const m = eagleMesh(); scene.add(m); const sh = new T3.Mesh(new T3.CircleGeometry(1.6, 16), new T3.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.0, depthWrite: false })); sh.rotation.x = -Math.PI / 2; scene.add(sh); S.preds.push({ kind: "eagle", m, sh, state: "circle", cd: rand(7, 11) * yr().pred, a: 0, x: 0, y: 28, z: 0 }); }
      if (p === "coyote") { const [x, z] = randLand(10); const m = coyoteMesh(); scene.add(m); S.preds.push({ kind: "coyote", m, state: "patrol", x, z, hx: x, hz: z, a: rand(0, 6), cd: 0, chasing: false }); }
      if (p === "gator") { const [x, z] = randWater(5); const m = gatorMesh(); scene.add(m); S.preds.push({ kind: "gator", m, state: "lurk", x, z, hx: x, hz: z, a: rand(0, 6), cd: 0, t: 0 }); }
      if (p === "logs") { for (let i = 0; i < 7; i++) { const m = logMesh(); scene.add(m); const x = rand(-60, 60); S.logs.push({ m, x, z: W.a * Math.sin(x / W.p) + rand(-W.w + 2, W.w - 2), passed: 0 }); } }
    });
    scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.userData.noShadow && !(o.material && o.material.transparent)) o.castShadow = true; });
    G.screen = "season"; screen("");
    canvas.hidden = true; glc.hidden = false; size3D();
    $("og-hud").hidden = false; document.querySelector(".og-hud-top").appendChild($("og-corner")); $("og-time").parentElement.hidden = !G.opts.timer; $("og-end").hidden = G.opts.timer;
    if (touchMode && smallLandscape() && !stage.classList.contains("og-fs-on")) setFull(true); showTouch(); $("og-gen").textContent = "GEN " + (G.gen - 1); $("og-hab").textContent = h.name;
    renderTasks(); renderHearts(); paintMapBase();
    const f = h.facts[(G.habSeasons[G.hab] - 1) % 2]; setTimeout(() => showFact(f), 1500);
    keys = {}; running = true; lastT = performance.now(); glc.focus({ preventScroll: true }); requestAnimationFrame(loop);
  }
  function spawnFood(kind) {
    const f = FOODS[kind]; let x, z, y;
    if (f.crawl) { for (let i = 0; i < 200; i++) { x = rand(-60, 60); z = rand(-60, 60); const d = sdf(x, z); if (d > -3 && d < 2.5) break; } y = groundY(x, z) + 0.15; }
    else { [x, z] = randWater(f.rare ? 3 : 1.5); const bot = groundY(x, z); y = f.bottom ? bot + 0.5 : rand(Math.max(bot + 0.6, -2.5), -0.4); }
    const m = buildFish(f); S.scene.add(m);
    S.items.push({ kind, f, m, x, z, y, hx: x, hz: z, a: rand(0, 6), r: rand(1.5, 4), sp: rand(0.4, 0.9) * (f.rare ? 2 : 1), alive: true, respawn: 0 });
  }

  /* ----- HUD helpers ----- */
  function renderTasks() {
    $("og-tasks").innerHTML = `<b>Goals</b>` + S.tasks.map(t => `<span class="${t.have >= t.need ? "done" : ""}">${t.have >= t.need ? '<i class="og-check">✔</i>' : taskIcon(t)} ${t.label}${t.need > 1 ? ` <em>${Math.min(t.have, t.need)}/${t.need}</em>` : ""}</span>`).join("");
  }
  function renderHearts() { $("og-hearts").innerHTML = [0, 1, 2].map(i => `<i class="${i < S.hearts ? "" : "lost"}">♥</i>`).join(""); }
  function bump(kind, what) {
    let changed = false; const key = kind + (what ? ":" + what : ""); S.ev[key] = (S.ev[key] || 0) + 1;
    S.tasks.forEach(t => { if (t.kind === kind && (!what || t.what === what) && t.have < t.need) { t.have++; changed = true; if (t.have === t.need) { jingle(); toast("Goal complete: " + t.label + "!"); } } });
    if (changed) { renderTasks(); if (S.tasks.every(t => t.have >= t.need) && !S.allDone) { S.allDone = true; if (!G.opts.timer) { S.ending = 3; setTimeout(() => toast("All goals done! Season complete!"), 1200); } else setTimeout(() => toast("All goals done! Your otter will survive and raise extra pups."), 1600); } }
  }
  const tasksDone = () => S.tasks.filter(t => t.have >= t.need).length;
  let mapBase = null;
  function paintMapBase() {
    const cv = $("og-map"), c = cv.getContext("2d"), n = cv.width;
    mapBase = c.createImageData(n, n); const Lc = LAND[G.hab], W = WATER[G.hab];
    const land = new T3.Color(Lc.ground), wat = new T3.Color(W.color);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i / n - 0.5) * 2 * ARENA, z = (j / n - 0.5) * 2 * ARENA, col = isWater(x, z) ? wat : land, k = (j * n + i) * 4;
      mapBase.data[k] = col.r * 255; mapBase.data[k + 1] = col.g * 255; mapBase.data[k + 2] = col.b * 255; mapBase.data[k + 3] = 255;
    }
  }
  function drawMap() {
    const cv = $("og-map"), c = cv.getContext("2d"), n = cv.width, P = (x, z) => [(x / ARENA / 2 + 0.5) * n, (z / ARENA / 2 + 0.5) * n];
    c.putImageData(mapBase, 0, 0);
    const radar = 10 + lead().t.brain * 0.3;
    // Only highlight what this round's unfinished goals ask for
    const goal = (kind, what) => S.tasks.some(t => t.kind === kind && (!what || t.what === what) && t.have < t.need);
    S.items.forEach(it => { if (!it.alive || !goal("eat", it.f.name) || Math.hypot(it.x - S.x, it.z - S.z) > radar) return; const [x, y] = P(it.x, it.z); c.fillStyle = "#ffffff"; c.strokeStyle = "#0b0a10"; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); c.stroke(); });

    if (goal("treasure")) S.bonus.forEach(b => { const [x, y] = P(b.x, b.z); c.fillStyle = b.tr.color; c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 4, y); c.lineTo(x, y + 5); c.lineTo(x - 4, y); c.closePath(); c.fill(); c.stroke(); });
    if (S.place && !S.place.found && goal("visit")) { const [x, y] = P(S.place.x, S.place.z); c.fillStyle = "#ffe066"; c.strokeStyle = "#0b0a10"; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.stroke(); }
    if (S.den && goal("den")) {
      if (S.carry < 3) S.bedding.forEach(b => { if (b.got) return; const [x, y] = P(b.x, b.z); c.fillStyle = "#ffd23f"; c.strokeStyle = "#0b0a10"; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); c.stroke(); });
      const [x, y] = P(S.den.x, S.den.z); c.fillStyle = "#ffa64d"; c.strokeStyle = "#0b0a10"; c.lineWidth = 1.5; c.fillRect(x - 4.5, y - 4.5, 9, 9); c.strokeRect(x - 4.5, y - 4.5, 9, 9);
    }
    if (S.slide && goal("slide")) { const [x, y] = P(S.slide.pts[0][0], S.slide.pts[0][2]); c.fillStyle = "#6fe0ff"; c.strokeStyle = "#0b0a10"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 5, y + 4); c.lineTo(x - 5, y + 4); c.closePath(); c.fill(); c.stroke(); }
    if (goal("friends")) S.friends.forEach(f => { if (f.met) return; const [x, y] = P(f.x, f.z); c.fillStyle = "#a47bff"; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); });
    S.preds.forEach(p => { if (p.kind === "eagle" && p.state === "circle") return; const [x, y] = P(p.x, p.z); c.fillStyle = "#ff3b5c"; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); });
    const [px, py] = P(S.x, S.z); c.save(); c.translate(px, py); c.rotate(-S.heading + Math.PI); c.fillStyle = "#ff5fa2"; c.strokeStyle = "#0b0a10"; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 5); c.lineTo(-5, 5); c.closePath(); c.fill(); c.stroke(); c.restore();
  }

  /* ----- Damage, death, and dodges ----- */
  function hurt(cause) {
    if (S.inv > 0 || S.dead) return false;
    S.hearts--; S.hits++; S.inv = 1.8; renderHearts(); beep(140, 0.25, "sawtooth", 0.06);
    $("og-stage-flash").classList.remove("on"); void $("og-stage-flash").offsetWidth; $("og-stage-flash").classList.add("on");
    if (S.hearts <= 0) { S.dead = true; S.cause = cause; S.ending = 2.2; toast(cause + " Your otter didn't survive this season."); }
    else toast(cause + " " + S.hearts + (S.hearts === 1 ? " heart left!" : " hearts left."));
    return true;
  }

  /* ----- Little effects: splashes, wake rings, bubbles ----- */
  function fx(kind, x, z, y = 0) {
    if (!S || !S.scene) return;
    const g = S.fxg || (S.fxg = { ring: new T3.RingGeometry(0.5, 0.7, 24).rotateX(-Math.PI / 2), drop: new T3.SphereGeometry(0.08, 6, 4) });
    const mat = (color, opacity) => new T3.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    if (kind === "splash" || kind === "wake") {
      const big = kind === "splash", m = new T3.Mesh(g.ring, mat(0xffffff, big ? 0.8 : 0.4));
      m.position.set(x, 0.05, z); S.scene.add(m); S.fx.push({ m, kind: "ring", life: big ? 1 : 0.9, max: big ? 1 : 0.9, grow: big ? 3.5 : 2, op: big ? 0.8 : 0.4 });
      if (big) for (let i = 0; i < 10; i++) { const d = new T3.Mesh(g.drop, mat(0xe8fbff, 0.9)), a = rand(0, 6.28), sp = rand(1.5, 3.2); d.position.set(x, 0.2, z); S.scene.add(d); S.fx.push({ m: d, kind: "drop", life: 1, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: rand(3, 6) }); }
    } else if (kind === "bubble") {
      const d = new T3.Mesh(g.drop, mat(0xdff6ff, 0.7)); d.position.set(x + rand(-0.25, 0.25), y, z + rand(-0.25, 0.25)); d.scale.setScalar(rand(0.6, 1.5)); S.scene.add(d); S.fx.push({ m: d, kind: "bubble", life: 3, vy: rand(1.2, 2.2) });
    }
  }
  function updateFx(dt) {
    S.fx = S.fx.filter(p => {
      p.life -= dt; const o = p.m.position;
      if (p.kind === "ring") { const k = 1 - p.life / p.max; p.m.scale.setScalar(1 + k * p.grow); p.m.material.opacity = p.op * (1 - k); }
      else if (p.kind === "drop") { p.vy -= 14 * dt; o.x += p.vx * dt; o.y += p.vy * dt; o.z += p.vz * dt; if (o.y < 0) p.life = 0; }
      else { o.y += p.vy * dt; o.x += Math.sin(p.life * 9) * 0.01; if (o.y > -0.05) p.life = 0; }
      if (p.life <= 0) { S.scene.remove(p.m); p.m.material.dispose(); return false; }
      return true;
    });
  }

  /* ----- Main update ----- */
  function update(dt) {
    const W = WATER[G.hab], me = lead(), t = me.t;
    S.t += dt;
    if (S.ending > 0) { S.ending -= dt; if (S.ending <= 0) { endSeason(); return; } }
    const k = keys, alive = !S.dead;
    const L = alive && (k.ArrowLeft || k.a || k.A), Rr = alive && (k.ArrowRight || k.d || k.D), U = alive && (k.ArrowUp || k.w || k.W), D = alive && (k.ArrowDown || k.s || k.S);
    const wasWet = S.inWater; S.inWater = isWater(S.x, S.z) && S.y < 0.6; if (S.inWater && !wasWet && S.t > 0.5) { sfx("splash", 0.06); fx("splash", S.x, S.z); }
    // In water the down arrow (or S) dives; on land it backs up. Shift, E, Q, C, and the touch Dive button also dive.
    const J = alive && k[" "], DV = alive && (k.Shift || k.e || k.E || k.q || k.Q || k.c || k.C || k.dive || (D && S.inWater));
    // Steering: in fast water, canals near right angles turn more sharply
    let turn = 2.6;
    if (W.flow && S.inWater) turn *= 0.55 + 0.45 * clamp(1 - Math.abs(degOf(t.canal) - 93) / 22, 0, 1);
    const top = (S.inWater ? 9 : 6.2 - (t.size - 50) * 0.02) * (S.energy <= 0 && !G.opts.preds ? 0.55 : 1);
    let target = 0;
    if (stick.active && alive) {
      // Thumbstick moves the otter relative to the camera, like Roblox
      const m = Math.min(1, Math.hypot(stick.x, stick.y));
      if (m > 0.15) {
        const y = S.camYaw, dx = Math.sin(y) * -stick.y - Math.cos(y) * stick.x, dz = Math.cos(y) * -stick.y + Math.sin(y) * stick.x;
        S.heading = lerpAngle(S.heading, Math.atan2(dx, dz), Math.min(1, turn * 2.6 * dt)); target = top * m;
      }
    } else {
      if (L) S.heading += turn * dt; if (Rr) S.heading -= turn * dt;
      target = U ? top : D && !S.inWater ? -top * 0.45 : 0;
    }
    if (!touchMode) S.camYaw = S.heading;
    else if (!look && Math.abs(S.speed) > 1) S.camYaw = lerpAngle(S.camYaw, S.heading, Math.min(1, 0.7 * dt));
    S.speed = lerp(S.speed, target, 0.12);
    let nx = S.x + Math.sin(S.heading) * S.speed * dt, nz = S.z + Math.cos(S.heading) * S.speed * dt;
    if (W.flow && S.inWater) nx += W.flow * dt;
    S.x = clamp(nx, -ARENA + 2, ARENA - 2); S.z = clamp(nz, -ARENA + 2, ARENA - 2);
    const gy = groundY(S.x, S.z);
    if (isWater(S.x, S.z)) {
      const floor = gy + 0.45;
      if (DV) S.y = Math.max(floor, S.y - 4.2 * dt);
      else if (J && S.y > -0.4) { S.y = Math.min(0.9, S.y + 7 * dt); }
      else S.y = Math.min(0, S.y + 2.6 * dt);
      S.y = Math.max(S.y, floor); S.vy = 0;
    } else {
      S.vy -= 22 * dt; S.y += S.vy * dt;
      if (S.y <= gy + 0.5) { S.y = gy + 0.5; S.vy = J ? 8 : 0; if (J) beep(330, 0.05, "triangle", 0.03); }
    }
    // Belly-slide: step onto the top of the slide and you whoosh down into the water
    const sl = S.slide;
    if (sl) {
      const top = sl.pts[0], dTop = Math.hypot(S.x - top[0], S.z - top[2]);
      if (sl.t < 0) { if (!sl.armed && dTop > 3.5) sl.armed = true; if (sl.armed && alive && dTop < 2.6) { sl.t = 0; sl.armed = false; sfx("splash", 0.03); beep(520, 0.25, "sine", 0.04); } }
      if (sl.t >= 0) {
        sl.t += dt / 1.1; const u = Math.min(1, sl.t) * (sl.pts.length - 1), i = Math.min(sl.pts.length - 2, Math.floor(u)), f = u - i, a = sl.pts[i], b = sl.pts[i + 1];
        S.x = lerp(a[0], b[0], f); S.z = lerp(a[2], b[2], f); S.y = lerp(a[1], b[1], f) + 0.35; S.vy = 0;
        S.heading = Math.atan2(sl.pts[10][0] - top[0], sl.pts[10][2] - top[2]); S.camYaw = S.heading;
        if (sl.t >= 1) { sl.t = -1; S.speed = 13; S.y = Math.min(S.y, -0.2); fx("splash", S.x, S.z); sfx("splash", 0.09); bump("slide", "slide"); showFact("slide"); toast(G.hab === "snow" ? "Wheee! Otters slide on snow to travel fast." : "Wheee! Otters slide down muddy banks for fun."); }
      }
      sl.beacon.visible = S.tasks.some(t => t.kind === "slide" && t.have < t.need);
    }
    S.dy = lerp(S.dy, (S.y - (S.prevY ?? S.y)) / Math.max(dt, 0.001), 0.2); S.prevY = S.y;
    S.depth = Math.min(0, S.y);
    const diving = S.y < -0.9, exposed = !diving && !(S.world.cover.some(([x, z]) => Math.hypot(x - S.x, z - S.z) < 2.2));
    // Energy: climate and traits set the cost of staying warm or cool
    const furE = t.fur + S.plastic;
    let drain = 1.5;
    if (G.hab === "snow") drain += Math.max(0, 70 - furE) * 0.05 + (S.inWater ? Math.max(0, 80 - furE) * 0.05 : 0) - (t.size - 50) * 0.015;
    else if (G.hab === "desert") drain += (!S.inWater ? Math.max(0, furE - 35) * 0.06 : 0) + (t.size - 50) * 0.015;
    else drain += 0.3;
    if (alive) S.energy = clamp(S.energy - Math.max(0.6, drain) * yr().drain * dt, 0, 100);
    if (S.energy <= 0 && alive && !G.opts.preds) { if (S.tipT <= 0) { S.tipT = 6; toast("So hungry! Eat something to speed up."); } }
    else if (S.energy <= 0 && alive) { S.starve += dt; if (S.starve > 3.5) { S.starve = 0; S.inv = 0; hurt(G.hab === "snow" ? "Too cold and hungry!" : G.hab === "desert" ? "Too hot and hungry!" : "Starving!"); } }
    // Plasticity: fur responds to this season's climate within the otter's life
    const pT = G.hab === "snow" ? 18 : G.hab === "desert" ? -18 : 0;
    S.plastic = lerp(S.plastic, pT, 0.12 * dt);
    if (Math.abs(S.plastic) > 8) showFact("plasticity");
    if (Math.abs(S.plastic - S.plasticRebuilt) > 5) { S.plasticRebuilt = S.plastic; const o = buildOtter(t, G.worn, S.plastic); S.scene.remove(S.otter); S.otter = o; S.scene.add(o); }
    // Food
    const hx = S.x + Math.sin(S.heading) * 1.4 * S.otter.userData.scale, hz = S.z + Math.cos(S.heading) * 1.4 * S.otter.userData.scale;
    S.items.forEach(it => {
      if (!it.alive) { if (S.t > it.respawn && !it.f.rare) { it.alive = true; it.m.visible = true; } return; }
      if (!it.f.crawl) {
        it.a += it.sp * dt; const nx2 = it.hx + Math.cos(it.a) * it.r, nz2 = it.hz + Math.sin(it.a) * it.r;
        if (isWater(nx2, nz2)) { it.x = nx2; it.z = nz2; }
        it.m.rotation.y = Math.atan2(-Math.sin(it.a), Math.cos(it.a)) + Math.PI;
        if (it.m.userData.tail) it.m.userData.tail.rotation.y = Math.sin(S.t * 11 + it.a * 5) * 0.45;
        if (W.murky) it.m.visible = Math.hypot(it.x - S.x, it.z - S.z) < 6 + t.cochlea * 0.12 || !isWater(S.x, S.z);
      } else { it.m.rotation.y += dt * 0.5; }
      it.m.position.set(it.x, it.y + (it.f.crawl ? 0 : Math.sin(S.t * 3 + it.a) * 0.08), it.z);
      if (alive && Math.hypot(hx - it.x, hz - it.z) < 1.5 && Math.abs(S.y - it.y) < 1.4) {
        it.alive = false; it.m.visible = false; it.respawn = S.t + 18;
        S.food++; S.counts[it.kind] = (S.counts[it.kind] || 0) + 1; S.energy = clamp(S.energy + it.f.energy, 0, 100);
        beep(880 + S.food * 25, 0.08, "square", 0.04);
        bump("eat", it.f.name);
        if (it.f.rare) { S.golden = true; jingle(); toast("You caught the golden fish! Bonus pup!"); }
      }
    });
    // Den: pick up bundles of grass and carry them home
    if (S.den) {
      S.bedding.forEach(b => {
        if (b.got) return; b.m.userData.ring.scale.setScalar(1 + Math.sin(S.t * 4) * 0.12);
        if (alive && S.carry < 3 && Math.hypot(b.x - S.x, b.z - S.z) < 1.9) {
          b.got = true; S.scene.remove(b.m); S.carry++; beep(700, 0.06, "triangle", 0.04);
          toast(S.carry === 1 ? "You picked up some dry grass. Carry it to your den!" : `Carrying ${S.carry} bundles of grass.`);
        }
      });
      const need = S.tasks.find(t => t.kind === "den");
      if (alive && S.carry > 0 && Math.hypot(S.den.x - S.x, S.den.z - S.z) < 3.4) {
        for (; S.carry > 0; S.carry--) { if (S.den.lined < 3) S.den.m.userData.lining[S.den.lined].visible = true; S.den.lined++; bump("den", "den"); }
        sfx("sparkle", 0.07); showFact("den");
        if (need && need.have < need.need) toast(`Your den is cozier! ${need.need - need.have} more to go.`);
      }
      S.den.beacon.visible = !!need && need.have < need.need;
      S.den.beacon.material.opacity = 0.25 + Math.sin(S.t * 3) * 0.1;
    }
    // Bubbles while diving, wake ripples while swimming at the surface
    S.fxT -= dt;
    if (S.inWater && alive && S.fxT <= 0) {
      if (S.y < -0.6) { fx("bubble", S.x, S.z, S.y + 0.4); S.fxT = 0.14; }
      else if (Math.abs(S.speed) > 3) { fx("wake", S.x - Math.sin(S.heading) * 0.9, S.z - Math.cos(S.heading) * 0.9); S.fxT = 0.28; }
      else S.fxT = 0.1;
    }
    updateFx(dt);
    // Landmark and friends
    if (S.place && !S.place.found && Math.hypot(S.place.x - S.x, S.place.z - S.z) < 4.5) { S.place.found = true; S.place.beacon.visible = false; bump("visit"); }
    if (S.place) S.place.beacon.material.opacity = 0.25 + Math.sin(S.t * 3) * 0.1;
    S.friends.forEach(f => {
      if (f.met) {
        // Friends you've met follow you in a line
        const back = 2.6 + f.order * 2.3, side = (f.order % 2 ? 1 : -1) * 0.9;
        const tx = S.x - Math.sin(S.heading) * back + Math.cos(S.heading) * side, tz = S.z - Math.cos(S.heading) * back - Math.sin(S.heading) * side;
        const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
        if (d > 0.3) { const sp = Math.min(d, 11 * dt * Math.min(1.6, d / 2)); f.x += dx / d * sp; f.z += dz / d * sp; f.m.rotation.y = Math.atan2(dx, dz); }
        const wet = isWater(f.x, f.z);
        f.m.position.set(f.x, wet ? Math.min(S.y, -0.1) + Math.sin(S.t * 2 + f.order) * 0.08 : groundY(f.x, f.z) + 0.5, f.z);
        f.m.userData.legs.forEach((l, i) => l.rotation.x = !wet && d > 0.4 ? Math.sin(S.t * 14 + (i % 2) * Math.PI) * 0.6 : 0);
        return;
      }
      f.a += dt * 0.5; const nx2 = f.hx + Math.cos(f.a) * 5, nz2 = f.hz + Math.sin(f.a) * 5; if (isWater(nx2, nz2)) { f.x = nx2; f.z = nz2; }
      f.m.position.set(f.x, -0.1 + Math.sin(S.t * 2 + f.a) * 0.1, f.z); f.m.rotation.y = f.a + Math.PI;
      if (alive && Math.hypot(f.x - S.x, f.z - S.z) < 2.5) { f.met = true; f.order = S.friends.filter(x => x.met).length - 1; bump("friends"); toast("New otter friend! They'll follow you."); showFact("social"); }
    });
    // Predators
    S.inv = Math.max(0, S.inv - dt);
    S.preds.forEach(p => {
      if (p.kind === "eagle") {
        if (p.state === "circle") {
          p.a += dt * 0.4; p.x = S.x + Math.cos(p.a) * 30; p.z = S.z + Math.sin(p.a) * 30; p.y = 28; p.cd -= dt;
          if (p.cd <= 0 && alive) { p.state = "warn"; p.timer = 1.8; p.tx = S.x; p.tz = S.z; toast("Eagle! Dive underwater or hide under a tree!"); sfx("eagle", 0.14); }
        } else if (p.state === "warn") {
          p.timer -= dt; p.tx = lerp(p.tx, S.x, 0.06); p.tz = lerp(p.tz, S.z, 0.06);
          p.x = lerp(p.x, p.tx, 0.03); p.z = lerp(p.z, p.tz, 0.03);
          p.sh.position.set(p.tx, groundY(p.tx, p.tz) + 0.08 + (isWater(p.tx, p.tz) ? -groundY(p.tx, p.tz) : 0), p.tz); p.sh.material.opacity = 0.45 * (1 - p.timer / 1.8) + 0.1;
          if (p.timer <= 0) { p.state = "swoop"; p.timer = 0.7; }
        } else if (p.state === "swoop") {
          p.timer -= dt; p.x = lerp(p.x, p.tx, 0.2); p.z = lerp(p.z, p.tz, 0.2); p.y = lerp(p.y, 1.5, 0.18);
          if (p.timer <= 0) {
            const close = Math.hypot(S.x - p.tx, S.z - p.tz) < 3;
            if (close && exposed && alive) hurt("Grabbed by the eagle!"); else if (alive) { bump("dodge", "eagle"); toast("Dodged the eagle!"); beep(990, 0.1, "triangle", 0.05); }
            p.state = "leave"; p.timer = 2; p.sh.material.opacity = 0;
          }
        } else if (p.state === "leave") { p.timer -= dt; p.y = lerp(p.y, 30, 0.05); if (p.timer <= 0) { p.state = "circle"; p.cd = rand(9, 14) * yr().pred; } }
        p.m.position.set(p.x, p.y, p.z); p.m.rotation.y = Math.atan2(S.x - p.x, S.z - p.z);
        const flap = Math.sin(S.t * (p.state === "swoop" ? 4 : 9)) * 0.5; p.m.userData.wings[0].rotation.z = flap; p.m.userData.wings[1].rotation.z = -flap;
      }
      if (p.kind === "coyote") {
        // Patrol -> notice (short warning) -> chase. The otter is faster on land, water ends the chase,
        // and the coyote tires out after a while, which also counts as an escape.
        const d = Math.hypot(S.x - p.x, S.z - p.z), onLand = !isWater(S.x, S.z);
        p.cd = Math.max(0, p.cd - dt); p.state = p.state || "patrol";
        const escaped = msg => { p.state = "patrol"; p.chasing = false; p.cd = 6; bump("escape", "coyote"); toast(msg); };
        if (p.state === "patrol" && p.cd <= 0 && onLand && d < 14 && alive) { p.state = "notice"; p.timer = 0.9; toast("A coyote spotted you! Run to the water!"); sfx("growl", 0.12); }
        let sp = 2, tx = p.hx + Math.cos(p.a) * 8, tz = p.hz + Math.sin(p.a) * 8;
        if (p.state === "notice") { sp = 0; tx = S.x; tz = S.z; p.timer -= dt; if (!onLand) escaped("You escaped the coyote!"); else if (p.timer <= 0) { p.state = "chase"; p.chasing = true; p.timer = 7; } }
        else if (p.state === "chase") {
          sp = 5.0; tx = S.x; tz = S.z; p.timer -= dt;
          if (!onLand) escaped("You escaped the coyote!");
          else if (p.timer <= 0 || d > 22) escaped("You outran the coyote! It gave up.");
        } else p.a += dt * 0.3;
        const ang = Math.atan2(tx - p.x, tz - p.z), nx2 = p.x + Math.sin(ang) * sp * dt, nz2 = p.z + Math.cos(ang) * sp * dt;
        if (sp > 0 && sdf(nx2, nz2) > 0.5) { p.x = nx2; p.z = nz2; }
        p.m.position.set(p.x, groundY(p.x, p.z) + 1.3, p.z); p.m.rotation.y = ang;
        p.m.userData.legs.forEach((l, i) => l.rotation.x = sp > 0 ? Math.sin(S.t * (p.chasing ? 14 : 6) + i * Math.PI) * 0.5 : 0);
        if (p.state === "chase" && d < 1.6) { if (hurt("Caught by the coyote!")) { p.state = "patrol"; p.chasing = false; p.cd = 6; } }
      }
      if (p.kind === "gator") {
        // Lurk -> aim (warning) -> short lunge slower than a swimming otter -> rest.
        const d = Math.hypot(S.x - p.x, S.z - p.z), wet = isWater(S.x, S.z);
        p.cd = Math.max(0, p.cd - dt);
        const escaped = () => { p.state = "lurk"; p.cd = 5; bump("escape", "alligator"); toast("You escaped the alligator!"); };
        let sp = 1.2, tx = p.hx + Math.cos(p.a) * 6, tz = p.hz + Math.sin(p.a) * 6;
        if (p.state === "lurk") { p.a += dt * 0.25; if (wet && d < 9 && p.cd <= 0 && alive) { p.state = "aim"; p.t = 0.8; toast("Alligator! Swim away fast or climb onto land!"); sfx("gator", 0.14); } }
        else if (p.state === "aim") { sp = 0; tx = S.x; tz = S.z; p.t -= dt; if (!wet || d > 12) escaped(); else if (p.t <= 0) { p.state = "lunge"; p.t = 1.6; } }
        else { p.t -= dt; sp = 6.5; tx = S.x; tz = S.z; if (!wet || d > 12 || p.t <= 0) escaped(); }
        const ang = Math.atan2(tx - p.x, tz - p.z), nx2 = p.x + Math.sin(ang) * sp * dt, nz2 = p.z + Math.cos(ang) * sp * dt;
        if (sp > 0 && sdf(nx2, nz2) < -0.8) { p.x = nx2; p.z = nz2; }
        p.m.position.set(p.x, -0.25, p.z); p.m.rotation.y = ang;
        if (p.state === "lunge" && d < 2) { if (hurt("Snapped by the alligator!")) { p.state = "lurk"; p.cd = 5; } }
      }
    });
    S.logs.forEach(lg => {
      lg.x += (W.flow + 1.5) * dt; if (lg.x > ARENA) { lg.x = -ARENA; lg.z = W.a * Math.sin(lg.x / W.p) + rand(-W.w + 2, W.w - 2); }
      lg.m.position.set(lg.x, 0.05, lg.z);
      lg.passed = Math.max(0, lg.passed - dt);
      const near = Math.abs(lg.x - S.x) < 2.8 && Math.abs(lg.z - S.z) < 1.1;
      if (near && alive) { if (S.y > -0.6) hurt("Bonked by a log!"); else if (!lg.passed) { lg.passed = 3; bump("under", "logs"); toast("Dove under a log!"); } }
    });
    // Nature finds stay put until collected
    S.nature.forEach(o => {
      if (o.found) return; o.m.userData.ring.scale.setScalar(1 + Math.sin(S.t * 4) * 0.12); o.m.rotation.y += dt * 0.6;
      if (alive && Math.hypot(o.x - S.x, o.z - S.z) < 1.9) {
        o.found = true; S.scene.remove(o.m); G.nature[o.n.id] = (G.nature[o.n.id] || 0) + 1; S.finds.push(o.n.name); save(); renderNature(); flag("treasure");
        S.energy = clamp(S.energy + 6, 0, 100); sfx("sparkle", 0.07); toast(`Nature find: ${o.n.name}! ${o.n.fact}`); toastT = 5;
      }
    });
    // Surprise treasures pop up near the otter now and then
    S.bonusT -= dt;
    if (S.bonusT <= 0 && alive && S.bonus.length < 2) {
      S.bonusT = rand(9, 15);
      for (let i = 0; i < 40; i++) {
        const a = rand(0, Math.PI * 2), r = rand(9, 24), x = clamp(S.x + Math.cos(a) * r, -60, 60), z = clamp(S.z + Math.sin(a) * r, -60, 60);
        if (sdf(x, z) < -3) continue;
        const tr = pickTreasure(), m = treasureMesh(tr); S.scene.add(m);
        S.bonus.push({ tr, m, x, z, y: groundY(x, z) + 0.7, life: 16 });
        sfx("sparkle", 0.05); toast(S.tasks.some(t => t.kind === "treasure" && t.have < t.need) ? "Something sparkly appeared! Check your map." : "Something sparkly appeared nearby!"); break;
      }
    }
    S.bonus = S.bonus.filter(b => {
      b.life -= dt; b.m.position.set(b.x, b.y + Math.sin(S.t * 3) * 0.2, b.z); b.m.userData.gem.rotation.y += dt * 2;
      b.m.userData.ring.scale.setScalar(1 + Math.sin(S.t * 5) * 0.15); b.m.visible = b.life > 3 || Math.floor(S.t * 8) % 2 === 0;
      if (alive && Math.hypot(b.x - S.x, b.z - S.z) < 1.8 && Math.abs(b.y - S.y) < 2) {
        G.treasure[b.tr.id] = (G.treasure[b.tr.id] || 0) + 1; S.finds.push(b.tr.name); save(); renderTreasure(); flag("treasure"); bump("treasure");
        S.energy = clamp(S.energy + 12, 0, 100); let extra = "";
        if ((b.tr.rarity === "Rare" || b.tr.rarity === "Legendary") && S.hearts < 3) { S.hearts++; renderHearts(); extra = " +1 heart!"; }
        sfx("sparkle", 0.09); toast(`Surprise! ${b.tr.rarity} find: ${b.tr.name}!${extra}`);
        S.scene.remove(b.m); return false;
      }
      if (b.life <= 0) { S.scene.remove(b.m); return false; }
      return true;
    });
    // Predator sounds: louder and faster the closer the danger
    S.sndT -= dt;
    if (alive && S.sndT <= 0) {
      let near = null, nd = 1e9;
      S.preds.forEach(p => { if (p.kind === "eagle" && (p.state === "circle" || p.state === "leave")) return; const d = Math.hypot(p.x - S.x, p.z - S.z); if (d < nd) { nd = d; near = p; } });
      if (near) {
        const range = { eagle: 45, coyote: 26, gator: 18 }[near.kind];
        if (nd < range) {
          const k = 1 - nd / range;
          if (near.kind === "eagle") { sfx("eagle", near.state === "swoop" ? 0.2 : 0.07 + 0.11 * k); S.sndT = near.state === "swoop" ? 1.1 : 1.6 - 0.4 * k; }
          else if (near.kind === "coyote") { if (near.chasing) { sfx("growl", 0.06 + 0.16 * k); S.sndT = 0.25 + (1 - k) * 0.9; } else { sfx("howl", 0.03 + 0.06 * k); S.sndT = 4; } }
          else { sfx("gator", 0.04 + (near.state === "lunge" || near.state === "aim" ? 0.16 : 0.08) * k); S.sndT = near.state === "lunge" ? 0.35 : 0.8 + (1 - k) * 1.4; }
        }
      }
      if (!near || S.sndT <= 0) S.sndT = 0.4;
    }
    // Season clock
    if (!S.dead && G.opts.timer && S.t >= SEASON && S.ending <= 0) S.ending = 0.01;
    // HUD
    $("og-time").style.width = clamp(100 - S.t / SEASON * 100, 0, 100) + "%";
    $("og-energy").style.width = S.energy + "%";
    $("og-energy").parentElement.classList.toggle("low", S.energy < 25);
    S.tipT -= dt;
  }

  function draw3D() {
    const W = WATER[G.hab], Lc = LAND[G.hab], o = S.otter, t = S.t;
    o.position.set(S.x, S.y, S.z); o.rotation.y = S.heading;
    // Nose tips down when diving and up when surfacing; belly flat on the slide
    o.rotation.x = S.slide && S.slide.t >= 0 ? 0.35 : S.inWater || S.y < 0 ? clamp(-S.dy * 0.16, -0.55, 0.55) : 0;
    if (S.carryM) { const sc = o.userData.scale; S.carryM.visible = S.carry > 0; S.carryM.position.set(S.x + Math.sin(S.heading) * 1.75 * sc, S.y + 0.15 * sc, S.z + Math.cos(S.heading) * 1.75 * sc); S.carryM.rotation.y = S.heading; S.carryM.scale.setScalar(0.55 + S.carry * 0.15); }
    if (S.world.clouds) S.world.clouds.rotation.y = t * 0.004;
    const moving = Math.abs(S.speed) > 0.5;
    o.userData.legs.forEach((l, i) => l.rotation.x = moving && !S.inWater ? Math.sin(t * 14 + (i % 2) * Math.PI) * 0.6 : 0);
    o.userData.tail.rotation.y = Math.sin(t * (S.inWater ? 8 : 4)) * 0.3;
    o.visible = !(S.inv > 0 && Math.floor(t * 12) % 2) || S.dead;
    if (S.dead) o.rotation.z = Math.min(Math.PI / 2, o.rotation.z + 0.08);
    // Camera follows behind the otter
    // Sun follows the otter so shadows stay crisp nearby
    const sun = S.world.sun; sun.position.set(S.x + 22, 42, S.z + 14); sun.target.position.set(S.x, 0, S.z); sun.target.updateMatrixWorld();
    // Gentle waves; rapids get bigger, faster ripples
    const wp = S.world.water.geometry.attributes.position, base = S.world.wbase, A = W.flow ? 0.13 : W.murky ? 0.03 : G.hab === "snow" ? 0.025 : 0.06, fl = (W.flow || 0) * 0.6;
    for (let i = 0; i < wp.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; wp.array[i * 3 + 1] = Math.sin(x * 0.35 - t * (1.6 + fl)) * A + Math.cos(z * 0.3 + t * 1.2) * A * 0.7; }
    wp.needsUpdate = true; if ((S.frame = (S.frame || 0) + 1) % 3 === 0) S.world.water.geometry.computeVertexNormals();
    const cam = R3.cam, back = 7.8, up = 3.6;
    const cy = S.camYaw;
    const want = new T3.Vector3(S.x - Math.sin(cy) * back, Math.max(S.y + up, groundY(S.x - Math.sin(cy) * back, S.z - Math.cos(cy) * back) + 1.5), S.z - Math.cos(cy) * back);
    if (!S.camInit) { cam.position.copy(want); S.camInit = true; } else cam.position.lerp(want, look ? 0.3 : 0.08);
    cam.lookAt(S.x + Math.sin(cy) * 3, S.y + 1, S.z + Math.cos(cy) * 3);
    // Underwater look
    const under = cam.position.y < 0 || (S.y < -0.9);
    const vis = W.murky ? 4 + lead().t.cochlea * 0.12 : W.vis;
    if (under) { S.scene.fog.color.setHex(W.deep); S.scene.background.setHex(W.deep); S.scene.fog.near = 1; S.scene.fog.far = vis; }
    else { S.scene.fog.color.setHex(Lc.fog); S.scene.background.setHex(Lc.fog); S.scene.fog.near = 45; S.scene.fog.far = 150; }
    S.world.sky.visible = !under; S.world.sky.position.copy(cam.position);
    S.world.water.material.opacity = under ? 0.35 : W.op;
    R3.renderer.render(S.scene, cam);
    drawMap();
  }

  function loop(now) {
    if (!running) return;
    if (S.paused) { lastT = now; requestAnimationFrame(loop); return; }
    const dt = Math.min(0.1, (now - lastT) / 1000 || 0.016); lastT = now;
    update(dt); if (running) draw3D();
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $("og-toast").hidden = true; }
    requestAnimationFrame(loop);
  }

  /* ---------- Picture icons for directions ---------- */
  const SV = (body, vb = "0 0 32 32") => `<svg class="og-ic" viewBox="${vb}" aria-hidden="true" stroke="#0b0a10" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const ICON = {
    trout:    SV('<ellipse cx="14" cy="16" rx="10" ry="6.5" fill="#ff8fb0"/><path d="M23 16 L30 10 L30 22 Z" fill="#ff8fb0"/><circle cx="9.5" cy="14.5" r="1.6" fill="#0b0a10" stroke="none"/><circle cx="16" cy="14" r="1" fill="#c2185b" stroke="none"/><circle cx="19" cy="17" r="1" fill="#c2185b" stroke="none"/>'),
    minnow:   SV('<ellipse cx="14" cy="16" rx="9" ry="5" fill="#c9d6e8"/><path d="M22 16 L29 11 L29 21 Z" fill="#c9d6e8"/><circle cx="10" cy="15" r="1.5" fill="#0b0a10" stroke="none"/>'),
    catfish:  SV('<ellipse cx="15" cy="17" rx="11" ry="6.5" fill="#6b5236"/><path d="M25 17 L31 11 L31 23 Z" fill="#6b5236"/><path d="M5 18 Q1 22 2 26 M6 19 Q4 24 6 27" fill="none"/><circle cx="9" cy="15" r="1.5" fill="#fff" stroke="none"/>'),
    crayfish: SV('<ellipse cx="16" cy="19" rx="5" ry="8" fill="#ff5a3a"/><ellipse cx="8" cy="8" rx="4" ry="5" fill="#ff5a3a"/><ellipse cx="24" cy="8" rx="4" ry="5" fill="#ff5a3a"/><path d="M12 13 L9 12 M20 13 L23 12" fill="none"/>'),
    "golden fish": SV('<ellipse cx="14" cy="16" rx="10" ry="6.5" fill="#ffd23f"/><path d="M23 16 L30 10 L30 22 Z" fill="#ffd23f"/>'),
    eagle:    SV('<path d="M2 15 Q9 7 16 14 Q23 7 30 15 Q23 13 16 21 Q9 13 2 15Z" fill="#6b4a2e"/><circle cx="16" cy="12" r="3.6" fill="#fff"/><path d="M18.5 12.5 L22 13.5 L18.5 14.5Z" fill="#ffb347"/>'),
    coyote:   SV('<path d="M6 6 L11 13 L21 13 L26 6 L25 17 L16 28 L7 17 Z" fill="#c9a06a"/><circle cx="12" cy="17" r="1.6" fill="#0b0a10" stroke="none"/><circle cx="20" cy="17" r="1.6" fill="#0b0a10" stroke="none"/><circle cx="16" cy="24" r="1.8" fill="#0b0a10" stroke="none"/>'),
    alligator: SV('<path d="M2 19 Q6 12 15 13 L30 15 L30 19 L15 21 Q6 23 2 19Z" fill="#4f7a3a"/><circle cx="12" cy="12.5" r="2.4" fill="#d8e04a"/><path d="M17 18 L19 16 L21 18 L23 16 L25 18" fill="none" stroke="#fff" stroke-width="1.5"/>'),
    logs:     SV('<rect x="3" y="11" width="26" height="10" rx="5" fill="#8a6440"/><ellipse cx="25" cy="16" rx="3" ry="5" fill="#c9a06a"/>'),
    flag:     SV('<path d="M8 29 L8 4" fill="none" stroke-width="2.6"/><path d="M8 5 L26 10 L8 16 Z" fill="#ffe066"/>'),
    friends:  SV('<circle cx="10" cy="17" r="7" fill="#9a6440"/><circle cx="22" cy="17" r="7" fill="#c98a5a"/><path d="M16 9 C14 5 9 6 11 10 L16 14 L21 10 C23 6 18 5 16 9Z" fill="#ff5fa2" stroke-width="1.6"/>'),
    heart:    SV('<path d="M16 27 C4 19 3 11 8 8 C12 5 15 8 16 10 C17 8 20 5 24 8 C29 11 28 19 16 27Z" fill="#ff3b5c"/>'),
    bolt:     SV('<path d="M18 3 L7 18 L15 18 L13 29 L25 13 L17 13 Z" fill="#ffd23f"/>'),
    gem:      SV('<path d="M5 12 L10 5 L22 5 L27 12 L16 28 Z" fill="#a47bff"/><path d="M5 12 L27 12 M12 5 L16 28 L20 5" fill="none" stroke-width="1.5"/>'),
    dive:     SV('<path d="M3 10 Q8 7 13 10 T23 10 T30 10" fill="none" stroke="#2b8fc0" stroke-width="2.6"/><path d="M16 13 L16 28 M10 22 L16 28 L22 22" fill="none" stroke-width="3"/>'),
    tree:     SV('<path d="M16 3 L27 22 L5 22 Z" fill="#2f8a4a"/><rect x="13" y="22" width="6" height="7" fill="#6b4a2b"/>'),
    water:    SV('<path d="M3 12 Q8 8 13 12 T23 12 T30 12 M3 20 Q8 16 13 20 T23 20 T30 20" fill="none" stroke="#2b8fc0" stroke-width="3"/>'),
    land:     SV('<path d="M2 24 Q10 12 18 18 T30 14 L30 28 L2 28 Z" fill="#7fbf5a"/>'),
    snow:     SV('<path d="M16 3 V29 M5 9 L27 23 M27 9 L5 23" fill="none" stroke="#5a7fd8" stroke-width="2.8"/>'),
    sun:      SV('<circle cx="16" cy="16" r="6.5" fill="#ffd23f"/><path d="M16 2 V6 M16 26 V30 M2 16 H6 M26 16 H30 M6 6 L9 9 M23 23 L26 26 M26 6 L23 9 M9 23 L6 26" fill="none" stroke="#ff8a00" stroke-width="2.6"/>'),
    ear:      SV('<path d="M16 16 m0 0 a2 2 0 0 1 4 0 a5 5 0 0 1 -9 0 a8 8 0 0 1 15 0 a11 11 0 0 1 -21 0" fill="none" stroke="#e09a1a" stroke-width="3"/>'),
    brain:    SV('<path d="M16 6 C10 4 5 8 6 14 C3 17 5 24 10 24 C12 28 16 27 16 25 C16 27 20 28 22 24 C27 24 29 17 26 14 C27 8 22 4 16 6Z" fill="#ff9fc8"/><path d="M16 6 V25 M10 12 Q13 14 11 17 M22 12 Q19 14 21 17" fill="none" stroke-width="1.6"/>'),
    body:     SV('<ellipse cx="16" cy="18" rx="12" ry="8" fill="#9a6440"/><circle cx="26" cy="12" r="5" fill="#9a6440"/>'),
  };
  ICON.den = SV('<path d="M3 27 Q5 10 16 9 Q27 10 29 27 Z" fill="#8a6440"/><path d="M11 27 Q11 18 16 18 Q21 18 21 27 Z" fill="#2a1a10"/><path d="M12 25 L20 25" stroke="#d8c070" stroke-width="2.4"/><path d="M8 13 Q5 9 3 10 M24 12 Q27 8 29 10" fill="none" stroke="#4a3020"/>');
  ICON.grass = SV('<path d="M10 28 L13 6 M16 28 L16 4 M22 28 L19 6 M7 28 L5 10 M25 28 L27 10" fill="none" stroke="#c8b050" stroke-width="2.6"/><path d="M8 20 L24 20" stroke="#6b4a2b" stroke-width="3.2"/>');
  ICON.slide = SV('<path d="M3 7 L3 28 L29 28 Q14 23 3 7 Z" fill="#8a6440"/><path d="M19 28 Q24 25 30 27" fill="none" stroke="#2b8fc0" stroke-width="2.6"/><ellipse cx="11" cy="17" rx="5.5" ry="2.6" fill="#5a3520" transform="rotate(48 11 17)"/>');
  ICON.storm = SV('<path d="M7 17 Q3 17 3 13 Q3 9 8 9 Q9 4 15 4 Q21 4 22 9 Q28 9 28 14 Q28 17 24 17 Z" fill="#8a93ad"/><path d="M15 17 L11 24 L15 24 L13 30 L20 21 L16 21 L18 17" fill="#ffd23f"/>');
  const TICON = {
    size: ICON.body,
    fur: SV('<path d="M5 22 Q4 12 12 10 Q14 5 19 7 Q26 7 27 14 Q30 20 25 24 L7 24 Z" fill="#a47bff"/><path d="M9 14 L8 11 M14 11 L14 7 M20 10 L22 7 M25 15 L28 13" fill="none" stroke-width="1.8"/>'),
    ext: SV('<circle cx="10" cy="10" r="5" fill="#2ed3c6"/><path d="M14 22 Q22 22 29 13" fill="none" stroke="#2ed3c6" stroke-width="4"/><path d="M14 22 Q22 22 29 13" fill="none" stroke-width="1.2"/>'),
    cochlea: ICON.ear,
    canal: SV('<ellipse cx="11" cy="13" rx="5" ry="9" fill="none" stroke="#ff5fa2" stroke-width="3" transform="rotate(-25 11 13)"/><ellipse cx="21" cy="13" rx="5" ry="9" fill="none" stroke="#a47bff" stroke-width="3" transform="rotate(25 21 13)"/><circle cx="16" cy="24" r="4" fill="#e0b43a"/>'),
    brain: ICON.brain,
  };
  const ARROW = {
    up: '<svg class="og-arr" viewBox="0 0 16 16" aria-label="up"><path d="M8 2 L14 12 L2 12 Z" fill="#138a4a"/></svg>',
    down: '<svg class="og-arr" viewBox="0 0 16 16" aria-label="down"><path d="M8 14 L14 4 L2 4 Z" fill="#c2185b"/></svg>',
    same: '<svg class="og-arr" viewBox="0 0 16 16" aria-label="no change"><circle cx="8" cy="8" r="3.5" fill="#6b6380"/></svg>',
  };
  const KEY = k => `<kbd class="og-key">${k}</kbd>`;
  const coarse = matchMedia("(pointer: coarse)").matches;
  function taskIcon(t) { return t.kind === "eat" ? ICON[t.what] : t.kind === "dodge" ? ICON.eagle : t.kind === "escape" ? ICON[t.what] : t.kind === "under" ? ICON.logs : t.kind === "treasure" ? ICON.gem : t.kind === "friends" ? ICON.friends : t.kind === "den" ? ICON.den : t.kind === "slide" ? ICON.slide : ICON.flag; }
  /* ----- Briefing before each season ----- */
  function traitTips() {
    const t = lead().t, tips = [];
    if (G.hab === "snow") { tips.push(["snow", t.fur >= 65 ? "Thick fur: you stay warm!" : "Thin fur: you get cold fast. Eat a lot!"]); tips.push(["body", t.size >= 60 ? "Big body: holds heat." : "Small body: loses heat fast."]); }
    if (G.hab === "desert") tips.push(["sun", t.fur <= 40 ? "Thin fur: you stay cool!" : "Thick fur: you overheat on land. Cool off in the river."]);
    if (G.hab === "fast") tips.push(["ear", degOf(t.canal) >= 89 ? "Inner ear: sharp turns in the rapids!" : "Inner ear: slow turns in the rapids."]);
    if (G.hab === "murky") tips.push(["ear", t.cochlea >= 65 ? "Great hearing: find fish farther away." : "So-so hearing: find fish only up close."]);
    if (G.hab === "slow") tips.push(["water", "Calm water: easy swimming."]);
    tips.push(["brain", t.brain >= 60 ? "Big brain: see more food on your map." : "Small brain: see less food on your map."]);
    return tips;
  }
  function screenBriefing() {
    G.screen = "brief";
    const plan = planSeason(), tasks = plan.tasks, Y = YEARS[plan.year];
    G.back = G.history.length > 1 ? () => screenHabitat(false) : () => screenHabitat(true);
    const ESC = {
      eagle: [ICON.eagle, [ICON.dive, ICON.tree], "Dive or hide"],
      coyote: [ICON.coyote, [ICON.water], "Jump in water"],
      gator: [ICON.alligator, [ICON.land], "Swim to land"],
      logs: [ICON.logs, [ICON.dive], "Dive under"],
    };
    const controls = (coarse || touchMode)
      ? `<div class="og-ctl"><span class="og-keys-row"><span class="og-mini-stick"><i></i></span></span><small>Left thumb: move</small></div>
         <div class="og-ctl"><span class="og-keys-row">${KEY("↔")}</span><small>Right thumb: swipe to look</small></div>
         <div class="og-ctl"><span class="og-keys-row">${KEY("Jump")}</span><small>Jump / swim up</small></div>
         <div class="og-ctl"><span class="og-keys-row">${KEY("Dive")}</span><small>Dive</small></div>`
      : `<div class="og-ctl"><span class="og-arrows">${KEY("▲")}<span>${KEY("◀")}${KEY("▼")}${KEY("▶")}</span></span><small>Move</small></div>
         <div class="og-ctl"><span class="og-keys-row">${KEY("Space")}</span><small>Jump / swim up</small></div>
         <div class="og-ctl"><span class="og-keys-row">${KEY("▼")}<span class="og-or">or</span>${KEY("Shift")}</span><small>Dive (in water)</small></div>`;
    screen(`<div class="og-card og-wide og-brief">${BACK}
      <p class="og-badge">Generation ${G.gen - 1} · ${HAB[G.hab].name}</p>
      ${plan.year !== "normal" ? `<div class="og-year og-year-${plan.year}">${ICON[Y.icon]}<b>${Y.name}!</b><span>${YEAR_TEXT[plan.year][G.hab]} ${plan.year === "hard" ? "Goals are tougher and fewer otters will survive." : "Goals are easier and more otters will survive."}</span></div>` : ""}
      <h2 class="og-h">Your mission</h2>
      <div class="og-modes"><span>${G.opts.preds ? "Predators on" : "No predators"}</span><button type="button" class="og-link" id="og-change">Change settings</button></div>
      <ul class="og-goals">${tasks.map(t => `<li>${taskIcon(t)}<span>${t.label}</span></li>`).join("")}</ul>
      <div class="og-brief-grid">
        <section><h3 class="og-mini">Danger!</h3>
          ${G.opts.preds ? PREDS[G.hab].map(p => { const [who, how, txt] = ESC[p]; return `<div class="og-row">${who}<b class="og-arrow">➜</b>${how.join("")}<small>${txt}</small></div>`; }).join("") : `<div class="og-row">${ICON.friends}<small>Relaxed mode: no predators. Explore freely!</small></div>`}
        </section>
        <section><h3 class="og-mini">Stay alive</h3>
          <div class="og-row">${ICON.heart}${ICON.heart}${ICON.heart}<small>3 hearts</small></div>
          <div class="og-row">${ICON.trout}<b class="og-arrow">➜</b>${ICON.bolt}<small>Eat for energy</small></div>
          <div class="og-row">${ICON.gem}<b class="og-arrow">➜</b>${ICON.heart}<small>Grab sparkly treasure</small></div>
          ${tasks.some(t => t.kind === "den") ? `<div class="og-row">${ICON.grass}<b class="og-arrow">➜</b>${ICON.den}<small>Carry grass to the orange beam</small></div>` : ""}
          ${tasks.some(t => t.kind === "slide") ? `<div class="og-row">${ICON.slide}<b class="og-arrow">➜</b>${ICON.water}<small>Walk to the blue beam and slide</small></div>` : ""}
        </section>
        <section><h3 class="og-mini">Your otter here</h3>
          ${traitTips().map(([ic, txt]) => `<div class="og-row">${ICON[ic]}<small>${txt}</small></div>`).join("")}
        </section>
      </div>
      ${CL && G.opts.pred !== false ? predBlock() : ""}
      <div class="og-controls">${controls}</div>
      <p class="og-sub og-small">Take your time! The season ends when you finish all ${tasks.length} goals. Stuck? Tap <b>End season</b>. Finishing at least 2 goals still keeps your otter safe.</p>${(coarse || touchMode) && matchMedia("(orientation: portrait)").matches ? '<p class="og-sub og-small">📱 Tip: turn your phone sideways for a bigger view.</p>' : ""}
      <button type="button" class="og-btn" id="og-go">Start season ▶</button></div>`);
    $("og-go").addEventListener("click", () => { beep(660, 0.1, "triangle"); startSeason(); });
    onBack(G.back);
    $("og-change").addEventListener("click", () => screenSettings(screenBriefing, screenBriefing));
    if (CL) document.querySelectorAll(".tg-pred-opts button").forEach(b => b.addEventListener("click", () => { PRED[G.gen] = b.dataset.p; document.querySelectorAll(".tg-pred-opts button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); beep(560, 0.06, "triangle", 0.04); }));
  }

  /* ---------- Between seasons: selection, inheritance, mutation ---------- */
  function endSeason() {
    running = false; keys = {}; $("og-hud").hidden = true; glc.hidden = true; canvas.hidden = false; $("og-touch").hidden = true; endTouch(); setTimeout(disposeScene, 0); document.querySelector(".og-stage").appendChild($("og-corner"));
    showFact("fitness"); G.lastYear = (G.plan && G.plan.year) || "normal";
    if (S.food >= 12) unlock("chef");
    if (S.hits === 0 && !S.quick) unlock("crown");
    if (G.hab === "snow") unlock("scarf");
    const done = S.tasks.length ? tasksDone() : 0, all = S.tasks.length > 0 && done === S.tasks.length;
    // Selection
    const f = G.pop.map(o => fitness(o.t, G.hab));
    const ranked = f.map((v, i) => i).sort((a, b) => f[b] - f[a]);
    G.pop.forEach((o, i) => {
      if (o.lead && S.dead) { o.alive = false; return; }
      if (o.lead && done >= 2) { o.alive = true; return; }
      o.alive = Math.random() < clamp(0.25 + yr().surv + 0.7 * f[i] * (G.plan && G.plan.year === "hard" ? 0.85 : 1), 0.05, 0.98);
    });
    let alive = G.pop.filter(o => o.alive);
    while (alive.length < 3) { const i = ranked.find(j => !G.pop[j].alive && !(G.pop[j].lead && S.dead)); if (i === undefined) break; G.pop[i].alive = true; alive = G.pop.filter(o => o.alive); }
    const drift = ranked.slice(0, 3).some(i => !G.pop[i].alive && !G.pop[i].lead);
    Object.assign(G, { lastFood: S.food, lastDone: done, lastTotal: S.tasks.length || 3, lastAll: all, lastDead: S.dead, lastCause: S.cause, lastGolden: S.golden, drift });
    const me = G.pop.find(o => o.lead);
    G.life.push({ gen: G.gen, hab: G.hab, year: G.lastYear, food: S.counts || {}, ev: S.ev || {}, finds: S.finds || [], hits: S.hits || 0, dead: !!S.dead, cause: S.cause || "",
      done: G.lastDone, survived: !!(me && me.alive), pups: me && me.alive ? Math.min(3, G.lastDone) + (S.golden ? 1 : 0) : 0, golden: !!S.golden });
    G.life = G.life.slice(-40);
    G.plan = null; screenSurvival(f); idleLoop(); flag("life");
  }
  const newContrib = () => Object.fromEntries(TRAITS.map(({ k }) => [k, { surv: 0, breed: 0, player: 0, mut: 0, chance: 0 }]));
  function breed() {
    const surv = G.pop.filter(o => o.alive);
    const fw = surv.map(o => 0.02 + fitness(o.t, G.hab) ** 2);   // fitter parents raise many more pups
    const pick = () => { let r = Math.random() * fw.reduce((a, b) => a + b, 0); for (let i = 0; i < surv.length; i++) { r -= fw[i]; if (r <= 0) return surv[i]; } return surv[surv.length - 1]; };
    const leadParent = surv.find(o => o.lead);
    const extra = leadParent ? Math.min(3, G.lastDone) + (G.lastGolden ? 1 : 0) : 0;
    const pups = []; let mutated = false;
    const before = meanTraits(G.pop), survM = meanTraits(surv), rec = [];
    for (let i = 0; i < POP; i++) {
      const a = i < extra ? leadParent : pick(); let b = pick(); if (b === a && surv.length > 1) b = surv.find(o => o !== a);
      const t = {}, mid = {}, jump = {}; let mut = false;
      TRAITS.forEach(({ k }) => { mid[k] = (a.t[k] + b.t[k]) / 2; jump[k] = 0; let v = mid[k] + gauss() * 6; if (Math.random() < 0.025) { jump[k] = gauss() * 16; v += jump[k]; mut = true; } t[k] = v; });
      pups.push({ t: clampT(t), lead: false, mut, fromLead: a === leadParent });
      rec.push({ mid, jump, extra: i < extra });
      if (mut) mutated = true;
    }
    // Split this generation's change in each trait into its causes
    if (!G.contrib) G.contrib = newContrib();
    const pupM = meanTraits(pups), avg = (arr, k, f) => arr.length ? arr.reduce((s2, r) => s2 + f(r)[k], 0) / arr.length : 0;
    TRAITS.forEach(({ k }) => {
      const nonEx = rec.filter(r => !r.extra), pAll = avg(rec, k, r => r.mid), pNon = nonEx.length ? avg(nonEx, k, r => r.mid) : pAll, mutM = avg(rec, k, r => r.jump);
      const C = G.contrib[k];
      C.surv += survM[k] - before[k]; C.breed += pNon - survM[k]; C.player += pAll - pNon; C.mut += mutM; C.chance += pupM[k] - pAll - mutM;
    });
    const heir = pups.find(p => p.fromLead) || pups[0]; heir.lead = true;
    G.pop = pups; G.mutated = mutated; checkDex(pups); flag("evolution"); flag("anatomy");
    G.history.push(meanTraits(G.pop)); addGallery();
  }

  /* ---------- Screens (DOM overlays) ---------- */
  function screen(html) { const el = $("og-screen"); freeCanvases(el); hidePop(); el.innerHTML = html; el.hidden = !html; if (CL && html) linkTerms(el); if (html) { const b = el.querySelector(".og-btn:not([disabled]), .og-hab, .og-opt, button:not(.og-back)"); if (b) b.focus({ preventScroll: true }); } }
  const BACK = '<button type="button" class="og-back" id="og-back">◀ Back</button>';
  const onBack = fn => { const b = $("og-back"); if (b) b.addEventListener("click", () => { beep(440, 0.06, "triangle", 0.04); fn(); }); };
  function portrait(o, i, cls = "") {
    return `<div class="og-otter ${cls}" data-i="${i}"><canvas width="140" height="96" data-p="${i}"></canvas>${o.lead ? '<span class="og-you">YOU</span>' : ""}${o.mut ? '<span class="og-mut">MUTANT</span>' : ""}${o.newDex ? '<span class="og-new" title="New otter for your Otter-dex!">★</span>' : ""}</div>`;
  }
  function paintPortraits(pop, root) {
    root.querySelectorAll("canvas[data-p]").forEach(cv => {
      const o = pop[+cv.dataset.p], c = cv.getContext("2d");
      c.clearRect(0, 0, 140, 96); c.save();
      drawOtter(c, 64, 92, o.t, { k: 1.0, worn: o.lead ? G.worn : {} }); c.restore();
    });
  }

  /* ---------- Classroom edition (otter-classroom.html sets window.OG_CLASSROOM) ---------- */
  const CL_OPTS = [["short", "⏱", "Short game", "4 generations instead of 8"], ["pred", "🔮", "Predictions", "Guess before each season, check after"], ["big", "🔠", "Big text", "Larger words"]];
  const PRED = {};
  const GLOSS = {
    population: ["Population", "All the animals of one species living in the same place at the same time. In this game, 12 otters.", /\bpopulations?\b/i],
    trait: ["Trait", "A feature of a living thing, such as body size, fur thickness, or the shape of its inner ear.", /\btraits?\b/i],
    generation: ["Generation", "Parents make up one generation. Their pups make up the next.", /\bgenerations?\b/i],
    habitat: ["Habitat", "The place where an animal lives and finds its food, water, and shelter.", /\bhabitats?\b/i],
    selection: ["Natural selection", "Animals whose traits suit their habitat survive and have young more often, so those traits become more common over generations.", /\b(natural )?selection\b/i],
    fitness: ["Fitness", "How well an animal survives and leaves offspring. It does not mean strength or exercise.", /\bfitness\b/i],
    inherit: ["Inheritance (heredity)", "Parents pass traits to their young through their genes. Pups look like a blend of their parents.", /\binherit(s|ed|ance)?\b/i],
    mutation: ["Mutation", "A random change in a gene. It can make a pup a little different from both parents. Mutations happen by chance, not because an animal needs them.", /\bmutations?\b/i],
    drift: ["Genetic drift", "Changes in a population caused by luck, not by how well traits suit the habitat. Luck matters most in small populations.", /\b(genetic )?drift\b/i],
    adapt: ["Adaptation", "A trait that helps an animal survive and reproduce in its habitat, shaped by natural selection over many generations.", /\badapt(ation|ations|ed)?\b/i],
    plastic: ["Phenotypic plasticity", "A change in one animal's body during its own life, like growing thicker fur in winter. Its young do not inherit the change.", /\bplasticity\b/i],
    predator: ["Predator", "An animal that hunts other animals for food. Bald eagles, coyotes, and alligators can hunt otters.", /\bpredators?\b/i],
    mustelid: ["Mustelid", "A member of the weasel family (Mustelidae). Otters, weasels, badgers, minks, and wolverines are all mustelids.", /\bmustelids?\b/i],
    semiaq: ["Semiaquatic", "Living partly in water and partly on land.", /\bsemiaquatic\b/i],
    vibrissae: ["Vibrissae", "Stiff, sensitive whiskers. Otters use them to feel the water move when a fish swims by.", /\bvibrissae\b/i],
    cochlea: ["Cochlea", "The snail-shaped spiral in the inner ear that senses sound.", /\bcochleas?\b/i],
    canals: ["Semicircular canals", "Three looping tubes in the inner ear that sense balance and turning of the head.", /\b(semicircular )?canals?\b/i],
    den: ["Natal den", "A dry, hidden den where a mother otter gives birth to and raises her pups. River otters often move into old burrows dug by other animals.", /\bnatal dens?\b/i],
    endocast: ["Endocast", "A model of the space inside the skull where the brain sat. Scientists use endocasts to study brain size and shape.", /\bendocasts?\b/i],
  };
  function linkTerms(root) {
    const used = new Set(), list = Object.entries(GLOSS);
    root.querySelectorAll(".og-sub, .og-cl-auto").forEach(p => {
      const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), nodes = [];
      while (w.nextNode()) nodes.push(w.currentNode);
      nodes.forEach(n => {
        while (n && !n.parentElement.closest("button, a, b.og-nolink")) {
          let m = null, key = null;
          for (const [k, v] of list) { if (used.has(k)) continue; const x = v[2].exec(n.nodeValue); if (x && (!m || x.index < m.index)) { m = x; key = k; } }
          if (!m) break;
          const hit = n.splitText(m.index), rest = hit.splitText(m[0].length), b = document.createElement("button");
          b.type = "button"; b.className = "og-term"; b.dataset.term = key; b.textContent = hit.nodeValue; hit.replaceWith(b); used.add(key); n = rest;
        }
      });
    });
  }
  function hidePop() { const p = $("og-pop"); if (p) p.remove(); }
  if (CL) document.addEventListener("click", e => {
    const t = e.target.closest(".og-term");
    if (!t) { if (!e.target.closest("#og-pop")) hidePop(); return; }
    hidePop(); const [name, def] = GLOSS[t.dataset.term];
    const p = document.createElement("div"); p.id = "og-pop"; p.className = "og-pop"; p.setAttribute("role", "dialog"); p.setAttribute("aria-label", name);
    p.innerHTML = `<b>${name}</b><p>${def}</p><button type="button" class="og-btn">Got it</button>`;
    document.querySelector(".og-stage").appendChild(p); beep(620, 0.05, "triangle", 0.03);
    const btn = p.querySelector("button"); btn.addEventListener("click", () => { hidePop(); t.focus({ preventScroll: true }); }); btn.focus({ preventScroll: true });
  });
  function applyOpts() { if (CL) document.body.classList.toggle("og-big", !!G.opts.big); }
  function predBlock() {
    const cur = PRED[G.gen];
    return `<section class="tg-pred"><h3 class="og-mini">Make a prediction (optional)</h3><p class="og-sub og-small">Which trait do you think will change the most in the population this season?</p><div class="tg-pred-opts">${TRAITS.map(({ k, name }) => `<button type="button" data-p="${k}" aria-pressed="${cur === k}">${TICON[k]}<span>${name}</span></button>`).join("")}<button type="button" data-p="none" aria-pressed="${cur === "none"}"><span class="tg-ic">?</span><span>Not sure</span></button></div></section>`;
  }
  const REFLECT_Q = [
    "Look at the otters that were lost. What did their traits have in common?",
    "Your otter's fur can thicken during a cold season, but its pups don't inherit that change. Why not? (Hint: plasticity.)",
    "Did any pup carry a mutation? Would that mutation help, hurt, or not matter in this habitat?",
    "Sometimes a well-suited otter is lost by bad luck. Why does luck matter more in a small population?",
    "If you moved to a very different habitat, which trait would change first? How could you test your prediction?",
    "No single otter changed its own genes. So what does it mean to say the population evolved?",
  ];
  function reflectBlock(prev, now) {
    const gen = G.gen, pr = PRED[gen], nm = k => TRAITS.find(t => t.k === k).name;
    const top = TRAITS.map(({ k }) => [k, now[k] - prev[k]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0];
    const said = pr ? (pr === "none" ? "You were not sure, and that is a fine place to start." : `You predicted <b class="og-nolink">${nm(pr)}</b>.`) : "You did not make a prediction this time.";
    const big = Math.abs(top[1]) < 1 ? "No trait changed much this generation." : `<b class="og-nolink">${nm(top[0])}</b> changed the most (${top[1] > 0 ? "up" : "down"} ${top[0] === "canal" ? Math.abs(degOf(now.canal) - degOf(prev.canal)) + "°" : Math.abs(Math.round(top[1]))}).`;
    const match = pr && pr !== "none" && Math.abs(top[1]) >= 1 ? (pr === top[0] ? " Your prediction matched." : " That is different from your prediction. Scientists learn from surprises too.") : "";
    return `<section class="tg-reflect"><h3 class="og-mini">Think like a scientist</h3><p class="og-cl-auto">${said} ${big}${match}</p><p class="og-cl-auto"><b>Talk about it:</b> ${REFLECT_Q[(gen - 1) % REFLECT_Q.length]}</p></section>`;
  }
  function screenMeet(next) {
    G.screen = "meet"; const first = next !== screenTitle;
    screen(`<div class="og-card og-wide og-meet">${first ? "" : BACK}
      <p class="og-badge">Meet the animal</p>
      <h2 class="og-h">The North American river otter</h2>
      <p class="og-sub"><i>Lontra canadensis</i> · tap any <span class="og-term-key">underlined word</span> to see what it means</p>
      <div class="og-meet-grid"><canvas id="og-meet-cv" width="280" height="190" aria-label="Drawing of a river otter"></canvas>
      <ul class="og-meet-facts">
        <li class="og-cl-auto"><b>Who:</b> River otters are mustelids, members of the weasel family.</li>
        <li class="og-cl-auto"><b>Where:</b> Rivers, lakes, marshes, and coasts across much of North America. They are semiaquatic: they hunt in water and rest and raise pups on land.</li>
        <li class="og-cl-auto"><b>Size:</b> About 1 meter (3 feet) from nose to tail tip, and 5 to 14 kg (11 to 30 pounds).</li>
        <li class="og-cl-auto"><b>Food:</b> Mostly fish, plus crayfish, frogs, and other small animals.</li>
        <li class="og-cl-auto"><b>Built for water:</b> Thick, waterproof fur, webbed feet, and a strong tail. They close their ears and nostrils when they dive, and feel for prey with sensitive whiskers called vibrissae.</li>
        <li class="og-cl-auto"><b>Family:</b> A mother usually has 2 or 3 pups each spring, in a den near the water.</li>
      </ul></div>
      <div class="tg-reflect"><h3 class="og-mini">Why our lab studies otters</h3><p class="og-cl-auto">Our lab uses CT scans of skulls to study the brain (from endocasts) and the inner ear of otters and their relatives. The inner ear has a cochlea for hearing and semicircular canals for balance. In this game you will watch these parts, and the otters' bodies, evolve over many generations.</p></div>
      <div class="og-actions"><button type="button" class="og-btn" id="og-meet-go">${first ? "Let's play ▶" : "Back to the title"}</button></div></div>`);
    const cv = $("og-meet-cv"), c = cv.getContext("2d"); c.save(); c.scale(2, 2); drawOtter(c, 66, 92, { size: 55, fur: 55, ext: 50, cochlea: 50, canal: valOfDeg(84), brain: 50 }, { k: 1.0, worn: {} }); c.restore();
    G.met = true; save();
    $("og-meet-go").addEventListener("click", () => { beep(660, 0.1, "triangle"); next(); });
    onBack(screenTitle);
  }
  /* ----- Intro: a short animated story that explains the goal ----- */
  const INTRO = [
    { h: "You are a river otter", p: "Each season you play as one otter in a 3D world. Swim, explore, and find food." },
    { h: "Finish the season's goals", p: "Eat fish, dodge predators, and finish your goals. In the water, press ▼ (or the Dive button) to dive deep." },
    { h: "Make a home and play", p: "Carry dry grass to line your den, and slide down muddy banks like real otters. Every goal you finish means extra pups." },
    { h: "Watch your otters evolve", p: "Pups inherit their parents' traits. Over many generations, the whole population evolves to fit its habitat. That is your mission!" },
  ];
  function introFrame(c, scene, tt) {
    const W = 480, H = 270, sea = 168;
    const sky = c.createLinearGradient(0, 0, 0, sea); sky.addColorStop(0, scene === 3 ? "#2b1d5c" : "#5fb4ef"); sky.addColorStop(1, scene === 3 ? "#ff8fb8" : "#d6f0ff");
    c.fillStyle = sky; c.fillRect(0, 0, W, sea);
    if (scene !== 3) { c.fillStyle = "rgba(255,255,255,0.9)"; [[80, 40], [300, 28], [420, 55]].forEach(([x, y], i) => { const dx = ((x + tt * 6 * (i + 1)) % (W + 80)) - 40; c.beginPath(); c.ellipse(dx, y, 30, 10, 0, 0, 7); c.ellipse(dx + 18, y - 6, 18, 9, 0, 0, 7); c.fill(); }); }
    c.fillStyle = "#4f8a5f"; c.beginPath(); c.moveTo(0, sea); for (let x = 0; x <= W; x += 40) c.lineTo(x, sea - 22 - Math.sin(x * 0.03) * 12); c.lineTo(W, sea); c.fill();
    const wg = c.createLinearGradient(0, sea, 0, H); wg.addColorStop(0, "#58c6e0"); wg.addColorStop(1, "#1f5f8a"); c.fillStyle = wg; c.fillRect(0, sea, W, H - sea);
    c.strokeStyle = "rgba(255,255,255,0.6)"; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= W; x += 8) c.lineTo(x, sea + Math.sin(x * 0.06 + tt * 3) * 2); c.stroke();
    const fish = (x, y, f = 1, col = "#ff8fb0") => { c.save(); c.translate(x, y); c.scale(f, 1); c.fillStyle = col; c.strokeStyle = "#0b0a10"; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 0, 11, 6, 0, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-10, 0); c.lineTo(-18, -6); c.lineTo(-18, 6); c.closePath(); c.fill(); c.stroke(); c.restore(); };
    const T = { size: 55, fur: 55, ext: 50, cochlea: 50, canal: valOfDeg(84), brain: 50 };
    const plant = (x, h) => { c.strokeStyle = "#3f8a4a"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, H); c.quadraticCurveTo(x + Math.sin(tt * 2 + x) * 8, H - h / 2, x + Math.sin(tt * 2 + x) * 4, H - h); c.stroke(); };
    [40, 52, 210, 380, 395, 450].forEach((x, i) => plant(x, 40 + (i % 3) * 14));
    if (scene === 0) {
      const x = ((tt * 60) % (W + 140)) - 70;
      drawOtter(c, x, sea + 16, T, { swim: true, time: tt, moving: true, k: 0.9 });
      fish(((W - tt * 40) % (W + 60) + W + 60) % (W + 60) - 30, 225, -1); fish(((W + 200 - tt * 30) % (W + 60) + W + 60) % (W + 60) - 30, 240, -1, "#c9d6e8");
    } else if (scene === 1) {
      const k = (tt % 4) / 4, dive = Math.sin(Math.min(1, k * 1.6) * Math.PI), x = 90 + k * 280, y = sea + 16 + dive * 70;
      fish(330 - k * 40, 235, -1);
      const ex = 360 - k * 200, ey = 40 + Math.sin(tt * 3) * 6; c.fillStyle = "#3b2a1e"; c.beginPath(); c.moveTo(ex - 40, ey); c.quadraticCurveTo(ex - 15, ey - 18 * Math.sin(tt * 8), ex, ey); c.quadraticCurveTo(ex + 15, ey - 18 * Math.sin(tt * 8), ex + 40, ey); c.quadraticCurveTo(ex, ey + 12, ex - 40, ey); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(ex - 2, ey - 2, 7, 0, 7); c.fill();
      drawOtter(c, x, y, T, { swim: true, time: tt, moving: true, k: 0.85, tilt: dive > 0.05 && k < 0.31 ? 0.5 : k > 0.31 && dive > 0.05 ? -0.4 : 0 });
      if (dive > 0.3) for (let i = 0; i < 4; i++) { c.fillStyle = "rgba(230,250,255,0.8)"; c.beginPath(); c.arc(x - 20 - i * 8, y - 14 - ((tt * 40 + i * 9) % 30), 2.5, 0, 7); c.fill(); }
      c.fillStyle = "#fff"; c.strokeStyle = "#0b0a10"; c.lineWidth = 2; c.beginPath(); c.roundRect ? c.roundRect(W - 62, H - 54, 44, 40, 8) : c.rect(W - 62, H - 54, 44, 40); c.fill(); c.stroke();
      c.fillStyle = k < 0.31 ? "#ff5fa2" : "#0b0a10"; c.beginPath(); c.moveTo(W - 40, H - 22); c.lineTo(W - 52, H - 44); c.lineTo(W - 28, H - 44); c.closePath(); c.fill();
    } else if (scene === 2) {
      c.fillStyle = "#6b4a30"; c.beginPath(); c.moveTo(250, sea - 20); c.quadraticCurveTo(330, sea - 110, 420, sea - 20); c.fill(); c.fillStyle = "#120c08"; c.beginPath(); c.ellipse(335, sea - 30, 22, 18, 0, 0, 7); c.fill();
      c.strokeStyle = "#4a3020"; c.lineWidth = 3; c.beginPath(); c.arc(335, sea - 30, 30, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      const lined = Math.floor((tt % 6) / 2); c.strokeStyle = "#d8c070"; c.lineWidth = 2.5; for (let i = 0; i < lined; i++) { c.beginPath(); c.moveTo(322 + i * 9, sea - 16); c.lineTo(332 + i * 9, sea - 22); c.stroke(); }
      c.fillStyle = "#4a3220"; c.beginPath(); c.moveTo(0, sea - 60); c.lineTo(110, sea); c.lineTo(0, sea); c.fill();
      const k = (tt % 2) / 2, x = 70 + k * 210;
      drawOtter(c, x, sea - 20 + (x < 110 ? -(110 - x) * 0.5 : 0), T, { time: tt, moving: true, k: 0.75 });
      c.strokeStyle = "#c8b050"; c.lineWidth = 2.5; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + 32, sea - 38 + i * 2); c.lineTo(x + 50, sea - 36 + i * 3); c.stroke(); }
    } else {
      const g = Math.min(1, (tt % 6) / 4);
      c.fillStyle = "#7fbf5a"; c.fillRect(0, sea - 26, W, 26);
      for (let i = 0; i < 4; i++) {
        const tr = { size: 40 + g * 25 + i * 3, fur: 30 + g * 50 + i * 4, ext: 70 - g * 35, cochlea: 50, canal: valOfDeg(84), brain: 45 + g * 15 };
        drawOtter(c, 70 + i * 110, sea - 6, tr, { time: tt, k: 0.62 + (i % 2) * 0.06, face: i % 2 ? -1 : 1 });
      }
      c.fillStyle = "#fff"; c.font = "700 18px Fredoka, Arial, sans-serif"; c.textAlign = "center"; c.fillText("Generation " + Math.round(g * GENS), W / 2, 34);
      c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(140, 44, 200, 8); c.fillStyle = "#ffd23f"; c.fillRect(140, 44, 200 * g, 8);
    }
  }
  function screenIntro(next) {
    G.screen = "intro"; let i = 0, t0 = performance.now(), raf = 0;
    screen(`<div class="og-card og-wide og-intro">
      <p class="og-badge">How to play</p>
      <canvas id="og-intro-cv" width="480" height="270" aria-hidden="true"></canvas>
      <div class="og-intro-txt" aria-live="polite"><h2 class="og-h" id="og-intro-h"></h2><p class="og-sub" id="og-intro-p"></p></div>
      <div class="og-intro-dots">${INTRO.map((_, k) => `<i data-k="${k}"></i>`).join("")}</div>
      <div class="og-actions"><button type="button" class="og-btn ghost" id="og-intro-skip">Skip</button><button type="button" class="og-btn" id="og-intro-next">Next ▶</button></div></div>`);
    const cv = $("og-intro-cv"), c = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2); cv.width = 480 * dpr; cv.height = 270 * dpr;
    const show = k => {
      i = k; t0 = performance.now(); $("og-intro-h").textContent = INTRO[k].h; $("og-intro-p").textContent = INTRO[k].p;
      document.querySelectorAll(".og-intro-dots i").forEach((d, j) => d.classList.toggle("on", j <= k));
      $("og-intro-next").textContent = k === INTRO.length - 1 ? "Let's play ▶" : "Next ▶"; if (reduce) draw();
    };
    const finish = () => { cancelAnimationFrame(raf); G.intro = true; save(); next(); };
    const draw = () => { c.setTransform(dpr, 0, 0, dpr, 0, 0); introFrame(c, i, reduce ? 1.5 : (performance.now() - t0) / 1000); };
    const tick = () => {
      if (!cv.isConnected) return;
      draw(); if ((performance.now() - t0) > 6500 && i < INTRO.length - 1) show(i + 1);
      raf = requestAnimationFrame(tick);
    };
    $("og-intro-next").addEventListener("click", () => { beep(620, 0.07, "triangle", 0.04); if (i < INTRO.length - 1) show(i + 1); else finish(); });
    $("og-intro-skip").addEventListener("click", finish);
    show(0); if (!reduce) raf = requestAnimationFrame(tick);
  }
  function screenWords() {
    G.screen = "words";
    screen(`<div class="og-card og-wide">${BACK}
      <h2 class="og-h">Key words</h2>
      <p class="og-sub og-small">The words scientists use for what happens in this game.</p>
      <dl class="og-words">${Object.values(GLOSS).map(([n, d]) => `<div><dt>${n}</dt><dd>${d}</dd></div>`).join("")}</dl>
      <div class="og-actions"><button type="button" class="og-btn" id="og-words-ok">Back to the title</button></div></div>`);
    onBack(screenTitle); $("og-words-ok").addEventListener("click", screenTitle);
  }
  applyOpts();
  { const st = document.createElement("style"); st.textContent = `
    .og-intro canvas { width: min(100%, 26rem); margin: 0 auto; aspect-ratio: 16 / 9; border: 3px solid #0b0a10; border-radius: 14px; background: #5fb4ef; display: block; }
    .og-intro-txt { min-height: 5.2rem; display: grid; gap: 0.3rem; align-content: start; }
    .og-intro-txt .og-h { margin: 0; }
    .og-intro-dots { display: flex; gap: 0.4rem; justify-content: center; }
    .og-intro-dots i { width: 0.7rem; height: 0.7rem; border-radius: 50%; border: 2px solid #0b0a10; background: #fff; }
    .og-intro-dots i.on { background: #ff5fa2; }
    .og-or { font: 600 0.75rem var(--og-font, sans-serif); color: #6b6380; margin: 0 0.25rem; align-self: center; }
    @media (max-height: 560px) { .og-intro canvas { width: auto; height: 34vh; } .og-intro-txt { min-height: 0; } }`; document.head.appendChild(st); }

  function screenSettings(next, back = screenTitle) {
    G.screen = "settings"; G.back = back;
    const opt = (k, val, ic, title, sub) => `<button type="button" class="og-opt" data-k="${k}" data-v="${val}" aria-pressed="${G.opts[k] === val}">${ic}<b>${title}</b><span>${sub}</span></button>`;
    screen(`<div class="og-card og-wide">${BACK}
      <h2 class="og-h">How do you want to play?</h2>
      <h3 class="og-mini">Predators</h3>
      <div class="og-opts">${opt("preds", true, ICON.eagle, "Predators on", "Eagles, coyotes, and alligators. More challenge!")}${opt("preds", false, ICON.friends, "No predators", "Relaxed exploring, great for little kids.")}</div>
      ${CL ? `<h3 class="og-mini">Classroom options</h3><div class="og-opts tg-cl-opts">${CL_OPTS.map(([k, ic, t, sub]) => `<button type="button" class="og-opt tg-tog" data-t="${k}" aria-pressed="${k === "pred" ? G.opts.pred !== false : !!G.opts[k]}"><span class="tg-ic">${ic}</span><b>${t}</b><span>${sub}</span></button>`).join("")}</div>${G.inRun && G.history.length > 1 ? '<p class="og-sub og-small">Short game takes effect when you start a new population.</p>' : ""}` : ""}
      <button type="button" class="og-btn" id="og-set-go">Let's go ▶</button></div>`);
    document.querySelectorAll(".og-opt[data-t]").forEach(b => b.addEventListener("click", () => {
      const k = b.dataset.t, on = b.getAttribute("aria-pressed") !== "true"; G.opts[k] = on; b.setAttribute("aria-pressed", String(on)); save(); applyOpts(); beep(560, 0.06, "triangle", 0.04);
    }));
    document.querySelectorAll(".og-opt[data-k]").forEach(b => b.addEventListener("click", () => {
      G.opts[b.dataset.k] = b.dataset.v === "true"; save(); beep(560, 0.06, "triangle", 0.04);
      document.querySelectorAll(`.og-opt[data-k="${b.dataset.k}"]`).forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    }));
    $("og-set-go").addEventListener("click", () => { beep(660, 0.1, "triangle"); next(); });
    onBack(back);
  }
  const hasCollections = () => Object.keys(G.unlocked).length || Object.keys(G.dex).length || Object.keys(G.treasure).length || G.gallery.length || Object.keys(G.seen).length;
  function newGame() {
    G.inRun = false; G.pop = []; G.history = []; G.gen = 1; G.habSeasons = {}; G.plan = null; G.life = []; save(); updatePanels();
    if (window.SQ_track && !CL) window.SQ_track("play", "otter-game");
    const go = () => screenSettings(() => screenHabitat(true)), afterIntro = CL && !G.met ? () => screenMeet(go) : go;
    if (!G.intro) { screenIntro(afterIntro); return; }
    afterIntro();
  }
  function screenTitle() {
    G.screen = "title";
    const saved = G.inRun && G.pop.length && G.gen <= GENS;
    screen(`<div class="og-card og-title">
      <p class="og-badge">SQuEACs Lab presents</p>
      <h2 class="og-logo">Otter<br><span>Evolution</span></h2>
      ${saved ? `<div class="og-welcome"><b>Welcome back!</b><span>Your otters are on generation ${G.gen - 1} in the ${HAB[G.hab].name}, with ${GENS - G.gen + 1} ${GENS - G.gen + 1 === 1 ? "season" : "seasons"} to go. Keep going, or start over with a new population?</span></div>` : `<p class="og-sub">Guide a population of river otters through ${GENS} generations and watch evolution happen.</p>
      <ol class="og-steps">
        <li><span><b>Play a season</b> as one otter. Eat, swim, and dodge danger.</span></li>
        <li><span><b>Survive and raise pups.</b> Traits pass to the next generation, with the occasional mutation.</span></li>
        <li><span><b>Watch the population evolve</b> to fit its habitat.</span></li>
      </ol>`}
      <div class="og-actions">${saved ? `<button type="button" class="og-btn" id="og-continue">▶ Continue · Gen ${G.gen - 1}</button><button type="button" class="og-btn ghost" id="og-play">New game</button>` : '<button type="button" class="og-btn" id="og-play">Play</button>'}</div>
      <button type="button" class="og-link" id="og-howto">▶ Watch how to play</button>
      ${saved ? '<p class="og-sub og-small">A new game erases your current generations. Your outfits, Otter-dex, treasures, and journal stay.</p>' : ""}
      ${CL ? '<div class="tg-cl-links"><button type="button" class="og-btn ghost" id="og-meet">🦦 Meet the river otter</button><button type="button" class="og-link" id="og-words">Key words</button><a class="og-link" href="otter-teachers.html">For teachers</a></div>' : ""}
      ${hasCollections() || saved ? '<button type="button" class="og-link" id="og-erase">Erase everything and start fresh</button>' : ""}</div>`);
    if (CL) { $("og-meet").addEventListener("click", () => screenMeet(screenTitle)); $("og-words").addEventListener("click", screenWords); }
    $("og-howto").addEventListener("click", () => screenIntro(screenTitle));
    const cont = $("og-continue"); if (cont) cont.addEventListener("click", () => { beep(660, 0.1, "triangle"); screenBriefing(); });
    $("og-play").addEventListener("click", () => { beep(660, 0.1, "triangle"); newGame(); });
    const er = $("og-erase"); if (er) er.addEventListener("click", screenErase);
  }
  function screenErase() {
    G.screen = "erase";
    screen(`<div class="og-card">${BACK}
      <h2 class="og-h">Erase everything?</h2>
      <p class="og-sub">This deletes your otters and generations, plus every outfit, Otter-dex otter, treasure, journal card, and brain and ear drawing you've collected. Your settings stay. This can't be undone.</p>
      <div class="og-actions"><button type="button" class="og-btn og-danger" id="og-erase-yes">Yes, erase everything</button><button type="button" class="og-btn ghost" id="og-erase-no">Keep my stuff</button></div></div>`);
    onBack(screenTitle); $("og-erase-no").addEventListener("click", screenTitle); $("og-erase-no").focus({ preventScroll: true });   // safe default
    $("og-erase-yes").addEventListener("click", () => {
      Object.assign(G, { pop: [], history: [], gen: 1, habSeasons: {}, plan: null, inRun: false, runs: [], seen: {}, unlocked: {}, worn: {}, dex: {}, treasure: {}, gallery: [], nature: {}, life: [], runCount: 0, runId: 0 });
      save(); renderCloset(); renderDex(); renderTreasure(); updatePanels(); resetJournal();
      document.querySelectorAll(".og-slot .og-badge-new").forEach(x => { x.hidden = true; x.parentElement.classList.remove("has-new"); }); $("og-bag").classList.remove("has-new");
      beep(330, 0.15, "triangle", 0.05); screenTitle(); toast("Everything erased. Fresh start!");
    });
  }
  const JOURNAL_START = $("og-fact").innerHTML;
  function resetJournal() { $("og-fact").innerHTML = JOURNAL_START; }
  function screenHabitat(fresh) {
    G.screen = "habitat"; G.back = fresh ? () => screenSettings(() => screenHabitat(true)) : screenBriefing;
    screen(`<div class="og-card og-wide">${BACK}
      <h2 class="og-h">${fresh ? "Choose a home for your otters" : "Stay or move?"}</h2>
      <p class="og-sub">${fresh ? "Each habitat favors different traits." : "Moving changes which traits natural selection favors."}</p>
      <div class="og-habs">${ORDER.map(k => `<button type="button" class="og-hab og-hab-${k}${!fresh && k === G.hab ? " current" : ""}" data-h="${k}"><b>${HAB[k].name}</b><span>${HAB[k].blurb}</span>${!fresh && k === G.hab ? "<em>Current home</em>" : ""}</button>`).join("")}</div></div>`);
    document.querySelectorAll(".og-hab").forEach(b => b.addEventListener("click", () => {
      G.hab = b.dataset.h; beep(520, 0.08, "triangle");
      if (fresh) { if (CL) GENS = G.opts.short ? 4 : 8; G.gen = 1; G.pop = newPopulation(); G.history = [meanTraits(G.pop)]; G.startHab = G.hab; G.habSeasons = {}; G.inRun = true; G.plan = null; G.contrib = newContrib();
        { const last = G.gallery[G.gallery.length - 1]; if (last && last.label && last.run === G.runId && G.history.length <= 1) G.gallery.pop(); else { G.runCount = (G.runCount || 0) + 1; G.runId = G.runCount; } } setTimeout(save, 0); addGallery("Starting otters"); }
      updatePanels(); screenBriefing();
    }));
    onBack(G.back);
  }
  function screenSurvival(f) {
    G.screen = "gen";
    const lost = G.pop.filter(o => !o.alive).length;
    screen(`<div class="og-card og-wide">
      <p class="og-badge">Generation ${G.gen - 1} · ${HAB[G.hab].name}</p>
      <h2 class="og-h">Season over! Who survived?</h2>
      <p class="og-sub">${G.lastDead ? `Your otter was lost. ${G.lastCause} You'll play next season as a pup from another family.` : `Your otter ate <b>${G.lastFood}</b> food and finished <b>${G.lastDone} of ${G.lastTotal || 3}</b> goals${G.lastDone >= 2 ? ", so it survives and raises extra pups" : ""}.`} Across the population, otters whose traits suit this habitat had better odds.${G.lastYear === "hard" ? " It was a hard year, so selection was stronger." : G.lastYear === "good" ? " It was a good year, so more otters made it." : ""}</p>
      <div class="og-grid" id="og-grid">${G.pop.map((o, i) => portrait(o, i)).join("")}</div>
      <p class="og-result" id="og-result" aria-live="polite"></p>
      <button type="button" class="og-btn" id="og-next" disabled>See the pups →</button></div>`);
    paintPortraits(G.pop, $("og-grid"));
    const order = G.pop.map((o, i) => i).filter(i => !G.pop[i].alive);
    let k = 0;
    const step = () => {
      if (k < order.length) { const el = document.querySelector(`.og-otter[data-i="${order[k]}"]`); el.classList.add("lost"); beep(200 - k * 8, 0.12, "sine", 0.04); k++; setTimeout(step, reduce ? 0 : 260); }
      else {
        $("og-result").textContent = `${POP - lost} of ${POP} otters survived.`;
        const b = $("og-next"); b.disabled = false; b.focus({ preventScroll: true });
        showFact(G.drift && G.gen > 1 ? "drift" : "selection");
      }
    };
    setTimeout(step, 500);
    $("og-next").addEventListener("click", () => { beep(600, 0.08, "triangle"); breed(); screenPups(); });
  }
  function screenPups() {
    const prev = G.history[G.history.length - 2], now = G.history[G.history.length - 1];
    const changes = TRAITS.map(({ k, name, color }) => {
      const d = k === "canal" ? degOf(now[k]) - degOf(prev[k]) : Math.round(now[k] - prev[k]);
      const unit = k === "canal" ? "°" : "";
      const start = G.history[0][k];
      return `<li><span class="og-cname">${TICON[k]}${name}</span><span class="og-cmp"><canvas data-tk="${k}" data-tv="${start}" title="Starting otters"></canvas><i aria-hidden="true">▸</i><canvas data-tk="${k}" data-tv="${now[k]}" title="Now"></canvas></span><b class="${d > 0 ? "up" : d < 0 ? "down" : ""}">${d > 0 ? ARROW.up + "+" : d < 0 ? ARROW.down : ARROW.same}${d}${unit}</b></li>`;
    }).join("");
    screen(`<div class="og-card og-wide">
      <p class="og-badge">Generation ${G.gen} is born</p>
      <h2 class="og-h">Meet the pups</h2>
      <p class="og-sub">Each pup inherits a blend of its parents' traits.${G.mutated ? " A few carry new mutations." : ""}</p>
      <div class="og-grid" id="og-grid">${G.pop.map((o, i) => portrait(o, i)).join("")}</div>
      <h3 class="og-h3">How the population changed</h3>
      <p class="og-sub og-small">Pictures compare the starting otters (generation 0, left) with this generation (right). Numbers show the change since last generation.</p>
      <ul class="og-changes og-changes-pics">${changes}</ul>
      ${CL ? reflectBlock(prev, now) : ""}
      <div class="og-actions"><button type="button" class="og-btn" id="og-next">${G.gen + 1 > GENS ? "See your results →" : "Play next season →"}</button>
      ${G.gen + 1 <= GENS ? '<button type="button" class="og-btn ghost" id="og-move">Move to a new habitat</button>' : ""}</div></div>`);
    paintPortraits(G.pop, $("og-grid")); paintTraits($("og-screen"));
    showFact("inherit"); if (G.mutated) setTimeout(() => showFact("mutation"), 600);
    G.gen++; updatePanels(); checkTraitUnlocks(); save();
    $("og-next").addEventListener("click", () => { beep(660, 0.08, "triangle"); G.gen > GENS ? screenSummary() : screenBriefing(); });
    const mv = $("og-move"); if (mv) mv.addEventListener("click", () => screenHabitat(false));
  }
  function whyCards(start, end) {
    if (!G.contrib) return "";
    // Which habitats this population lived in, and the trait values they favored
    const seasons = {}; G.life.forEach(e => seasons[e.hab] = (seasons[e.hab] || 0) + 1);
    const habs = Object.entries(seasons).sort((a, b) => b[1] - a[1]), nS = habs.reduce((a, [, n]) => a + n, 0) || 1;
    const habText = habs.map(([h, n]) => `the ${HAB[h].name} (${n} ${n === 1 ? "season" : "seasons"})`).join(" and ") || `the ${HAB[G.hab].name}`;
    const PARTS = [["surv", "Survival of the best-suited", "#3ddc6f"], ["breed", "Best-suited parents raised more pups", "#2ed3c6"], ["player", "Your otter's family (extra pups from goals)", "#ff5fa2"], ["mut", "Mutation", "#ffb347"], ["chance", "Luck (genetic drift)", "#a47bff"]];
    const cards = TRAITS.map(({ k, name }) => {
      const u = k === "canal" ? 0.35 : 1, unit = k === "canal" ? "°" : "", C = G.contrib[k];
      const vals = PARTS.map(([key]) => C[key] * u), max = Math.max(1, ...vals.map(Math.abs));
      const d = (end[k] - start[k]) * u, dir = d >= 0 ? "up" : "down";
      const target = habs.length ? habs.reduce((a, [h, n]) => a + HAB[h].opt[k] * n, 0) / nS : HAB[G.hab].opt[k];
      const want = target > start[k] + 3 ? "higher" : target < start[k] - 3 ? "lower" : "about the same";
      const topI = vals.reduce((bi, v, i) => Math.abs(v) > Math.abs(vals[bi]) ? i : bi, 0), top = PARTS[topI][0];
      const lname = name.toLowerCase();
      const WORD = { size: ["bigger bodies", "smaller bodies"], fur: ["thicker fur", "thinner fur"], ext: ["longer ears and tails", "shorter ears and tails"],
        cochlea: ["flatter, longer cochleas", "more tightly coiled cochleas"], canal: ["wider canal angles", "narrower canal angles"], brain: ["bigger brains", "smaller brains"] }[k];
      const hiHabs = habs.filter(([h]) => HAB[h].opt[k] > start[k] + 3).map(([h]) => HAB[h].name), loHabs = habs.filter(([h]) => HAB[h].opt[k] < start[k] - 3).map(([h]) => HAB[h].name);
      const sel = vals[0] + vals[1], others = PARTS.map((pp, i) => [pp, vals[i]]).slice(2);
      const against = others.filter(([, v]) => Math.sign(v) !== Math.sign(sel)).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))[0];
      const favored = want === "higher" ? WORD[0] : want === "lower" ? WORD[1] : null;
      let why;
      if (Math.abs(d) < 2) {
        if (hiHabs.length && loHabs.length) why = `Barely changed. Your habitats pulled in opposite directions: the ${hiHabs.join(" and ")} favored ${WORD[0]}, while the ${loHabs.join(" and ")} favored ${WORD[1]}.`;
        else if (!favored) why = `Barely changed. Your habitats favored ${lname} close to where the starting otters began, so selection had little to push.`;
        else if (against && Math.abs(against[1]) > 0.8) why = `Barely changed. Selection favored ${favored}, but ${against[0][1].toLowerCase().replace(/ \(.*\)/, "")} pulled it back.`;
        else why = `Barely changed. Selection favored ${favored}, but ${GENS} generations weren't enough to move it far.`;
      }
      else if (top === "surv" || top === "breed") why = `Natural selection did most of the work. ${hiHabs.length && loHabs.length ? "Overall, your habitats" : habText.replace(/^./, c => c.toUpperCase())} favored ${d > 0 ? WORD[0] : WORD[1]}, so otters with them survived and raised more pups.`;
      else if (top === "player") why = `Your otter's family made the biggest difference. Finishing goals gave it extra pups, so its ${lname} spread through the population.`;
      else if (top === "mut") why = `Mutation made the biggest difference. New variation pushed the population toward ${d > 0 ? WORD[0] : WORD[1]}.`;
      else why = `Luck made the biggest difference. In a small population, random inheritance pushed it toward ${d > 0 ? WORD[0] : WORD[1]}${favored && ((want === "higher") !== (d > 0)) ? ", even though your habitats favored " + favored : ""}.`;
      const bars = PARTS.map(([key, label, col], i) => { const v = vals[i], w = Math.abs(v) / max * 50;
        return `<div class="og-wrow"><span>${label}</span><div class="og-wbar"><i style="background:${col};width:${w}%;${v >= 0 ? "left:50%" : `left:${50 - w}%`}"></i></div><b>${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}${unit}</b></div>`; }).join("");
      return `<article class="og-wcard"><header>${TICON[k]}<b>${name}</b><span class="${d > 1 ? "up" : d < -1 ? "down" : ""}">${fmtT(k, start[k])} → ${fmtT(k, end[k])}</span></header><p>${why}</p><div class="og-wbars">${bars}</div></article>`;
    }).join("");
    return `<h3 class="og-h3">Why each trait ended up where it did</h3><p class="og-sub og-small">Bars show how much each force moved the population's average over all ${GENS} generations. Right means higher, left means lower. Your habitats: ${habText}.</p><div class="og-why">${cards}</div>`;
  }
  const fmtT = (k, v) => k === "canal" ? degOf(v) + "°" : Math.round(v);
  function screenSummary() {
    unlock("labcoat");
    const start = G.history[0], end = G.history[G.history.length - 1];
    G.runs.push({ hab: G.hab, start: G.startHab, end }); G.runs = G.runs.slice(-4); save();
    const fmt = (k, v) => k === "canal" ? degOf(v) + "°" : Math.round(v);
    const cell = (k, v) => { const d = k === "canal" ? degOf(v) - degOf(start[k]) : Math.round(v - start[k]); return `<td><canvas class="og-tcan" data-tk="${k}" data-tv="${v}"></canvas><span>${fmt(k, v)} <small class="${d > 2 ? "up" : d < -2 ? "down" : ""}">${d > 2 ? ARROW.up : d < -2 ? ARROW.down : ""}</small></span></td>`; };
    const rows = G.runs.slice().reverse().map(r => `<tr><th>${HAB[r.hab].name} (generation ${GENS})</th>${TRAITS.map(({ k }) => cell(k, r.end[k])).join("")}</tr>`).join("");
    screen(`<div class="og-card og-wide">
      <p class="og-badge">Generation ${GENS} reached · ${GENS} generations of evolution</p>
      <h2 class="og-h">Your otters evolved!</h2>
      <p class="og-sub">Started in ${HAB[G.startHab].name}, ended in ${HAB[G.hab].name}. Compare populations from different habitats: one species, many forms.</p>
      <div class="og-table-wrap"><table class="og-table"><thead><tr><th>Population</th>${TRAITS.map(t => `<th><span class="og-th">${TICON[t.k]}${t.name}</span></th>`).join("")}</tr></thead>
      <tbody><tr class="start"><th>Starting otters (generation 0)</th>${TRAITS.map(({ k }) => `<td><canvas class="og-tcan" data-tk="${k}" data-tv="${start[k]}"></canvas><span>${fmt(k, start[k])}</span></td>`).join("")}</tr>${rows}</tbody></table></div>
      ${whyCards(start, end)}
      <div class="og-actions"><button type="button" class="og-btn" id="og-again">Start a new population</button></div></div>`);
    paintTraits($("og-screen")); showFact("adapt"); G.inRun = false; save();
    $("og-again").addEventListener("click", () => screenSettings(() => screenHabitat(true)));
  }
  function checkTraitUnlocks() {
    const m = meanTraits(G.pop);
    if (m.fur >= 72) unlock("beanie");
    if (m.fur <= 28) unlock("sunglasses");
    if (m.cochlea >= 78) unlock("goggles");
    if (m.brain >= 68) unlock("gradcap");
  }

  /* ---------- Anatomy and chart panels ---------- */
  function sizeCanvas(cv) { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); const c = cv.getContext("2d"); c.setTransform(d, 0, 0, d, 0, 0); return { c, w: r.width, h: r.height }; }
  // Drawings use a 150 x 120 logical canvas, scaled to fit any size
  function fitCanvas(cv) { const o = sizeCanvas(cv); o.c.clearRect(0, 0, o.w, o.h); const k = Math.min(o.w / 150, o.h / 120) || 1; o.c.translate((o.w - 150 * k) / 2, (o.h - 120 * k) / 2); o.c.scale(k, k); return { c: o.c, w: 150, h: 120, k }; }
  function drawBrain(t, cv = $("og-brain"), opts = {}) {
    const { c, w, h } = fitCanvas(cv);
    const cx = w / 2, cy = h / 2 + 4;
    const shape = (s, fill, stroke, dash) => {
      c.save(); c.translate(cx, cy); c.scale(s, s); c.setLineDash(dash || []);
      c.beginPath(); c.ellipse(-17, -2, 18, 26, -0.08, 0, 7); c.ellipse(17, -2, 18, 26, 0.08, 0, 7);
      if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5 / s; c.stroke(); }
      c.beginPath(); c.ellipse(-7, -31, 6, 5, 0, 0, 7); c.ellipse(7, -31, 6, 5, 0, 0, 7); if (fill) c.fill(); if (stroke) c.stroke();
      c.beginPath(); c.ellipse(0, 28, 16, 8, 0, 0, 7); if (fill) { c.fillStyle = "#24b3a8"; c.fill(); } if (stroke) c.stroke();
      c.restore();
    };
    const sNow = 0.78 + t.brain / 100 * 0.62, sRef = 0.78 + 0.5 * 0.62;
    shape(sNow, "#2ed3c6", "#0b0a10");
    c.save(); c.translate(cx, cy); c.scale(sNow, sNow); c.strokeStyle = "rgba(11,10,16,0.55)"; c.lineWidth = 1.2 / sNow;
    const g = 2 + Math.floor(t.brain / 22);
    for (let i = 0; i < g; i++) { const yy = -18 + i * (40 / g); [-1, 1].forEach(sd => { c.beginPath(); c.moveTo(sd * 4, yy); c.quadraticCurveTo(sd * 16, yy - 5, sd * 27, yy + 2); c.stroke(); }); }
    c.beginPath(); c.moveTo(0, -26); c.lineTo(0, 22); c.stroke(); c.restore();
    if (opts.ref !== false) shape(sRef, null, "rgba(255,255,255,0.6)", [4, 4]);
  }
  function drawEar(t, cv = $("og-ear"), opts = {}) {
    const { c, w, h, k } = fitCanvas(cv);
    const aq = t.cochlea / 100, turns = 1.8 + aq * 1.1, flat = 1 - aq * 0.48, grow = 0.95 + aq * 0.45;
    const only = opts.only;
    // Cochlea spiral
    if (only !== "canals") {
    c.save(); if (only === "cochlea") { c.translate(w / 2, h / 2); c.scale(1.45, 1.45 * flat); } else { c.translate(w * 0.28, h * 0.6); c.scale(1, flat); }
    c.strokeStyle = "#ffcc4d"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath();
    for (let a = 0; a <= turns * Math.PI * 2; a += 0.08) { const r = 3 + a * grow; const x = Math.cos(a) * r, y = Math.sin(a) * r; a ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke(); c.restore();
    }
    if (only === "cochlea") return;
    // Vestibule
    const vx = only === "canals" ? w / 2 : w * 0.72, vy = only === "canals" ? h * 0.8 : h * 0.66;
    if (only === "canals") { c.translate(vx, vy); c.scale(1.35, 1.35); c.translate(-vx, -vy); }
    c.fillStyle = "#e0b43a"; c.beginPath(); c.ellipse(vx, vy, 16, 12, 0, 0, 7); c.fill();
    if (!only) { c.strokeStyle = "#e0b43a"; c.lineWidth = 6; c.beginPath(); c.moveTo(w * 0.28, h * 0.6); c.lineTo(vx - 14, vy); c.stroke(); }
    // Canals: anterior and posterior separated by the canal angle
    const deg = degOf(t.canal), half = deg / 2 * Math.PI / 180;
    const canal = (rot, col) => { c.save(); c.translate(vx, vy - 8); c.rotate(rot); c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.ellipse(0, -20, 9, 20, 0, Math.PI * 0.55, Math.PI * 2.45); c.stroke(); c.restore(); };
    canal(-half, "#ff5fa2"); canal(half, "#a47bff");
    c.save(); c.translate(vx + 16, vy + 4); c.strokeStyle = "#2ed3c6"; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 0, 18, 7, 0, Math.PI * 0.75, Math.PI * 2.6); c.stroke(); c.restore();
    c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 1.2; c.beginPath(); c.arc(vx, vy - 8, 18, -Math.PI / 2 - half, -Math.PI / 2 + half); c.stroke();
    if (!opts.noLabel && k > 0.45) { c.fillStyle = "#fff"; c.font = "700 12px Fredoka, Arial, sans-serif"; c.textAlign = "center"; c.fillText(deg + "°", vx, vy - 52); c.textAlign = "left"; }
  }
  // Small picture of one trait: brain, cochlea, and canals use the anatomy drawings; body traits use the otter
  function paintTrait(cv, k, v) {
    if (k === "brain") return drawBrain({ brain: v }, cv, { ref: false });
    if (k === "cochlea") return drawEar({ cochlea: v, canal: 50 }, cv, { only: "cochlea" });
    if (k === "canal") return drawEar({ cochlea: 50, canal: v }, cv, { only: "canals", noLabel: true });
    const { c } = fitCanvas(cv); c.fillStyle = "#e6f6fb"; c.fillRect(-60, -60, 270, 240);
    drawOtter(c, 64, 112, { size: 50, fur: 50, ext: 50, brain: 50, cochlea: 50, canal: 50, [k]: v }, { k: 1.45 });
  }
  function paintTraits(root) { root.querySelectorAll("canvas[data-tk]").forEach(cv => paintTrait(cv, cv.dataset.tk, +cv.dataset.tv)); }
  function drawChart() {
    const { c, w, h } = sizeCanvas($("og-chart"));
    c.clearRect(0, 0, w, h);
    const pad = { l: 30, r: 10, t: 10, b: 24 }, pw = w - pad.l - pad.r, ph = h - pad.t - pad.b;
    c.strokeStyle = "rgba(255,255,255,0.12)"; c.lineWidth = 1; c.fillStyle = "#a8a0ba"; c.font = "11px 'IBM Plex Mono', monospace";
    [0, 50, 100].forEach(v => { const y = pad.t + ph - v / 100 * ph; c.beginPath(); c.moveTo(pad.l, y); c.lineTo(w - pad.r, y); c.stroke(); c.fillText(v, 4, y + 4); });
    const n = Math.max(GENS, G.history.length - 1);
    for (let g = 0; g <= n; g++) if (g % 2 === 0) c.fillText(g, pad.l + g / n * pw - 3, h - 6);
    if (G.history.length < 1) return;
    TRAITS.forEach(({ k, color }) => {
      c.strokeStyle = color; c.lineWidth = 2.2; c.beginPath();
      G.history.forEach((m, g) => { const x = pad.l + g / n * pw, y = pad.t + ph - clamp(m[k], 0, 100) / 100 * ph; g ? c.lineTo(x, y) : c.moveTo(x, y); });
      c.stroke();
      const last = G.history[G.history.length - 1], x = pad.l + (G.history.length - 1) / n * pw, y = pad.t + ph - clamp(last[k], 0, 100) / 100 * ph;
      c.fillStyle = color; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill();
    });
  }
  function addGallery(label) {
    const m = meanTraits(G.pop);
    G.gallery.push({ hab: G.hab, gen: label ? 0 : G.gen + 1, run: G.runId || 0, label: label || "", brain: Math.round(m.brain), cochlea: Math.round(m.cochlea), canal: Math.round(m.canal) });
    G.gallery = G.gallery.slice(-90); save();
  }
  function renderGallery() {
    const box = $("og-gallery"); if (!box) return;
    freeCanvases(box);
    if (!G.gallery.length) { box.innerHTML = '<p class="og-panel-sub">Play a season to start collecting brains and inner ears.</p>'; return; }
    const tile = (g, i) => `<figure class="og-gtile og-g-${g.hab}"><div><canvas data-gi="${i}" data-kind="brain"></canvas><canvas data-gi="${i}" data-kind="ear"></canvas></div>
      <figcaption><b>${g.label ? "Generation 0 · starting otters" : "Generation " + (g.gen - 1)}</b><span>Brain ${g.brain} · Cochlea ${(1.8 + g.cochlea / 100 * 1.1).toFixed(1)} turns · Canals ${degOf(g.canal)}°</span></figcaption></figure>`;
    const byHab = items => ORDER.filter(h => items.some(x => x.g.hab === h)).map(h => {
      const list = items.filter(x => x.g.hab === h);
      return `<section class="og-ghab og-g-${h}"><h4>${HAB[h].name}<span>${list.length} ${list.length === 1 ? "generation" : "generations"}</span></h4><div class="og-gallery-grid">${list.map(x => tile(x.g, x.i)).join("")}</div></section>`;
    }).join("");
    // Group entries by game; the current (or most recent) game stays open, earlier games collapse
    const all = G.gallery.map((g, i) => ({ g, i })), ids = [...new Set(all.map(x => x.g.run || 0))];
    const current = G.inRun && ids.includes(G.runId) ? G.runId : ids[ids.length - 1];
    const cur = all.filter(x => (x.g.run || 0) === current), prev = ids.filter(id => id !== current).reverse();
    const prevHtml = prev.map(id => {
      const items = all.filter(x => (x.g.run || 0) === id), habs = [...new Set(items.map(x => HAB[x.g.hab].name))].join(", ");
      return `<details class="og-gprev"><summary><b>${id ? "Earlier game " + id : "Earlier games"}</b><span>${habs} · ${items.length} ${items.length === 1 ? "generation" : "generations"}</span></summary>${byHab(items)}</details>`;
    }).join("");
    box.innerHTML = `<h4 class="og-gcur">${G.inRun && current === G.runId ? "This game" : "Most recent game"}</h4>${byHab(cur)}${prev.length ? `<h4 class="og-gcur">Earlier games <span>Tap to open</span></h4>${prevHtml}` : ""}`;
    const draw = root => root.querySelectorAll("canvas[data-gi]").forEach(cv => { if (cv.closest("details:not([open])")) return; const g = G.gallery[+cv.dataset.gi]; (cv.dataset.kind === "brain" ? drawBrain : drawEar)(g, cv); });
    draw(box);
    box.querySelectorAll("details.og-gprev").forEach(d => d.addEventListener("toggle", () => { if (d.open) draw(d); else freeCanvases(d); }));
  }
  function updatePanels() {
    const pop = G.pop.length ? G.pop : newPopulation(), m = meanTraits(pop);
    drawBrain(m); drawEar(m); drawChart();
    $("og-brain-cap").textContent = `Brain size ${Math.round(m.brain)} (dashed outline = starting otters)`;
    $("og-ear-cap").textContent = `Cochlea ${(1.8 + m.cochlea / 100 * 1.1).toFixed(1)} turns, ${m.cochlea > 60 ? "flatter and longer" : m.cochlea < 40 ? "tightly coiled" : "in between"} · Canal angle ${degOf(m.canal)}°`;
    $("og-anat-sub").textContent = G.pop.length ? `Population average · generation ${G.gen - 1}` : "Generation 0 · starting otters";
  }

  /* ---------- Idle canvas (behind menus) ---------- */
  function drawIdle() {
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H); g.addColorStop(0, "#2b1d5c"); g.addColorStop(0.6, "#7a3f9c"); g.addColorStop(1, "#ff5fa2");
    ctx.fillStyle = g; ctx.fillRect(0, 0, viewW, VIEW_H);
    ctx.fillStyle = "rgba(88,198,224,0.85)"; ctx.fillRect(0, GROUND, viewW, VIEW_H);
    const t = performance.now() / 1000;
    for (let i = 0; i < 4; i++) drawOtter(ctx, ((t * 40 + i * viewW / 4) % (viewW + 120)) - 60, GROUND + 18, { size: 40 + i * 12, fur: 30 + i * 15, ext: 70 - i * 12, brain: 45 + i * 8 }, { swim: true, time: t, k: 0.9, worn: i === 1 ? G.worn : {} });
  }
  function idleLoop() { if (!running && G.screen !== "season") { drawIdle(); if (!reduce) requestAnimationFrame(idleLoop); } }

  /* ---------- RPG menu: hotbar slots open game windows ---------- */
  const modal = $("og-modal"); let openK = null, lastFocus = null;
  document.querySelector(".og-stage").appendChild(modal);   // so menus also show in full screen
  const WIN_KEYS = { j: "journal", l: "life", k: "anatomy", v: "evolution", o: "wardrobe", x: "dex", t: "treasure" };
  function flag(k) { if (openK === k) return; const b = document.querySelector(`.og-slot[data-win="${k}"] .og-badge-new`); if (b) { b.hidden = false; b.parentElement.classList.add("has-new"); } $("og-bag").classList.add("has-new"); }
  let winHist = [];
  function openWin(k, fromBack) {
    if (!openK) { lastFocus = document.activeElement; winHist = []; }
    else if (!fromBack && openK !== k) winHist.push(openK);
    openK = k; modal.hidden = false; keys = {};
    if (S && G.screen === "season") S.paused = true;
    document.querySelectorAll(".og-window").forEach(w => w.hidden = w.dataset.win !== k);
    document.querySelectorAll(".og-modal-tabs [data-win]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.win === k)));
    const w = document.querySelector(`.og-window[data-win="${k}"]`);
    $("og-modal-title").textContent = w.querySelector("h2").textContent;
    $("og-modal-icon").innerHTML = document.querySelector(`.og-slot[data-win="${k}"] svg`).outerHTML;
    const b = document.querySelector(`.og-slot[data-win="${k}"]`); b.querySelector(".og-badge-new").hidden = true; b.classList.remove("has-new"); $("og-bag").classList.toggle("has-new", !!document.querySelector(".og-slot.has-new"));
    if (k === "anatomy" || k === "evolution") requestAnimationFrame(() => { updatePanels(); if (k === "anatomy") renderGallery(); });
    if (k === "life") renderLife();
    if (k === "treasure") requestAnimationFrame(renderNature);
    beep(520, 0.06, "triangle", 0.04);
    $("og-close").focus({ preventScroll: true });
  }
  function closeWin() {
    if (!openK) return; openK = null; modal.hidden = true; keys = {};
    if (S && G.screen === "season") { if (!$("og-screen").querySelector(".og-pause")) { S.paused = false; lastT = performance.now(); glc.focus({ preventScroll: true }); } }
    else if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  document.querySelectorAll(".og-slot, .og-modal-tabs [data-win]").forEach(b => b.addEventListener("click", () => openWin(b.dataset.win)));
  $("og-close").addEventListener("click", closeWin);
  $("og-win-back").addEventListener("click", () => { const prev = winHist.pop(); prev ? openWin(prev, true) : closeWin(); });
  modal.addEventListener("click", e => { if (e.target === modal) closeWin(); });
  window.addEventListener("keydown", e => {
    if (e.target.closest && e.target.closest("input, textarea")) return;
    if (openK && e.key === "Escape") { e.preventDefault(); closeWin(); return; }
    if (e.key === "Escape") { e.preventDefault(); goHome(); return; }
    const k = WIN_KEYS[e.key.toLowerCase()];
    if (k && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); openK === k ? closeWin() : openWin(k); }
  });

  /* ---------- Touch controls (Roblox style) and full screen ---------- */
  const stage = document.querySelector(".og-stage"), stickEl = $("og-stick"), knob = $("og-knob");
  function placeStick(x, y, dx = 0, dy = 0, on = false) {
    stickEl.style.left = x + "px"; stickEl.style.top = y + "px";
    knob.style.transform = `translate(${dx}px, ${dy}px)`; stickEl.classList.toggle("on", on);
  }
  function restStick() { const r = stage.getBoundingClientRect(); placeStick(Math.min(110, r.width * 0.22), r.height - 100); }
  function showTouch() {
    stage.classList.toggle("touch", touchMode);
    if (!touchMode) return;
    $("og-touch").hidden = false; restStick();
    const hint = $("og-touch-hint"); hint.hidden = false; setTimeout(() => { hint.hidden = true; }, 6000);
  }
  function endTouch() { stick.active = false; stick.id = null; stick.x = stick.y = 0; look = null; }
  glc.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse") return;
    if (!touchMode) { touchMode = true; showTouch(); }
    const r = glc.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    glc.setPointerCapture(e.pointerId); e.preventDefault();
    if (x < r.width * 0.5 && !stick.active) { Object.assign(stick, { active: true, id: e.pointerId, ox: x, oy: y, x: 0, y: 0 }); placeStick(x, y, 0, 0, true); }
    else if (!look) look = { id: e.pointerId, x: e.clientX };
  });
  glc.addEventListener("pointermove", e => {
    if (stick.active && e.pointerId === stick.id) {
      const r = glc.getBoundingClientRect(), R = 52; let dx = e.clientX - r.left - stick.ox, dy = e.clientY - r.top - stick.oy;
      const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
      stick.x = dx / R; stick.y = dy / R; placeStick(stick.ox, stick.oy, dx, dy, true);
    } else if (look && e.pointerId === look.id && S) { S.camYaw -= (e.clientX - look.x) * 0.009; look.x = e.clientX; }
  });
  const lift = e => {
    if (stick.active && e.pointerId === stick.id) { stick.active = false; stick.id = null; stick.x = stick.y = 0; restStick(); }
    if (look && e.pointerId === look.id) look = null;
  };
  glc.addEventListener("pointerup", lift); glc.addEventListener("pointercancel", lift);
  document.querySelectorAll(".og-tbtn").forEach(b => {
    b.addEventListener("pointerdown", () => b.classList.add("on")); ["pointerup", "pointerleave", "pointercancel"].forEach(ev => b.addEventListener(ev, () => b.classList.remove("on")));
  });
  const smallLandscape = () => matchMedia("(orientation: landscape) and (max-height: 520px)").matches;
  matchMedia("(orientation: landscape)").addEventListener("change", () => setTimeout(() => {
    if (running && touchMode && smallLandscape() && !stage.classList.contains("og-fs-on")) setFull(true);
    resize(); size3D(); if (!running) drawIdle(); if (running && touchMode) restStick();
  }, 250));
  $("og-bag").addEventListener("click", () => openWin(document.querySelector(".og-slot.has-new")?.dataset.win || "journal"));
  $("og-end").addEventListener("click", () => { if (S && running && S.ending <= 0) { S.ending = 0.01; } });
  function setFull(on) {
    stage.classList.toggle("og-fs-on", on); document.body.classList.toggle("og-noscroll", on);
    $("og-fs").setAttribute("aria-pressed", String(on)); $("og-fs").setAttribute("aria-label", on ? "Exit full screen" : "Full screen"); $("og-fs").textContent = on ? "✕" : "⛶";
    try { if (on && stage.requestFullscreen && !document.fullscreenElement) stage.requestFullscreen().then(() => { if (touchMode && screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {}); }).catch(() => {}); if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {}
    requestAnimationFrame(() => { resize(); size3D(); if (!running) drawIdle(); if (S && touchMode && G.screen === "season") restStick(); });
  }
  $("og-fs").addEventListener("click", () => setFull(!stage.classList.contains("og-fs-on")));
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && stage.classList.contains("og-fs-on")) setFull(false); });

  /* ---------- Life story journal ---------- */
  function renderLife() {
    const box = $("og-life"); if (!box) return;
    if (!G.life.length) { box.innerHTML = '<p class="og-panel-sub">Your otter family\'s story starts after your first season. Every season adds a page.</p>'; return; }
    const tot = { food: {}, esc: {}, finds: 0, seasons: G.life.length, survived: 0, pups: 0, habs: new Set(), friends: 0 };
    G.life.forEach(e => {
      Object.entries(e.food).forEach(([k, n]) => tot.food[k] = (tot.food[k] || 0) + n);
      Object.entries(e.ev).forEach(([k, n]) => { const [kind, what] = k.split(":"); if (kind === "dodge" || kind === "escape") tot.esc[what] = (tot.esc[what] || 0) + n; if (kind === "under") tot.esc.logs = (tot.esc.logs || 0) + n; if (kind === "friends") tot.friends += n; });
      tot.finds += e.finds.length; if (e.survived) tot.survived++; tot.pups += e.pups; tot.habs.add(e.hab);
    });
    const FOODK = { trout: "trout", minnow: "minnow", catfish: "catfish", crayfish: "crayfish", golden: "golden fish" };
    const PREDK = { eagle: "eagle", coyote: "coyote", alligator: "alligator", logs: "logs" };
    const chip = (ic, n, label) => `<span class="og-lchip">${ic}<b>${n}</b><small>${label}</small></span>`;
    const foodChips = Object.entries(tot.food).map(([k, n]) => chip(ICON[FOODK[k]] || ICON.trout, n, FOODK[k] === "golden fish" ? "golden fish" : FOODK[k])).join("") || "<small>No food yet</small>";
    const escChips = Object.entries(tot.esc).map(([k, n]) => chip(ICON[PREDK[k]] || ICON.eagle, n, k === "eagle" ? "eagle dodges" : k === "logs" ? "logs dived under" : k + " escapes")).join("") || "<small>No close calls yet</small>";
    const YN = { good: "Good year", normal: "Normal year", hard: "Hard year" };
    const entries = G.life.slice().reverse().map(e => {
      const food = Object.entries(e.food).map(([k, n]) => `${n} ${FOODK[k]}`).join(", ") || "nothing";
      const esc = Object.entries(e.ev).filter(([k]) => /^(dodge|escape|under)/.test(k)).map(([k, n]) => { const [kind, what] = k.split(":"); return kind === "dodge" ? `dodged the eagle ×${n}` : kind === "under" ? `dove under ${n} log${n > 1 ? "s" : ""}` : `escaped the ${what}`; });
      const fr = (e.ev.friends ? [`made ${e.ev.friends} otter friend${e.ev.friends > 1 ? "s" : ""}`] : [])
        .concat(e.ev["den:den"] ? [`lined the den with ${e.ev["den:den"]} bundle${e.ev["den:den"] > 1 ? "s" : ""} of grass`] : [])
        .concat(e.ev["slide:slide"] ? [`slid down the ${e.hab === "snow" ? "snow" : "mud"} slide ${e.ev["slide:slide"] === 1 ? "once" : e.ev["slide:slide"] + " times"}`] : []);
      const out = e.dead ? `Lost this season. ${e.cause} The family carried on through a cousin's pup.` : e.survived ? `Survived and raised pups${e.pups ? `, including ${e.pups} extra for finishing goals` : ""}.` : "Didn't survive the season. A pup from another family carried on.";
      return `<article class="og-lentry og-g-${e.hab}"><header><b>Generation ${e.gen - 1}</b><span>${HAB[e.hab].name} · ${YN[e.year] || "Normal year"}</span></header>
        <p>Ate ${food}.${esc.concat(fr).length ? " " + esc.concat(fr).join(", ").replace(/^./, c => c.toUpperCase()) + "." : ""}${e.finds.length ? " Found " + e.finds.join(", ") + "." : ""}${e.golden ? " Caught the golden fish!" : ""}</p>
        <p class="og-lout ${e.dead || !e.survived ? "lost" : "ok"}">${out}</p></article>`;
    }).join("");
    box.innerHTML = `<div class="og-lsum">
        <div><h4>Habitats visited</h4><div class="og-lhabs">${ORDER.map(h => `<span class="og-lhab og-g-${h}${tot.habs.has(h) ? "" : " no"}">${HAB[h].name}</span>`).join("")}</div></div>
        <div><h4>Food eaten</h4><div class="og-lchips">${foodChips}</div></div>
        <div><h4>Close calls survived</h4><div class="og-lchips">${escChips}</div></div>
        <div><h4>Family record</h4><div class="og-lchips">${chip(ICON.flag, tot.seasons, tot.seasons === 1 ? "season" : "seasons")}${chip(ICON.heart, tot.survived, "survived")}${chip(ICON.friends, tot.pups, tot.pups === 1 ? "extra pup" : "extra pups")}${chip(ICON.gem, tot.finds, tot.finds === 1 ? "find" : "finds")}</div></div>
      </div><h4 class="og-mini">Season by season</h4><div class="og-lentries">${entries}</div>`;
  }

  /* ---------- Main menu button and pause ---------- */
  function disposeScene() {
    if (!S || !S.scene) return;
    S.scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
    });
    if (R3) R3.renderer.renderLists.dispose();
    S.scene = null;
  }
  function quitSeason() {
    disposeScene();
    running = false; keys = {}; $("og-hud").hidden = true; glc.hidden = true; canvas.hidden = false; $("og-touch").hidden = true; endTouch();
    document.querySelector(".og-stage").appendChild($("og-corner"));
    if (G.habSeasons[G.hab]) G.habSeasons[G.hab]--;
    S = null; screenTitle(); idleLoop();
  }
  function goHome() {
    if (openK) closeWin();
    if (G.screen === "season" && S) {
      if (S.paused && G.screen === "season" && $("og-screen").querySelector(".og-pause")) { resume(); return; }
      S.paused = true; keys = {};
      screen(`<div class="og-card og-pause"><h2 class="og-h">Paused</h2>
        <div class="og-actions og-stack"><button type="button" class="og-btn" id="og-resume">▶ Resume</button>
        <button type="button" class="og-btn ghost" id="og-pmenu">🎒 Open backpack</button>
        <button type="button" class="og-btn ghost" id="og-quit">⌂ Main menu</button></div>
        <p class="og-sub og-small">Going to the main menu skips this season. Your population stays saved.</p></div>`);
      $("og-resume").addEventListener("click", resume);
      $("og-pmenu").addEventListener("click", () => openWin(document.querySelector(".og-slot.has-new")?.dataset.win || "journal"));
      $("og-quit").addEventListener("click", quitSeason);
      return;
    }
    if (G.screen !== "title") { beep(440, 0.06, "triangle", 0.04); screenTitle(); }
  }
  function resume() { if (!S) return; screen(""); S.paused = false; lastT = performance.now(); glc.focus({ preventScroll: true }); }
  $("og-home").addEventListener("click", goHome);

  /* ---------- Input ---------- */
  const GAME_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " ", "a", "d", "w", "s", "A", "D", "W", "S", "Shift", "e", "E", "q", "Q", "c", "C"];
  window.addEventListener("keydown", e => { if (G.screen === "season" && !openK && GAME_KEYS.includes(e.key)) { keys[e.key] = true; e.preventDefault(); } });
  window.addEventListener("keyup", e => { keys[e.key] = false; });
  window.addEventListener("blur", () => { keys = {}; });
  document.querySelectorAll("[data-key]").forEach(b => {
    const k = b.dataset.key, on = e => { e.preventDefault(); keys[k] = true; }, off = () => { keys[k] = false; };
    b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
  });
  glc.addEventListener("pointerdown", () => glc.focus({ preventScroll: true }));
  $("og-mute").addEventListener("click", e => { muted = !muted; e.currentTarget.setAttribute("aria-pressed", String(muted)); e.currentTarget.textContent = muted ? "Sound off" : "Sound on"; glc.focus({ preventScroll: true }); });
  window.addEventListener("resize", () => { resize(); size3D(); updatePanels(); if (!running) drawIdle(); });

  resize(); renderCloset(); renderDex(); renderTreasure(); updatePanels(); { const seenK = Object.keys(G.seen); if (seenK.length) renderFact(seenK[seenK.length - 1]); } screenTitle(); idleLoop();
})();
