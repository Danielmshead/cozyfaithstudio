"""Web previews for the full-bleed wall art (v2): every painting in a "with text" and a "no text" version.
Run from the repo root: python3 _src/build_wallart_web.py [key ...]   (keys: cf01..cf08, ts01..ts08, risen, hymn)
Source print files: /workspace/products/wallart-v2/print_files/<design>/<version>/<design>_<size>.jpg
Output names: x-<id>[-pt|-nt]-{1,2,3}, risen[-pt|-nt]-{1,2,3}, hymn[-nt]-{1,2,3}  (-nt = no text, language-free)"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
sys.path.insert(0, "/workspace/products/christmas-2026/_tools")
from package import watermark
from compose import font as F
Image.MAX_IMAGE_PIXELS = None
P = "/workspace/products/wallart-v2/print_files/"; OUT = "assets/img/"
HYMNS = ["hymn_it_is_well", "hymn_amazing_grace", "hymn_come_thou_fount", "hymn_blessed_assurance", "hymn_holy_holy_holy", "hymn_rock_of_ages"]
CF = "cf01_nativity cf02_star cf03_shepherds cf04_angel cf05_wisemen cf06_mary cf07_manger cf08_wreath".split()
TS = "ts01_santa_portrait ts02_sleigh ts03_santa_forest ts04_cabin ts05_reindeer ts06_fireside ts07_village ts08_truck".split()
VER = {"": "With-Text_EN", "-pt": "With-Text_PT-BR", "-nt": "No-Text"}

def pf(did, suf, size="8x10in", w=None):
    im = Image.open(f"{P}{did}/{VER[suf]}/{did}_{size}.jpg").convert("RGB")
    if w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    return im

def out(im, name, sizes=(480, 960), square_thumb=False, jpg=True):
    for w in sizes:
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); r.save(f"{OUT}{name}-{w}.webp", "WEBP", quality=82, method=6)
        if jpg and w == 960: r.save(f"{OUT}{name}-960.jpg", "JPEG", quality=82, optimize=True, progressive=True)
    b = im.copy(); b.thumbnail((1440, 1440), Image.LANCZOS); b.save(f"{OUT}{name}-1440.webp", "WEBP", quality=84, method=6)
    t = im.copy(); t = t.resize((240, round(240 * im.height / im.width)), Image.LANCZOS)
    if square_thumb and t.height != 240: t = t.crop((0, (t.height - 240) // 2, 240, (t.height - 240) // 2 + 240))
    t.save(f"{OUT}{name}-240.webp", "WEBP", quality=80)

def shadow_paste(bg, im, xy, r=28, op=150, off=(10, 18)):
    m = Image.new("L", bg.size, 0); x, y = xy
    ImageDraw.Draw(m).rectangle((x + off[0], y + off[1], x + im.width + off[0], y + im.height + off[1]), fill=op)
    bg = Image.composite(Image.new("RGB", bg.size, (16, 10, 8)), bg, m.filter(ImageFilter.GaussianBlur(r))); bg.paste(im, xy); return bg

def frame(art, h, wood=(62, 42, 30)):
    """thin moulding, art runs right to the frame edge (no mat)"""
    fw = max(6, round(h * .028)); ih = h - 2 * fw; iw = round(ih * art.width / art.height); W = iw + 2 * fw
    f = Image.new("RGB", (W, h), wood); d = ImageDraw.Draw(f)
    for i in range(fw):
        t = i / fw; hi = tuple(min(255, int(c * (1.35 - .35 * t))) for c in wood); lo = tuple(int(c * (.6 + .4 * t)) for c in wood)
        d.line((i, i, W - 1 - i, i), fill=hi); d.line((i, i, i, h - 1 - i), fill=hi)
        d.line((i, h - 1 - i, W - 1 - i, h - 1 - i), fill=lo); d.line((W - 1 - i, i, W - 1 - i, h - 1 - i), fill=lo)
    f.paste(art.resize((iw, ih), Image.LANCZOS), (fw, fw))
    sh = Image.new("L", (W, h), 0); ImageDraw.Draw(sh).rectangle((fw, fw, W - fw, fw + max(2, fw // 3)), fill=70)
    return Image.composite(Image.new("RGB", (W, h), (30, 22, 16)), f, sh.filter(ImageFilter.GaussianBlur(3)))

def blur_bg(art, S, dark=.55):
    b = art.copy(); s = max(S / b.width, S / b.height) * 1.15
    b = b.resize((round(b.width * s), round(b.height * s)), Image.LANCZOS)
    b = b.crop(((b.width - S) // 2, (b.height - S) // 2, (b.width - S) // 2 + S, (b.height - S) // 2 + S)).filter(ImageFilter.GaussianBlur(S / 40))
    return ImageEnhance.Brightness(b).enhance(dark)

def wall(S, tone=(214, 196, 172)):
    c = Image.new("RGB", (S, S), tone); d = ImageDraw.Draw(c)
    for y in range(S):  # warm light from top-left, darker floor-ward
        k = .92 + .14 * (1 - y / S); d.line((0, y, S, y), fill=tuple(int(v * k) for v in tone))
    g = Image.radial_gradient("L").resize((S * 2, S * 2)).crop((S // 2 - S // 3, S // 2 - S // 3, S // 2 - S // 3 + S, S // 2 - S // 3 + S))
    c = Image.composite(c, ImageEnhance.Brightness(c).enhance(.78), g.point(lambda v: 255 - v))
    d = ImageDraw.Draw(c); d.rectangle((0, int(S * .86), S, S), fill=(118, 86, 60))  # console top
    d.rectangle((0, int(S * .86), S, int(S * .868)), fill=(150, 112, 80)); return c

def mock_frame(art, wood):
    S = 1600; c = wall(S); fr = frame(watermark(art.resize((960, 1200), Image.LANCZOS)), 1120, wood)
    c = shadow_paste(c, fr, ((S - fr.width) // 2, 150), r=30, op=170, off=(12, 24))
    return c

def sizes_sheet(did, suf, label_pt):
    S = 1600; c = Image.new("RGB", (S, S), (24, 20, 22)); d = ImageDraw.Draw(c)
    items = [("24x36in", "2:3", "24×36 in" if not label_pt else "60×90 cm"), ("16x20in", "4:5", "8×10 · 16×20 in" if not label_pt else "20×25 · 40×50 cm"),
             ("11x14in", "11:14", "11×14 in" if not label_pt else "28×35 cm"), ("A2", "ISO A", "A4 · A3 · A2 · A1")]
    H = 560
    for i, (size, rat, lab) in enumerate(items):
        a = pf(did, suf, size); im = watermark(a.resize((round(H * a.width / a.height), H), Image.LANCZOS))
        cx = S / 4 + (i % 2) * S / 2; y = 250 + (i // 2) * 680
        c = shadow_paste(c, im, (round(cx - im.width / 2), y), r=18, op=200, off=(6, 12)); d = ImageDraw.Draw(c)
        d.text((cx, y + H + 38), rat + "  ·  " + lab, font=F("geist", 30), fill=(236, 205, 140), anchor="mm")
    t = ("9 tamanhos em 300 DPI · borda a borda, sem margem branca" if label_pt else "9 print sizes at 300 DPI · edge to edge, no white border")
    d.text((S / 2, 140), t, font=F("cormorant_it", 60), fill=(250, 244, 230), anchor="mm")
    d.text((S / 2, S - 50), ("+ 45×60 cm (3:4) · tudo em um download" if label_pt else "+ 18×24 in (3:4) · all in one download"), font=F("geist", 28), fill=(200, 190, 178), anchor="mm")
    return c

def xprod(did):
    short = did.split("_")[0]; wood = (176, 138, 72) if did.startswith("cf") else (62, 42, 30)
    for suf in ("", "-pt", "-nt"):
        k = f"x-{short}{suf}"; a = pf(did, suf, w=1200)
        out(watermark(a), k + "-1")
        out(mock_frame(a, wood), k + "-2", sizes=(480,), jpg=False)
        out(sizes_sheet(did, suf, suf == "-pt"), k + "-3", sizes=(480,), jpg=False)
    print("web", did, flush=True)

def cover_square(arts, title, sub, pt=False):
    S = 2000; c = blur_bg(arts[0], S, .42); d = ImageDraw.Draw(c)
    if len(arts) == 1:
        a = watermark(arts[0].resize((1080, 1350), Image.LANCZOS)); c = shadow_paste(c, a, ((S - a.width) // 2, 470), r=40, op=200, off=(14, 26))
    else:
        w, h = 520, 650; gx, gy = 60, 60; x0 = (S - (3 * w + 2 * gx)) // 2
        for i, a in enumerate(arts):
            t = watermark(a.resize((w, h), Image.LANCZOS)); c = shadow_paste(c, t, (x0 + (i % 3) * (w + gx), 520 + (i // 3) * (h + gy)), r=24, op=200, off=(8, 16))
    d = ImageDraw.Draw(c)
    d.text((S / 2, 210), title, font=F("cormorant_it", 150), fill=(250, 240, 220), anchor="mm")
    d.text((S / 2, 345), sub, font=F("cormorant_sc", 54), fill=(236, 205, 140), anchor="mm")
    return c

def risen():
    for suf in ("", "-pt", "-nt"):
        a = pf("risen", suf, w=1200); k = "risen" + suf
        sub = ("Mateus 28:6 · com texto" if suf == "-pt" else "sem texto · no text" if suf == "-nt" else "Matthew 28:6 · KJV")
        out(cover_square([a], "Ele Ressuscitou" if suf == "-pt" else "He Is Risen", sub), k + "-1", sizes=(480, 960), square_thumb=True)
        out(mock_frame(a, (150, 112, 74)), k + "-2", sizes=(480,), jpg=False, square_thumb=True)
        out(sizes_sheet("risen", suf, suf == "-pt"), k + "-3", sizes=(480,), jpg=False, square_thumb=True)
    print("web risen", flush=True)

def hymn():
    for suf in ("", "-nt"):
        arts = [pf(h, suf, w=1000) for h in HYMNS]; k = "hymn" + suf
        out(cover_square(arts, "Hymns of Faith", "6 classic hymns" + (" · no text" if suf else " · public domain")), k + "-1", sizes=(480, 960), square_thumb=True)
        out(mock_frame(pf(HYMNS[0], suf, w=1200), (150, 112, 74)), k + "-2", sizes=(480,), jpg=False, square_thumb=True)
        out(sizes_sheet(HYMNS[0], suf, False), k + "-3", sizes=(480,), jpg=False, square_thumb=True)
    print("web hymn", flush=True)

if __name__ == "__main__":
    only = set(sys.argv[1:])
    for did in CF + TS:
        if not only or did.split("_")[0] in only: xprod(did)
    if not only or "risen" in only: risen()
    if not only or "hymn" in only: hymn()
