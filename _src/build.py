"""Builds the static pages: Takemi home (EN + pt-BR) and the CozyFaith line page (EN + pt-BR).
Run from the repo root:  python3 _src/build.py"""
import os, urllib.parse
from jinja2 import Environment, FileSystemLoader

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
BASE = "https://danielmshead.github.io/cozyfaithstudio/"
MAIL = "head.dev.gg@gmail.com"
env = Environment(loader=FileSystemLoader(HERE), autoescape=False, keep_trailing_newline=True)

def notify(subject):
    return "mailto:%s?subject=%s" % (MAIL, urllib.parse.quote(subject))

def cozy_products(tr):
    return [
      dict(id="faith", price="3.49", url="https://payhip.com/b/A2MvY", schema="Cozy Faith Christmas", plain="Cozy Faith Christmas",
        tag=tr("Watercolor clipart","Clipart em aquarela"), title="Cozy Faith <em>Christmas</em>",
        imgs=[("faith-1", tr("Selected Cozy Faith Christmas designs: nativity, wise men, dove, herald angel, Bethlehem and shepherds (watermarked)","Seleção de artes do Cozy Faith Christmas: presépio, reis magos, pomba, anjo, Belém e pastores (com marca d’água)")),
              ("faith-2", tr("Herald angel design on a transparent background (watermarked)","Arte do anjo em fundo transparente (com marca d’água)"))],
        desc=tr("Twenty watercolor designs pairing public-domain carol lines and KJV verse references with the nativity, the Star of Bethlehem, the wise men, herald angels and the dove of peace.",
                "Vinte artes em aquarela que unem frases de cânticos de domínio público e referências bíblicas da KJV ao presépio, à Estrela de Belém, aos reis magos, aos anjos e à pomba da paz."),
        specs=[tr("20 transparent PNG files, about 3000 × 4000 px at 300 DPI","20 arquivos PNG transparentes, cerca de 3000 × 4000 px em 300 DPI"),
               tr("For sublimation, cards, totes, signs and stickers","Para sublimação, cartões, ecobags, placas e adesivos"),
               tr("Best on white or light materials","Fica melhor em materiais brancos ou claros")]),
      dict(id="coloring", price="3.49", url="https://payhip.com/b/4oIN0", schema="Christ-Centered Christmas Coloring Pages for Kids", plain="Christ-Centered Christmas Coloring Pages for Kids",
        tag=tr("Printable coloring pages","Desenhos para colorir"), title="Christ-Centered <em>Coloring Pages</em> for Kids",
        imgs=[("col-1", tr("Christ-Centered Christmas Coloring Pages for Kids cover (watermarked)","Capa do Christ-Centered Christmas Coloring Pages for Kids (com marca d’água)")),
              ("col-2", tr("All 30 Bible story coloring pages (watermarked)","As 30 páginas de histórias bíblicas para colorir (com marca d’água)")),
              ("col-3", tr("Printed nativity coloring page with colored pencils (watermarked)","Página do presépio impressa, com lápis de cor (com marca d’água)")),
              ("col-4", tr("Close-up of the journey to Bethlehem and shepherds at the manger pages (watermarked)","Detalhe das páginas da viagem a Belém e dos pastores na manjedoura (com marca d’água)"))],
        desc=tr("Thirty printable pages that follow the Bible account, from the angel’s visit to Mary to the wise men’s gifts. Each page has a short KJV verse to read aloud together.",
                "Trinta páginas para imprimir que seguem o relato bíblico, da visita do anjo a Maria aos presentes dos magos. Cada página traz um versículo curto da KJV para ler em voz alta juntos."),
        specs=[tr("30 pages: US Letter PDF + 30 PNG files, 300 DPI","30 páginas: PDF tamanho Carta + 30 arquivos PNG, 300 DPI"),
               tr("Bold black line art with no gray shading","Traço preto bem marcado, sem sombras cinza"),
               tr("For Sunday school, homeschool and Advent at home","Para escola dominical, ensino em casa e o Advento em família")]),
      dict(id="ornaments", price="2.99", url="https://payhip.com/b/YhR7n", schema="Christian Christmas Ornament SVG Bundle", plain="Christian Christmas Ornament SVG Bundle",
        tag=tr("SVG cut files","Arquivos de corte SVG"), title="Christian <em>Ornament</em> SVG Bundle",
        imgs=[("orn-1", tr("Christian Ornaments cover with 12 nativity and faith cut files (watermarked)","Capa dos Christian Ornaments com 12 arquivos de corte do presépio e da fé (com marca d’água)")),
              ("orn-2", tr("All 12 ornament designs in black (watermarked)","Os 12 enfeites em preto (com marca d’água)")),
              ("orn-3", tr("Gold nativity ornament detail (watermarked)","Detalhe do enfeite dourado do presépio (com marca d’água)"))],
        desc=tr("Twelve original papercut ornaments: the nativity, Star of Bethlehem, angel, peace dove, cross, manger, shepherd’s staff, the wise men’s crowns, an Advent wreath and lettered “Emmanuel”, “Prince of Peace” and “Joy to the World”.",
                "Doze enfeites originais em papel recortado: o presépio, a Estrela de Belém, o anjo, a pomba da paz, a cruz, a manjedoura, o cajado do pastor, as coroas dos magos, uma coroa do Advento e os letreiros “Emmanuel”, “Prince of Peace” e “Joy to the World”."),
        specs=[tr("12 SVG + 12 DXF + 12 PNG, single layer, one piece","12 SVG + 12 DXF + 12 PNG, camada única, peça inteira"),
               tr("For Cricut, Silhouette, Glowforge and laser software","Para Cricut, Silhouette, Glowforge e softwares de laser"),
               tr("4 in tall by default, fully scalable","10 cm de altura por padrão, redimensionáveis")]),
    ]

