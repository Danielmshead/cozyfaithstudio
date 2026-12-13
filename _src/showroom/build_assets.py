#!/usr/bin/env python3
"""Build the showroom's web assets from the raw cache (see fetch_assets.py) and the wall-art print files.
Run from the repo root: python3 _src/showroom/build_assets.py
Outputs: showroom/assets/{models,textures,hdri,art}/ and showroom/assets/art/catalog.json"""
import json, os, subprocess, shutil, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
RAW = os.environ.get("SHOWROOM_RAW", "/workspace/takemi-showroom/raw")
TOOLS = os.environ.get("SHOWROOM_TOOLS", "/workspace/takemi-showroom/tools")
PRINTS = "/workspace/products/wallart-v3/print_files"
OUT = os.path.abspath("showroom/assets")
# fabrics and walls use only the scanned normal map (their albedo reads dirty); see rooms/christmasLivingRoom.js
NORMAL_ONLY = {"painted_plaster_wall", "poly_wool_herringbone", "knitted_fleece"}
MODEL_TEX = {"mid_century_lounge_chair": 1024, "modern_wooden_cabinet": 1024, "potted_plant_02": 1024,
             "coffee_table_round_01": 1024, "Ottoman_01": 512, "ceramic_vase_01": 512, "Lantern_01": 512,
             "side_table_tall_01": 512}

def models():
    os.makedirs(f"{OUT}/models", exist_ok=True)
    for m, size in MODEL_TEX.items():
        src = f"{RAW}/models/{m}/{m}.gltf"; dst = f"{OUT}/models/{m}.glb"
        subprocess.run(["npx", "gltf-transform", "optimize", src, dst, "--compress", "meshopt",
                        "--texture-compress", "webp", "--texture-size", str(size), "--simplify", "false"],
                       cwd=TOOLS, check=True, capture_output=True)
        print(m, os.path.getsize(dst) // 1024, "KB")

def textures():
    for t in sorted(os.listdir(f"{RAW}/textures")):
        os.makedirs(f"{OUT}/textures/{t}", exist_ok=True)
        for f in os.listdir(f"{RAW}/textures/{t}"):
            name = f.rsplit(".", 1)[0]
            if name == "rough" or (t in NORMAL_ONLY and name != "nor"):
                continue
            im = Image.open(f"{RAW}/textures/{t}/{f}").convert("RGB")
            im.thumbnail((1024, 1024), Image.LANCZOS)
            im.save(f"{OUT}/textures/{t}/{name}.webp", "WEBP", quality=88 if name == "nor" else 82, method=6)

def hdri():
    os.makedirs(f"{OUT}/hdri", exist_ok=True)
    for f in os.listdir(f"{RAW}/hdri"):
        shutil.copy(f"{RAW}/hdri/{f}", f"{OUT}/hdri/{f}")

def art():
    import xmas_data as X
    os.makedirs(f"{OUT}/art", exist_ok=True)
    items = []
    for group, rows in (("Scripture Christmas", X.CF), ("Traditional Christmas", X.TS)):
        for did, slug, name, _pt, subj, _spt in rows:
            price, url = X.shop(slug)
            if not url:
                continue
            key = did.split("_")[0]
            for ver, folder in (("text", "With-Text_EN"), ("art", "No-Text")):
                im = Image.open(f"{PRINTS}/{did}/{folder}/{did}_8x10in.jpg").convert("RGB")
                full = im.copy(); full.thumbnail((1024, 1024), Image.LANCZOS)
                full.save(f"{OUT}/art/{key}-{ver}.webp", "WEBP", quality=84, method=6)
                if ver == "text":
                    th = im.copy(); th.thumbnail((240, 240), Image.LANCZOS)
                    th.save(f"{OUT}/art/{key}-thumb.webp", "WEBP", quality=80, method=6)
            items.append(dict(id=key, slug=slug, title=name.replace("&amp;", "&").replace("\u2019", "'"),
                              subtitle=subj.replace("&amp;", "&"), group=group, price=price, url=url,
                              aspect=round(full.width / full.height, 4),
                              images={"text": f"assets/art/{key}-text.webp", "art": f"assets/art/{key}-art.webp"},
                              thumb=f"assets/art/{key}-thumb.webp"))
    json.dump({"products": items}, open(f"{OUT}/art/catalog.json", "w"), indent=1, ensure_ascii=False)
    print(len(items), "products")

if __name__ == "__main__":
    which = sys.argv[1:] or ["models", "textures", "hdri", "art"]
    for w in which:
        globals()[w]()
