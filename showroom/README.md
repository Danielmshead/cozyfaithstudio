# 3D Showroom (test build, not linked from the site nav)

Live: https://danielmshead.github.io/cozyfaithstudio/showroom/

A WebGL (three.js r187) room where visitors pick a CozyFaith print, see it framed on the wall and click through to Payhip.

## Version 2 (2026-12-13): cozy evening rework
- Seating group faces the fireplace: cognac leather sofa, lounge chair, two ottomans, big wool rug, wood coffee table
  with candles in amber glass, mugs, books and a brass bowl; table lamp, floor lamp, console with lamp.
- Panelled wainscoting, warm plaster, timber ceiling beams, chunky mantel, firewood stack, heavier curtains.
- Lighting: low ambient, fire as the key light (flicker; shadows on the high tier), 2400K lamps, narrow picture lights.
- New tree: dense instanced sprigs plus an inner filler layer (no trunk/cone visible), 480 warm micro lights.
- Gifts with satin ribbons and bows; knit tree skirt.
- Desktop panel can be collapsed (Hide / Show prints), or start closed with `?panel=closed`.

## URL options
- `?panel=closed` starts with the picker panel collapsed (desktop).
- `?product=cf03` opens with that print above the fireplace (ids in `assets/art/catalog.json`).
- `?room=<id>` picks a room (only `christmas-living-room` exists now).
- `?quality=low|high` forces a quality tier (default: low on touch/small screens, high otherwise).
- `?ui=0` hides the interface, `?capture=1` disables the render loop (both for automated previews).

## Where things live
- `index.html`, `style.css`: page + UI. `app.js`: bundled, minified JS (do not edit; rebuild).
- `_src/showroom/src/main.js`: UI wiring and product state.
- `_src/showroom/src/viewer/`: shared viewer (renderer, bloom, controls, viewpoints, picking), `ArtFrame.js`
  (frame sized to the art's aspect ratio, finishes, mat), `effects.js` (fire, tree, string lights, garland, candles, snow), `assets.js`.
- `_src/showroom/src/rooms/`: one module per room + `index.js` registry. A room exports `meta` and
  `createRoom(viewer)` returning `{ slots, views, defaults, bounds, update }`.
- `assets/`: models (GLB, meshopt + WebP), textures (WebP), HDRI, art previews + `catalog.json`.

## Rebuild
1. Tools (once): `mkdir -p /workspace/takemi-showroom/tools && cd $_ && npm i three@0.187.0 esbuild@0.24.2 @gltf-transform/cli@4.5.1 sharp`
2. `python3 _src/showroom/fetch_assets.py` (downloads CC0 sources to /workspace/takemi-showroom/raw)
3. `python3 _src/showroom/build_assets.py [models|textures|hdri|art]` (art + catalog come from the wall-art print files and `_src/products.json`)
4. `_src/showroom/build_app.sh` (bundles `app.js`)

## Adding a room
Copy `rooms/christmasLivingRoom.js`, change the geometry, frame `slots` (position, rotation, max size) and `views`,
register it in `rooms/index.js`, rebuild, open `?room=<id>`.

Sources and licenses: LICENSES.md.
