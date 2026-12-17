"""Ofertas dos programas de afiliados da Awin: preço, disponibilidade, foto e link de afiliado.

Fluxo (GitHub Actions, sem depender de computador pessoal):
  1. lista os feeds de produtos dos programas aprovados (AWIN_FEED_KEY, guardada como segredo do repositório);
  2. baixa os feeds, normaliza e grava data/ofertas/ofertas.json (só ofertas disponíveis, com preço e data);
  3. acrescenta o menor preço do dia por produto em data/ofertas/historico.csv.
O casamento com o catálogo (EAN ou código do modelo) é feito no build (scripts/build-site.mjs), não aqui.
Nenhuma chave é gravada em arquivo. Sem a variável AWIN_FEED_KEY o script não faz nada.

Uso: AWIN_FEED_KEY=... python3 scripts/ofertas_awin.py   |   python3 scripts/ofertas_awin.py --arquivo feed.csv
"""
import csv, gzip, io, json, os, re, sys, datetime, pathlib, urllib.request, urllib.error

SAIDA = pathlib.Path("data/ofertas")
COLUNAS = ["aw_deep_link", "product_name", "aw_product_id", "merchant_product_id", "merchant_image_url", "aw_image_url", "large_image",
           "merchant_name", "merchant_id", "merchant_product_category_path", "category_name", "search_price", "currency", "product_price_old",
           "rrp_price", "in_stock", "stock_status", "is_for_sale", "last_updated", "brand_name", "model_number", "mpn", "product_model",
           "ean", "product_GTIN", "condition", "delivery_cost", "data_feed_id"]

# Só guardamos ofertas das categorias que o Qual Levar cobre (ou prepara). A ordem importa: a primeira que casar vale.
CATEGORIAS = [
    ("televisores", r"\b(smart ?tv|televis|tv (led|qled|oled|4k|8k|uhd)|\btv \d{2})"),
    ("geladeiras", r"\b(geladeira|refrigerador|frigobar)"),
    ("lavadoras", r"\b(lavadora|lava e seca|m[aá]quina de lavar|tanquinho)"),
    ("ar-condicionado", r"\b(ar[- ]condicionado|split (inverter|hi[- ]?wall))"),
    ("micro-ondas", r"\bmicro[- ]?ondas"),
    # Wellness & Performance (antes de smartphones: "smartwatch compatível com celular" é relógio)
    ("relogios-esportivos", r"\b(smartwatch|smartband|rel[oó]gio (esportivo|inteligente|smart|gps|de corrida|monitor card[ií]aco)|forerunner|fenix|instinct|vivoactive|amazfit|coros (pace|apex|vertix)|polar (pacer|vantage|grit|ignite|vantage))"),
    # Tênis de corrida: "corrida/running" no nome OU uma linha de corrida conhecida (a loja raramente escreve "corrida").
    ("tenis-corrida", r"\bt[eê]nis\b.*\b(corrida|running|gel[- ]?(nimbus|kayano|cumulus|excite|pulse|contend|thunder)|novablast|superblast|magic speed|metaspeed|pegasus|vomero|invincible|zoomx|react infinity|ultraboost|adizero|supernova|solar ?boost|fresh ?foam|fuelcell|glycerin|adrenaline gts|clifton|bondi|speedgoat|wave (rider|inspire|sky|prophecy|creation)|endorphin|kinvara|velocity nitro|deviate nitro|olympikus (corre|veloz|ultraleve)|fila (racer|float)|on cloud)\b|\b(running|corrida)\b.*\bt[eê]nis\b"),
    ("creatina", r"\bcreatina\b"),
    ("whey-protein", r"\bwhey\b(?!.*\b(barra|bar|wafer|bombom|cookie pronto)\b)"),
    ("smartphones", r"\b(smartphone|celular|iphone|galaxy [asz]\d)"),
    ("notebooks", r"\b(notebook|laptop|macbook|chromebook)"),
    ("tablets", r"\b(tablet|ipad|galaxy tab)"),
    ("monitores", r"\bmonitor\b"),
    ("fones", r"\b(fone de ouvido|headphone|headset|earbuds?|airpods|galaxy buds)"),
    ("air-fryers", r"\b(air ?fryer|fritadeira el[eé]trica)"),
    ("cafeteiras", r"\b(cafeteira|m[aá]quina de caf[eé]|espresso)"),
    ("robos-aspiradores", r"\brob[oô] aspirador"),
    ("lava-loucas", r"\blava[- ]lou[cç]as"),
    ("pneus", r"\bpneu"),
]
CAT_RE = [(c, re.compile(r, re.I)) for c, r in CATEGORIAS]

