import csv, io, datetime, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
import ingest_pbe as I
H = ["NumeroRegistro","Status","DataValidade","ItemMarca","ItemModelo","ItemStatus","ItemCodigodeBarra","Tipo","Rotação","Função","Tensão (V)","Fluido Refrigerante","Capacidade de Refrigeração Nominal (Btu/h)","Capacidade de Refrigeração Nominal (W)","IDRS (Wh/Wh)","Consumo Anual de Energia (kWh)","Faixa de Classificação","Modelo Unidade Interna","Modelo Unidade Externa","Cnpj"]
def linha(**k):
    base = dict(NumeroRegistro="001/2025", Status="Ativo", DataValidade="31/12/2030", ItemMarca="LG", ItemModelo="X", ItemStatus="Incluido", ItemCodigodeBarra="7891234567895",
        Tipo="Split Hi-Wall", **{"Rotação": "Velocidade Variável", "Função": "Só Frio", "Tensão (V)": "220", "Fluido Refrigerante": "R-32",
        "Capacidade de Refrigeração Nominal (Btu/h)": "12.000", "Capacidade de Refrigeração Nominal (W)": "3.516", "IDRS (Wh/Wh)": "7,20", "Consumo Anual de Energia (kWh)": "404,0",
        "Faixa de Classificação": "A", "Modelo Unidade Interna": "S3-Q12", "Modelo Unidade Externa": "S3-U12", "Cnpj": "00.000.000/0001-00"})
    base.update(k); return base
def test_filtra_e_converte():
    rows = [linha(), linha(Status="Cancelado"), linha(ItemStatus="Excluido"), linha(Tipo="Janela"), linha(**{"Rotação": "Velocidade Fixa"}), linha(DataValidade="01/01/2020")]
    out = I.ar_condicionado(rows, datetime.date(2026, 12, 2))
    assert len(out) == 1
    r = out[0]
    assert (r["btu"], r["idrs"], r["kwh_ano"], r["tensao"], r["funcao"], r["fluido"]) == (12000, 7.2, 404.0, "220", "Frio", "R32")
    assert r["ean"] == "7891234567895" and "Cnpj" not in r
def test_ean_invalido_descartado():
    assert I.ean("7891234567890") is None and I.ean("123") is None
def test_data_vem_do_manifesto(tmp_path, monkeypatch):
    monkeypatch.setattr(I, "RAW", tmp_path)
    assert I.data_coleta("x.csv") is None
    (tmp_path / "manifesto.json").write_text('{"coletado_em":"2026-11-01","arquivos":{"x.csv":{"coletado_em":"2026-12-02"}}}')
    assert I.data_coleta("x.csv") == "2026-12-02" and I.data_coleta("y.csv") == "2026-11-01"
def test_duplicata_identica_vira_um_registro():
    rows = [linha(NumeroRegistro="1", DataConcessao="01/01/2023"), linha(NumeroRegistro="2", ItemCodigodeBarra="", DataConcessao="01/06/2025", **{"IDRS (Wh/Wh)": "6,00"}),
            linha(ItemModelo="Y", **{"Modelo Unidade Interna": "OUTRO"})]
    out = I.ar_condicionado(rows, datetime.date(2026, 12, 2))
    assert len(out) == 2
    r = next(x for x in out if x["modelo_ui"] == "S3-Q12")
    assert r["registro"] == "2" and r["idrs"] == 6.0 and r["ean"] == "7891234567895" and "_concessao" not in r
def test_marca_preserva_siglas():
    assert [I.marca(x) for x in ["LG", "SAMSUNG", "Springer Midea", "FUJITSU/AIRSTAGE", "DG  IMPORTS", "Mara!"]] == ["LG", "Samsung", "Springer Midea", "Fujitsu/Airstage", "DG Imports", "Mara!"]

def _b(**k):
    base = dict(NumeroRegistro="9", Status="Ativo", DataValidade="31/12/2030", ItemMarca="BRASTEMP", ItemModelo="BRE57", ItemStatus="Incluido",
                ItemCodigodeBarra="7891234567895", DataConcessao="01/01/2025")
    base.update(k); return base

