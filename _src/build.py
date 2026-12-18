"""Builds the static pages: Takemi home (EN + pt-BR) and the CozyFaith line page (EN + pt-BR).
Run from the repo root:  python3 _src/build.py"""
import os, sys, json, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from xmas_data import shop, price_label, xmas, variant_urls
from jinja2 import Environment, FileSystemLoader

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
BASE = "https://danielmshead.github.io/cozyfaithstudio/"
MAIL = "head.dev.gg@gmail.com"
# Products with an empty payhip_url in products.json: "show" = card with price and a "Get it — $2" email button; "hide" = omitted.
UNLISTED_MODE = os.environ.get("UNLISTED_MODE", "show")
assert UNLISTED_MODE in ("show", "hide")
env = Environment(loader=FileSystemLoader(HERE), autoescape=False, keep_trailing_newline=True)

def notify(subject):
    return "mailto:%s?subject=%s" % (MAIL, urllib.parse.quote(subject))

def cozy_products(tr):
    return _priced(_cozy_products(tr))

def _priced(items):
    for p in items:
        p["price"] = price_label(p["slug"]); p["url"] = shop(p["slug"])[1]
        if p.get("wall"): p["variants"] = variant_urls(p["slug"])
    return items

def _cozy_products(tr):
    return [
      dict(id="faith", lic=tr("License: personal and small commercial use, up to 500 finished items per design.","Licença: uso pessoal e pequeno uso comercial, até 500 peças prontas por arte."),
        slug="cozy-faith-christmas", price="3.49", url="https://payhip.com/b/A2MvY", schema="Cozy Faith Christmas", plain="Cozy Faith Christmas",
        tag=tr("Watercolor clipart","Clipart em aquarela"), title="Cozy Faith <em>Christmas</em>",
        imgs=[("faith-1", tr("Selected Cozy Faith Christmas designs: nativity, wise men, dove, herald angel, Bethlehem and shepherds (watermarked)","Seleção de artes do Cozy Faith Christmas: presépio, reis magos, pomba, anjo, Belém e pastores (com marca d’água)")),
              ("faith-2", tr("Herald angel design on a transparent background (watermarked)","Arte do anjo em fundo transparente (com marca d’água)"))],
        desc=tr("Twenty watercolor designs pairing public-domain carol lines and KJV verse references with the nativity, the Star of Bethlehem, the wise men, herald angels and the dove of peace.",
                "Vinte artes em aquarela que unem frases de cânticos de domínio público e referências bíblicas da KJV ao presépio, à Estrela de Belém, aos reis magos, aos anjos e à pomba da paz."),
        specs=[tr("20 transparent PNG files, about 3000 × 4000 px at 300 DPI","20 arquivos PNG transparentes, cerca de 3000 × 4000 px em 300 DPI"),
               tr("For sublimation, cards, totes, signs and stickers","Para sublimação, cartões, ecobags, placas e adesivos"),
               tr("Best on white or light materials","Fica melhor em materiais brancos ou claros")]),
      dict(id="coloring", lic=tr("License: personal and small commercial use.","Licença: uso pessoal e pequeno uso comercial."),
        slug="coloring-pages", price="3.49", url="https://payhip.com/b/4oIN0", schema="Christ-Centered Christmas Coloring Pages for Kids", plain="Christ-Centered Christmas Coloring Pages for Kids",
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
      dict(id="ornaments", lic=tr("License: personal and small commercial use, up to 500 finished items per design.","Licença: uso pessoal e pequeno uso comercial, até 500 peças prontas por arte."),
        slug="ornament-svg-bundle", price="2.99", url="https://payhip.com/b/YhR7n", schema="Christian Christmas Ornament SVG Bundle", plain="Christian Christmas Ornament SVG Bundle",
        tag=tr("SVG cut files","Arquivos de corte SVG"), title="Christian <em>Ornament</em> SVG Bundle",
        imgs=[("orn-1", tr("Christian Ornaments cover with 12 nativity and faith cut files (watermarked)","Capa dos Christian Ornaments com 12 arquivos de corte do presépio e da fé (com marca d’água)")),
              ("orn-2", tr("All 12 ornament designs in black (watermarked)","Os 12 enfeites em preto (com marca d’água)")),
              ("orn-3", tr("Gold nativity ornament detail (watermarked)","Detalhe do enfeite dourado do presépio (com marca d’água)"))],
        desc=tr("Twelve original papercut ornaments: the nativity, Star of Bethlehem, angel, peace dove, cross, manger, shepherd’s staff, the wise men’s crowns, an Advent wreath and lettered “Emmanuel”, “Prince of Peace” and “Joy to the World”.",
                "Doze enfeites originais em papel recortado: o presépio, a Estrela de Belém, o anjo, a pomba da paz, a cruz, a manjedoura, o cajado do pastor, as coroas dos magos, uma coroa do Advento e os letreiros “Emmanuel”, “Prince of Peace” e “Joy to the World”."),
        specs=[tr("12 SVG + 12 DXF + 12 PNG, single layer, one piece","12 SVG + 12 DXF + 12 PNG, camada única, peça inteira"),
               tr("For Cricut, Silhouette, Glowforge and laser software","Para Cricut, Silhouette, Glowforge e softwares de laser"),
               tr("4 in tall by default, fully scalable","10 cm de altura por padrão, redimensionáveis")]),
      dict(id="memo", slug="memory-cards", price="2.79", url="https://payhip.com/b/a1goR", schema="Hide It In My Heart: 52 KJV Scripture Memory Cards", plain="Hide It In My Heart: 52 KJV Scripture Memory Cards",
        tag=tr("Printable scripture cards","Cartões de versículos para imprimir"), title="Hide It In My Heart: <em>52 KJV Memory Cards</em>",
        imgs=[("memo-1", tr("Hide It In My Heart cover: 52 KJV scripture memory cards (watermarked)","Capa do Hide It In My Heart: 52 cartões de memorização com versículos KJV (com marca d’água)")),
              ("memo-2", tr("Printable card sheets with cut lines and the 52-week memory tracker (watermarked)","Folhas de cartões com linhas de corte e o controle de 52 semanas (com marca d’água)")),
              ("memo-3", tr("The six themes: Peace &amp; Fear Not, Strength, Hope, Love, Trust &amp; Guidance and Praise (watermarked)","Os seis temas: paz, força, esperança, amor, confiança e louvor (com marca d’água)"))],
        desc=tr("One verse a week for a whole year: 52 King James Version scripture cards in six themes, each with a small original illustration in cream, sage and gold.",
                "Um versículo por semana durante o ano todo: 52 cartões com versículos da King James Version em seis temas, cada um com uma pequena ilustração original em creme, sálvia e dourado."),
        specs=[tr("52 KJV verse cards in 3 sizes: wallet, 3×5 and 4×6 in","52 cartões com versículos KJV em 3 tamanhos: carteira, 3×5 e 4×6 pol."),
               tr("US Letter and A4 sheets with cut lines and matching card backs","Folhas Carta e A4 com linhas de corte e versos combinando"),
               tr("52-week memory tracker plus 52 phone lock-screen images","Controle de 52 semanas e 52 imagens para a tela do celular")],
        lic=tr("License: personal use and small church, classroom or homeschool use.","Licença: uso pessoal e uso em igreja pequena, sala de aula ou ensino em casa.")),
      dict(id="abide", slug="abide-prayer-journal", price="4.99", url="https://payhip.com/b/Mo1xY", schema="Abide: KJV Prayer and Bible Study Journal", plain="Abide: KJV Prayer and Bible Study Journal",
        tag=tr("Printable prayer journal","Diário de oração para imprimir"), title="Abide: <em>KJV Prayer &amp; Bible Study</em> Journal",
        imgs=[("abide-1", tr("Abide KJV prayer and Bible study journal cover (watermarked)","Capa do diário de oração e estudo bíblico Abide (com marca d’água)")),
              ("abide-2", tr("What’s inside: daily prayer, S.O.A.P. study, sermon notes and more (watermarked)","O que vem dentro: oração diária, estudo S.O.A.P., anotações de sermão e mais (com marca d’água)")),
              ("abide-3", tr("Close-up of the journal pages with a KJV verse in each footer (watermarked)","Detalhe das páginas do diário, com um versículo KJV no rodapé (com marca d’água)"))],
        desc=tr("A calm, uncluttered printable journal for daily prayer and Bible study. Every page carries a short King James Version verse and leaves generous space to write.",
                "Um diário para imprimir, limpo e tranquilo, para a oração diária e o estudo bíblico. Cada página traz um versículo curto da King James Version e bastante espaço para escrever."),
        specs=[tr("41 pages: A.C.T.S. prayer, S.O.A.P. study, verse mapping, sermon notes, gratitude, reading checklist","41 páginas: oração A.C.T.S., estudo S.O.A.P., mapa de versículo, anotações de sermão, gratidão e plano de leitura"),
               tr("3 sizes: US Letter, A4 and A5, plus an ink-saver version","3 tamanhos: Carta, A4 e A5, mais uma versão que economiza tinta"),
               tr("Designed and typeset by Takemi Studio","Design e diagramação do Takemi Studio")],
        lic=tr("License: personal use and small church, classroom or homeschool use.","Licença: uso pessoal e uso em igreja pequena, sala de aula ou ensino em casa.")),
    ]

def cozy_soon(tr):
    """Finished products without a Payhip URL yet: shown with an email order button (UNLISTED_MODE='show') or omitted ('hide')."""
    return _priced(_cozy_soon(tr))

def _cozy_soon(tr):
    lic = tr("License: personal use and small church, classroom or homeschool use.","Licença: uso pessoal e uso em igreja pequena, sala de aula ou ensino em casa.")
    return [
      dict(id="hymn", slug="hymn-prints", schema="Hymns of Faith: 6 Classic Hymn Prints", plain="Hymns of Faith: 6 Classic Hymn Prints", lic=lic, wall=True, k="hymn", knt="hymn-nt",
        tag=tr("Printable wall art","Quadros para imprimir"), title="Hymns of Faith: <em>6 Classic Hymn Prints</em>",
        imgs=[("hymn-1", tr("Hymns of Faith: six full-bleed hymn paintings (watermarked)","Hymns of Faith: seis pinturas de hinos, borda a borda (com marca d’água)")),
              ("hymn-2", tr("It Is Well With My Soul print in a frame, no white border (watermarked)","Quadro It Is Well With My Soul emoldurado, sem margem branca (com marca d’água)")),
              ("hymn-3", tr("Print ratios included: 2:3, 4:5, 11:14 and ISO A (watermarked)","Proporções incluídas: 2:3, 4:5, 11:14 e ISO A (com marca d’água)"))],
        desc=tr("Six beloved public-domain hymns over new full-bleed paintings in a classic oil style: It Is Well With My Soul (sea at sunrise), Amazing Grace (a valley path), Come, Thou Fount (a forest spring), Blessed Assurance (a wheat field), Holy, Holy, Holy (mountains at dawn) and Rock of Ages (a sea cliff). One purchase includes the version with the hymn lines and the painting alone.",
                "Seis hinos amados, de domínio público, sobre novas pinturas borda a borda em estilo óleo clássico: It Is Well With My Soul (mar ao nascer do sol), Amazing Grace (um caminho no vale), Come, Thou Fount (uma fonte na floresta), Blessed Assurance (um campo de trigo), Holy, Holy, Holy (montanhas ao amanhecer) e Rock of Ages (um penhasco à beira-mar). A compra inclui a versão com a letra do hino e a pintura sozinha."),
        specs=[tr("6 paintings, each included with the hymn lines (English) and with no text","6 pinturas, cada uma com a letra do hino (em inglês) e sem texto"),
               tr("Full bleed: the painting runs edge to edge, no white border","Borda a borda: a pintura vai até a borda, sem margem branca"),
               tr("9 sizes at 300 DPI: 8×10 to 24×36 in and A4 to A1","9 tamanhos em 300 DPI: de 20×25 a 60×90 cm e de A4 a A1")],
        mail=notify(tr("Hymns of Faith prints","Quadros Hymns of Faith"))),
      dict(id="risen", slug="he-is-risen", schema=tr("He Is Risen: Matthew 28:6 KJV Wall Art","Ele Ressuscitou: quadro de Mateus 28:6"), plain=tr("He Is Risen: Matthew 28:6 KJV Wall Art","Ele Ressuscitou: quadro de Mateus 28:6"), lic=lic, wall=True, k=tr("risen","risen-pt"), knt="risen-nt",
        tag=tr("Easter wall art","Quadro de Páscoa"), title=tr("He Is Risen: <em>Matthew 28:6</em> Wall Art","Ele Ressuscitou: <em>Mateus 28:6</em>"),
        imgs=[(tr("risen-1","risen-pt-1"), tr("He Is Risen Matthew 28:6 KJV painting: empty tomb and white lilies (watermarked)","Quadro Ele Ressuscitou, Mateus 28:6: túmulo vazio e lírios brancos (com marca d’água)")),
              (tr("risen-2","risen-pt-2"), tr("He Is Risen print in a frame, no white border (watermarked)","Quadro Ele Ressuscitou emoldurado, sem margem branca (com marca d’água)")),
              (tr("risen-3","risen-pt-3"), tr("Print ratios included: 2:3, 4:5, 11:14 and ISO A (watermarked)","Proporções incluídas: 2:3, 4:5, 11:14 e ISO A (com marca d’água)"))],
        desc=tr("Matthew 28:6 from the King James Version, “He is not here: for he is risen, as he said”, set into a new full-bleed painting of the empty tomb at sunrise, with white lilies and the three crosses on the hill. One purchase includes the version with the verse and the painting with no text.",
                "Mateus 28:6, “Ele não está aqui, porque ressuscitou, como havia dito”, dentro de uma nova pintura borda a borda do túmulo vazio ao nascer do sol, com lírios brancos e as três cruzes no monte. A compra inclui a versão com o versículo e a pintura sem texto."),
        specs=[tr("Includes the verse (English KJV, plus a Portuguese version) and a no-text version","Inclui o versículo (em português e na KJV em inglês) e uma versão sem texto"),
               tr("Full bleed: the painting runs edge to edge, no white border","Borda a borda: a pintura vai até a borda, sem margem branca"),
               tr("9 sizes at 300 DPI: 8×10 to 24×36 in and A4 to A1","9 tamanhos em 300 DPI: de 20×25 a 60×90 cm e de A4 a A1")],
        mail=notify(tr("He Is Risen Easter print","Quadro Ele Ressuscitou"))),
    ]

def cozy_faq(tr):
    return [
      (tr("How do I get my files?","Como recebo os arquivos?"), tr("Checkout happens on Payhip. Right after payment you receive a download link on the page and by email.","O pagamento é feito no Payhip. Logo depois, você recebe o link de download na própria página e por e-mail.")),
      (tr("Who makes the designs?","Quem cria as artes?"), tr("Every collection is designed and curated by Takemi Studio: we choose the verses and hymns, plan each set, review every piece and prepare the files for print or cutting.","Cada coleção é criada e selecionada pelo Takemi Studio: escolhemos os versículos e hinos, planejamos cada kit, revisamos cada peça e preparamos os arquivos para impressão ou corte.")),
      (tr("Can I sell things I make with the designs?","Posso vender o que eu fizer com as artes?"), tr("For the clipart and cut files, yes: up to 500 finished physical items per design. The prayer journal, memory cards and other printables are for personal, small church, classroom or homeschool use. Reselling or sharing the digital files themselves is never allowed.","No caso do clipart e dos arquivos de corte, sim: até 500 produtos físicos prontos por arte. O diário de oração, os cartões de versículos e os outros imprimíveis são para uso pessoal, em igreja pequena, sala de aula ou ensino em casa. Nunca é permitido revender nem compartilhar os arquivos digitais.")),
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
                     tr("Plus 24 PNG + 24 JPG files at 300 DPI","Mais 24 PNG + 24 JPG em 300 DPI"),
                     tr("Large wall sizes too: 11×14, 16×20, 18×24 and 24×36 in, A3, A2 and A1","Também em tamanhos grandes: 28×35, 40×50, 45×60 e 60×90 cm, A3, A2 e A1")]
    kids = [
      dict(id="astro", g="astro", slug="little-astronaut", title=tr("Little <em>Astronaut</em>","Pequeno <em>Astronauta</em>"), plain=tr("Little Astronaut","Pequeno Astronauta"),
        tag=tr("Editable nursery prints · set of 6","Quadros infantis editáveis · kit com 6"),
        desc=tr("A soft watercolor space set for a baby’s room: a tiny astronaut, a rocket, the moon, planets and stars, with an editable name print.",
                "Um kit suave de aquarela espacial para o quarto do bebê: um pequeno astronauta, um foguete, a lua, planetas e estrelas, com um quadro de nome editável."),
        specs=nursery_specs, lic=nursery_lic, mail=notify(tr("Notify me: Little Astronaut nursery prints","Quero ser avisado: quadros Pequeno Astronauta")),
        imgs=[("astro%s-1"%s, tr("Little Astronaut editable nursery print set cover","Capa do kit de quadros editáveis Pequeno Astronauta")),
              ("astro%s-2"%s, tr("Three Little Astronaut prints framed above a crib","Três quadros do Pequeno Astronauta emoldurados acima de um berço")),
              ("astro%s-3"%s, tr("All 6 Little Astronaut prints","Os 6 quadros do Pequeno Astronauta")),
              ("astro%s-4"%s, tr("Editable name print with a sample name","Quadro de nome editável com um nome de exemplo"))]),
      dict(id="pk", g="pk", slug="tiny-kaiju-prints", title=tr("Tiny Kaiju <em>pixel prints</em>","Tiny Kaiju <em>em pixel art</em>"), plain=tr("Tiny Kaiju pixel prints","Quadros Tiny Kaiju em pixel art"),
        tag=tr("Editable kids’ room prints · set of 6","Quadros editáveis para quarto infantil · kit com 6"),
        desc=tr("A friendly pixel-art kaiju for a little gamer’s room, with playful game-style captions and an editable name print.",
                "Um kaiju simpático em pixel art para o quarto do pequeno gamer, com frases divertidas no estilo dos games e um quadro de nome editável."),
        specs=nursery_specs, lic=nursery_lic, mail=notify(tr("Notify me: Tiny Kaiju pixel prints","Quero ser avisado: quadros Tiny Kaiju")),
        imgs=[("pk%s-1"%s, tr("Tiny Kaiju editable pixel-art print set cover","Capa do kit de quadros editáveis Tiny Kaiju em pixel art")),
              ("pk%s-2"%s, tr("Three Tiny Kaiju prints framed above a crib","Três quadros Tiny Kaiju emoldurados acima de um berço")),
              ("pk%s-3"%s, tr("All 6 Tiny Kaiju prints","Os 6 quadros Tiny Kaiju")),
              ("pk%s-4"%s, tr("Editable name print with a sample name","Quadro de nome editável com um nome de exemplo"))]),
    ]
    emote = dict(id="tk", g="tk", slug="tiny-kaiju-emotes", title=tr("Tiny Kaiju <em>emote &amp; badge pack</em>","Tiny Kaiju <em>emotes e selos</em>"), plain=tr("Tiny Kaiju emote & badge pack","Pack de emotes e selos Tiny Kaiju"),
        tag=tr("Streamer pack · pixel art","Pack para streamers · pixel art"),
        desc=tr("Mochi, a tiny pixel kaiju, hatches from an egg and grows with your community: cute emotes plus loyalty badges that evolve from egg to king.",
                "Mochi, um pequeno kaiju em pixel art, sai do ovo e cresce junto com a sua comunidade: emotes fofos e selos de inscrito que evoluem do ovo até o rei."),
        specs=[tr("13 emotes (2 animated), 9 evolving loyalty badges and 1 channel-points icon","16 emotes (3 em português: BOA, KKKK e OI!, e 2 animados), 9 selos de inscrito que evoluem e 1 ícone de pontos do canal"),
               tr("Sized for Twitch, Discord, YouTube and Kick","Nos tamanhos de Twitch, Discord, YouTube e Kick"),
               tr("Transparent PNG, crisp pixel edges","PNG transparente, pixels nítidos")],
        lic=tr("Personal license for one creator’s channels. No reselling, no NFTs and no redistribution of the files.","Licença pessoal para os canais de um criador. Sem revenda, sem NFTs e sem redistribuição dos arquivos."),
        mail=notify(tr("Notify me: Tiny Kaiju emote pack","Quero ser avisado: pack de emotes Tiny Kaiju")),
        imgs=[("tk%s-1"%s, tr("Tiny Kaiju emote and badge pack cover","Capa do pack de emotes e selos Tiny Kaiju")),
              ("tk%s-2"%s, tr("Preview sheet of every emote and badge on dark and light backgrounds","Prévia de todos os emotes e selos em fundo escuro e claro")),
              ("tk%s-3"%s, tr("Emotes in a mock stream chat at actual size","Emotes num chat de live simulado, em tamanho real")),
              ("tk%s-4"%s, tr("Mock stream chat zoomed to 2×","Chat de live simulado com zoom de 2×"))])
    rooted = dict(id="rt", g="rt", slug="rooted-kids-cell-pilot", title=tr("Rooted: <em>kids’ small-group</em> curriculum","Raízes da Fé: <em>currículo para célula kids</em>"), plain=tr("Rooted","Raízes da Fé"),
        tag=tr("Bible lessons for kids’ small groups · pilot","Lições bíblicas para células infantis · piloto"),
        desc=tr("A weekly plan for kids’ cell groups: a family devotional for home plus a ready-to-teach small-group lesson. The pilot covers weeks 1–4, “Beginnings: God Our Creator”, the start of a planned 52-week series.",
                "Um roteiro semanal para células kids: um devocional para fazer em família e uma lição pronta para a célula. O piloto traz as semanas 1 a 4, “Começos: Deus, Nosso Criador”, o início de uma série planejada de 52 semanas."),
        specs=[tr("Ages 4–10 · about 50 minutes per group meeting","De 4 a 10 anos · cerca de 50 minutos por encontro"),
               tr("12–13 print-ready pages a week: teacher script, Bible story, games, craft, coloring and take-home devotional","12 a 13 páginas por semana, prontas para imprimir: roteiro do professor, história bíblica, jogos, atividade manual, colorir e devocional para casa"),
               tr("Fillable and blank PDFs in A4 and US Letter","PDFs preenchíveis e em branco, nos tamanhos A4 e Carta")],
        lic=tr("Scripture in English is from the World English Bible (public domain). Original illustrations, designed and curated by Takemi Studio.",
               "Os textos bíblicos em português são da Bíblia Livre (licença CC BY 4.0). Ilustrações originais, criadas e selecionadas pelo Takemi Studio."),
        mail=notify(tr("Notify me: Rooted kids' small-group curriculum","Quero ser avisado: Raízes da Fé (célula kids)")),
        imgs=[("rt%s-1"%s, tr("Rooted kids’ small-group curriculum cover","Capa do currículo Raízes da Fé para células kids")),
              ("rt%s-2"%s, tr("Sample spread: teacher script and kids’ activity","Páginas de exemplo: roteiro do professor e atividade das crianças")),
              ("rt%s-3"%s, tr("What’s inside every week: 12–13 print-ready pages","O que vem em cada semana: 12 a 13 páginas prontas para imprimir"))])
    _priced(kids); _priced([emote, rooted])
    sets = [
      dict(id="sp", g="sp", slug="sports-set", title=tr("Game Day <em>sports prints</em>","Quadros <em>esportivos</em>"), plain=tr("Game Day sports prints","Quadros esportivos"),
        tag=tr("Kids’ room wall art · set of 4","Quadros para quarto infantil · kit com 4"),
        desc=tr("Four watercolor-style sports prints for a young athlete’s room: a soccer ball, a basketball hoop, a baseball glove and running sneakers, with short upbeat lines.",
                "Quatro quadros esportivos estilo aquarela para o quarto do pequeno atleta: bola de futebol, cesta de basquete, luva de beisebol e tênis de corrida, com frases curtas e animadas."),
        specs=[tr("4 designs · English and Portuguese text versions plus art-only files","4 artes · versões com texto em inglês e em português, mais arquivos só com a arte"),
               tr("9 print sizes at 300 DPI, up to 24×36 in / A1","9 tamanhos em 300 DPI, até 60×90 cm / A1"),
               tr("No team logos or crests: original designs only","Sem escudos ou logos de times: só arte original")],
        lic=nursery_lic, imgs=[("sp%s-1"%s, tr("Game Day sports print set: all 4 designs","Kit de quadros esportivos: as 4 artes")),
                               ("sp%s-2"%s, tr("Sports print in a frame","Quadro esportivo emoldurado")),
                               ("sp%s-3"%s, tr("Sizes included","Tamanhos incluídos"))]),
      dict(id="fl", g="fl", slug="floral-set", title=tr("Bloom <em>floral prints</em> for moms","Quadros <em>florais</em> para mães"), plain=tr("Bloom floral prints for moms","Quadros florais para mães"),
        tag=tr("Floral wall art · set of 4","Quadros florais · kit com 4"),
        desc=tr("Four soft watercolor-style florals made with moms in mind: peonies, wildflowers, tulips and magnolia, each with a short, warm line.",
                "Quatro florais delicados estilo aquarela, pensados para as mães: peônias, flores do campo, tulipas e magnólia, cada um com uma frase curta e carinhosa."),
        specs=[tr("4 designs · English and Portuguese text versions plus art-only files","4 artes · versões com texto em inglês e em português, mais arquivos só com a arte"),
               tr("9 print sizes at 300 DPI, up to 24×36 in / A1","9 tamanhos em 300 DPI, até 60×90 cm / A1"),
               tr("A sweet gift for Mother’s Day, birthdays or Christmas","Um presente carinhoso para o Dia das Mães, aniversários ou o Natal")],
        lic=nursery_lic, imgs=[("fl%s-1"%s, tr("Bloom floral print set: all 4 designs","Kit de quadros florais: as 4 artes")),
                               ("fl%s-2"%s, tr("Floral print in a frame","Quadro floral emoldurado")),
                               ("fl%s-3"%s, tr("Sizes included","Tamanhos incluídos"))])]
    _priced(sets)
    return dict(kids=kids, emote=emote, rooted=rooted, sets=sets)

import re
def plain(t): return re.sub(r"<[^>]+>", "", t).replace("&amp;", "&")

def ld_product(p, path, brand, name_suffix=""):
    """One schema.org Product + Offer for a live Payhip listing. Falls back if schema/plain/imgs vary."""
    url = (p.get("url") or "").strip()
    if not url:
        return None
    name = plain(p.get("schema") or p.get("plain") or p.get("name") or p.get("title") or "")
    if name_suffix and name_suffix not in name:
        name = name + name_suffix
    if p.get("img"):
        img = BASE + "assets/img/%s-1-960.jpg" % p["img"]
        frag = "#x-" + p["id"]
    else:
        img = BASE + "assets/img/%s-960.jpg" % p["imgs"][0][0]
        frag = "#p-" + p["id"]
    rec = {"@type": "Product", "name": name, "image": [img],
           "url": BASE + path + frag, "brand": brand,
           "offers": {"@type": "Offer", "price": "%.2f" % float(shop(p["slug"])[0]), "priceCurrency": "USD",
                      "url": url, "availability": "https://schema.org/InStock", "seller": {"@id": BASE + "#org"}}}
    if p.get("desc"):
        rec["description"] = plain(p["desc"])
    elif p.get("wall"):
        rec["description"] = plain(p.get("sub") or name) + ". " + "One purchase includes both versions (with text and no text) and all 9 sizes at 300 DPI."
    return rec

def jsonld(tpl, tr, pt, PATH):
    """Structured data: Organization + WebSite on every page; a Product/Offer per live Payhip listing
    on the page where it is sold (price 2.00 USD, offer url = Payhip). Items without a Payhip URL are omitted."""
    lang = "pt-BR" if pt else "en"
    org = {"@type": "Organization", "@id": BASE + "#org", "name": "Takemi Studio", "url": BASE, "logo": BASE + "icon-512.png",
           "email": MAIL, "description": tr("Independent digital design studio: Christian printables, kids’ wall art, pixel art and streamer emotes, designed and curated by Takemi Studio.", "Estúdio independente de design digital: imprimíveis cristãos, quadros infantis, pixel art e emotes para streamers, criados e selecionados pelo Takemi Studio."), "brand": {"@type": "Brand", "@id": BASE + "cozyfaith/#brand", "name": "CozyFaith Studio", "url": BASE + "cozyfaith/"},
           "sameAs": ["https://payhip.com/CozyFaithStudio"]}
    site = {"@type": "WebSite", "@id": BASE + "#website", "name": "Takemi Studio", "url": BASE, "inLanguage": ["en", "pt-BR"], "publisher": {"@id": BASE + "#org"}}
    page = {"@type": "CollectionPage" if tpl == "cozyfaith.html" else "WebPage", "@id": BASE + PATH + "#page", "url": BASE + PATH,
            "inLanguage": lang, "isPartOf": {"@id": BASE + "#website"}, "about": {"@id": BASE + "#org"}}
    g = [org, site, page]
    cf_brand = {"@id": BASE + "cozyfaith/#brand"}
    tk_brand = {"@type": "Brand", "name": "Takemi Studio", "@id": BASE + "#org"}
    cf_suf = tr(" · Christian Christmas Painting Print", " · Quadro cristão de Natal")
    ts_suf = tr(" · Christmas Wall Art Print", " · Quadro de Natal")
    def add(p, brand, suffix=""):
        rec = ld_product(p, PATH, brand, suffix)
        if rec: g.append(rec)
    if tpl == "cozyfaith.html":
        home = BASE + ("pt/" if pt else "")
        g.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Takemi Studio", "item": home},
            {"@type": "ListItem", "position": 2, "name": "CozyFaith Studio", "item": BASE + PATH}]})
        for p in xmas(tr, pt)["xmas_cf"]:
            add(p, cf_brand, cf_suf)
        for p in cozy_products(tr) + cozy_soon(tr):
            add(p, cf_brand)
    else:
        xm = xmas(tr, pt); hd = home_data(tr, pt)
        for p in xm["xmas_cf"]:
            add(p, cf_brand, cf_suf)
        for p in xm["xmas_ts"]:
            add(p, tk_brand, ts_suf)
        for p in hd["kids"] + [hd["emote"], hd["rooted"]] + hd["sets"]:
            if p: add(p, tk_brand)
        # CozyFaith shop teasers on this page: canonical Product URL is the full card on /cozyfaith/
        cf_path = ("pt/" if pt else "") + "cozyfaith/"
        for p in cozy_products(tr) + cozy_soon(tr):
            rec = ld_product(p, cf_path, cf_brand)
            if rec: g.append(rec)
    return json.dumps({"@context": "https://schema.org", "@graph": g}, ensure_ascii=False, indent=1).replace("</", "<\\/")

