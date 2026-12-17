"""Coleta semanal dos arquivos abertos do PBE/Inmetro pela ponte em São Paulo (Worker qualevar-coleta).
O servidor do Inmetro só responde a conexões do Brasil; a ponte só repassa os arquivos públicos listados.
Grava em data/raw/pbe/ e atualiza o manifesto. Um arquivo que falhar mantém a versão anterior."""
import hashlib, json, os, pathlib, sys, datetime, urllib.request
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from ingest_pbe import ARQUIVOS

PONTE = os.environ.get("PONTE", "https://qualevar-coleta.qualevar.workers.dev/pbe/")
RAW = pathlib.Path("data/raw/pbe"); RAW.mkdir(parents=True, exist_ok=True)
man_p = RAW / "manifesto.json"
man = json.loads(man_p.read_text(encoding="utf-8")) if man_p.exists() else {"arquivos": {}}
hoje = datetime.date.today().isoformat()
falhas = []
for cat, nome in ARQUIVOS.items():
    try:
        req = urllib.request.Request(PONTE + nome, headers={"User-Agent": "QualLevar-coleta/1.0"})
        with urllib.request.urlopen(req, timeout=180) as r:
            corpo, colo = r.read(), r.headers.get("x-qualevar-colo", "")
        cab = corpo[:400].decode("utf-16", errors="ignore")
        if len(corpo) < 100_000 or "NumeroRegistro" not in cab:
            raise ValueError(f"conteúdo inesperado ({len(corpo)} bytes)")
        (RAW / nome).write_bytes(corpo)
        man["arquivos"][nome] = {"coletado_em": hoje, "bytes": len(corpo), "sha256": hashlib.sha256(corpo).hexdigest()[:16], "via": f"ponte {colo}".strip()}
        print(f"ok {cat}: {len(corpo):,} bytes via {colo or '?'}")
    except Exception as e:
        falhas.append(nome); print(f"FALHOU {cat}: {e}")
man["coletado_em"] = max(v.get("coletado_em", "") for v in man["arquivos"].values())
man["metodo_coleta"] = "download automático semanal do arquivo oficial por uma ponte de leitura hospedada em São Paulo (o servidor do Inmetro recusa conexões do exterior)"
man_p.write_text(json.dumps(man, ensure_ascii=False, indent=2), encoding="utf-8")
if falhas: sys.exit(f"{len(falhas)} arquivo(s) não atualizados: {', '.join(falhas)}")