def test_geladeiras_metodologias_separadas_e_tipos_domesticos():
    rows = [_b(Tipo="Refrigerador-Congelador", **{"Sistema de Degelo": "Automático (Frost-Free)", "Volume Total (litros)": "462", "Consumo de Energia Mensal (kWh/mês)": "35,2", "Tensão (V)": "127", "Classe de Eficiência Energética Padrão 2025": "A"}),
            _b(ItemModelo="OLD1", Tipo="Refrigerador-Congelador", **{"Consumo Médio de Energia Mensal (kWh/mês)": "40,0"}),
            _b(ItemModelo="FZ1", Tipo="Congelador Horizontal", **{"Consumo de Energia Mensal (kWh/mês)": "30"})]
    out = I.geladeiras(rows, datetime.date(2026, 12, 2))
    assert len(out) == 2
    novo = next(r for r in out if r["modelo_ui"] == "BRE57"); ant = next(r for r in out if r["modelo_ui"] == "OLD1")
    assert novo["degelo"] == "Frost Free" and novo["volume_l"] == 462 and novo["kwh_mes"] == 35.2 and novo["classe"] == "A" and novo["etiqueta"] == "Etiqueta atual"
    assert ant["kwh_mes"] == 40.0 and ant["etiqueta"] == "Etiqueta anterior"

def test_lavadoras_tipos_e_tensao():
    rows = [_b(**{"Tipo de Lavadora": "Top Load (automatica)", "Capacidade de lavagem (kg)": "13,0", "Consumo de água (l)": "160,0", "Consumo de energia (kWh/ciclo) água fria": "0,15", "Desempenho de lavagem água fria": "0,88", "Tensão (V)": "220", "Faixa de Classificação Global": "A"})]
    r = I.lavadoras(rows, datetime.date(2026, 12, 2))[0]
    assert (r["tipo"], r["capacidade_kg"], r["agua_l"], r["kwh_ciclo"], r["tensao"]) == ("Automática de abertura superior", 13.0, 160.0, 0.15, "220")

def test_tv_e_microondas():
    tv = I.televisores([_b(**{"Diagonal em polegadas": "55", "Consumo (kWh/mês)": "12", "Tensão (V)": "100-240V", "Classificação": "A"})], datetime.date(2026, 12, 2))[0]
    assert tv["polegadas"] == 55 and tv["tensao"] == "Bivolt"
    mo = I.micro_ondas([_b(**{"Volume (l)": "20", "Potência Nominal (W)": "1400", "Eficiência Energética (%)": "54,0", "Tensão (V)": "220 V", "Classificação Eficiência Energética": "A"})], datetime.date(2026, 12, 2))[0]
    assert (mo["volume_l"], mo["potencia_w"], mo["eficiencia_pct"], mo["tensao"]) == (20.0, 1400, 54.0, "220")

def test_varios_modelos_no_mesmo_campo():
    assert I.modelos('"BRA08AEANA, BRA08BGANA, BRA08BYANA"') == ("BRA08AEANA", "BRA08BGANA BRA08BYANA")
    assert I.modelos("TV55X") == ("TV55X", "")

def test_tv_declarado_so_o_que_esta_escrito():
    assert I.tv_declarado("SMART 65W85CPB TV  LED MINI LED 65", "") == ("", "Mini LED", "Smart TV")
    assert I.tv_declarado("TV 55 POL. QLED 4K UHD, GOOGLE TV", "") == ("4K", "QLED", "Google TV")
    assert I.tv_declarado("TELEVISOR 32 POL. LED HD, ANDROID", "Direct Led") == ("HD", "LED", "Android TV")
    assert I.tv_declarado("TELEVISOR COLORIDO 50", "") == ("", "", "")
    assert I.tv_declarado("TV OLED 4K WEBOS", "")[1:] == ("OLED", "webOS")

def test_campos_extras_geladeira_lavadora_ar():
    assert I._estrelas("4 estrelas") == 4 and I._estrelas("Não Aplicável") == "" and I._estrelas("1 estrela") == 1
    assert I._pct(3000, 3516) == 85 and I._pct(300, 3516) == "" and I._pct(None, 3516) == ""
    assert I._faixa(54.3, 20, 100) == 54.3 and I._faixa(0, 20, 100) == ""

def test_ofertas_awin_so_disponiveis_com_preco(tmp_path, monkeypatch):
    import ofertas_awin as O
    monkeypatch.setattr(O, "SAIDA", tmp_path)
    txt = (pathlib.Path(__file__).parent / "fixtures" / "awin-amostra.csv").read_text(encoding="utf-8")
    ofs = O.processar([txt])
    assert [(o["loja"], o["categoria"]) for o in ofs] == [("Fastshop", "televisores"), ("Kabum", "fones")]  # fora de estoque, sem https e fora das categorias ficam de fora
    f = ofs[0]
    assert f["preco"] == 5499.9 and f["preco_antigo"] == 6999.0 and f["modelo"] == "QN55QN90FAGXZD" and f["ean"] == "7892509123456" and f["frete"] == 0
    assert (tmp_path / "historico.csv").read_text().count("\n") == 3
    assert O.categoria({"categoria_loja": "TV", "nome": "Suporte de parede para TV 55"}) is None
