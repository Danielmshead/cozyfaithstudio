"""Christmas 2026 collections + the shared shop config (products.json)."""
import os, json, sys
HERE = os.path.dirname(os.path.abspath(__file__))
CFG = json.load(open(os.path.join(HERE, "products.json"), encoding="utf-8"))["products"]
def shop(slug):
    c = CFG[slug]; return c["price"], (c.get("payhip_url") or "").strip()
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
        price, url = shop(slug); key = "x-%s%s" % (did.split("_", 1)[0], "-pt" if pt else "")
        name = tr(en, ptn)
        out.append(dict(id=did.split("_", 1)[0], slug=slug, plain=name.replace("&amp;", "&"), name=name, sub=tr(sub_en, sub_pt), price=price_label(slug), url=url, img=key, room=key,
                        imgs=[(key + "-1", tr("%s watercolor-style Christmas print (watermarked preview)" % en, "Quadro de Natal estilo aquarela %s (prévia com marca d’água)" % ptn)),
                              (key + "-2", tr("%s print in a frame (watermarked preview)" % en, "Quadro %s emoldurado (prévia com marca d’água)" % ptn)),
                              (key + "-3", tr("%s as 16:9 Frame TV art (watermarked preview)" % en, "%s em 16:9 para TV Frame (prévia com marca d’água)" % ptn))],
                        line=line))
    return out
def xmas(tr, pt):
    return dict(xmas_cf=collection(CF, tr, pt, "cozyfaith"), xmas_ts=collection(TS, tr, pt, "holiday"))
