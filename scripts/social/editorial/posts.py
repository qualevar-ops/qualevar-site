from base import C, LOGO, pagina, rodape, topo
import ilu

def S(fundo, corpo, cor='#14243B'):
    return f'<div class="s" style="background:{fundo};color:{cor}">{corpo}</div>'

def bloco(x, y, w, html, extra=''):
    return f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;{extra}">{html}</div>'

def fechamento(fundo, cor, frase_html, itens, acao, i, n, sobre='light'):
    lis = ''.join(f'<div style="display:flex;gap:22px;align-items:baseline;padding:26px 0;border-top:2px solid {cor}33"><span class="mono" style="font-size:26px;opacity:.55">0{k+1}</span><span class="pm" style="font-size:34px">{t}</span></div>' for k, t in enumerate(itens))
    return S(fundo, topo('Para guardar', '', cor) +
             bloco(100, 230, 880, f'<div class="h" style="font-size:96px">{frase_html}</div>') +
             bloco(100, 650, 880, lis + f'<div style="border-top:2px solid {cor}33"></div>') +
             bloco(100, 1110, 880, f'<div style="display:flex;gap:16px;align-items:center;font:700 28px Archivo">{acao}</div>') +
             rodape(i, n, cor, sobre), cor)

SALVAR = '<svg width="34" height="40" viewBox="0 0 24 28" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M3 2h18v24l-9-6-9 6z"/></svg>'

