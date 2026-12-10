# -*- coding: utf-8 -*-
"""Builds /products/ (index + one crawlable page per CozyFaith product), updates sitemap.xml and exports Payhip copy + Pinterest pins.
Run from the repo root:  python3 _src/build_products_pages.py
Never touches googledab2695e2635f2e8.html (Search Console verification)."""
import os, sys, json, html, csv, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import seo_catalog as S
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
BASE = S.SITE
TODAY = datetime.date.today().isoformat()
FACT = "/workspace/factory/work"
E = html.escape

def prods():
    out = [dict(p) for p in S.PRODUCTS]
    for p in S.PENDING:
        if p.get("url"):
            out.append(dict(p))
    for p in out:
        if p["payhip_desc"] == "x":
            p["payhip_desc"] = p["intro"] + "\n\nWhat you get:\n" + "\n".join("- " + b for b in p["bullets"]) + "\n\nScripture is from the King James Version (public domain).\nLicense: " + S.LIC + "\n" + S.DIGITAL
        p["price_label"] = p["price"][:-3] if p["price"].endswith(".00") else p["price"]
    return out

def src_path(ref):
    if ref.startswith("w:"):
        spec, name = ref[2:].split("/")
        return os.path.join(FACT, spec, "previews", name + ".jpg")
    for ext in ("-1440.webp", "-960.jpg", "-960.webp"):
        f = os.path.join(ROOT, "assets", "img", ref + ext)
        if os.path.exists(f):
            return f
    raise FileNotFoundError(ref)

