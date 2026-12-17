"""Converte o CSV aberto do PBE (UTF-16LE, separador ';') no formato interno da categoria.
Mantém só itens com registro Ativo e item Incluído, dentro da validade. Descarta dados cadastrais do fornecedor.
Uso: python3 scripts/ingest_pbe.py ar-condicionado data/raw/pbe/condicionadores_de_ar.csv"""
import csv, io, json, re, sys, datetime, pathlib, hashlib

# Na Cloudflare Pages, o commit que envia um pacote (ops/pacote/pacote.b64) é o que vira a prévia; o commit do robô
# que o aplica não gera nova publicação. Então o build aplica o pacote antes de tudo, com as mesmas regras de caminho
# do workflow aplicar-pacote, e a prévia mostra exatamente o código que será gravado.
def _aplicar_pacote_no_build():
    import os, base64, tarfile
    arq = pathlib.Path("ops/pacote/pacote.b64")
    if not (os.environ.get("CF_PAGES") and arq.exists()): return
    permitido = re.compile(r"^(src/|scripts/|site/assets/|categories/[a-z-]+/category\.json$|categories/registry\.json$|data/(fabricantes|produtos)/[a-z-]+\.json$|functions/[a-z-]+\.js$|ops/[^/]+\.(md|sql)$|tests/)")
    with tarfile.open(fileobj=io.BytesIO(base64.b64decode(arq.read_text())), mode="r:gz") as t:
        nomes = [m.name for m in t.getmembers() if not m.isdir()]
        if any(not permitido.match(n) or ".." in n.split("/") for n in nomes): print("pacote com caminho não permitido; ignorado"); return
        try: t.extractall(".", filter="data")
        except TypeError: t.extractall(".")
    print(f"pacote aplicado no build: {len(nomes)} arquivo(s)")
if __name__ == "__main__" and "--todas" in sys.argv: _aplicar_pacote_no_build()

def ler(caminho):
    raw = pathlib.Path(caminho).read_bytes()
    for enc in ("utf-16", "utf-8-sig", "cp1252"):
        try:
            txt = raw.decode(enc)
            if ";" in txt.splitlines()[0]: break
        except UnicodeDecodeError: continue
    return list(csv.DictReader(io.StringIO(txt), delimiter=";")), hashlib.sha256(raw).hexdigest()

def num(s):
    s = str(s or "").strip()
    if not re.search(r"\d", s): return None
    s = re.sub(r"[^\d.,-]", "", s)
    if "," in s: s = s.replace(".", "").replace(",", ".")          # 1.234,5 -> 1234.5
    elif re.fullmatch(r"-?\d{1,3}(\.\d{3})+", s): s = s.replace(".", "")  # 12.000 -> 12000
    try: return float(s)
    except ValueError: return None
def ean(s):
    s = re.sub(r"\D", "", s or "")
    if len(s) not in (8, 12, 13, 14): return None
    d = [int(c) for c in s.zfill(14)]
    return s if (10 - sum(x * (3 if i % 2 == 0 else 1) for i, x in enumerate(d[:-1])) % 10) % 10 == d[-1] else None

def marca(s):
    """Nome da marca legível sem desfigurar siglas: 'LG' continua 'LG', 'SAMSUNG' vira 'Samsung'."""
    partes = re.split(r"(\s+|/)", re.sub(r"\s+", " ", (s or "").strip()))
    return "".join(t if (len(t) <= 3 and t.isupper()) or not t.strip() or t == "/" else t[:1].upper() + t[1:].lower() for t in partes)

def vigente(r, hoje):
    if r.get("Status") != "Ativo" or r.get("ItemStatus") != "Incluido": return False
    v = (r.get("DataValidade") or "").strip()[:10]
    for fmt in ("%d/%m/%Y", "%Y-%m-%d"):
        try: return datetime.datetime.strptime(v, fmt).date() >= hoje
        except ValueError: pass
    return True  # sem data de validade: segue o status