# ---------- 1. Mesma polegada, o dobro do preço ----------
def p1():
    n = 5
    tv2 = f'<div style="position:relative;display:flex;gap:40px;align-items:flex-end">{ilu.tv(400)}{ilu.tv(400, tela="#203C63")}<div style="position:absolute;right:20px;top:-40px;width:118px;height:118px;border-radius:50%;background:#FFC83D;display:flex;align-items:center;justify-content:center;font:700 46px JB;color:#14243B;transform:rotate(-8deg)">×2</div></div>'
    s1 = S(C['papel'], topo('TV · Por dentro do preço', 'Nº 01') +
           bloco(100, 196, 880, '<div class="h" style="font-size:112px">Mesma polegada.<br><em>O dobro</em> do preço.</div>') +
           bloco(100, 640, 880, tv2) +
           bloco(100, 1050, 760, '<div class="p" style="font-size:36px">O que você paga a mais numa TV cara, e quando isso vale a pena.</div>') +
           rodape(1, n))
    def zonas(tipo):
        # a mesma cena (uma lua clara num céu escuro) em três tecnologias
        cx, cy, r = 100, 62, 26
        if tipo == 'led':
            inner = '<rect x="10" y="10" width="180" height="104" fill="#3A4658" stroke="none"/>' + f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#FFF4CC" stroke="none"/>'
        elif tipo == 'mini':
            inner = '<rect x="10" y="10" width="180" height="104" fill="#0B1220" stroke="none"/>'
            for c in range(12):
                for rr in range(8):
                    x, y = 10 + c * 15, 10 + rr * 13
                    d = ((x + 7.5 - cx) ** 2 + (y + 6.5 - cy) ** 2) ** .5
                    if d < r + 16: inner += f'<rect x="{x}" y="{y}" width="15" height="13" fill="#2C3A50" stroke="none"/>'
            inner += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#FFF4CC" stroke="none"/>'
        else:
            inner = '<rect x="10" y="10" width="180" height="104" fill="#000000" stroke="none"/>' + f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#FFF4CC" stroke="none"/>'
        return f'<svg width="250" height="155" viewBox="0 0 200 124" fill="none" stroke="#14243B" stroke-width="3"><rect x="5" y="5" width="190" height="114" rx="5" fill="#1C2F4A"/>{inner}</svg>'
    col = lambda t, nome, txt: f'<div style="width:262px">{zonas(t)}<div style="font:700 30px Archivo;margin:26px 0 12px">{nome}</div><div class="p" style="font-size:27px;line-height:1.4">{txt}</div></div>'
    s2 = S(C['papel'], topo('1 · A luz por trás da tela', '') +
           bloco(100, 196, 880, '<div class="h" style="font-size:84px">O que mais pesa no preço é <em>como a tela controla a luz.</em></div>') +
           bloco(100, 620, 880, '<div style="display:flex;justify-content:space-between">' +
                 col('led', 'LED comum', 'A luz de trás acende a tela inteira. O preto fica acinzentado.') +
                 col('mini', 'Mini LED', 'A luz se divide em zonas. Em volta do que brilha, sobra um halo.') +
                 col('oled', 'OLED', 'Cada pixel tem luz própria e apaga sozinho. Preto é preto.') + '</div>') +
           bloco(100, 1100, 880, '<div class="pm" style="font-size:30px;border-top:2px solid #14243B;padding-top:22px">Mais controle de luz: preto mais profundo e mais contraste.</div>') +
           rodape(2, n))
    s3 = S(C['papel'], topo('2 · Quantas imagens por segundo', '') +
           bloco(100, 196, 880, '<div class="h" style="font-size:84px">60 ou 120 Hz <em>nativos.</em></div>') +
           bloco(100, 400, 880, '<div style="display:flex;gap:40px">'
                 '<div style="flex:1;border:3px solid #14243B;border-radius:28px;padding:40px"><div class="mono" style="font-size:150px;line-height:1">60</div><div class="k" style="margin:18px 0 26px">Hz</div><div class="p" style="font-size:30px">Dá conta de novela, notícia, filmes e séries.</div></div>'
                 '<div style="flex:1;background:#14243B;color:#fff;border-radius:28px;padding:40px"><div class="mono" style="font-size:150px;line-height:1;color:#FFC83D">120</div><div class="k" style="margin:18px 0 26px">Hz</div><div class="p" style="font-size:30px">Faz diferença em videogame e esporte rápido.</div></div></div>') +
           bloco(100, 1060, 880, '<div class="pm" style="font-size:28px;opacity:.8">Desconfie de "Motion Rate" e números parecidos na caixa: não são a taxa nativa da tela.</div>') +
           rodape(3, n))
    portas = ''.join(f'<div style="width:190px;height:96px;border:3px solid #14243B;border-radius:10px 10px 22px 22px;display:flex;align-items:center;justify-content:center;font:700 28px JB;background:{"#FFC83D" if k==0 else "transparent"}">HDMI {k+1}</div>' for k in range(4))
    s4 = S(C['papel'], topo('3 · As entradas', '') +
           bloco(100, 196, 880, '<div class="h" style="font-size:84px">Vai jogar em 4K a 120 quadros? <em>Olhe as entradas.</em></div>') +
           bloco(100, 640, 880, f'<div style="display:flex;gap:40px">{portas}</div><div class="mono" style="font-size:26px;margin-top:22px">↑ HDMI 2.1 (confira qual entrada na ficha)</div>') +
           bloco(100, 860, 860, '<div class="p">PS5 e Xbox Series X só rodam em 4K a 120 quadros por segundo em TVs com <b>HDMI 2.1</b> e <b>taxa nativa de 120 Hz</b>. As duas coisas juntas.</div>') +
           rodape(4, n))
    s5 = fechamento(C['tinta'], '#FFFFFF', 'Pague pelo que <em style="color:#FFC83D">você vai usar.</em>',
                    ['Joga ou vê esporte? 120 Hz nativos e HDMI 2.1.', 'Sala escura e filmes? Controle de luz pesa mais.', 'Novela e streaming? Uma 4K de 60 Hz resolve.'],
                    f'{SALVAR}<span>Salve para a hora da compra</span>', 5, n, 'dark')
    return [s1, s2, s3, s4, s5]

