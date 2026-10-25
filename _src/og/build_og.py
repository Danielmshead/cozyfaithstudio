"""Renders the social preview images (1200x630) with headless Chrome from the site's own fonts and product previews.
Run from the repo root:  python3 _src/og/build_og.py"""
import os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
A = "file://" + ROOT + "/assets/"
TK = dict(
  en=dict(h1="Original designs,", h2="made with care.", sub="Christian printables, kids’ wall art, pixel art and streamer emotes. Designed and curated by Takemi Studio.",
          foot="ENGLISH + PORTUGUÊS · INSTANT DOWNLOADS · ORIGINAL DESIGNS", out="og-takemi.jpg",
          tags=["Christian printables","Kids’ wall art","Pixel art","Streamer emotes","Kids’ cell group"]),
  pt=dict(h1="Arte original,", h2="feita com carinho.", sub="Imprimíveis cristãos, quadros infantis, pixel art e emotes para streamers. Criado e selecionado pelo Takemi Studio.",
          foot="PORTUGUÊS + INGLÊS · DOWNLOAD NA HORA · ARTES ORIGINAIS", out="og-takemi-pt.jpg",
          tags=["Imprimíveis cristãos","Quadros infantis","Pixel art","Emotes","Célula kids"]))
CF = dict(
  en=dict(h1="Christian printables", h2="for every season", sub="KJV prayer journal · scripture memory cards · Christmas clipart · coloring pages · ornament SVGs",
          foot="A TAKEMI STUDIO LINE · INSTANT DOWNLOAD ON PAYHIP", out="og-cozyfaith.jpg"),
  pt=dict(h1="Imprimíveis cristãos", h2="para todas as estações", sub="Diário de oração · cartões de versículos KJV · clipart de Natal · desenhos para colorir · SVGs",
          foot="UMA LINHA DO TAKEMI STUDIO · DOWNLOAD NA HORA NO PAYHIP", out="og-cozyfaith-pt.jpg"))