def ar_condicionado(rows, hoje):
    out = []
    for r in rows:
        if not vigente(r, hoje) or "hi-wall" not in (r.get("Tipo") or "").lower(): continue
        if "vari" not in (r.get("Rotação") or "").lower(): continue
        tens = re.sub(r"\D", "", r.get("Tensão (V)") or "")
        func = (r.get("Função") or "").strip().lower()
        out.append(dict(marca=marca(r.get("ItemMarca")), modelo_ui=(r.get("Modelo Unidade Interna") or r.get("ItemModelo") or "").strip(),
            modelo_ue=(r.get("Modelo Unidade Externa") or "").strip(), funcao="Quente/Frio" if "quente" in func else ("Frio" if "frio" in func else ""),
            tensao=tens if tens in ("127", "220") else "", fluido=(r.get("Fluido Refrigerante") or "").replace("-", "").upper(),
            btu=int(num(r.get("Capacidade de Refrigeração Nominal (Btu/h)")) or 0) or "", cap_w=num(r.get("Capacidade de Refrigeração Nominal (W)")) or "",
            cap35_w=num(r.get("Capacidade a 35 °C e em Carga Total (W)")) or "", cap35_pct=_pct(num(r.get("Capacidade a 35 °C e em Carga Total (W)")), num(r.get("Capacidade de Refrigeração Nominal (W)"))),
            idrs=num(r.get("IDRS (Wh/Wh)")) or "", kwh_ano=num(r.get("Consumo Anual de Energia (kWh)")) or "", classe=(r.get("Faixa de Classificação") or "").strip()[:1],
            ean=ean(r.get("ItemCodigodeBarra")) or "", registro=(r.get("NumeroRegistro") or "").strip(), _concessao=data(r.get("DataConcessao"))))
    return dedup(out, ("modelo_ui", "modelo_ue", "tensao"))

def _pct(a, b):
    """Capacidade a 35 °C como % da nominal; fora de 50–130% é erro de digitação e fica vazio."""
    if not a or not b: return ""
    v = round(a / b * 100)
    return v if 50 <= v <= 130 else ""

def data(s):
    s = (s or "").strip()[:10]
    for fmt in ("%d/%m/%Y", "%Y-%m-%d"):
        try: return datetime.datetime.strptime(s, fmt).date().isoformat()
        except ValueError: pass
    return ""

def dedup(regs, chave):
    """Mesmo modelo registrado mais de uma vez vira um registro só.
    Se divergirem, vale a concessão mais recente (o registro novo substitui o antigo)."""
    norm = lambda v: re.sub(r"[^A-Z0-9]", "", str(v).upper())
    grupos = {}
    for r in regs: grupos.setdefault(tuple(norm(r[c]) for c in chave), []).append(r)
    out = []
    for g in grupos.values():
        g.sort(key=lambda r: r.get("_concessao", ""), reverse=True)
        escolhido = dict(g[0])
        if not escolhido["ean"]: escolhido["ean"] = next((r["ean"] for r in g if r["ean"]), "")
        escolhido.pop("_concessao", None); out.append(escolhido)
    return out

def modelos(s):
    """O Inmetro às vezes lista vários códigos no mesmo campo ("BRA08AEANA, BRA08BGANA"): o primeiro vira o modelo,
    os demais são variantes do mesmo produto (cores, acabamentos)."""
    partes = [re.sub(r'["\s]+', " ", x).strip() for x in re.split(r"[,;]|\s+e\s+", s or "")]
    partes = [x for x in partes if re.search(r"[A-Za-z0-9]", x)]
    return (partes[0] if partes else ""), " ".join(partes[1:])

def _base(r):
    m, extra = modelos(r.get("ItemModelo"))
    return dict(marca=marca(r.get("ItemMarca")), modelo_ui=m, modelos_extra=extra,
                ean=ean(r.get("ItemCodigodeBarra")) or "", registro=(r.get("NumeroRegistro") or "").strip(),
                _concessao=data(r.get("DataConcessao")))

def _tensao(s):
    d = re.sub(r"\D", "", s or "")
    if d in ("127", "220"): return d
    if re.search(r"(bivolt|autovolt|100.?240|110.?220|127.?220|100.?220)", (s or "").lower()) or d in ("127220", "110220", "100240"): return "Bivolt"
    return ""

def _classe(*vals):
    for v in vals:
        v = (v or "").strip().upper()
        m = re.match(r"^([A-G])(\+*)", v)
        if m: return m.group(1) + m.group(2)
    return ""

GELADEIRA_TIPOS = {"refrigerador-congelador": "Geladeira duplex ou combinada", "refrigerador": "Geladeira de uma porta", "frigobar": "Frigobar"}