def cozy_faq(tr):
    return [
      (tr("How do I get my files?","Como recebo os arquivos?"), tr("Checkout happens on Payhip. Right after payment you receive a download link on the page and by email.","O pagamento é feito no Payhip. Logo depois, você recebe o link de download na própria página e por e-mail.")),
      (tr("Are the designs made with AI?","As artes são feitas com IA?"), tr("Yes. Our artwork is AI-assisted: it is generated with AI image tools, then reviewed, cleaned up, lettered and finished by hand. We label this on every listing.","Sim. Nossas artes são feitas com auxílio de IA: são geradas com ferramentas de imagem e depois revisadas, limpas, letreiradas e finalizadas à mão. Informamos isso em todos os anúncios.")),
      (tr("Can I sell things I make with the designs?","Posso vender o que eu fizer com as artes?"), tr("Yes, up to 500 finished physical items per design. Reselling or sharing the digital files themselves is not allowed.","Sim, até 500 produtos físicos prontos por arte. Não é permitido revender nem compartilhar os arquivos digitais.")),
      (tr("Which Bible translation do you use?","Qual tradução da Bíblia vocês usam?"), tr("Verses are quoted from the King James Version (KJV), and hymn lines come from traditional public-domain carols and hymns.","Os versículos são da King James Version (KJV), em inglês, e as frases de hinos vêm de cânticos tradicionais de domínio público.")),
      (tr("Will the watermark be on my download?","A marca d’água vem no arquivo?"), tr("No. The “PREVIEW” watermark appears only on the images shown on this site and in shop listings.","Não. A marca “PREVIEW” aparece só nas imagens deste site e dos anúncios da loja.")),
      (tr("I need more than 500 items or have a question","Preciso de mais de 500 peças ou tenho outra dúvida"), tr('Email us at <a href="mailto:%s">%s</a> and tell us what you have in mind.' % (MAIL, MAIL), 'Escreva para <a href="mailto:%s">%s</a> e conte o que você precisa.' % (MAIL, MAIL))),
    ]