FONTS = f"""@font-face{{font-family:B;src:url({A}fonts/bricolage.woff2)}}@font-face{{font-family:G;src:url({A}fonts/geist.woff2)}}
@font-face{{font-family:M;src:url({A}fonts/geist-mono.woff2)}}@font-face{{font-family:C;src:url({A}fonts/cormorant.woff2)}}
@font-face{{font-family:CI;src:url({A}fonts/cormorant-italic.woff2)}}@font-face{{font-family:I;src:url({A}fonts/inter.woff2)}}
*{{margin:0;box-sizing:border-box}}html,body{{width:1200px;height:630px;overflow:hidden}}"""
def tk(c, imgs):
    tiles = "".join(f'<div class="t" style="--r:{r}deg"><img src="{A}img/{i}-480.webp"></div>' for i, r in zip(imgs, (-4, 3, 2, -3)))
    tags = "".join(f"<span>{t}</span>" for t in c["tags"])
    return f"""<style>{FONTS}
body{{background:#f5f3ee;font-family:G;color:#111114;position:relative}}
body:before{{content:"";position:absolute;inset:0;background:radial-gradient(520px 420px at 100% 0,#ffb79f 0,transparent 70%),radial-gradient(420px 360px at 0 100%,#cfe8dc 0,transparent 70%),radial-gradient(380px 300px at 85% 100%,#d9d3ff 0,transparent 70%)}}
.l{{position:absolute;left:64px;top:56px;width:600px}}.logo{{height:40px}}
h1{{font:800 66px/1.02 B;letter-spacing:-.03em;margin:44px 0 18px}}h1 b{{display:block;color:#ff5b2e;font-weight:800}}
p{{font-size:21px;line-height:1.45;color:#3c3b44;max-width:540px}}
.tags{{display:flex;flex-wrap:wrap;gap:8px;margin-top:22px;max-width:560px}}.tags span{{font:600 14px G;padding:8px 13px;border-radius:99px;background:#fff;box-shadow:inset 0 0 0 1px #e2dfd6}}
.f{{position:absolute;left:64px;bottom:34px;font:500 13px M;letter-spacing:.14em;color:#5d5c66}}
.g{{position:absolute;right:56px;top:62px;display:grid;grid-template-columns:230px 230px;gap:22px}}
.t{{width:230px;height:230px;border-radius:26px;overflow:hidden;background:#fff;box-shadow:0 26px 50px -22px rgba(17,17,20,.45),0 0 0 6px #fff;transform:rotate(var(--r))}}.t img{{width:100%;height:100%;object-fit:cover}}
</style><div class="l"><img class="logo" src="{A}takemi-logo.svg"><h1>{c['h1']}<b>{c['h2']}</b></h1><p>{c['sub']}</p><div class="tags">{tags}</div></div>
<div class="g">{tiles}</div><div class="f">{c['foot']}</div>"""
def cf(c, imgs):
    tiles = "".join(f'<div class="t t{n}"><img src="{A}img/{i}-480.webp"></div>' for n, i in enumerate(imgs))
    return f"""<style>{FONTS}
body{{background:radial-gradient(700px 500px at 20% 10%,#3a1720 0,#140a0f 70%);color:#f6ecdf;font-family:I;position:relative}}
.l{{position:absolute;left:64px;top:60px;width:560px}}.logo{{height:58px}}
h1{{font:600 64px/1.02 C;margin:40px 0 0}}h2{{font:500 54px/1.05 CI;color:#e4c487;margin:2px 0 22px}}
p{{font-size:19px;line-height:1.5;color:rgba(246,236,223,.8)}}
.f{{position:absolute;left:64px;bottom:36px;font:600 13px I;letter-spacing:.2em;color:#e4c487}}
.t{{position:absolute;width:250px;height:250px;border-radius:22px;overflow:hidden;box-shadow:0 30px 60px -20px rgba(0,0,0,.7),0 0 0 4px #c89a4a}}.t img{{width:100%;height:100%;object-fit:cover}}
.t0{{right:300px;top:50px;transform:rotate(-5deg)}}.t1{{right:50px;top:70px;transform:rotate(4deg)}}.t2{{right:310px;top:330px;transform:rotate(3deg)}}.t3{{right:60px;top:345px;transform:rotate(-3deg)}}
.arch{{position:absolute;right:-80px;top:-60px;width:760px;height:760px;border-radius:50%;background:radial-gradient(circle,rgba(200,154,74,.22),transparent 62%)}}
</style><div class="arch"></div><div class="l"><img class="logo" src="{A}logo-light.svg"><h1>{c['h1']}</h1><h2>{c['h2']}</h2><p>{c['sub']}</p></div>{tiles}<div class="f">{c['foot']}</div>"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_page(viewport={"width": 1200, "height": 630})
    jobs = [(tk(TK["en"], ["faith-1", "astro-1", "tk-1", "memo-1"]), TK["en"]["out"]),
            (tk(TK["pt"], ["faith-1", "astro-pt-1", "tk-pt-1", "memo-1"]), TK["pt"]["out"]),
            (cf(CF["en"], ["abide-1", "memo-1", "faith-1", "orn-1"]), CF["en"]["out"]),
            (cf(CF["pt"], ["abide-1", "memo-1", "faith-1", "orn-1"]), CF["pt"]["out"])]
    for html, out in jobs:
        f = ROOT + "/_src/.cache/og.html"; os.makedirs(os.path.dirname(f), exist_ok=True); open(f, "w").write(html)
        pg.goto("file://" + f); pg.wait_for_timeout(400)
        pg.screenshot(path=ROOT + "/_src/.cache/og.png")
        from PIL import Image
        Image.open(ROOT + "/_src/.cache/og.png").convert("RGB").save(ROOT + "/assets/" + out, "JPEG", quality=86, optimize=True, progressive=True)
        print("wrote assets/" + out)
    b.close()