# ---------- 2. Dado: 51% com 60 Hz ----------
def p2():
    n = 4
    s1 = S(C['tinta'], topo('Dado da semana', 'Nº 02', '#fff') +
           bloco(90, 200, 900, '<div class="h" style="font-size:400px;color:#FFC83D;letter-spacing:-.05em;line-height:.9">51%</div>') +
           bloco(100, 640, 860, '<div class="h" style="font-size:78px;color:#fff;font-weight:500">das TVs LG e Samsung do nosso catálogo têm <em>60 Hz nativos.</em></div>') +
           bloco(100, 1030, 820, '<div style="font:500 24px/1.45 Archivo;color:#fff;opacity:.62">129 de 255 modelos com a informação na ficha oficial do fabricante. Coleta de 03/12/2026.</div>') +
           rodape(1, n, '#fff', 'dark'), '#fff')
    dados = [('NanoCell', 16, 16), ('LED', 47, 48), ('QLED', 27, 38), ('QNED', 22, 33), ('Mini LED', 17, 67), ('OLED', 0, 45)]
    barras = ''
    for nome, a, b in dados:
        pc = round(100 * a / b)
        barras += (f'<div style="display:flex;align-items:center;gap:24px;margin:0 0 30px"><div style="width:170px;font:700 30px Archivo;color:#fff">{nome}</div>'
                   f'<div style="flex:1;height:58px;background:#ffffff1a;border-radius:8px;position:relative"><div style="position:absolute;left:0;top:0;bottom:0;width:{max(pc,0.6)}%;background:#FFC83D;border-radius:8px"></div></div>'
                   f'<div class="mono" style="width:120px;text-align:right;font-size:40px;color:#fff">{pc}%</div></div>')
    s2 = S(C['tinta'], topo('60 Hz nativos, por tecnologia', '', '#fff') +
           bloco(100, 196, 880, '<div class="h" style="font-size:84px;color:#fff">Depende muito <em>da tecnologia.</em></div>') +
           bloco(100, 520, 880, barras) +
           bloco(100, 1080, 880, '<div style="font:500 24px/1.45 Archivo;color:#fff;opacity:.62">Fatia de modelos com 60 Hz nativos em cada tecnologia. Fichas oficiais LG e Samsung, 03/12/2026.</div>') +
           rodape(2, n, '#fff', 'dark'), '#fff')
    s3 = S(C['tinta'], topo('O detalhe', '', '#fff') +
           bloco(100, 230, 880, '<div class="h" style="font-size:108px;color:#fff">Mini LED <em>não garante</em> 120 Hz.</div>') +
           bloco(100, 640, 880, '<div style="display:flex;align-items:baseline;gap:26px;color:#fff"><span class="mono" style="font-size:180px;color:#FFC83D;line-height:1">17</span><span class="p" style="font-size:36px">dos 67 modelos Mini LED do catálogo têm 60 Hz nativos.</span></div>') +
           bloco(100, 1000, 840, '<div class="p" style="color:#fff;opacity:.85;font-size:32px">Antes de pagar pela tecnologia da tela, confira a taxa nativa na ficha.</div>') +
           rodape(3, n, '#fff', 'dark'), '#fff')
    s4 = fechamento(C['papel'], '#14243B', 'Quem precisa <em>de 120 Hz?</em>',
                    ['Quem joga no PS5 ou no Xbox Series a 120 quadros.', 'Quem vê muito esporte rápido.', 'Novela, notícia e streaming: 60 Hz dão conta.'],
                    '<span>Envie para quem está escolhendo TV</span>', 4, n)
    return [s1, s2, s3, s4]