def make_images(p):
    d = os.path.join(ROOT, "assets", "img", "p"); os.makedirs(d, exist_ok=True)
    outs = []
    for i, (ref, alt) in enumerate(p["imgs"], 1):
        im = Image.open(src_path(ref)).convert("RGB"); im.thumbnail((1200, 1200), Image.LANCZOS)
        f = "%s-%d.jpg" % (p["slug"], i); im.save(os.path.join(d, f), quality=82, optimize=True, progressive=True)
        outs.append((f, alt, im.size))
    im = Image.open(src_path(p["imgs"][0][0])).convert("RGB"); im.thumbnail((560, 560), Image.LANCZOS)
    og = Image.new("RGB", (1200, 630), (251, 247, 240)); og.paste(im, (40, (630 - im.height) // 2))
    dr = ImageDraw.Draw(og)
    try:
        fb = ImageFont.truetype("/workspace/products/nursery/01_astronaut/_build/fonts/Cormorant-Medium.ttf", 54)
    except Exception:
        fb = ImageFont.load_default()
    # text block, simple wrap
    words = p["h1"].split(); lines = []; cur = ""
    for w in words:
        if dr.textlength((cur + " " + w).strip(), font=fb) > 520 and cur:
            lines.append(cur); cur = w
        else:
            cur = (cur + " " + w).strip()
    lines.append(cur)
    y = 90
    for ln in lines[:6]:
        dr.text((640, y), ln, font=fb, fill=(58, 23, 32)); y += 70
    dr.text((640, 540), "CozyFaith Studio  |  Instant download", font=ImageFont.truetype("/workspace/products/nursery/01_astronaut/_build/fonts/Cormorant-Medium.ttf", 34), fill=(122, 35, 53))
    og.save(os.path.join(d, p["slug"] + "-og.jpg"), quality=84, optimize=True)
    return outs

CSS = """
@font-face{font-family:Inter;src:url(../../assets/fonts/inter.woff2) format("woff2");font-weight:400 700;font-display:swap}
@font-face{font-family:Cormorant;src:url(../../assets/fonts/cormorant.woff2) format("woff2");font-weight:300 700;font-display:swap}
:root{--cream:#fbf7f0;--paper:#fffdf9;--ink:#231c18;--muted:#5d5148;--line:#e7ddcc;--burg:#7a2335;--burg-d:#5e1a29;--gold:#c89a4a;--night:#140a0f}
*{box-sizing:border-box}body{margin:0;background:var(--cream);color:var(--ink);font:17px/1.65 Inter,system-ui,sans-serif}
a{color:var(--burg)}header.top{background:var(--night);color:#f6e3bb;padding:14px 20px;display:flex;gap:18px;flex-wrap:wrap;align-items:center}
header.top a{color:#f6e3bb;text-decoration:none;font-weight:600}header.top .sp{flex:1}
main{max-width:1060px;margin:0 auto;padding:28px 20px 60px}
h1{font:600 clamp(2rem,1.4rem + 2.4vw,3.2rem)/1.1 Cormorant,Georgia,serif;margin:.2em 0 .3em;color:var(--burg-d)}
h2{font:600 1.7rem/1.2 Cormorant,Georgia,serif;margin:1.6em 0 .4em;color:var(--burg-d)}
.crumb{font-size:.9rem;color:var(--muted)}.crumb a{color:var(--muted)}
.grid{display:grid;grid-template-columns:1.1fr .9fr;gap:34px;align-items:start}
@media(max-width:820px){.grid{grid-template-columns:1fr}}
.hero img{width:100%;height:auto;border-radius:14px;border:1px solid var(--line);background:#fff}
.thumbs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px}.thumbs img{width:100%;height:auto;border-radius:10px;border:1px solid var(--line)}
.price{font:600 2.2rem Cormorant,Georgia,serif;color:var(--burg)}
.btn{display:inline-block;background:var(--burg);color:#fff;text-decoration:none;font-weight:700;padding:14px 26px;border-radius:999px;margin:8px 0}
.btn:hover{background:var(--burg-d)}.note{color:var(--muted);font-size:.92rem}
ul.chk{padding-left:1.1em}ul.chk li{margin:.35em 0}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:18px;list-style:none;padding:0}
.cards li{background:var(--paper);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.cards a{text-decoration:none;color:var(--ink);display:block}.cards img{width:100%;height:auto;display:block}
.cards .t{padding:12px 14px;font-weight:600;font-size:.95rem}.cards .pr{color:var(--burg);font-weight:700;padding:0 14px 14px;display:block}
blockquote{border-left:3px solid var(--gold);margin:1em 0;padding:.2em 1em;font:italic 1.3rem/1.5 Cormorant,Georgia,serif;color:var(--burg-d)}
footer{border-top:1px solid var(--line);padding:24px 20px;text-align:center;color:var(--muted);font-size:.9rem}
"""

def head(title, desc, url, og_img, og_alt, ld, og_type="website"):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc, quote=True)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#140a0f">
<link rel="icon" href="../../assets/cozyfaith-favicon.svg" type="image/svg+xml">
<link rel="icon" href="../../favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="../../apple-touch-icon.png">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="CozyFaith Studio">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="{E(title, quote=True)}">
<meta property="og:description" content="{E(desc, quote=True)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{og_img}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{E(og_alt, quote=True)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{E(title, quote=True)}">
<meta name="twitter:description" content="{E(desc, quote=True)}">
<meta name="twitter:image" content="{og_img}">
<script type="application/ld+json">
{json.dumps(ld, indent=1, ensure_ascii=False)}
</script>
<style>{CSS}</style>
</head>
<body>
<header class="top"><a href="../../cozyfaith/">CozyFaith Studio</a><a href="../">All printables</a><span class="sp"></span><a href="{S.SHOP}" rel="noopener">Shop on Payhip</a></header>
'''

FOOT = '''<footer><p>CozyFaith Studio by Takemi Studio. Christian printables with King James Version scripture. Digital downloads only; nothing is shipped.</p><p><a href="../../cozyfaith/">CozyFaith home</a> &middot; <a href="../">All printables</a> &middot; <a href="https://payhip.com/CozyFaithStudio" rel="noopener">Payhip shop</a></p></footer>
</body>
</html>
'''

def product_page(p, imgs, related):
    url = f"{BASE}products/{p['slug']}/"; ogimg = f"{BASE}assets/img/p/{p['slug']}-og.jpg"
    imgurls = [f"{BASE}assets/img/p/{f}" for f, _, _ in imgs]
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "Product", "@id": url + "#product", "name": p["name"], "description": p["meta"], "sku": p["sku"], "image": imgurls,
         "url": url, "category": "Digital download / Christian printable", "keywords": p["keywords"],
         "brand": {"@type": "Brand", "name": "CozyFaith Studio"},
         "offers": {"@type": "Offer", "url": p["url"], "priceCurrency": "USD", "price": p["price"], "availability": "https://schema.org/InStock",
                    "itemCondition": "https://schema.org/NewCondition", "seller": {"@type": "Organization", "name": "CozyFaith Studio"}}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "CozyFaith Studio", "item": BASE + "cozyfaith/"},
            {"@type": "ListItem", "position": 2, "name": "Printables", "item": BASE + "products/"},
            {"@type": "ListItem", "position": 3, "name": p["h1"], "item": url}]}]}
    h = head(p["seo_title"], p["meta"], url, ogimg, imgs[0][1], ld, "product")
    thumbs = "".join(f'<img src="../../assets/img/p/{f}" alt="{E(a, quote=True)}" width="{w}" height="{hh}" loading="lazy">' for f, a, (w, hh) in imgs[1:])
    verse = ""
    if p.get("verse") and p.get("ref"):
        verse = f"<blockquote>{E(p['verse'])} <small>{E(p['ref'])} KJV</small></blockquote>"
    bl = "".join(f"<li>{E(b)}</li>" for b in p["bullets"])
    rel = "".join(f'<li><a href="../{r["slug"]}/"><img src="../../assets/img/p/{r["slug"]}-1.jpg" alt="{E(r["imgs"][0][1], quote=True)}" loading="lazy" width="300" height="300"><span class="t">{E(r["h1"])}</span></a><span class="pr">${r["price_label"]}</span></li>' for r in related)
    f, a, (w, hh) = imgs[0]
    body = f'''<main>
<p class="crumb"><a href="../../cozyfaith/">CozyFaith Studio</a> &rsaquo; <a href="../">Printables</a> &rsaquo; {E(p["h1"])}</p>
<div class="grid">
<div class="hero"><img src="../../assets/img/p/{f}" alt="{E(a, quote=True)}" width="{w}" height="{hh}" fetchpriority="high"><div class="thumbs">{thumbs}</div><p class="note">Previews are watermarked. The files you download are clean and print-ready.</p></div>
<div>
<h1>{E(p["h1"])}</h1>
<p class="price">${p["price_label"]} <span class="note">USD, instant download</span></p>
<p><a class="btn" href="{p["url"]}" rel="noopener" data-goatcounter-click="buy-{p["slug"]}">Buy on Payhip</a></p>
<p>{E(p["intro"])}</p>
{verse}
<h2>What you get</h2>
<ul class="chk">{bl}</ul>
<p class="note">License: {E(S.LIC)} {E(S.DIGITAL)}</p>
<p class="note">Keywords: {E(p["keywords"])}.</p>
</div></div>
<h2>More Christian printables</h2>
<ul class="cards">{rel}</ul>
</main>
'''
    return h + body + FOOT

def index_page(items):
    url = BASE + "products/"
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "@id": url + "#page", "name": "Christian printables: Bible verse wall art, coloring pages, hymn prints and journals", "url": url,
         "isPartOf": {"@type": "WebSite", "url": BASE}},
        {"@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i, "url": f"{BASE}products/{p['slug']}/", "name": p["h1"]} for i, p in enumerate(items, 1)]}]}
    desc = "Christian printables from CozyFaith Studio: Bible verse wall art, Christmas nativity prints, kids Bible coloring pages, hymn art, scripture memory cards and a KJV prayer journal. Instant download."
    h = head("Christian Printables: Bible Verse Wall Art, Coloring Pages, Hymns | CozyFaith Studio", desc, url,
             f"{BASE}assets/img/p/{items[0]['slug']}-og.jpg", "CozyFaith Studio Christian printables", ld)
    cards = "".join(f'<li><a href="{p["slug"]}/"><img src="../assets/img/p/{p["slug"]}-1.jpg" alt="{E(p["imgs"][0][1], quote=True)}" loading="lazy" width="300" height="300"><span class="t">{E(p["h1"])}</span></a><span class="pr">${p["price_label"]}</span></li>' for p in items)
    body = f'''<main>
<p class="crumb"><a href="../cozyfaith/">CozyFaith Studio</a> &rsaquo; Printables</p>
<h1>Christian printables: Bible verse wall art, coloring pages, hymn prints and journals</h1>
<p>Every design is an instant digital download with King James Version scripture. Print at home or at a local print shop. Browse Christmas nativity wall art, Easter prints, kids Bible coloring pages, classic hymn art, scripture memory cards and a prayer and Bible study journal.</p>
<ul class="cards">{cards}</ul>
</main>
'''
    return h.replace("../../", "../") + body.replace("../../", "../") + FOOT.replace("../../", "../")

def main():
    items = prods()
    built = []
    for p in items:
        p["_imgs"] = make_images(p)
    for p in items:
        rel = [r for r in items if r["slug"] != p["slug"] and r["board"] == p["board"]][:4]
        if len(rel) < 4:
            rel += [r for r in items if r["slug"] != p["slug"] and r not in rel][:4 - len(rel)]
        d = os.path.join(ROOT, "products", p["slug"]); os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(product_page(p, p["_imgs"], rel))
        built.append(p["slug"])
    os.makedirs(os.path.join(ROOT, "products"), exist_ok=True)
    open(os.path.join(ROOT, "products", "index.html"), "w", encoding="utf-8").write(index_page(items))
    # sitemap: keep existing urls, add/refresh product urls
    sm = os.path.join(ROOT, "sitemap.xml"); s = open(sm, encoding="utf-8").read()
    import re
    s = re.sub(r'\s*<url>\s*<loc>' + re.escape(BASE) + r'products/[^<]*</loc>.*?</url>', "", s, flags=re.S)
    urls = [BASE + "products/"] + [f"{BASE}products/{p['slug']}/" for p in items]
    add = "".join(f"\n  <url>\n    <loc>{u}</loc>\n    <lastmod>{TODAY}</lastmod>\n    <changefreq>weekly</changefreq>\n  </url>" for u in urls)
    s = s.replace("</urlset>", add.lstrip("\n") and add + "\n</urlset>")
    open(sm, "w", encoding="utf-8").write(s)
    # exports
    out = {"products": [{k: p[k] for k in ("slug", "sku", "url", "price", "payhip_title", "payhip_desc", "keywords", "board", "pin_title", "pin_desc")} for p in items]}
    json.dump(out, open("/workspace/factory/payhip_seo_edits.json", "w"), indent=1, ensure_ascii=False)
    print("built", len(built), "pages; sitemap urls added", len(urls))

if __name__ == "__main__":
    main()
