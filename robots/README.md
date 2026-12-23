# robots/: where the robots of the map come from

The 3D models, the scripts and the agreed pictures behind `frontend/public/piecesV2/master3d-*.webp` (the white robot) and
`frontend/public/piecesV2/wear/` (its 53 things). Nothing here is needed to run or publish the site.

| Folder | What it is |
| --- | --- |
| `master3d/` | the white robot everybody on the map is: `robot_master.blend`, its scripts (`tools/`), the wardrobe's list and rules (`WARDROBE.md`) |
| `robot_originals/` | the pictures it was made after, and the task (`PROMPT.md`), with the characters still to come |
| `tripo/`, `tripo_input/`, `tripo_check/`, `tripo_robot_model.glb` | an earlier trial: a model made by Tripo, refined |
| `versions/`, `show/`, `*.py`, `PROTOCOL.md` here | the first trial, before that: a robot built from numbers |

What can be made again is not in git (`.gitignore` says what and why): some 1.7 GB of the 1.9. To make it again, Python with
numpy and Pillow, and Blender 5.3, from `robots/master3d`:

1. the meshes (`data/*.npz`, about 20 minutes): `python tools/geo.py hi`, `python tools/geo.py web`, `python tools/wear.py`
2. the renders (hours for all the things; one thing is 88 pictures):
   `blender -b robot_master.blend --python tools/layers.py -- robot`, then `-- depth`, then `-- passes <ids>`.
   `-- robot` makes the robot alone sitting and with a cup; alone standing and walking (`renders/walk/frames`, 72 of the
   88) it was made from the open Blender: `frames("walk/frames")` of `tools/walk.py`, once `scene.py` has built the studio
3. the site's sheets: `python tools/things_to_site.py <ids>` (the list of the things: `frontend/src/config/wear.ts`)

`master3d/renders/wear/box.json` is kept: it says where the robot's pictures were cut, and nothing writes it as it is any
more. The built site (`npm run build` in `frontend/` first, and again after new pictures) on one address:
`node robots/master3d/tools/serve.mjs`, then http://127.0.0.1:5173/. The walk's preview there (`/walk/`) is of the old
version's scripts and does not run with the new site.

`tripo/t03.py` reads a 225 MB scene that is not kept. Put together again: `Tripo.Work` from `versions/t01/t01.blend`, the
collection Robot of `robot_analyst.blend` as "v23 reference (head for B)", then `build_all()` of `tripo/build.py`.
