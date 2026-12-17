"""Narração em português com Piper (código MIT; voz pt_BR "faber": dados CC0, modelo MIT), offline e gratuita.
Uso: python3 scripts/social/narrar.py <modelo.onnx> <entrada.json> <pasta_saida>
entrada.json = ["frase 1", "frase 2", ...] → pasta_saida/fala-01.wav ... e duracoes.json (segundos por fala)."""
import json, sys, wave, pathlib
from piper import PiperVoice

modelo, entrada, saida = sys.argv[1], pathlib.Path(sys.argv[2]), pathlib.Path(sys.argv[3])
saida.mkdir(parents=True, exist_ok=True)
voz = PiperVoice.load(modelo)
duracoes = []
for i, frase in enumerate(json.loads(entrada.read_text(encoding="utf-8")), 1):
    arq = saida / f"fala-{i:02d}.wav"
    with wave.open(str(arq), "wb") as w:
        voz.synthesize_wav(frase, w)
    with wave.open(str(arq), "rb") as r:
        duracoes.append(round(r.getnframes() / r.getframerate(), 3))
(saida / "duracoes.json").write_text(json.dumps(duracoes))
print("narração:", duracoes)
