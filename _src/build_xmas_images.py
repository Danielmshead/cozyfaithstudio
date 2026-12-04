"""NOTE: the x-cf/x-ts previews are now made by build_wallart_web.py (v2 full-bleed art); run this one only with: sp fl og
Web previews for the Christmas 2026 collections and the Sports/Floral sets (run from repo root).
Sources: /workspace/products/christmas-2026/{print_files,previews}/<design>/"""
import os, sys
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/workspace/products/christmas-2026/_tools")
from package import watermark
Image.MAX_IMAGE_PIXELS = None
X = "/workspace/products/christmas-2026/"; OUT = "assets/img/"
def webp(im, name, w, jpg=False):
    r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS) if im.width != w else im
    r.save(f"{OUT}{name}-{w}.webp", "WEBP", quality=82, method=6)
    if jpg: r.convert("RGB").save(f"{OUT}{name}-{w}.jpg", "JPEG", quality=80, optimize=True, progressive=True)
def big(im, name):
    b = im.copy(); b.thumbnail((1440, 1440), Image.LANCZOS); b.save(f"{OUT}{name}-1440.webp", "WEBP", quality=84, method=6)
def pad_square(im, bg=None):
    w, h = im.size; s = max(w, h); c = Image.new("RGB", (s, s), bg or im.getpixel((3, 3))); c.paste(im, ((s - w) // 2, (s - h) // 2)); return c
def p45(did, ed):
    return watermark(Image.open(f"{X}print_files/{did}/{ed}/{did}_{ed}_8x10in.jpg").convert("RGB").resize((1200, 1500), Image.LANCZOS))
IDS = [l.split()[0] for l in """cf01_nativity cf02_star cf03_shepherds cf04_angel cf05_wisemen cf06_mary cf07_manger cf08_wreath
ts01_santa_portrait ts02_sleigh ts03_santa_forest ts04_cabin ts05_reindeer ts06_fireside ts07_village ts08_truck""".split()]
only = set(sys.argv[1:])
for did in IDS:
    if did not in only: continue  # v1 watercolor previews: only when named explicitly (v2 lives in build_wallart_web.py)
    short = did.split("_")[0]
    for ed, suf, mock in (("EN", "", "02_frame_mockup.jpg"), ("PT-BR", "-pt", "02_frame_mockup_pt-BR.jpg")):
        k = f"x-{short}{suf}"
        a = p45(did, ed); webp(a, k + "-1", 480); webp(a, k + "-1", 960, jpg=True); big(a, k + "-1")
        big(Image.open(f"{X}previews/{did}/{mock}").convert("RGB"), k + "-2")
        big(Image.open(f"{X}previews/{did}/05_frame_tv.jpg").convert("RGB"), k + "-3")
    print("web", did)
# sports / floral sets
for key, ids in (("sp", ["sp01_soccer", "sp02_basketball", "sp03_baseball", "sp04_sneakers"]), ("fl", ["fl01_peonies", "fl02_wildflowers", "fl03_tulips", "fl04_magnolia"])):
    if only and key not in only: continue
    bg = (240, 238, 232) if key == "sp" else (246, 238, 234)
    for ed, suf, mock in (("EN", "", "02_frame_mockup.jpg"), ("PT-BR", "-pt", "02_frame_mockup_pt-BR.jpg")):
        g = Image.new("RGB", (2000, 2000), bg)
        for i, did in enumerate(ids):
            t = p45(did, ed).resize((740, 925), Image.LANCZOS); x = 190 + (i % 2) * 880; y = 50 + (i // 2) * 975
            g.paste(Image.new("RGB", (t.width + 24, t.height + 24), (255, 255, 255)), (x - 12, y - 12)); g.paste(t, (x, y))
        k = f"{key}{suf}"
        sq = pad_square(g, bg); webp(sq, k + "-1", 480); webp(sq, k + "-1", 960, jpg=True); sq.resize((240, 240), Image.LANCZOS).save(f"{OUT}{k}-1-240.webp", "WEBP", quality=80); big(sq, k + "-1")
        for n, src in ((2, f"{X}previews/{ids[0]}/{mock}"), (3, f"{X}previews/{ids[0]}/03_sizes.jpg")):
            im = pad_square(Image.open(src).convert("RGB")); im.resize((240, 240), Image.LANCZOS).save(f"{OUT}{k}-{n}-240.webp", "WEBP", quality=80); big(im, f"{k}-{n}")
    print("web", key)
# Open Graph images (1200×630) for the Christmas theme
from compose import font as F
def og(path, pt, cozy):
    W, H = 1200, 630
    if cozy:
        c = Image.new("RGB", (W, H), (20, 10, 15)); d = ImageDraw.Draw(c)
        for i in range(H): d.line((0, i, W, i), fill=(int(28 + 60 * i / H), int(12 + 8 * i / H), int(22 + 14 * i / H)))
        ink, acc, sub = (245, 236, 220), (231, 194, 122), (220, 205, 190)
        ids = ["cf01", "cf04", "cf07"]
    else:
        c = Image.new("RGB", (W, H), (245, 240, 232)); d = ImageDraw.Draw(c); ink, acc, sub = (17, 17, 20), (155, 27, 48), (70, 70, 80)
        ids = ["ts01", "cf01", "ts04"]
    sfx = "-pt" if pt else ""
    for j, k in enumerate(ids):
        im = Image.open(f"{OUT}x-{k}{sfx}-1-480.webp").convert("RGB").resize((236, 295), Image.LANCZOS)
        fr = Image.new("RGB", (im.width + 16, im.height + 16), (176, 138, 72)); fr.paste(im, (8, 8))
        fr = fr.rotate((-5, 2, 6)[j], expand=True, fillcolor=c.getpixel((W - 5, H // 2)), resample=Image.BICUBIC)
        c.paste(fr, (600 + j * 190 - 10, 150 + (40, 0, 60)[j] - 20))
    d = ImageDraw.Draw(c)
    if cozy:
        d.text((60, 120), "CozyFaith Studio", font=F("cormorant_sc", 34), fill=acc)
        t = ("Um Natal pintado,", "centrado em Cristo") if pt else ("A painted Christmas,", "centered on Christ")
        d.text((60, 210), t[0], font=F("cormorant", 64), fill=ink); d.text((60, 285), t[1], font=F("cormorant_it", 64), fill=acc)
        d.text((60, 400), "Com versículo ou sem texto · US$ 2 cada" if pt else "With a KJV verse or no text · $2 each", font=F("geist", 26), fill=sub)
    else:
        d.text((60, 120), "Takemi Studio", font=F("geist", 30), fill=sub)
        t = ("Um Natal", "pintado.") if pt else ("A painted", "Christmas.")
        d.text((60, 190), t[0], font=F("bricolage", 82), fill=ink); d.text((60, 285), t[1], font=F("bricolage", 82), fill=acc)
        d.text((60, 420), "Presépio e Papai Noel vintage · US$ 2" if pt else "Nativity & vintage Santa paintings · $2 each", font=F("geist", 26), fill=sub)
    c.save(path, "JPEG", quality=86, optimize=True, progressive=True); print("og", path)
if not only or "og" in only:
    og("assets/og-xmas.jpg", False, False); og("assets/og-xmas-pt.jpg", True, False)
    og("assets/og-cozyfaith-xmas.jpg", False, True); og("assets/og-cozyfaith-xmas-pt.jpg", True, True)
