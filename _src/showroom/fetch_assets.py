#!/usr/bin/env python3
"""Download the CC0 Poly Haven assets used by the 3D showroom into a raw cache.
Run: python3 _src/showroom/fetch_assets.py  (raw cache: /workspace/takemi-showroom/raw)"""
import json, os, sys, urllib.request
RAW = os.environ.get("SHOWROOM_RAW", "/workspace/takemi-showroom/raw")
UA = {"User-Agent": "takemi-showroom/1.0 (danielmshead.github.io/cozyfaithstudio)"}
MODELS = ["mid_century_lounge_chair", "modern_wooden_cabinet", "potted_plant_02", "coffee_table_round_01",
          "Ottoman_01", "ceramic_vase_01", "Lantern_01", "side_table_tall_01",
          "sofa_02", "throw_pillows_01"]
TEXTURES = {"herringbone_parquet": "1k", "painted_plaster_wall": "1k", "stacked_stone_wall": "1k",
            "poly_wool_herringbone": "1k", "knitted_fleece": "1k", "black_oak_veneer": "1k",
            "oak_veneer_01": "1k", "bark_brown_02": "1k", "brown_leather": "1k", "rosewood_veneer1": "1k"}
HDRI = {"lythwood_lounge": "1k"}

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA)).read()

def save(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "wb").write(get(url))

def main():
    for m in MODELS:
        g = json.loads(get(f"https://api.polyhaven.com/files/{m}"))["gltf"]["1k"]["gltf"]
        base = f"{RAW}/models/{m}"
        save(g["url"], f"{base}/{m}.gltf")
        for rel, inc in g.get("include", {}).items():
            save(inc["url"], f"{base}/{rel}")
        print("model", m)
    for t, res in TEXTURES.items():
        f = json.loads(get(f"https://api.polyhaven.com/files/{t}"))
        for key, out in (("Diffuse", "diff"), ("nor_gl", "nor"), ("arm", "arm"), ("Rough", "rough")):
            if key in f and res in f[key]:
                fmt = "jpg" if "jpg" in f[key][res] else list(f[key][res])[0]
                save(f[key][res][fmt]["url"], f"{RAW}/textures/{t}/{out}.{fmt}")
        print("texture", t, [k for k in f if k in ("Diffuse", "nor_gl", "arm", "Rough")])
    for h, res in HDRI.items():
        f = json.loads(get(f"https://api.polyhaven.com/files/{h}"))
        save(f["hdri"][res]["hdr"]["url"], f"{RAW}/hdri/{h}_{res}.hdr")
        print("hdri", h)

if __name__ == "__main__":
    main()
