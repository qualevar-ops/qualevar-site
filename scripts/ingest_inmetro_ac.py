"""Baixa a tabela PBE de condicionadores de ar do Inmetro e extrai, de forma determinística,
as linhas de split hi-wall de velocidade variável para categories/ar-condicionado/inmetro-split-inverter.csv.
Roda no GitHub Actions (que tem acesso ao gov.br). Nunca preenche campo ausente: deixa vazio."""
import csv, hashlib, io, json, re, sys, urllib.request, datetime, pathlib
import pdfplumber

CAT = pathlib.Path("categories/ar-condicionado")
cfg = json.loads((CAT / "category.json").read_text())
fonte = cfg["fontes"][0]
pdf_bytes = urllib.request.urlopen(fonte["url"], timeout=120).read()
sha = hashlib.sha256(pdf_bytes).hexdigest()

COLS = ["marca", "modelo_ui", "modelo_ue", "funcao", "tensao", "fluido", "btu", "cap_w", "idrs", "kwh_ano", "classe"]
num = lambda s: re.sub(r"[^\d,\.]", "", s or "").replace(".", "").replace(",", ".") if s and "," in s else re.sub(r"[^\d\.]", "", s or "")
out, vistos = [], set()
with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
    for page in pdf.pages:
        for t in page.extract_tables():
            for r in t:
                cells = [(c or "").replace("\n", " ").strip() for c in r]
                linha = " ".join(cells).upper()
                if "HI-WALL" not in linha or "VARI" not in linha:
                    continue
                # Mapeamento PROVISÓRIO por posição de coluna: ainda não conferido contra o PDF real.
                # A conferência abaixo, contra a prévia já revisada, impede gravar dados se o mapeamento estiver errado.
                try:
                    reg = dict(marca=cells[1].title(), modelo_ui=cells[3], modelo_ue=cells[4], funcao=cells[5].title().replace("Quente/Frio", "Quente/Frio"),
                               tensao=re.sub(r"\D", "", cells[6]), fluido=cells[8].replace("-", "").upper(), btu=num(cells[10]), cap_w=num(cells[11]),
                               idrs=num(cells[-3]), kwh_ano=num(cells[-2]), classe=cells[-1][:1])
                except IndexError:
                    sys.exit(f"Estrutura de tabela inesperada na página {page.page_number}: revisar mapeamento")
                k = reg["modelo_ui"].upper()
                if k and k not in vistos:
                    vistos.add(k); out.append(reg)

if len(out) < 100:
    sys.exit(f"Extração suspeita: só {len(out)} linhas. Nada foi gravado.")
dest = CAT / "inmetro-split-inverter.csv"
# Conferência cruzada com a prévia: os modelos em comum precisam ter os mesmos números.
if dest.exists():
    previa = {r["modelo_ui"].upper(): r for r in csv.DictReader(dest.open())}
    comuns = [r for r in out if r["modelo_ui"].upper() in previa]
    iguais = [r for r in comuns if all(str(float(r[c] or 0)) == str(float(previa[r["modelo_ui"].upper()][c] or 0)) for c in ("btu", "idrs", "kwh_ano"))]
    if not comuns or len(iguais) / len(comuns) < 0.95:
        sys.exit(f"Conferência falhou: {len(iguais)} de {len(comuns)} modelos em comum batem com a prévia. Nada foi gravado.")
    print(f"Conferência: {len(iguais)} de {len(comuns)} modelos em comum batem com a prévia.")
with dest.open("w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=COLS); w.writeheader(); w.writerows(out)
fonte.update(coletado_em=datetime.date.today().isoformat(), metodo="extração determinística (pdfplumber)", sha256=sha)
(CAT / "category.json").write_text(json.dumps(cfg, ensure_ascii=False, indent=2))
print(f"{len(out)} linhas extraídas; sha256 {sha[:12]}")
