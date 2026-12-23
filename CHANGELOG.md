# Game changelog

Each game has its own version number. A new version means a release that players will notice (new levels, new art, new ways to play). Small fixes go under the current version.

Every release gets a git tag named `<game>-v<number>`, such as `mammal-mystery-v2`. To see or restore an older version, open the tag on GitHub (**Code → Tags**) or run `git checkout mammal-mystery-v1`. Each version covers the live game and its classroom edition, which always change together.

Numbers in brackets are pull requests.

## Mammal Mystery

Detective game for pre-K to 2nd grade (`mammal-mystery.html`, classroom edition `mammal-mystery-classroom.html`).

### v2 (Nov 30, 2026)
- Brighter look, a friendlier fox, more coloring tools, and an animated intro [#31].
- Thank-you note to Ms. Joyner's 4th and 5th graders at the bottom of the page [#34].

### v1 (Nov 14 to 19, 2026)
- First release: clue rounds, case files, and tap-the-part for pre-K to 2nd grade, with tap-to-color [#4].
- Warmer voice, animals in their habitats, family tree cards, teeth for 2nd grade, coloring for all grades [#5].
- Offline play on tablets and a QR code [#6]. Prompt fixes [#7].
- Hand-drawn animals, then cute-style redraws [#8, #9, #10, #11].
- Expedition revamp with hide-and-seek, superpowers, mini-games, realistic footprints and shadows [#11].
- No waiting after right answers, and a Start over button [#12].
- Level 2 with 12 surprising mammals, Level 2 coloring sheets and family tree, save up to 3 colorings [#13, #14].
- Real photos for all 12 Level 1 animals [#15].
- Teacher guide with verified NGSS standards and lesson supports, linked from the game [#26, #27].

## Otter Evolution

Platform game about otter evolution (`otter-game.html`, classroom edition `otter-classroom.html`).

### v2 (Nov 30, 2026)
- Down arrow dives, den and slide goals, an intro, and a nicer world [#32].
- Thank-you note to Ms. Joyner's 4th and 5th graders at the bottom of the page [#34].

### v1 (Nov 13 to 19, 2026)
- First release as Otter Adventure, rebuilt the same day as Otter Evolution with brain size and three brain hypotheses.
- Link preview image, offline play on tablets [#3].
- Teacher guide and classroom edition [#25], linked from the game [#26].

## Tadpole Trek

3D tadpole game about brain development and metamorphosis (`tadpole-game.html`, classroom edition `tadpole-classroom.html`).

### v2 (Nov 30, 2026)
- Two frog levels, time of day that changes by level, a how-to-play intro, and a better tadpole and water [#33].
- Thank-you note to Ms. Joyner's 4th and 5th graders at the bottom of the page [#34].
- Dec 23: teacher guide standards checked against the official NGSS text, with a table showing what students do and where in the game each standard is met.

### v1 (Nov 13 to 19, 2026)
- First release with the science explainer, anatomy diagram, and brain collection.
- More realistic pond habitat, real model colors, bigger minimap, Down arrow dives.
- Metamorphosis journal card with stage drawings and nine new treasures.
- Classroom edition, teacher guide, and printable worksheets.
- Life story and brains grouped by tadpole [#2]. Offline play on tablets [#3]. Teacher guide linked from the game [#26].

## Skull Detective (unlisted)

CT skull game (`skull-detective.html`, classroom edition `skull-detective-classroom.html`). Hidden until it is announced.

### v2 (Dec 3, 2026)
- Turn the real skulls in 3D: the American marten and fisher skulls from the lab's micro-CT scans open in a drag-to-rotate viewer (pinch or scroll to zoom, "Side view" to reset). A "Turn it in 3D" button sits under those skulls in the cases, and the case file lists every skull you can turn. Without internet it shows a flat picture instead [#46].
- Bonus case, "The odd skull out": meet the raccoon, turn three real CT skulls (marten, fisher, raccoon) in 3D, and find the one that is not a mustelid by its teeth. New words: procyonid, omnivore, bunodont [#46].

### v1 (Nov 16 to 19, 2026)
- First release [#16], revised [#18].
- Real photos on the animal intro cards [#20, #21]. Diet and hunting questions instead of habitat [#22].
- Drawings beside photos, CT side view, Start over button [#23, #24]. Teacher guide linked from the game [#26].

## Inside the Tadpole (unlisted)

CT slice game (`inside-the-tadpole.html`, classroom edition `inside-the-tadpole-classroom.html`). Hidden until it is announced.

### v2 (Dec 3, 2026)
- Realistic frog legs as the tadpole grows: a hind limb bud with a toe paddle, then a full hind leg (thigh, shank, long ankle, webbed foot with five toes), a forelimb folded under the skin, and a four-fingered arm on the froglet. The life cycle now ends on an adult frog with no tail, lungs, and an eardrum, which also replaces the cartoon frog in the 1st grade life cycle order [#44].

### v2 (Dec 3, 2026)
- Turn the real skulls in 3D: the American marten and fisher skulls from the lab's micro-CT scans open in a drag-to-rotate viewer (pinch or scroll to zoom, "Side view" to reset). A "Turn it in 3D" button sits under those skulls in the cases, and the case file lists every skull you can turn. Without internet it shows a flat picture instead [#46].

### v1 (Nov 16 to 19, 2026)
- First release [#16], revised [#18]. The fish is the eastern mosquitofish [#19].
- Drawings beside photos, CT side view, Start over button [#23, #24]. Teacher guide linked from the game [#26].

## Anatomy Lab

Grades 4-8 lab that combines Inside the Tadpole, Skull Detective, a Shared Bones fossil timeline, and Build-a-Chimera into four stations (`anatomy-lab/`). Classroom edition `anatomy-lab/classroom.html` and teacher guide `anatomy-lab/teachers.html`.

### v5 (Dec 16, 2026)
- Public: listed in the site menu, on the home page and the Open Science games list, and in the sitemap, with a link preview image; search engines may now index it. The classroom edition and teacher guide stay unlisted [#50].
- Ready for the main site: the ZooLights event banner (seal, dates, holiday lights) is gone, and so is the booth-only New explorer button. The notebook's Start over button still clears it. `?plain` links keep working [#50].
- Teacher guide with verified NGSS codes for grades 4-8 and a table showing where in the lab each standard is met, station-by-station notes, a 60-minute lesson, off-screen activities, misconceptions, key words, and a printable lab record sheet. The lab's main screen links to it: "Teachers: lesson guide and classroom edition" [#50].
- Classroom edition: lock the level with `?level=4-5` or `?level=6-8`, a Next student button (tap twice) that clears the device's notebook, a separate notebook from the public lab, and no visit counts sent [#50].
- The lab's script and styles moved into `lab.js` and `lab.css`, shared by both pages [#50].

### v4 (Dec 4, 2026)
- Visit counter: the lab now reports to the site's Google Sheet like the other games. Each page load logs a visit (model `anatomy-lab`), and each station opened and each New explorer tap logs a `play` event, so ZooLights use shows up in the Sheet. No personal data is sent.
- Dec 5: the counter's Google Sheet was reconnected with a new web app address, so the lab and the rest of the site start recording again (nothing was saved before this).

### v3 (Dec 3, 2026)
- Field notebook final page: color and label a river frog tadpole and an adult river frog like a figure in a science journal (numbered leader lines, anatomical terms with definitions, color key, scale bar, save as a picture; no names are collected). Grades 6-8 label more structures and can color by body system [#45].
- Holiday header to match the ZooLights flier: night-sky banner, twinkling string lights, gold-ringed seal, and "Be an anatomist this holiday!" [#45].
- No-header version for use after the event: add `?plain` to the link (https://squeacs.github.io/anatomy-lab/?plain) [#45].
- Infer station: a "Turn it in 3D" button on Skull A and Skull B opens the real CT skull in a drag-to-rotate viewer. The magnifier, clue spots and calipers are unchanged [#46].
- Pre-ZooLights fixes: the accusation clue cards no longer split apart around a tappable word; "a vestigial structure tail" now reads "a vestigial tail"; leftover "Fossil picture coming" and "to be redrawn" notes replaced with what each fossil shows; links to the private Build-a-Chimera mockup removed; racers stay at the finish line when a race ends; the station flow line no longer breaks apart on phones [#47].
- New explorer button on the main screen clears the field notebook for the next visitor (tap twice). The coloring page scrolls sideways on phones so the labels are big enough to read. Skull Detective clues compare sagittal crest size instead of braincase size; the fisher no longer "flips" the porcupine; skull parts list bone traits only; the link to the full Skull Detective is removed [#47].

### v2 (Dec 2, 2026)
- Each station is now a short game: iodine staining and an organ hunt; a porcupine case file with a magnifier and calipers; homology and evolution lessons (light up the same bones, homologous vs analogous, fin-to-hand time slider, vestigial tailbone) before a fossil dig; a drawn chimera in three races with stars [#38].
- Skull Detective suspect cards fixed: photos no longer spill over the button, and the cards flip into suspect files [#39].
- Header for the Midwestern University table at Phoenix ZooLights, December 4-6, 2026 [#40].
- Tadpole station: scan first, add iodine to the jar and rescan each time; too much iodine washes out the scan and shrinks the tadpole, and rinsing fixes it [#41].
- Build-a-Chimera races: the rival is now a real animal, an American mink (photo and short intro), instead of a black "mystery chimera" blob [#42].
- Tadpole station: in grades 4-5 mode, the "Now grow your tadpole" button now shows after the last organ is found, so players are no longer stuck before Grow [#43].
- Tadpole station: the Grow stage uses the new realistic frog legs from Inside the Tadpole and ends on an adult frog with no tail [#44].

### v1 (Dec 2, 2026)
- First draft: one example activity per station (Observe, Infer, Explain, Test), grades 4-5 and 6-8 levels, earned chimera parts, and a field notebook [#37].

## Let's Decuss Neuroanatomy (formerly Neuraxis Run, unlisted)

3D neuroanatomy pathways app for medical students (`neuraxis-run/`). Not in the menu, home page, sitemap or offline cache, and set to noindex; only people with the link can find it.

### v18 (Dec 21, 2026)
- Calmer screens: 3D pathways start with one pathway on one side (add the others with a tap), and CNS blood supply opens on the drawn brain with its buttons grouped and colorblind-checked artery colors.
- Simpler navigation ("Section" menu, headers that match the activity) and bigger, higher-contrast text with touch wording for iPad.
- New Test: board-style questions, a fast block of vignettes and concept questions from every section with an optional 90-second timer, plus a Board style option in the Lesion cases that shows the whole case at once. Case titles stay hidden until the case is solved.
- New Learn: viscerosomatic levels (OMM) on Peripheral pathways.
- Fixes: medial medullary case timing; "ALS / STT" naming with a card on ALS the tract vs the disease [neuraxis-run #17].

### v17 (Dec 20, 2026)
- New name: **Let's Decuss Neuroanatomy**, with a welcome page (tap the neuron to enter) and a home screen grouped into two packs: CNS pathways & blood supply, and Peripheral nerves & reflexes.
- Screens renamed to say what they cover: Spinal cord pathways 3D, Spinal reflexes, CNS blood supply 3D, Peripheral pathways. Every screen's menu uses the same order: Learn, Practice, Test, Lesions, and Pinball (just for fun). CNS blood supply has no pinball.
- Lesions: one section on each screen. Solve a case (symptoms to lesion) or make a lesion and predict the symptoms. New clinical cases written in the course's case style, nerve cases on Peripheral, and reflex lesions on Spinal reflexes.
- Practice: Pathway challenge (pick the right path at each fork, solo or teams), study path Learn, Practice, Test with an end-of-run review, and Play together: any student can host and classmates join on their phones by QR code.
- New Test quizzes on Peripheral and Spinal reflexes, a circle of Willis label-it, and a gait lab comparing peripheral and CNS gaits.
- Pinball (just for fun): a real-physics pinball table with the pathway drawn on the playfield (PCML table on the CNS pack, sympathetic table on the peripheral pack). Holes are the synapses, the ball rides each path, and you name each path and cell body.
- Bigger, higher-contrast text everywhere. The try-out copy at `neuraxis-run-preview/` is removed.

### v16 (Dec 17, 2026)
- Blood supply 3D: every artery is now drawn in its own color instead of one color per circulation. ACA yellow, MCA pink and PCA blue (matching the injected specimen), ICA orange, ACom white, PCom green, vertebral green-teal, basilar violet, PICA tan, AICA coral, SCA lime, anterior spinal cyan and posterior spinal sand. Small branches are a lighter or darker shade of their parent artery, a color key sits at the top of the panel, and the cross-section and cerebellum territory shading use the same colors.
- Blood supply 3D: the ACA and its branches sit lower, on the medial surface of the brain, so they no longer run above the brain surface at the top.

### v15 (Dec 17, 2026)
- Simpler header: pick the body part from one dropdown, then what to do from a second dropdown that lists that screen's activities (Explore & learn / Pinball / Quiz; label it yourself; vessel quizzes; trace, lesion lab, referred pain). Color nuclei, the slide viewer and the section style moved into a "Display options" menu.
- Team game is now an option: off by default (one player, one score), tick "Team game" in the header to show Team A–D scores and pass play between teams. It is remembered on that device.

### v14 (Dec 15, 2026)
- Peripheral pathways: new C1–C8 (cervical) drawing with the cervical chain ganglia and superior cervical ganglion, each level's cord drawn to its real shape (C7, T6, S3), the drawing in neutral gray so violet only means efferent, structure names beside the letters (hidden in Label it yourself), and a dermatome map on Referred pain with the affected levels highlighted [#66, #67].
- New "Peripheral pathways" screen (`#periph`) for the lower motor neuron and the rest of the spinal nerve: an original drawing of one spinal nerve lettered A–O like the lecture's labeling exercise, at T1–L2 and S2–S4. Trace 11 pathways (LMN, somatic afferent, sympathetic routes 1a, 1b, 2a, 2b and sacral, cranial and sacral parasympathetics, visceral pain and non-pain), label it yourself, cut any structure in a lesion lab to see which functional components are lost, and work out referred pain on a body map. 20 practice questions and new topic cards (functional components, sympathetic routes, splanchnic nerves, gut innervation, referred pain, dermatomes, lungs, posterior abdominal wall) [#65].

### v13 (Dec 15, 2026)
- Smoother on tablets: the Blood supply 3D model only redraws when something changes and uses a lighter pixel ratio, the hidden pathway model pauses on the other screens, and both 3D views recover instead of going blank if the browser drops the graphics context [#64].

### v12 (Dec 15, 2026)
- Blood supply 3D: the ACA's upper branches stay connected to the A1 and the circle of Willis on the specimen; the "Circle of Willis" group shows just the ring (A1, ACom, ICA, M1, PCom, P1, basilar) from straight below; a ✥ Move button (or right-drag / Shift-drag) slides the model, picking a vessel centers the view on it,, and the Cord and Brainstem views fit on screen. The specimen turns see-through for every vessel or group you pick (fully for deep vessels, half for the ACA, MCA and PCA so their territory still shows), and the MCA trunks, which were hidden, now show [#63].

### v11 (Dec 15, 2026)
- Blood supply 3D: territory colors now match the specimen's dye key (ACA yellow, MCA pink, PCA blue), also on the cortex diagram; "Circle of Willis" shows the vessel ring from below with the brain see-through and labeled; stray blue glare on the frontal lobe no longer counts as PCA [#62].

### v10 (Dec 15, 2026)
- New "Blood supply 3D" screen: 27 arteries modeled in 3D, from the circle of Willis to the artery of Adamkiewicz, colored by carotid, vertebrobasilar and spinal circulation. Picking a vessel lights its cortex or cerebellum territory, shows its territory on each cross section (linked to the slide viewer's artery shading), rings the pathway structures it feeds, and lists its stroke cases. Two quizzes: name the lit vessel, and which vessel a stroke case blocked. The default brain on that screen is Leigha's injected specimen (ACA, MCA and PCA dyed), with "All territories" showing each territory spread from the dye and the watersheds in white [#61].

### v9 (Dec 15, 2026)
- Screens: a switcher in the header splits the app into "Ascending & descending pathways" and a new "Spinal reflexes" screen (reflex drawings, label-it, practice questions, topics). More pathway screens can be added later [#60].
- Decussation: amber crossing tags on the 3D model, a PCML vs ALS vs CST "where it crosses / which side" table, and a separate root entry zone drawing [#60].
- Blood supply: artery territories shaded and named on every cross section (Arteries button on the slide viewer), plus a cortex diagram with ACA, MCA superior and inferior trunks, PCA and watershed zones [#60].

### v8 (Dec 15, 2026)
- Explore: four spinal reflex drawings with label-it-yourself (muscle spindle and Golgi tendon organ, stretch reflex with reciprocal inhibition, GTO autogenic inhibition, withdrawal with crossed extension) [#59].
- Motor cortex map: SMA, premotor, M1, parietal areas 5 and 7, and cingulate motor area marked on the 3D brain with Ready, Set, Go labels, plus "layer 4 in, layer 5 out" [#59].
- CST blood supply: new topic card with the "CST = paramedian branches" rule; midbrain now PCA paramedian branches, internal capsule split into lenticulostriates (superior) and anterior choroidal a. (inferior) [#59].
- Two new clinical cases (sensorimotor lacune, anterior choroidal syndrome), an internal capsule strokes card, three quiz questions, and a fuller myasthenia gravis note [#59].

### v7 (Dec 11, 2026)
- Explore: circle-and-line drawings for PCML, ALS, both together and CST, with numbered cell bodies, the crossing marked, a blood supply column by level, and a label-it-yourself exercise [#58].
- Cell 1/2/3 (UMN/LMN) tags in the 3D model, labeled pre- and postcentral gyri and paracentral lobule, a "which side is the deficit?" rule, and a stroke-by-artery explorer [#58].
- New topic cards: PCML and ALS side by side, vascular supply by level, major radiculopathies, pathway vocabulary [#58].

### v6 (Dec 10, 2026)
- New original illustrated cross sections at all nine levels (L4, T10, C7, caudal and rostral medulla, pons, midbrain, thalamus and internal capsule), in a colorblind-safe palette: gray matter pale lavender, white matter deep violet, compact tracts darkest, named nuclei lightest with an outline. Every path-colored element (tracts, trails, nucleus overlays, synapse dots, slide markers) now has a dark outline, so teal, pink and purple stay at 5.5:1 contrast or better over the pale gray matter. More real landmarks: substantia gelatinosa, motor neuron pools, internal arcuate fibers, the pyramidal decussation, the folded inferior olive, basilar pons fiber bundles, the genu of VII, red nucleus with CN III fibers, VPL and VPM, and the internal capsule limbs.

### v5 (Dec 8, 2026)
- Explore: synapse nuclei (gracilis, cuneatus, lamina I, VPL, S1, anterior horn) are enlarged and filled in their tract color in the 3D model and the cross-section viewer; shared PCML/ALS stops get a second-color ring. Follows the pathway, arm/leg and side filters.

### v4 (Dec 8, 2026)
- Full pathway lists name every synapse nucleus (marked ●), with a one-line synapse summary per pathway and the ALS indirect branch.
- Explore: clicking a structure only opens its card, so the colored paths stay on. Lesions are added with a button on the Selected card.

### v3 (Dec 8, 2026)
- Explore & learn: "Full pathways, step by step" lists for PCML, spinothalamic and corticospinal, from receptor or UMN to cortex or muscle, with each synapse, the crossing point, the tracts, the thalamic relay and the cortical target.

### v2 (Dec 8, 2026)
- Explore & learn: click a nucleus or tract in the cross-section viewer to open its lecture card and drop a lesion, the same as clicking it in the 3D model.

### v1 (Dec 8, 2026)
- First release. Three levels: Explore & learn, Pinball with recap pop-ups, and a Quiz game with lecture questions tagged by learning objective.
- Steer the signal ball through PCML, spinothalamic and corticospinal lanes, sink it in the right nucleus and name it; cross-section viewer (drawn diagrams; the stained sections are not published) shows the level at each fork and landing.
- Topic cards from the lecture notes, with * marking topics commonly tested on COMLEX/USMLE.