# ---------- 3. Lado a lado: QNED80ASA × QNED80SRA ----------
def p3():
    n = 4
    cod = lambda a, b, c: f'<div class="mono" style="font-size:96px;letter-spacing:-.02em;line-height:1.15">{a}<span style="background:#FFC83D;padding:0 4px">{b}</span>{c}</div>'
    s1 = S(C['branco'], topo('Parecem iguais', 'Nº 03') +
           bloco(100, 196, 880, '<div class="h" style="font-size:118px">Duas letras <em>de diferença.</em></div>') +
           bloco(100, 560, 880, cod('55QNED80', 'AS', 'A') + '<div style="height:2px;background:#14243B;margin:26px 0"></div>' + cod('55QNED80', 'SR', 'A')) +
           bloco(100, 1000, 800, '<div class="p" style="font-size:36px">Mesma marca, mesmo tamanho, mesmo nome de linha. Não é a mesma TV.</div>') +
           rodape(1, n))
    linhas = [('Taxa nativa', '60 Hz', '120 Hz', True), ('HDMI 4K a 120 Hz', 'não consta', 'sim', True), ('Entradas HDMI', '3', '4', True),
              ('VRR', 'sim', 'sim', False), ('Tecnologia', 'QNED', 'QNED', False), ('Tamanho', '55"', '55"', False)]
    tab = '<div style="display:grid;grid-template-columns:1.25fr 1fr 1fr;font:500 32px Archivo">'
    tab += '<div></div><div class="mono" style="font-size:30px;padding-bottom:20px">…80ASA</div><div class="mono" style="font-size:30px;padding-bottom:20px">…80SRA</div>'
    for nome, a, b, dif in linhas:
        est = 'background:#FFF4D2;' if dif else ''
        tab += f'<div style="padding:24px 14px;border-top:2px solid #14243B22;{est}font-weight:700">{nome}</div><div style="padding:24px 14px;border-top:2px solid #14243B22;{est}">{a}</div><div style="padding:24px 14px;border-top:2px solid #14243B22;{est}">{b}</div>'
    tab += '</div>'
    s2 = S(C['branco'], topo('Lado a lado', '') +
           bloco(100, 196, 880, '<div class="h" style="font-size:84px">O que muda <em>de verdade.</em></div>') +
           bloco(100, 440, 880, tab) +
           bloco(100, 1120, 880, '<div style="font:500 22px/1.45 Archivo;opacity:.62">Fichas oficiais da LG para 55QNED80ASA e 55QNED80SRA, coletadas em 03/12/2026. "Não consta": a ficha não informa o recurso.</div>') +
           rodape(2, n))
    s3 = S(C['branco'], topo('Por que acontece', '') +
           bloco(100, 230, 880, '<div class="h" style="font-size:96px">O nome da linha <em>não é a ficha.</em></div>') +
           bloco(100, 520, 880, '<div style="display:flex;gap:20px;justify-content:space-between;border-top:2px solid #14243B;border-bottom:2px solid #14243B;padding:36px 0"><div style="text-align:center"><div class="mono" style="font-size:84px;padding:6px 14px;">55</div><div style="font:600 22px Archivo;margin-top:16px;opacity:.7">polegadas</div></div><div style="text-align:center"><div class="mono" style="font-size:84px;padding:6px 14px;">QNED</div><div style="font:600 22px Archivo;margin-top:16px;opacity:.7">tecnologia</div></div><div style="text-align:center"><div class="mono" style="font-size:84px;padding:6px 14px;">80</div><div style="font:600 22px Archivo;margin-top:16px;opacity:.7">linha</div></div><div style="text-align:center"><div class="mono" style="font-size:84px;padding:6px 14px;background:#FFC83D;">SRA</div><div style="font:600 22px Archivo;margin-top:16px;opacity:.7">variação</div></div></div>') +
           bloco(100, 880, 840, '<div class="p">As letras finais costumam indicar ano, variação ou canal de venda. Na mesma vitrine, duas TVs da mesma linha podem ter recursos diferentes.</div>') +
           rodape(3, n))
    s4 = fechamento(C['tinta'], '#FFFFFF', 'Compare a ficha, <em style="color:#FFC83D">não o nome.</em>',
                    ['Copie o código completo do anúncio.', 'Confira taxa nativa e HDMI 2.1.', 'Só então compare o preço.'],
                    f'{SALVAR}<span>Salve e mande para quem vai comprar TV</span>', 4, n, 'dark')
    return [s1, s2, s3, s4]