def categoria(o):
    texto = f"{o['categoria_loja']} {o['nome']}"
    if re.search(r"\b(capa|pel[ií]cula|suporte|controle remoto|cabo|filtro|pe[cç]a|refil|acess[oó]rio|carregador|pulseira para)\b", o["nome"], re.I): return None
    return next((c for c, r in CAT_RE if r.search(texto)), None)

def baixar(url):
    req = urllib.request.Request(url, headers={"User-Agent": "QualLevar/1.0 (+https://qualevar.com.br)"})
    with urllib.request.urlopen(req, timeout=180) as r:
        dados = r.read()
    try: dados = gzip.decompress(dados)
    except OSError: pass
    return dados.decode("utf-8", "replace")

PUBLISHER = os.environ.get("AWIN_PUBLISHER_ID", "3175996")

def feeds_aprovados(chave):
    """Lista de feeds (CSV oficial da Awin) filtrada por programas com adesão ativa e idioma português.
    Endpoint atual (help.awin.com, "Downloading a list of your product feeds"); o antigo /datafeed/list/apikey/ responde 404."""
    txt = baixar(f"https://ui.awin.com/productdata-darwin-download/publisher/{PUBLISHER}/{chave}/1/feedList")
    return [r for r in csv.DictReader(io.StringIO(txt)) if (r.get("Membership Status") or "").lower() == "active"
            and (r.get("Language") or "").lower().startswith(("pt", "portug"))]

def num(v):
    v = re.sub(r"[^\d.,]", "", str(v or ""))
    if "," in v and "." in v: v = v.replace(".", "").replace(",", ".")
    elif "," in v: v = v.replace(",", ".")
    try: return round(float(v), 2)
    except ValueError: return None

def norm(s): return re.sub(r"[^A-Z0-9]", "", str(s or "").upper())

def disponivel(r):
    if str(r.get("is_for_sale", "1")).strip() in ("0", "false", "no"): return False
    s = str(r.get("in_stock", "")).strip().lower()
    if s in ("1", "true", "yes", "y"): return True
    if s in ("0", "false", "no", "n"): return False
    return "in stock" in str(r.get("stock_status", "")).lower() or "em estoque" in str(r.get("stock_status", "")).lower()

def normalizar(r, agora):
    preco = num(r.get("search_price"))
    if not preco or preco <= 0 or (r.get("currency") or "BRL").upper() != "BRL" or not disponivel(r): return None
    if (r.get("condition") or "new").lower() not in ("new", "novo", ""): return None
    url = r.get("aw_deep_link") or ""
    if not url.startswith("https://"): return None
    ean = re.sub(r"\D", "", r.get("ean") or r.get("product_GTIN") or "")
    antigo = num(r.get("product_price_old")) or num(r.get("rrp_price"))
    return {
        "loja": (r.get("merchant_name") or "").replace(" BR", "").strip(), "loja_id": r.get("merchant_id"),
        "nome": (r.get("product_name") or "").strip()[:200], "marca": (r.get("brand_name") or "").strip(),
        "modelo": norm(r.get("model_number") or r.get("mpn") or r.get("product_model")), "ean": ean if len(ean) in (8, 12, 13, 14) else "",
        "preco": preco, "preco_antigo": antigo if antigo and antigo > preco else None,
        "frete": num(r.get("delivery_cost")), "url": url,
        "imagem": r.get("large_image") or r.get("merchant_image_url") or r.get("aw_image_url") or "",
        "categoria_loja": (r.get("merchant_product_category_path") or r.get("category_name") or "")[:200],
        "atualizado_loja": (r.get("last_updated") or "")[:19], "coletado_em": agora,
    }

def preco_google(v):
    """Formato Google ("1234.56 BRL") -> (valor, moeda)."""
    m = re.match(r"\s*([\d.,]+)\s*([A-Za-z]{3})?", str(v or ""))
    return (m.group(1), (m.group(2) or "BRL").upper()) if m else ("", "BRL")