def render(tpl, out, pt, R, PATH, HOME, ALT, **kw):
    tr = (lambda en, p: p) if pt else (lambda en, p: en)
    data = dict(products=cozy_products(tr), soon_products=cozy_soon(tr), **home_data(tr, pt), **xmas(tr, pt))
    s = "-pt" if pt else ""
    ROOM = {"hymn-prints": "hymn", "he-is-risen": "risen" + s, "little-astronaut": "astro" + s, "tiny-kaiju-prints": "pk" + s, "sports-set": "sp" + s, "floral-set": "fl" + s}
    for v in data.values():
        for p in (v if isinstance(v, list) else [v]):
            if isinstance(p, dict) and p.get("slug") in ROOM: p["room"] = ROOM[p["slug"]]
    if UNLISTED_MODE == "hide":
        for k, v in list(data.items()):
            if isinstance(v, list): data[k] = [p for p in v if not isinstance(p, dict) or p.get("url")]
            elif isinstance(v, dict) and "slug" in v and not v.get("url"): data[k] = None
    html = env.get_template("templates/" + tpl).render(tr=tr, pt=pt, R=R, PATH=PATH, HOME=HOME, ALT=ALT, BASE=BASE, MAIL=MAIL, UNLISTED_MODE=UNLISTED_MODE,
        faq=cozy_faq(tr), LD=jsonld(tpl, tr, pt, PATH), **data, **kw)
    assert not re.search(r"coming soon|em breve", re.sub(r"<[^>]+>", " ", html), re.I), out
    assert html.count("gc.zgo.at/count.js") == 1, out
    p = os.path.join(ROOT, out); os.makedirs(os.path.dirname(p) or ROOT, exist_ok=True)
    open(p, "w").write(html); print("wrote", out, len(html))