# ---------- 4. Ar-condicionado a 35 °C ----------
def p4():
    n = 4
    s1 = S(C['ceu'], topo('Ar-condicionado', 'Nº 04') +
           bloco(100, 196, 880, '<div class="h" style="font-size:108px">12.000 BTUs na caixa. <em>Quanto ele entregou no teste?</em></div>') +
           bloco(100, 720, 600, ilu.ar(600, '35°')) +
           bloco(820, 640, 120, ilu.termometro(96, 0.82)) +
           bloco(100, 1100, 840, '<div class="p" style="font-size:32px">O Inmetro mede a capacidade em laboratório, com 35 °C do lado de fora. O resultado nem sempre bate com a caixa.</div>') +
           rodape(1, n))
    s2 = S(C['ceu'], topo('O que o Inmetro mede', '') +
           bloco(100, 196, 880, '<div class="h" style="font-size:84px">O ensaio registra dois números: <em>o declarado e o medido.</em></div>') +
           bloco(100, 700, 880, '<div style="display:flex;gap:30px">'
                 '<div style="flex:1;background:#fff;border-radius:26px;padding:36px"><div class="k" style="opacity:.6">Declarado</div><div class="mono" style="font-size:72px;margin-top:20px">12.000</div><div class="pm" style="font-size:26px">BTU/h, pelo fabricante</div></div>'
                 '<div style="flex:1;background:#14243B;color:#fff;border-radius:26px;padding:36px"><div class="k" style="opacity:.7">Medido no ensaio</div><div class="mono" style="font-size:72px;margin-top:20px;color:#FFC83D">?</div><div class="pm" style="font-size:26px">BTU/h, com 35 °C lá fora</div></div></div>') +
           bloco(100, 1080, 860, '<div class="pm" style="font-size:28px;opacity:.8">Os dois números estão nos dados abertos do Programa Brasileiro de Etiquetagem.</div>') +
           rodape(2, n))
    marca = '<div style="position:relative;height:120px;margin-top:30px"><div style="position:absolute;left:0;right:0;top:44px;height:30px;border-radius:15px;background:linear-gradient(90deg,#E25A4A 0%,#E25A4A 88%,#2E9E5B 90%,#2E9E5B 100%)"></div><div style="position:absolute;left:89%;top:16px;width:4px;height:86px;background:#14243B"></div><div class="mono" style="position:absolute;left:83%;top:-24px;font-size:28px">90%</div><div class="mono" style="position:absolute;left:0;top:96px;font-size:24px;opacity:.6">0%</div><div class="mono" style="position:absolute;right:0;top:96px;font-size:24px;opacity:.6">100%</div></div>'
    s3 = S(C['ceu'], topo('A nossa régua', '') +
           bloco(100, 196, 880, '<div class="h" style="font-size:92px">Entregou menos de 90% a 35 °C? <em>Fica fora da recomendação.</em></div>') +
           bloco(100, 720, 880, marca) +
           bloco(100, 960, 840, '<div class="p">O modelo continua no site, com o aviso. Só não entra nas nossas indicações.</div>') +
           rodape(3, n))
    s4 = fechamento(C['tinta'], '#FFFFFF', 'Calor forte? <em style="color:#FFC83D">Olhe o medido.</em>',
                    ['Calcule os BTUs pelo tamanho e pelo sol do cômodo.', 'Compare a capacidade medida a 35 °C.', 'Depois, o consumo em kWh.'],
                    '<span>Envie para quem vai comprar ar neste verão</span>', 4, n, 'dark')
    return [s1, s2, s3, s4]