def home_data(tr, pt):
    s = "-pt" if pt else ""
    nursery_lic = tr("Personal use license: print at home or at a print shop for your own home or as a gift. Reselling the files or prints is not allowed.",
                     "Licença de uso pessoal: imprima em casa ou numa gráfica para decorar a sua casa ou dar de presente. Não é permitido revender os arquivos nem as impressões.")
    nursery_specs = [tr("Edit the name and message in the free Adobe Acrobat Reader","Edite o nome e a mensagem no Adobe Acrobat Reader, que é gratuito"),
                     tr("4 editable PDFs: 5×7, 8×10, A5 and A4","4 PDFs editáveis: 5×7, 8×10, A5 e A4"),
                     tr("Plus 24 PNG + 24 JPG files at 300 DPI","Mais 24 PNG + 24 JPG em 300 DPI")]
    kids = [
      dict(id="astro", g="astro", title=tr("Little <em>Astronaut</em>","Pequeno <em>Astronauta</em>"), plain=tr("Little Astronaut","Pequeno Astronauta"),
        tag=tr("Editable nursery prints · set of 6","Quadros infantis editáveis · kit com 6"),
        desc=tr("A soft watercolor space set for a baby’s room: a tiny astronaut, a rocket, the moon, planets and stars, with an editable name print.",
                "Um kit suave de aquarela espacial para o quarto do bebê: um pequeno astronauta, um foguete, a lua, planetas e estrelas, com um quadro de nome editável."),
        specs=nursery_specs, lic=nursery_lic, mail=notify(tr("Notify me: Little Astronaut nursery prints","Quero ser avisado: quadros Pequeno Astronauta")),
        imgs=[("astro%s-1"%s, tr("Little Astronaut editable nursery print set cover","Capa do kit de quadros editáveis Pequeno Astronauta")),
              ("astro%s-2"%s, tr("Three Little Astronaut prints framed above a crib","Três quadros do Pequeno Astronauta emoldurados acima de um berço")),
              ("astro%s-3"%s, tr("All 6 Little Astronaut prints","Os 6 quadros do Pequeno Astronauta")),
              ("astro%s-4"%s, tr("Editable name print with a sample name","Quadro de nome editável com um nome de exemplo"))]),
      dict(id="pk", g="pk", title=tr("Tiny Kaiju <em>pixel prints</em>","Tiny Kaiju <em>em pixel art</em>"), plain=tr("Tiny Kaiju pixel prints","Quadros Tiny Kaiju em pixel art"),
        tag=tr("Editable kids’ room prints · set of 6","Quadros editáveis para quarto infantil · kit com 6"),
        desc=tr("A friendly pixel-art kaiju for a little gamer’s room, with playful game-style captions and an editable name print.",
                "Um kaiju simpático em pixel art para o quarto do pequeno gamer, com frases divertidas no estilo dos games e um quadro de nome editável."),
        specs=nursery_specs, lic=nursery_lic, mail=notify(tr("Notify me: Tiny Kaiju pixel prints","Quero ser avisado: quadros Tiny Kaiju")),
        imgs=[("pk%s-1"%s, tr("Tiny Kaiju editable pixel-art print set cover","Capa do kit de quadros editáveis Tiny Kaiju em pixel art")),
              ("pk%s-2"%s, tr("Three Tiny Kaiju prints framed above a crib","Três quadros Tiny Kaiju emoldurados acima de um berço")),
              ("pk%s-3"%s, tr("All 6 Tiny Kaiju prints","Os 6 quadros Tiny Kaiju")),
              ("pk%s-4"%s, tr("Editable name print with a sample name","Quadro de nome editável com um nome de exemplo"))]),
    ]
    emote = dict(id="tk", g="tk", title=tr("Tiny Kaiju <em>emote &amp; badge pack</em>","Tiny Kaiju <em>emotes e selos</em>"), plain=tr("Tiny Kaiju emote & badge pack","Pack de emotes e selos Tiny Kaiju"),
        tag=tr("Streamer pack · pixel art","Pack para streamers · pixel art"),
        desc=tr("Mochi, a tiny pixel kaiju, hatches from an egg and grows with your community: cute emotes plus loyalty badges that evolve from egg to king.",
                "Mochi, um pequeno kaiju em pixel art, sai do ovo e cresce junto com a sua comunidade: emotes fofos e selos de inscrito que evoluem do ovo até o rei."),
        specs=[tr("13 emotes (2 animated), 9 evolving loyalty badges and 1 channel-points icon","16 emotes (3 em português: BOA, KKKK e OI!, e 2 animados), 9 selos de inscrito que evoluem e 1 ícone de pontos do canal"),
               tr("Sized for Twitch, Discord, YouTube and Kick","Nos tamanhos de Twitch, Discord, YouTube e Kick"),
               tr("Transparent PNG, crisp pixel edges","PNG transparente, pixels nítidos")],
        lic=tr("Personal license for one creator’s channels. No reselling, no NFTs and no use for AI training.","Licença pessoal para os canais de um criador. Sem revenda, sem NFTs e sem uso para treinar IA."),
        mail=notify(tr("Notify me: Tiny Kaiju emote pack","Quero ser avisado: pack de emotes Tiny Kaiju")),
        imgs=[("tk%s-1"%s, tr("Tiny Kaiju emote and badge pack cover","Capa do pack de emotes e selos Tiny Kaiju")),
              ("tk%s-2"%s, tr("Preview sheet of every emote and badge on dark and light backgrounds","Prévia de todos os emotes e selos em fundo escuro e claro")),
              ("tk%s-3"%s, tr("Emotes in a mock stream chat at actual size","Emotes num chat de live simulado, em tamanho real")),
              ("tk%s-4"%s, tr("Mock stream chat zoomed to 2×","Chat de live simulado com zoom de 2×"))])
    rooted = dict(id="rt", g="rt", title=tr("Rooted: <em>kids’ small-group</em> curriculum","Raízes da Fé: <em>currículo para célula kids</em>"), plain=tr("Rooted","Raízes da Fé"),
        tag=tr("Bible lessons for kids’ small groups · pilot","Lições bíblicas para células infantis · piloto"),
        desc=tr("A weekly plan for kids’ cell groups: a family devotional for home plus a ready-to-teach small-group lesson. The pilot covers weeks 1–4, “Beginnings: God Our Creator”, the start of a planned 52-week series.",
                "Um roteiro semanal para células kids: um devocional para fazer em família e uma lição pronta para a célula. O piloto traz as semanas 1 a 4, “Começos: Deus, Nosso Criador”, o início de uma série planejada de 52 semanas."),
        specs=[tr("Ages 4–10 · about 50 minutes per group meeting","De 4 a 10 anos · cerca de 50 minutos por encontro"),
               tr("12–13 print-ready pages a week: teacher script, Bible story, games, craft, coloring and take-home devotional","12 a 13 páginas por semana, prontas para imprimir: roteiro do professor, história bíblica, jogos, atividade manual, colorir e devocional para casa"),
               tr("Fillable and blank PDFs in A4 and US Letter","PDFs preenchíveis e em branco, nos tamanhos A4 e Carta")],
        lic=tr("Scripture in English is from the World English Bible (public domain). Illustrations are original, made with AI assistance and labeled as such.",
               "Os textos bíblicos em português são da Bíblia Livre (licença CC BY 4.0). As ilustrações são originais, feitas com auxílio de IA, e isso é sempre informado."),
        mail=notify(tr("Notify me: Rooted kids' small-group curriculum","Quero ser avisado: Raízes da Fé (célula kids)")),
        imgs=[("rt%s-1"%s, tr("Rooted kids’ small-group curriculum cover","Capa do currículo Raízes da Fé para células kids")),
              ("rt%s-2"%s, tr("Sample spread: teacher script and kids’ activity","Páginas de exemplo: roteiro do professor e atividade das crianças")),
              ("rt%s-3"%s, tr("What’s inside every week: 12–13 print-ready pages","O que vem em cada semana: 12 a 13 páginas prontas para imprimir"))])
    soon = dict(sports=notify(tr("Notify me: Sports line","Quero ser avisado: linha Esportes")), floral=notify(tr("Notify me: Floral / for moms line","Quero ser avisado: linha Floral / para mães")))
    return dict(kids=kids, emote=emote, rooted=rooted, soon=soon, notify_general=notify(tr("Takemi Studio: notify me about new lines","Takemi Studio: quero novidades")))

def render(tpl, out, pt, R, PATH, HOME, ALT, **kw):
    tr = (lambda en, p: p) if pt else (lambda en, p: en)
    html = env.get_template("templates/" + tpl).render(tr=tr, pt=pt, R=R, PATH=PATH, HOME=HOME, ALT=ALT, BASE=BASE, MAIL=MAIL,
        products=cozy_products(tr), faq=cozy_faq(tr), **home_data(tr, pt), **kw)
    p = os.path.join(ROOT, out); os.makedirs(os.path.dirname(p) or ROOT, exist_ok=True)
    open(p, "w").write(html); print("wrote", out, len(html))

render("home.html", "index.html", False, "", "", "./", "pt/")
render("home.html", "pt/index.html", True, "../", "pt/", "./", "../")
render("cozyfaith.html", "cozyfaith/index.html", False, "../", "cozyfaith/", "../", "../pt/cozyfaith/")
render("cozyfaith.html", "pt/cozyfaith/index.html", True, "../../", "pt/cozyfaith/", "../", "../../cozyfaith/")