def de_google(r):
    """Feed "Enhanced" (formato Google) -> mesmas chaves do formato legado."""
    if "aw_deep_link" in r and "title" not in r: return r
    preco, moeda = preco_google(r.get("sale_price") or r.get("price"))
    cheio, _ = preco_google(r.get("price"))
    disp = (r.get("availability") or "").strip().lower().replace(" ", "_")
    return {
        "aw_deep_link": r.get("aw_deep_link"), "product_name": r.get("title"), "merchant_name": r.get("advertiser_name"),
        "merchant_id": r.get("advertiser_id"), "merchant_product_category_path": r.get("product_type") or r.get("google_product_category"),
        "search_price": preco, "currency": moeda, "product_price_old": cheio if r.get("sale_price") else "",
        "in_stock": "1" if disp == "in_stock" else "0", "condition": r.get("condition") or "new",
        "brand_name": r.get("brand"), "mpn": r.get("mpn"), "ean": r.get("gtin"), "large_image": r.get("image_link"),
        "last_updated": r.get("last_updated") or "", "delivery_cost": preco_google(r.get("shipping"))[0] if r.get("shipping") else "",
    }

def processar(textos):
    agora = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    ofertas = []
    for t in textos:
        for r in csv.DictReader(io.StringIO(t)):
            o = normalizar(de_google(r), agora)
            if o and (cat := categoria(o)):
                o["categoria"] = cat; ofertas.append(o)
    SAIDA.mkdir(parents=True, exist_ok=True)
    (SAIDA / "ofertas.json").write_text(json.dumps({"coletado_em": agora, "fonte": "Awin — feeds de produtos dos programas aprovados", "ofertas": ofertas}, ensure_ascii=False))
    hist = SAIDA / "historico.csv"
    novo = not hist.exists()
    menor = {}
    for o in ofertas:
        k = o["ean"] or (norm(o["marca"]) + ":" + o["modelo"] if o["modelo"] else "")
        if k and (k not in menor or o["preco"] < menor[k][1]): menor[k] = (o["loja"], o["preco"])
    with hist.open("a", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        if novo: w.writerow(["data", "chave", "loja", "preco"])
        for k, (loja, preco) in sorted(menor.items()): w.writerow([agora[:10], k, loja, preco])
    print(f"ofertas: {len(ofertas)} disponíveis; histórico com {len(menor)} chaves em {agora[:10]}")
    return ofertas

if __name__ == "__main__":
    if sys.argv[1:2] == ["--arquivo"]:
        processar([pathlib.Path(a).read_text(encoding="utf-8") for a in sys.argv[2:]]); sys.exit(0)
    bruta = (os.environ.get("AWIN_FEED_KEY") or "").strip()
    if not bruta:
        print("AWIN_FEED_KEY não configurada: nada a fazer."); sys.exit(0)
    # aceita a chave pura ou trechos/URLs copiados da Awin: testa candidatas na lista oficial de feeds (a chave tem 32 caracteres hexadecimais)
    limpa = re.sub(r"[^\w]", "", bruta)
    candidatas = [m.group(1) or m.group(2) for m in re.finditer(r"/publisher/\d+/(\w+)/|/apikey/(\w+)", bruta)]
    candidatas += re.findall(r"(?<![0-9a-fA-F])[0-9a-fA-F]{32}(?![0-9a-fA-F])", bruta) + [limpa[-32:], limpa[:32], limpa]
    feeds, chave = None, None
    for c in dict.fromkeys(x for x in candidatas if x):
        try: feeds, chave = feeds_aprovados(c), c; break
        except urllib.error.HTTPError as e: ultimo = e.code
    if feeds is None:
        print(f"lista de feeds recusou a chave (HTTP {ultimo}); o segredo tem {len(bruta)} caracteres, a chave da Awin tem 32 — confira AWIN_FEED_KEY"); sys.exit(1)
    if chave != bruta: print("aviso: AWIN_FEED_KEY contém mais que a chave; usei o trecho válido. Convém regravar o segredo só com a chave.")
    print(f"{len(feeds)} feeds de programas aprovados")
    if not feeds: sys.exit(0)
    legado = [f for f in feeds if (f.get("Datafeed Format") or "").lower() not in ("enhanced", "google")]
    google = [f for f in feeds if (f.get("Datafeed Format") or "").lower() in ("enhanced", "google")]
    textos = []
    for i in range(0, len(legado), 40):  # lotes para não estourar o tamanho da URL
        ids = ",".join(f["Feed ID"] for f in legado[i:i + 40])
        textos.append(baixar(f"https://productdata.awin.com/datafeed/download/apikey/{chave}/language/pt/fid/{ids}/columns/{','.join(COLUNAS)}"
                             "/format/csv/delimiter/%2C/compression/gzip/adultcontent/0/"))
    for f in google:  # feeds no formato Google: a própria lista traz a URL de download
        try: textos.append(baixar(f["URL"]))
        except Exception as e: print(f"feed {f.get('Feed ID')} ({f.get('Advertiser Name')}): falha {type(e).__name__}")
    print(f"{len(legado)} feeds legados, {len(google)} no formato Google")
    processar(textos)