render("home.html", "index.html", False, "", "", "./", "pt/")
render("home.html", "pt/index.html", True, "../", "pt/", "./", "../")
render("cozyfaith.html", "cozyfaith/index.html", False, "../", "cozyfaith/", "../", "../pt/cozyfaith/")
render("cozyfaith.html", "pt/cozyfaith/index.html", True, "../../", "pt/cozyfaith/", "../", "../../cozyfaith/")

# sitemap.xml + robots.txt (GitHub Pages project site: robots.txt here lives at /cozyfaithstudio/robots.txt,
# which crawlers don't read at the domain root; it still points to the sitemap for anyone who looks)
import datetime
today = datetime.date.today().isoformat()
pairs = [("", "pt/"), ("cozyfaith/", "pt/cozyfaith/")]
urls = []
for en, ptp in pairs:
    for loc in (en, ptp):
        urls.append("  <url>\n    <loc>%s%s</loc>\n    <lastmod>%s</lastmod>\n"
                    "    <xhtml:link rel=\"alternate\" hreflang=\"en\" href=\"%s%s\"/>\n"
                    "    <xhtml:link rel=\"alternate\" hreflang=\"pt-BR\" href=\"%s%s\"/>\n"
                    "    <xhtml:link rel=\"alternate\" hreflang=\"x-default\" href=\"%s%s\"/>\n  </url>" % (BASE, loc, today, BASE, en, BASE, ptp, BASE, en))
urls.append("  <url>\n    <loc>%sshowroom/</loc>\n    <lastmod>%s</lastmod>\n    <changefreq>weekly</changefreq>\n  </url>" % (BASE, today))
open(os.path.join(ROOT, "sitemap.xml"), "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + "\n".join(urls) + "\n</urlset>\n")
open(os.path.join(ROOT, "robots.txt"), "w").write("User-agent: *\nAllow: /\n\nSitemap: %ssitemap.xml\n" % BASE)
print("wrote sitemap.xml, robots.txt")

# per-product SEO pages + sitemap entries (must run after the sitemap above is written)
import build_products_pages
build_products_pages.main()
