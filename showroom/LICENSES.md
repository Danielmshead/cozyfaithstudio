# Showroom asset sources and licenses

Everything in this folder is either original CozyFaith Studio work or third-party material under the licenses below.
No franchise IP, no people, no brand logos.

## Code
- **three.js r187** (https://threejs.org, https://github.com/mrdoob/three.js), MIT License, Copyright (c) 2010-2025 three.js authors.
  Bundled into `app.js` together with these three.js add-ons (same MIT license): OrbitControls, GLTFLoader, HDRLoader,
  EffectComposer, RenderPass, UnrealBloomPass, OutputPass, RoundedBoxGeometry, BufferGeometryUtils, meshopt_decoder
  (meshoptimizer decoder by Arseny Kapoulkine, MIT).
- Viewer, room, fire, tree, garland, candle, snow and frame code: original (CozyFaith Studio), source in `_src/showroom/src/`.

## 3D models (Poly Haven, CC0 1.0 public domain, https://polyhaven.com/license)
Downloaded at 1k, re-packed with gltf-transform (meshopt geometry, WebP textures):
- Mid-Century Lounge Chair: https://polyhaven.com/a/mid_century_lounge_chair
- Modern Wooden Cabinet: https://polyhaven.com/a/modern_wooden_cabinet
- Potted Plant 02: https://polyhaven.com/a/potted_plant_02
- Ceramic Vase 01: https://polyhaven.com/a/ceramic_vase_01
- Lantern 01: https://polyhaven.com/a/Lantern_01
- Side Table Tall 01: https://polyhaven.com/a/side_table_tall_01
- Ottoman 01 (used twice): https://polyhaven.com/a/Ottoman_01

## Textures (Poly Haven, CC0 1.0)
- Herringbone Parquet (floor): https://polyhaven.com/a/herringbone_parquet
- Painted Plaster Wall (wall/chimney normal map only): https://polyhaven.com/a/painted_plaster_wall
- Stacked Stone Wall (fireplace surround): https://polyhaven.com/a/stacked_stone_wall
- Poly Wool Herringbone (curtain/tartan normal map only): https://polyhaven.com/a/poly_wool_herringbone
- Knitted Fleece (rug/blanket/tree skirt normal map only): https://polyhaven.com/a/knitted_fleece
- Black Oak Veneer (black frames): https://polyhaven.com/a/black_oak_veneer
- Oak Veneer 01 (mantel, oak frames): https://polyhaven.com/a/oak_veneer_01
- Bark Brown 02 (fire logs, firewood stack): https://polyhaven.com/a/bark_brown_02
- Brown Leather (sofa normal + roughness maps only): https://polyhaven.com/a/brown_leather
- Rosewood Veneer 1 (mantel, beams, coffee table): https://polyhaven.com/a/rosewood_veneer1

## HDRI (Poly Haven, CC0 1.0)
- Lythwood Lounge (1k, low-intensity image-based light): https://polyhaven.com/a/lythwood_lounge

## Procedural (no external assets)
Cognac sofa, velvet and tartan cushions, draped tartan throw, knit blanket, ribbed wool rug (canvas texture), tartan
(canvas texture), wainscoting panels, ceiling beams, coffee table, mugs, amber candle hurricanes, brass bowl, brass
candlesticks, console table, table and floor lamps, Christmas tree (~12k instanced fir sprigs, no core mesh),
ornaments, star, warm string lights, garland, wrapped gifts with ribbons and bows, tree skirt, candles, fireplace and
fire shader, firewood stack, window, curtains, night sky and snow are generated in code.

## Searched but not used
Sketchfab (CC-BY models need a signed-in account or API token to download; not used), Poly Pizza / Quaternius /
Kenney (low-poly styles that clash with a realistic room), ambientCG (checked fabric/carpet sets; the Poly Haven scans
already cover what is used).

## Artwork
`assets/art/` holds 1024 px previews of CozyFaith Studio's own paintings (sold on Payhip). Not licensed for reuse.

## Fonts
Inter and Cormorant (SIL Open Font License), loaded from the site's `/assets/fonts/` (licenses there).
