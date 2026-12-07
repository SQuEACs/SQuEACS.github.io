# SQuEACs Anatomy Lab (draft)

An unlisted draft that combines the lab's anatomy games into one grades 4-8 experience with four stations:

- **Observe**: Inside the Tadpole (CT slice explorer). Uses `../inside-the-tadpole-data.js` and `../inside-the-tadpole-art.js`.
- **Infer**: Skull Detective (marten vs fisher, real micro-CT renders).
- **Explain**: Shared Bones fossil timeline (order fossils by bone clues, check against rock layers, dated tree).
- **Test**: Build-a-Chimera (build from earned parts, predict, race the mystery chimera).

Not linked from the site and set to noindex until Leigha says to release it. `index.html` is the public lab; `classroom.html` is the classroom edition (sets `window.AL_CLASSROOM`) and `teachers.html` is the teacher guide. Both lab pages load the shared `lab.js` and `lab.css`.

## Files

- `art/`: Build-a-Chimera illustrations (arm, leg, tail, skull, fin SVGs), marten and fisher photos (public domain, credits on the page), and skull renders `ct-marten.webp` and `ct-fisher.webp`.
- Skull renders were made with `tools/render_skull_ply.py` from the lab's decimated 50k-triangle PLY scans (marten skull 84.6 mm long; the fisher PLY is in meters, 102.4 mm long):
  `python3 tools/render_skull_ply.py M_america_50k.ply marten.png -1 -1 0,2,1 900` and `python3 tools/render_skull_ply.py P_pennanti_50k.ply fisher.png -1 1 0,2,1 900`.

## Still to do

- Real tadpole CT slices (the tadpole views are simulated).
- Fossil limb drawings in the Chimera style (current ones are schematic), and a source for each fossil date.
- Embryo comparison (MS-LS4-3).