# ---------- 5. Geladeira: glossário ----------
def p5():
    n = 5
    s1 = S(C['salvia'], topo('Geladeiras · Glossário', 'Nº 05') +
           bloco(100, 196, 600, '<div class="h" style="font-size:100px">Frost free, inverter, quatro estrelas. <em>O que muda?</em></div>') +
           bloco(720, 330, 260, ilu.geladeira(250)) +
           bloco(100, 1060, 560, '<div class="p" style="font-size:34px">Três termos da etiqueta, explicados em uma frase cada.</div>') +
           rodape(1, n))
    def termo(i, nome, frase, detalhe, diag=''):
        return S(C['salvia'], topo(f'{i} de 3', '') +
                 bloco(100, 220, 880, f'<div class="h" style="font-size:150px">{nome}</div>') +
                 bloco(100, 470, 860, f'<div class="h" style="font-size:58px;font-weight:400"><em>{frase}</em></div>') +
                 bloco(100, 720, 880, diag) +
                 bloco(100, 1040, 820, f'<div class="p" style="border-top:2px solid #14243B;padding-top:28px;font-size:32px">{detalhe}</div>') +
                 rodape(i + 1, n))
    onda = lambda d, cor, w=3: f'<path d="{d}" stroke="{cor}" stroke-width="{w}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'
    sq = 'M0 150' + ''.join(f'H{x}V40H{x+70}V150' for x in range(40, 820, 140))
    diag_inv = (f'<svg width="880" height="260" viewBox="0 0 880 260">{onda(sq, "#14243B55", 3)}'
                f'{onda("M0 150C60 40 120 60 200 90S360 100 440 96S640 92 880 95", "#14243B", 5)}'
                '<text x="0" y="230" font-family="Archivo" font-weight="700" font-size="24" fill="#14243B" opacity=".55">COMUM: LIGA E DESLIGA</text>'
                '<text x="880" y="230" text-anchor="end" font-family="Archivo" font-weight="700" font-size="24" fill="#14243B">INVERTER: AJUSTA</text></svg>')
    setas = ''.join(f'<path d="M{x} 40C{x+60} 40 {x+60} 180 {x} 180" stroke="#2D5BFF" stroke-width="4" fill="none" marker-end="url(#ff)"/>' for x in (230, 370))
    diag_ff = (f'<svg width="880" height="260" viewBox="0 0 880 260"><defs><marker id="ff" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2D5BFF"/></marker></defs>'
               '<rect x="200" y="10" width="280" height="220" rx="20" fill="#fff" stroke="#14243B" stroke-width="3"/>' + setas +
               '<text x="520" y="128" font-family="Archivo" font-weight="700" font-size="24" fill="#14243B">AR FRIO CIRCULANDO</text></svg>')
    s2 = termo(1, 'Frost free', 'O ar frio circula por dentro, e o gelo não se acumula nas paredes.', 'Na prática: você não precisa descongelar a geladeira.', diag_ff)
    s3 = termo(2, 'Inverter', 'O compressor muda de velocidade em vez de ligar e desligar.', 'Na prática: temperatura mais estável. Compare o consumo em kWh/mês na etiqueta.', diag_inv)
    est = ''.join(f'<div style="display:flex;justify-content:space-between;padding:24px 0;border-top:2px solid #14243B33;font:600 34px Archivo"><span style="color:#14243B;letter-spacing:.08em">{"★"*k}</span><span class="mono" style="font-size:34px">{t}</span></div>' for k, t in ((1, '−6 °C'), (2, '−12 °C'), (3, '−18 °C'), (4, '−18 °C e congela')))
    s4 = S(C['salvia'], topo('3 de 3', '') +
           bloco(100, 196, 880, '<div class="h" style="font-size:96px">As estrelas <em>do freezer.</em></div>') +
           bloco(100, 470, 880, est) +
           bloco(100, 1000, 860, '<div class="p" style="font-size:30px">Até três estrelas, o freezer conserva. Com quatro, ele também congela alimentos frescos.</div>') +
           rodape(4, n))
    s5 = fechamento(C['tinta'], '#FFFFFF', 'Antes do recurso, <em style="color:#FFC83D">a medida.</em>',
                    ['Meça o espaço e a abertura da porta.', 'Escolha o volume pela família.', 'Depois compare recursos e consumo.'],
                    f'{SALVAR}<span>Salve para a hora da compra</span>', 5, n, 'dark')
    return [s1, s2, s3, s4, s5]

