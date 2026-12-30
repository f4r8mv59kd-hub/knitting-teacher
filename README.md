# Knitting Teacher

Free, interactive 3D knitting lessons: https://knittingteacher.netlify.app

A static site with no build step. Open `index.html` through any local web server to try it.

- `index.html`: page and styles
- `app.js`: lessons and controls
- `geometry.js`: where the yarn, needles and hook are at every moment
- `crochet.js`: the crochet lessons: hook, hand and rows
- `yarn-motion.js`: how the yarn moves in them, written by `sim/pack.cjs`
- `look.js`: how they look: wool fibres, wood, light and shade
- `hook.js`: the carved shape of the crochet hook, written by `blender/hook_maps.py`
- `textures/`: wool, walnut and hook maps, rendered from the models in `blender/`
- `icon.jpg`: site icon
- `music.m4a`: original background track, loops from 0.5 s to 60.5 s

Netlify publishes the `main` branch. A push there updates the live site.

## Yarn and needle models

`blender/` holds the Blender models, as Python scripts. The yarn is modelled fibre by fibre. They only need running again to change the look:

    pip install bpy numpy pillow
    python blender/yarn_maps.py maps       # wool-normal.png and wool-data.png
    python blender/needle_maps.py maps     # walnut-color.png and walnut-surface.png
    python blender/hook_maps.py maps       # hook-color.png, hook-surface.png and hook.js
    python blender/lesson_render.py still.png 1920 64

Save the maps into `textures/` as WebP at about quality 80.
