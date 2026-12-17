"""Baixa os CSVs abertos do PBE (dados.inmetro.gov.br, licença CC-BY, publicados em dados.gov.br)
e gera um perfil de cada arquivo (codificação, separador, colunas, linhas, amostra) em ops/pbe-perfil.md."""
import csv, hashlib, io, json, pathlib, urllib.request, datetime
BASE = "https://dados.inmetro.gov.br/programa_brasileiro_de_etiquetagem/"
ARQS = ["condicionadores_de_ar.csv", "refrigeradores_e_seus_assemelhados_de_uso_domestico.csv", "MAQUINAS_DE_LAVAR_ROUPAS_DE_USO_DOMESTICO.csv",
        "pneus_novos.csv", "televisores.csv", "fornos_de_micro-ondas.csv", "fogoes_e_fornos_a_gas_de_uso_domestico.csv",
        "ventiladores_de_mesa_parede_pedestal_e_circuladores_de_ar_ou_aparelhos_comercializados_para_este_fim.csv"]
out = pathlib.Path("data/raw/pbe"); out.mkdir(parents=True, exist_ok=True)
perfil, manifesto = [f"# Perfil das fontes PBE — {datetime.date.today().isoformat()}\n"], {}
for a in ARQS:
    req = urllib.request.Request(BASE + a, headers={"User-Agent": "QualLevar-dados/1.0 (+atualizacao semanal de dados abertos)"})
    raw = urllib.request.urlopen(req, timeout=180).read()
    for enc in ("utf-8-sig", "cp1252", "latin-1"):
        try: txt = raw.decode(enc); break
        except UnicodeDecodeError: continue
    sep = max([";", ",", "\t", "|"], key=lambda s: txt.splitlines()[0].count(s))
    rows = list(csv.reader(io.StringIO(txt), delimiter=sep))
    (out / a.lower()).write_text(txt, encoding="utf-8")
    manifesto[a] = {"sha256": hashlib.sha256(raw).hexdigest(), "bytes": len(raw), "linhas": len(rows) - 1, "codificacao": enc, "separador": sep}
    perfil.append(f"\n## {a}\n\n- {len(raw)/1e6:.2f} MB, {len(rows)-1} linhas, codificação {enc}, separador `{sep}`\n- Colunas ({len(rows[0])}): " + " | ".join(rows[0]) + "\n\n```\n" + "\n".join(sep.join(r) for r in rows[1:16]) + "\n```\n")
pathlib.Path("ops").mkdir(exist_ok=True)
pathlib.Path("ops/pbe-perfil.md").write_text("".join(perfil), encoding="utf-8")
(out / "manifesto.json").write_text(json.dumps({"fonte": "dados.gov.br/dados/conjuntos-dados/programa-brasileiro-de-etiquetagem-pbe", "licenca": "Creative Commons Attribution", "baixado_em": datetime.datetime.utcnow().isoformat() + "Z", "arquivos": manifesto}, indent=1))
print(json.dumps(manifesto, indent=1))