# ---------- 6. Lavadora: roupa seca ----------
def p6():
    n = 3
    s1 = S(C['amarelo'], topo('Você sabia?', 'Nº 06') +
           bloco(100, 230, 880, '<div class="h" style="font-size:132px">A capacidade da lavadora é medida em <em>roupa seca.</em></div>') +
           bloco(700, 800, 280, ilu.lavadora(270, '#FFFFFF')) +
           rodape(1, n))
    s2 = S(C['amarelo'], topo('Na prática', '') +
           bloco(100, 230, 880, '<div class="h" style="font-size:96px">Uma lavadora de 12 kg lava até 12 kg de roupa <em>antes de molhar.</em></div>') +
           bloco(100, 860, 820, '<div class="p">Edredom e cobertor pesam pouco e ocupam muito espaço. Para peças grandes, veja no manual o que o modelo aceita.</div>') +
           rodape(2, n))
    s3 = fechamento(C['tinta'], '#FFFFFF', 'Pense no <em style="color:#FFC83D">maior item</em> que você lava.',
                    ['Família de 2: confira as peças grandes.', 'Família de 4 ou mais: capacidade pesa mais.', 'Secar? Gasta bem mais energia que lavar.'],
                    '<span>Envie para quem está trocando de lavadora</span>', 3, n, 'dark')
    return [s1, s2, s3]

# ---------- 7. Não pague mais por isso ----------
def p7():
    n = 4
    s1 = S(C['papel'], topo('Lista', 'Nº 07') +
           bloco(100, 200, 880, '<div class="h" style="font-size:132px">4 coisas pelas quais <em>você não precisa</em> pagar mais.</div>') +
           bloco(100, 880, 880, '<div class="h" style="font-size:340px;line-height:.8;opacity:.08;text-align:right">04</div>') +
           rodape(1, n))
    def par(a, b, i):
        it = lambda num, t, d: f'<div style="padding:56px 0 64px;border-top:3px solid #14243B"><div class="h" style="font-size:170px;line-height:.85;color:#FFC83D;-webkit-text-stroke:3px #14243B;margin-bottom:28px">{num}</div><div class="h" style="font-size:72px;margin-bottom:20px">{t}</div><div class="p" style="font-size:34px">{d}</div></div>'
        return S(C['papel'], topo('Não pague a mais por', '') + bloco(100, 170, 880, it(*a) + it(*b)) + rodape(i, n))
    s2 = par(('01', '120 Hz, se você não joga', 'Novela, notícia e streaming rodam bem em 60 Hz.'), ('02', '"Motion Rate" e afins', 'Número de caixa não é a taxa nativa da tela.'), 2)
    s3 = par(('03', 'Secadora, se você tem varal', 'Secar na máquina gasta bem mais energia que lavar.'), ('04', 'BTUs que o cômodo não pede', 'Ar grande demais custa mais sem refrescar melhor.'), 3)
    s4 = fechamento(C['tinta'], '#FFFFFF', 'O mais caro <em style="color:#FFC83D">nem sempre</em> é o mais indicado.',
                    ['Comece pelo seu uso.', 'Depois os recursos que ele pede.', 'Por último, o preço.'],
                    f'{SALVAR}<span>Salve e marque quem compra por impulso</span>', 4, n, 'dark')
    return [s1, s2, s3, s4]

