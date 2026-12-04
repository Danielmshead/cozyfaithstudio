"""Christmas 2026 collections + the shared shop config (products.json)."""
import os, json, sys
HERE = os.path.dirname(os.path.abspath(__file__))
CFG = json.load(open(os.path.join(HERE, "products.json"), encoding="utf-8"))["products"]
def shop(slug):
    c = CFG[slug]; return c["price"], (c.get("payhip_url") or "").strip()
def variant_urls(slug):
    """optional per-variant Payhip links: products.json "variants": {"text|8x10": url, "notext": url, ...}"""
    v = CFG.get(slug, {}).get("variants") or {}
    return {k: u.strip() for k, u in v.items() if isinstance(u, str) and u.strip()}
def price_label(slug):
    p = CFG[slug]["price"]; return p[:-3] if p.endswith(".00") else p

# id, slug, EN name, PT name, subject EN, subject PT, verse ref (CozyFaith only)
CF = [("cf01_nativity","xmas-nativity","Born This Day","Nasceu o Salvador","Nativity · Luke 2:11","Presépio · Lucas 2:11"),
      ("cf02_star","xmas-star","Rejoice","Alegrai-vos","Star of Bethlehem · Matthew 2:10","Estrela de Belém · Mateus 2:10"),
      ("cf03_shepherds","xmas-shepherds","Keeping Watch","Vigiando o Rebanho","Shepherds · Luke 2:8","Pastores · Lucas 2:8"),
      ("cf04_angel","xmas-angel","Glory to God","Glória a Deus","Herald angel · Luke 2:14","Anjo · Lucas 2:14"),
      ("cf05_wisemen","xmas-wisemen","Come to Worship","Viemos Adorá-lo","Wise men · Matthew 2:2","Reis magos · Mateus 2:2"),
      ("cf06_mary","xmas-mary","Prince of Peace","Príncipe da Paz","Mary and the Christ child · Isaiah 9:6","Maria e o Menino Jesus · Isaías 9:6"),
      ("cf07_manger","xmas-manger","Emmanuel","Emanuel","The manger · Matthew 1:23","A manjedoura · Mateus 1:23"),
      ("cf08_wreath","xmas-wreath","The Light Shineth","A Luz Resplandece","Advent wreath · John 1:5","Coroa do Advento · João 1:5")]
TS = [("ts01_santa_portrait","xmas-santa-portrait","Merry Christmas Santa","Papai Noel Feliz Natal","Vintage Santa portrait","Retrato vintage do Papai Noel"),
      ("ts02_sleigh","xmas-sleigh","Santa’s Sleigh Over the Village","O Trenó sobre a Vila","Sleigh &amp; reindeer","Trenó e renas"),
      ("ts03_santa_forest","xmas-santa-forest","Santa’s Winter Walk","Papai Noel na Floresta","Santa with a sack of toys","Papai Noel com o saco de presentes"),
      ("ts04_cabin","xmas-cabin","Cozy Christmas Cabin","Cabana Aconchegante","Snowy cabin","Cabana na neve"),
      ("ts05_reindeer","xmas-reindeer","Merry &amp; Bright Reindeer","Rena Natal Encantado","Reindeer with a wreath","Rena com guirlanda"),
      ("ts06_fireside","xmas-fireside","By the Chimney With Care","Meias na Lareira","Christmas Eve fireside","Lareira na véspera de Natal"),
      ("ts07_village","xmas-village","’Tis the Season Village","Vila de Natal","Victorian Christmas village","Vila vitoriana de Natal"),
      ("ts08_truck","xmas-truck","Farm Fresh Christmas Trees","Caminhonete com Pinheiro","Vintage red truck","Caminhonete vermelha vintage")]

def collection(rows, tr, pt, line):
    out = []
    for did, slug, en, ptn, sub_en, sub_pt in rows:
        price, url = shop(slug); short = did.split("_", 1)[0]; key = "x-%s%s" % (short, "-pt" if pt else "")
        name = tr(en, ptn)
        out.append(dict(id=short, slug=slug, plain=name.replace("&amp;", "&"), name=name, sub=tr(sub_en, sub_pt), price=price_label(slug), url=url, img=key, room=key,
                        wall=True, k=key, knt="x-%s-nt" % short, variants=variant_urls(slug),
                        imgs=[(key + "-1", tr("%s Christmas painting print (watermarked preview)" % en, "Quadro de Natal %s (prévia com marca d’água)" % ptn)),
                              (key + "-2", tr("%s print in a frame, edge to edge with no white border (watermarked preview)" % en, "Quadro %s emoldurado, borda a borda e sem margem branca (prévia com marca d’água)" % ptn)),
                              (key + "-3", tr("%s in the print ratios included: 2:3, 4:5, 11:14 and ISO A (watermarked preview)" % en, "%s nas proporções incluídas: 2:3, 4:5, 11:14 e ISO A (prévia com marca d’água)" % ptn))],
                        line=line))
    return out
def xmas(tr, pt):
    return dict(xmas_cf=collection(CF, tr, pt, "cozyfaith"), xmas_ts=collection(TS, tr, pt, "holiday"))