def geladeiras(rows, hoje):
    out = []
    for r in rows:
        if not vigente(r, hoje): continue
        tipo = GELADEIRA_TIPOS.get((r.get("Tipo") or "").strip().lower())
        if not tipo: continue  # congeladores ficam para uma categoria própria
        # Duas metodologias convivem no arquivo: a atual (ensaios a 16 °C e 32 °C) e a anterior.
        # Os números não são comparáveis entre si, então a metodologia entra no grupo de comparação.
        kwh_novo, kwh_ant = num(r.get("Consumo de Energia Mensal (kWh/mês)")), num(r.get("Consumo Médio de Energia Mensal (kWh/mês)"))
        kwh = kwh_novo or kwh_ant
        if not kwh: continue
        etiqueta = "Etiqueta atual" if kwh_novo else "Etiqueta anterior"
        deg = (r.get("Sistema de Degelo") or "").lower()
        out.append(dict(_base(r), tipo=tipo, degelo="Frost Free" if "frost" in deg else ("Manual" if "manual" in deg else ("Semiautomático" if "semi" in deg else "")),
            volume_l=num(r.get("Volume Total (litros)")) or "", kwh_mes=kwh, etiqueta=etiqueta, tensao=_tensao(r.get("Tensão (V)")),
            classe=_classe(r.get("Classe de Eficiência Energética Padrão 2025"), r.get("Classe de Eficiência Energética Padrão 2022")),
            fluido=(r.get("Fluido refrigerante") or "").replace("-", "").upper(),
            retencao_h=num(r.get("Retenção de Temperatura (h)")) or "", congelamento_kg=num(r.get("Capacidade de Congelamento (kg/24 h)")) or "",
            freezer_estrelas=_estrelas(r.get("Classificação do Compartimento Congelador ou de Alimentos Congelados")),
            inverter="Sim" if re.search(r"INVERTER", (r.get("ItemDescricao") or "").upper()) else ""))
    return dedup(out, ("modelo_ui", "tensao"))

def _estrelas(s):
    m = re.match(r"\s*(\d)\s*estrela", (s or "").lower())
    return int(m.group(1)) if m else ""

LAVADORA_TIPOS = {"semiautomaticas": "Semiautomática (tanquinho)", "top load (automatica)": "Automática de abertura superior",
                  "front load (automatica)": "Automática de abertura frontal", "front load (lava e seca)": "Lava e seca"}

def lavadoras(rows, hoje):
    out = []
    for r in rows:
        if not vigente(r, hoje): continue
        tipo = LAVADORA_TIPOS.get((r.get("Tipo de Lavadora") or "").strip().lower())
        if not tipo: continue
        out.append(dict(_base(r), tipo=tipo, capacidade_kg=num(r.get("Capacidade de lavagem (kg)")) or "",
            agua_l=num(r.get("Consumo de água (l)")) or "", kwh_ciclo=num(r.get("Consumo de energia (kWh/ciclo) água fria")) or "",
            lavagem=num(r.get("Desempenho de lavagem água fria")) or "", umidade_pct=_faixa(num(r.get("Desempenho de centrifugação")), 20, 100), rpm=int(num(r.get("Velocidade de centrifugação (rpm)")) or 0) or "",
            tempo_min=num(r.get("Tempo do ciclo (min)")) or "", agua_kg=round(num(r.get("Consumo de água (l)")) / num(r.get("Capacidade de lavagem (kg)")), 1) if num(r.get("Consumo de água (l)")) and num(r.get("Capacidade de lavagem (kg)")) else "", tensao=_tensao(r.get("Tensão (V)")), classe=_classe(r.get("Faixa de Classificação Global"))))
    return dedup(out, ("modelo_ui", "tensao"))

def _faixa(v, lo, hi):
    return v if v is not None and lo <= v <= hi else ""

def tv_declarado(*textos):
    """Características que o fabricante escreveu no registro (descrição livre). Só o que está escrito; ausência não vira "não tem"."""
    s = " ".join(t or "" for t in textos).upper()
    res = "8K" if re.search(r"\b8K\b", s) and not re.search(r"\b4K\b|UHD", s) else "4K" if re.search(r"\b4K\b|\bUHD\b|ULTRA ?HD|3840", s) else "Full HD" if re.search(r"FULL ?HD|\bFHD\b|1920", s) else "HD" if re.search(r"\bHD\b|1366|HD READY", s) else ""
    tec = "OLED" if re.search(r"\bOLED\b", s) else "Mini LED" if re.search(r"MINI ?LED|NEO ?QLED", s) else "QLED" if re.search(r"\bQLED\b|\bQNED\b|QUANTUM ?DOT", s) else "LED" if re.search(r"\bLED\b|\bD-?LED\b|\bE-?LED\b|DIRECT ?LED|EDGE ?LED", s) else ""
    so = "Google TV" if re.search(r"GOOGLE ?TV", s) else "Android TV" if "ANDROID" in s else "Roku TV" if "ROKU" in s else "webOS" if re.search(r"WEB ?OS", s) else "Tizen" if "TIZEN" in s else "VIDAA" if "VIDAA" in s else "Smart TV" if "SMART" in s else ""
    return res, tec, so

