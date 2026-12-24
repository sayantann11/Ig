# Tipback, the demo furniture shop
Everything is code. Furniture = 3D models in render/models.py (Blender as a Python module: `pip install bpy`, Python 3.13).
- Pictures: `render/shop.py NAME VIEW SIZE SAMPLES OUT` renders the light twice (fabric black, fabric white); `render/pack.py SHOPDIR` then makes a picture for every colour in src/data.js. New colour = one line in data.js + pack.py, no new render.
- Door check meshes: `render/mesh.py OUT names`, copy into src/img.
- Shop: src/data.js (catalogue, prices, delivery areas, demo orders), src/fit.js (the door sum), src/hall.js (3D hallway), src/main.js (pages, basket, order, owner's side).
- `npm i && npm run check` walks the whole shop on 4 screen sizes. The pictures live in public/p (needed for the build).

The pictures are in demos/tipback/shop/p: copy that folder to public/p before you build.

Live: https://build-withsayantan.vercel.app/demos/tipback/ . A demo: the shop, furniture, prices and orders are made up.
Want a shop like this for your business? DM SITE to [@build_withsayantan](https://instagram.com/build_withsayantan).
