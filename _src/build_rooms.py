"""Room-scene previews: each wall-art product framed on the wall of 3 original festive rooms
(TV room, fireplace with stockings, Christmas tree). Run from the repo root: python3 _src/build_rooms.py [key ...]
Room photos: _src/rooms/{tv,fireplace,tree}.jpg (original images made for Takemi Studio)."""
import os, sys, glob
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
Image.MAX_IMAGE_PIXELS = None
OUT = "assets/img/"; ROOMS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "rooms")
X = "/workspace/products/christmas-2026/print_files/"; N = "/workspace/products/nursery/"
# room: (frame centre x, frame top y, frame height) in the 1024x768 room image
SPOTS = {"tv": (660, 80, 262), "fireplace": (530, 30, 245), "tree": (712, 92, 270)}
S = 1.5  # output scale: 1536x1152 master
def src(key, pt):
    ed = "PT-BR" if pt else "EN"
    m = {"sp": "sp01_soccer", "fl": "fl01_peonies"}
    if key.startswith("x-") or key in m:
        did = m.get(key) or [d for d in os.listdir(X) if d.startswith(key[2:] + "_")][0]
        return f"{X}{did}/{ed}/{did}_{ed}_8x10in.jpg"
    if key == "astro": return f"{N}01_astronaut/{'pt-BR/' if pt else ''}jpg/{'PequenoAstronauta_ptBR' if pt else 'LittleAstronaut'}_01_8x10.jpg"
    if key == "pk": return f"{N}02_pixel_kaiju/{'pt-BR/' if pt else ''}jpg/{'TinyKaiju_ptBR' if pt else 'TinyKaiju'}_01_8x10.jpg"
    if key == "hymn": return "/workspace/products/_tools/src/hymn_it_is_well-4x5.jpg"
    if key == "risen": return "/workspace/products/_tools/src/risen-4x5.jpg"
def framed(art, h, wood):
    """art (4:5) -> framed print with white mat, wood/black frame and soft shadow, total height h (px)."""
    fw = max(5, round(h * .032)); mat = round(h * .075)
    ih = h - 2 * (fw + mat); iw = round(ih * art.width / art.height)
    W = iw + 2 * (fw + mat)
    f = Image.new("RGB", (W, h), wood); d = ImageDraw.Draw(f)
    # bevel: light top/left, dark bottom/right
    for i in range(fw):
        t = i / fw; hi = tuple(min(255, int(c * (1.25 - .25 * t))) for c in wood); lo = tuple(int(c * (.7 + .3 * t)) for c in wood)
        d.line((i, i, W - 1 - i, i), fill=hi); d.line((i, i, i, h - 1 - i), fill=hi)
        d.line((i, h - 1 - i, W - 1 - i, h - 1 - i), fill=lo); d.line((W - 1 - i, i, W - 1 - i, h - 1 - i), fill=lo)
    d.rectangle((fw, fw, W - fw - 1, h - fw - 1), fill=(250, 248, 243))
    a = art.convert("RGB").resize((iw, ih), Image.LANCZOS); f.paste(a, (fw + mat, fw + mat))
    # inner mat shadow
    sh = Image.new("L", (W, h), 0); ImageDraw.Draw(sh).rectangle((fw, fw, W - fw, fw + 3), fill=60); ImageDraw.Draw(sh).rectangle((fw, fw, fw + 3, h - fw), fill=40)
    f = Image.composite(Image.new("RGB", (W, h), (120, 110, 95)), f, sh.filter(ImageFilter.GaussianBlur(2)))
    return f
def place(room, art, spot, wood):
    cx, top, h = (round(v * S) for v in spot)
    fr = framed(art, h, wood)
    x, y = cx - fr.width // 2, top
    shadow = Image.new("L", room.size, 0); ImageDraw.Draw(shadow).rectangle((x + 6, y + 12, x + fr.width + 6, y + h + 14), fill=150)
    shadow = shadow.filter(ImageFilter.GaussianBlur(14))
    room = Image.composite(Image.new("RGB", room.size, (40, 28, 18)), room, shadow)
    # warm room light on the print: slight warmth + falloff
    fr = Image.blend(fr, Image.new("RGB", fr.size, (255, 214, 160)), .07); fr = ImageEnhance.Brightness(fr).enhance(.96)
    room.paste(fr, (x, y)); return room
def save(im, name):
    for w in (480, 960):
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); r.save(f"{OUT}{name}-{w}.webp", "WEBP", quality=80, method=6)
    im.save(f"{OUT}{name}-1440.webp", "WEBP", quality=82, method=6)
    im.resize((240, 180), Image.LANCZOS).save(f"{OUT}{name}-240.webp", "WEBP", quality=78)
KEYS = ["x-cf0%d" % i for i in range(1, 9)] + ["x-ts0%d" % i for i in range(1, 9)] + ["hymn", "risen", "astro", "pk", "sp", "fl"]
BILINGUAL = {k for k in KEYS if k not in ("hymn", "risen")}
WOOD = {"x-cf": (176, 138, 72), "x-ts": (62, 42, 30)}
if __name__ == "__main__":
    only = set(sys.argv[1:])
    rooms = {r: Image.open(f"{ROOMS}/{r}.jpg").convert("RGB").resize((round(1024 * S), round(768 * S)), Image.LANCZOS) for r in SPOTS}
    for key in KEYS:
        if only and key not in only: continue
        for pt in ((False, True) if key in BILINGUAL else (False,)):
            art = Image.open(src(key, pt)); art.thumbnail((1200, 1500), Image.LANCZOS)
            wood = WOOD.get(key[:4], (150, 112, 74))
            for r, spot in SPOTS.items():
                save(place(rooms[r].copy(), art, spot, wood), f"room-{key}{'-pt' if pt else ''}-{r}")
        print("rooms", key, flush=True)