def televisores(rows, hoje):
    out = []
    for r in rows:
        if not vigente(r, hoje): continue
        pol = num(r.get("Diagonal em polegadas"))
        out.append(dict(_base(r), polegadas=int(round(pol)) if pol else "", kwh_mes=num(r.get("Consumo (kWh/mês)")) or "",
            standby_w=num(r.get("Potência Modo Espera (Stand-by) (W)")), tensao=_tensao(r.get("Tensão (V)")), classe=_classe(r.get("Classificação")),
            **dict(zip(("resolucao", "tecnologia", "sistema"), tv_declarado(r.get("ItemDescricao"), r.get("Tipo"))))))
    return dedup(out, ("modelo_ui", "tensao"))

def micro_ondas(rows, hoje):
    out = []
    for r in rows:
        if not vigente(r, hoje): continue
        out.append(dict(_base(r), volume_l=num(r.get("Volume (l)")) or num(r.get("Volume Útil (l)")) or "",
            potencia_w=int(num(r.get("Potência Nominal (W)")) or 0) or "", eficiencia_pct=num(r.get("Eficiência Energética (%)")) or "",
            standby_kwh_dia=num(r.get("Consumo Modo Espera (Stand-by) (kWh/dia)")), tensao=_tensao(r.get("Tensão (V)")),
            classe=_classe(r.get("Classificação Eficiência Energética"))))
    return dedup(out, ("modelo_ui", "tensao"))

CATS = {"ar-condicionado": (ar_condicionado, "inmetro-pbe.csv"), "geladeiras": (geladeiras, "inmetro-pbe.csv"),
        "lavadoras": (lavadoras, "inmetro-pbe.csv"), "televisores": (televisores, "inmetro-pbe.csv"), "micro-ondas": (micro_ondas, "inmetro-pbe.csv")}
ARQUIVOS = {"ar-condicionado": "condicionadores_de_ar.csv", "geladeiras": "refrigeradores_e_seus_assemelhados_de_uso_domestico.csv",
            "lavadoras": "MAQUINAS_DE_LAVAR_ROUPAS_DE_USO_DOMESTICO.csv", "televisores": "televisores.csv", "micro-ondas": "fornos_de_micro-ondas.csv"}
RAW = pathlib.Path("data/raw/pbe")

def data_coleta(arquivo):
    """Data em que o arquivo bruto foi coletado na fonte, lida do manifesto (nunca a data do build)."""
    man = RAW / "manifesto.json"
    if man.exists():
        m = json.loads(man.read_text(encoding="utf-8"))
        d = (m.get("arquivos", {}).get(arquivo, {}) or {}).get("coletado_em") or m.get("coletado_em")
        if d: return d
    return None

def ingerir(cat, caminho):
    rows, sha = ler(caminho)
    fn, nome = CATS[cat]
    hoje = datetime.date.today()
    regs = fn(rows, hoje)
    if len(regs) < (100 if cat == "ar-condicionado" else 40):
        print(f"{cat}: extração suspeita ({len(regs)} registros). Nada gravado."); return False
    coleta = data_coleta(pathlib.Path(caminho).name)
    if not coleta:
        print(f"{cat}: arquivo sem data de coleta no manifesto. Nada gravado."); return False
    dest = pathlib.Path("categories") / cat / nome
    cols = list(regs[0].keys())
    with dest.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols); w.writeheader()
        w.writerows({k: (re.sub(r'[,"\r\n]+', " ", v).strip() if isinstance(v, str) else v) for k, v in r.items()} for r in regs)
    for velho in (pathlib.Path("categories") / cat).glob("*.csv"):
        if velho != dest: velho.unlink()  # a prévia transcrita sai quando a fonte oficial entra
    cfgp = pathlib.Path("categories") / cat / "category.json"
    cfg = json.loads(cfgp.read_text())
    cfg["fontes"][0] = dict(id="inmetro-pbe-aberto", nome="Inmetro — dados abertos do Programa Brasileiro de Etiquetagem (dados.gov.br, CC-BY)",
        url="https://dados.gov.br/dados/conjuntos-dados/programa-brasileiro-de-etiquetagem-pbe", versao=f"arquivo sha256 {sha[:12]}",
        data_referencia=coleta, coletado_em=coleta, metodo="extração determinística do CSV oficial", cobertura_conhecida=f"{len(regs)} modelos vigentes")
    cfgp.write_text(json.dumps(cfg, ensure_ascii=False, indent=2))
    print(f"{cat}: {len(rows)} linhas na fonte, {len(regs)} vigentes gravados em {dest} (coleta {coleta})")
    return True

if __name__ == "__main__":
    if sys.argv[1:] == ["--todas"]:
        for cat, arq in ARQUIVOS.items():
            if (RAW / arq).exists(): ingerir(cat, RAW / arq)
            else: print(f"{cat}: sem arquivo bruto em {RAW}; mantém dados atuais")
    else:
        ingerir(sys.argv[1], sys.argv[2])