# ---------- 8. Micro-ondas: a travessa ----------
def p8():
    n = 3
    desenho = (f'<div style="position:relative;width:640px">{ilu.micro(640)}'
               f'<div style="position:absolute;left:0;top:-70px">{ilu.svg(640, 60, "0 0 640 60", ilu.cota_h(48, 450, 30, "volume em litros", tam=22))}</div>'
               f'<div style="position:absolute;left:96px;top:330px">{ilu.svg(320, 70, "0 0 320 70", ilu.cota_h(10, 310, 36, "Ø do prato", tam=24))}</div></div>')
    s1 = S(C['branco'], topo('Micro-ondas', 'Nº 08') +
           bloco(100, 196, 880, '<div class="h" style="font-size:110px">20 ou 30 litros? <em>A resposta está na travessa.</em></div>') +
           bloco(220, 760, 660, desenho) +
           rodape(1, n))
    s2 = S(C['branco'], topo('Meça duas coisas', '') +
           bloco(100, 200, 880,
                 '<div style="display:flex;gap:44px;padding:70px 0;border-top:3px solid #14243B"><div class="mono" style="font-size:140px;line-height:.85">1</div><div><div class="h" style="font-size:76px;margin-bottom:20px">O espaço na bancada</div><div class="p" style="font-size:34px">Com a folga para ventilação que o manual pede.</div></div></div>'
                 '<div style="display:flex;gap:44px;padding:70px 0;border-top:3px solid #14243B"><div class="mono" style="font-size:140px;line-height:.85">2</div><div><div class="h" style="font-size:76px;margin-bottom:20px">A travessa que você mais usa</div><div class="p" style="font-size:34px">Ela precisa girar inteira no prato.</div></div></div>') +
           bloco(100, 1060, 860, '<div class="pm" style="font-size:30px">Os litros dizem o volume interno. Não dizem se a sua travessa cabe.</div>') +
           rodape(2, n))
    s3 = fechamento(C['tinta'], '#FFFFFF', 'Só esquenta? <em style="color:#FFC83D">O menor resolve.</em>',
                    ['Esquentar e descongelar: modelos menores dão conta.', 'Assar e gratinar: veja as funções e a potência.', 'Família grande: travessas maiores pedem prato maior.'],
                    f'{SALVAR}<span>Salve antes de ir à loja</span>', 3, n, 'dark')
    return [s1, s2, s3]

# ---------- 9. Quando o mais barato é a escolha certa ----------
def p9():
    n = 4
    s1 = S(C['areia'], topo('Escolha certa', 'Nº 09') +
           bloco(100, 200, 880, '<div class="h" style="font-size:130px">Quando o <em>mais barato</em> é a escolha certa.</div>') +
           bloco(100, 760, 880, '<div style="display:flex;gap:30px;align-items:flex-end">' + ilu.tv(300) + ilu.micro(300) + '</div>') +
           bloco(100, 1080, 760, '<div class="p" style="font-size:34px">Três situações em que pagar mais não muda nada.</div>') +
           rodape(1, n))
    def caso(i, ilu_html, t, d):
        return S(C['areia'], topo(f'Caso {i}', '') +
                 bloco(100, 196, 880, f'<div class="h" style="font-size:96px">{t}</div>') +
                 bloco(100, 470, 880, f'<div style="display:flex;justify-content:center;align-items:center;height:480px">{ilu_html}</div>') +
                 bloco(100, 1000, 860, f'<div class="p">{d}</div>') +
                 rodape(i + 1, n))
    s2 = caso(1, ilu.tv(640), 'A TV do quarto, <em>para ver série.</em>', 'Uma 4K de 60 Hz atende quem vê streaming e TV aberta. Os recursos de jogo e de cinema ficam sem uso.')
    s3 = caso(2, ilu.micro(600), 'O micro-ondas <em>que só esquenta.</em>', 'Para esquentar e descongelar, funções extras e muitos litros não fazem diferença.')
    s4 = caso(3, ilu.ar(700, '23°'), 'O ar ligado <em>poucas horas.</em>', 'A economia do inverter aparece mais em quem usa o aparelho muitas horas por dia. Faça a conta do seu uso.')
    return [s1, s2, s3, s4]

POSTS = [('n01-tv-dobro-do-preco', p1), ('n02-dado-60hz', p2), ('n03-duas-letras', p3), ('n04-ar-35-graus', p4), ('n05-geladeira-glossario', p5),
         ('n06-lavadora-roupa-seca', p6), ('n07-nao-pague-mais', p7), ('n08-micro-ondas-travessa', p8), ('n09-mais-barato', p9)]
