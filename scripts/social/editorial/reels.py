import sys, pathlib, subprocess, shutil
from playwright.sync_api import sync_playwright
from base import pagina, LOGO, C
import ilu
import importlib.util
_s = importlib.util.spec_from_file_location('sons', '/home/claude/tt/base.py'); _b = importlib.util.module_from_spec(_s); _s.loader.exec_module(_b)
OUT = pathlib.Path('out/reels'); OUT.mkdir(parents=True, exist_ok=True)
FPS = 30

JS = """
const cl=(x)=>Math.max(0,Math.min(1,x)); const ez=(x)=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
const fase=(t,a,d)=>ez((t-a)/d);
const $=(id)=>document.getElementById(id);
function vis(id,t,a,b,dy){const el=$(id);const i=fase(t,a,.45),o=b?1-fase(t,b,.35):1;el.style.opacity=Math.min(i,o);el.style.transform=`translateY(${(1-i)*(dy||60)}px)`}
"""

def marca_topo(cor='#14243B', fundo='#14243B', traco='#fff'):
    return f'<div style="position:absolute;left:90px;top:250px;display:flex;align-items:center;gap:14px;font:800 30px Archivo;color:{cor}">{LOGO(52, fundo, traco)}Qual Levar</div>'

def ab(x, y, w): return f'position:absolute;left:{x}px;top:{y}px;width:{w}px;'

# ---------- R1: metade das TVs tem 60 Hz ----------
def r1():
    pontos = ''.join(f'<i id="p{k}" style="width:36px;height:36px;border-radius:50%;background:#ffffff26;display:block"></i>' for k in range(255))
    dados = [('NanoCell', 100), ('LED', 98), ('QLED', 71), ('QNED', 67), ('Mini LED', 25), ('OLED', 0)]
    barras = ''.join(f'<div style="display:flex;align-items:center;gap:22px;margin-bottom:34px"><div style="width:180px;font:700 34px Archivo;color:#fff">{n}</div><div style="flex:1;height:64px;background:#ffffff1a;border-radius:8px;position:relative"><div id="b{k}" data-v="{v}" style="position:absolute;left:0;top:0;bottom:0;width:0;background:#FFC83D;border-radius:8px"></div></div><div class="mono" style="width:120px;text-align:right;font-size:42px;color:#fff">{v}%</div></div>' for k, (n, v) in enumerate(dados))
    html = f'''<div class="s" style="background:#14243B;color:#fff">{marca_topo('#fff', '#fff', '#14243B')}
<div id="a1" style="{ab(90,520,900)}"><div class="h" style="font-size:150px;color:#fff">Metade</div></div>
<div id="a2" style="{ab(90,690,900)}"><div class="h" style="font-size:110px;color:#fff;font-weight:500">das TVs LG e Samsung ainda tem</div></div>
<div id="a3" style="{ab(90,1000,900)}"><div class="h" style="font-size:230px;color:#FFC83D">60 Hz.</div></div>
<div id="g" style="{ab(90,560,900)}display:grid;grid-template-columns:repeat(15,36px);gap:14px 24px">{pontos}</div>
<div id="g2" style="{ab(90,370,900)}"><span class="mono" id="cont" style="font-size:150px;color:#FFC83D">0%</span></div>
<div id="g3" style="{ab(90,1440,900)}font:500 32px Archivo;color:#fff;opacity:.8">129 de 255 modelos, segundo a ficha oficial do fabricante</div>
<div id="c" style="{ab(90,380,900)}"><div class="h" style="font-size:92px;color:#fff;margin-bottom:70px">Depende <em>da tecnologia.</em></div>{barras}</div>
<div id="d" style="{ab(90,520,900)}"><div class="h" style="font-size:120px;color:#fff">Mini LED <em style="color:#FFC83D">não garante</em> 120 Hz.</div><div class="p" style="font-size:40px;color:#fff;margin-top:60px;opacity:.85">17 dos 67 modelos Mini LED do catálogo têm 60 Hz nativos.</div></div>
<div id="e" style="{ab(90,600,900)}text-align:center">{LOGO(150, '#fff', '#14243B')}<div class="h" style="font-size:90px;color:#fff;margin-top:50px">Confira a taxa nativa <em style="color:#FFC83D">na ficha.</em></div><div style="font:700 34px Archivo;margin-top:50px">qualevar.com.br</div></div>
<div style="{ab(90,1500,900)}font:500 22px Archivo;color:#fff;opacity:.5">Fichas oficiais LG e Samsung no catálogo do Qual Levar, coletadas em 03/12/2026.</div>
</div>'''
    js = JS + """
function quadro(t){
 vis('a1',t,.1,2.6); vis('a2',t,.5,2.6); vis('a3',t,1.0,2.6,90);
 const gIn=fase(t,2.8,.4), gOut=1-fase(t,6.6,.3); ['g','g2','g3'].forEach(i=>{$(i).style.opacity=Math.min(gIn,gOut)});
 const acesos=Math.round(129*cl((t-3.3)/2.6)); for(let k=0;k<255;k++){$('p'+k).style.background=k<acesos?'#FFC83D':'#ffffff26'}
 $('cont').textContent=Math.round(51*cl((t-3.3)/2.6))+'%';
 vis('c',t,6.9,10.2); for(let k=0;k<6;k++){const el=$('b'+k);el.style.width=(el.dataset.v*fase(t,7.3+k*.18,.6))+'%'}
 vis('d',t,10.4,13.0); vis('e',t,13.2,0);
}"""
    return html, js, 16.0, 'r1-metade-60hz'

# ---------- R2: duas letras ----------
def r2():
    linhas = [('Taxa nativa', '60 Hz', '120 Hz', 1), ('HDMI 4K a 120 Hz', 'não consta', 'sim', 1), ('Entradas HDMI', '3', '4', 1), ('VRR', 'sim', 'sim', 0), ('Tamanho', '55"', '55"', 0)]
    tab = ''.join(f'<div id="l{k}" style="display:grid;grid-template-columns:1.3fr 1fr 1fr;font:500 38px Archivo;border-top:2px solid #14243B22;{"background:#FFF4D2;" if d else ""}"><div style="padding:30px 16px;font-weight:700">{n}</div><div style="padding:30px 16px">{a}</div><div style="padding:30px 16px">{b}</div></div>' for k, (n, a, b, d) in enumerate(linhas))
    html = f'''<div class="s" style="background:#fff">{marca_topo()}
<div id="h" style="{ab(90,420,900)}"><div class="h" style="font-size:118px">Mesma marca. Mesmo tamanho. <em>Mesmo nome?</em></div></div>
<div id="c1" style="{ab(90,980,900)}" class="mono"><span id="t1" style="font-size:112px"></span></div>
<div id="c2" style="{ab(90,1140,900)}" class="mono"><span id="t2" style="font-size:112px"></span></div>
<div id="tb" style="{ab(90,420,900)}"><div class="h" style="font-size:92px;margin-bottom:50px">Duas letras, <em>outra TV.</em></div><div style="display:grid;grid-template-columns:1.3fr 1fr 1fr;font:700 30px JB;padding:0 16px 20px"><span></span><span>…80ASA</span><span>…80SRA</span></div>{tab}</div>
<div id="e" style="{ab(90,600,900)}text-align:center">{LOGO(150)}<div class="h" style="font-size:96px;margin-top:50px">Compare a ficha, <em>não o nome.</em></div><div style="font:700 34px Archivo;margin-top:50px">qualevar.com.br</div></div>
<div style="{ab(90,1500,900)}font:500 22px Archivo;opacity:.55">Fichas oficiais LG de 55QNED80ASA e 55QNED80SRA, coletadas em 03/12/2026.</div></div>'''
    js = JS + """
const A='55QNED80ASA', B='55QNED80SRA';
function cod(s,n,dest){let h='';for(let i=0;i<n;i++){const d=(i==8||i==9);h+=d&&n==s.length?`<span style="background:#FFC83D">${s[i]}</span>`:s[i]}return h}
function quadro(t){
 vis('h',t,.1,5.4);
 const n1=Math.round(11*cl((t-1.0)/1.1)), n2=Math.round(11*cl((t-2.2)/1.1));
 $('t1').innerHTML=cod(A,n1); $('t2').innerHTML=cod(B,n2);
 const pc=fase(t,3.4,.3); if(n1==11&&n2==11){ $('t1').innerHTML=cod(A,11); $('t2').innerHTML=cod(B,11);}
 ['c1','c2'].forEach(i=>{$(i).style.opacity=1-fase(t,5.4,.35)});
 $('tb').style.opacity=Math.min(fase(t,5.8,.4),1-fase(t,11.6,.35)); for(let k=0;k<5;k++){vis('l'+k,t,6.3+k*.45,0,40)}
 vis('e',t,11.9,0);
}"""
    return html, js, 15.0, 'r2-duas-letras'

# ---------- R3: o que o ar entrega no teste ----------
def r3():
    html = f'''<div class="s" style="background:{C['ceu']}">{marca_topo()}
<div id="h" style="{ab(90,400,900)}"><div class="h" style="font-size:112px">12.000 BTUs na caixa. <em>E no teste?</em></div></div>
<div id="ar" style="{ab(150,820,620)}">{ilu.ar(620, '23°')}</div>
<div id="tm" style="{ab(840,760,120)}"><svg width="110" height="412" viewBox="0 0 80 300"><rect x="26" y="12" width="28" height="236" rx="14" fill="#fff" stroke="#14243B" stroke-width="3"/><circle cx="40" cy="258" r="30" fill="#E25A4A" stroke="#14243B" stroke-width="3"/><rect id="merc" x="33" y="236" width="14" height="14" fill="#E25A4A"/></svg></div>
<div id="g" style="{ab(840,1200,200)}" class="mono"><span id="graus" style="font-size:56px">20 °C</span></div>
<div id="x" style="{ab(90,1330,900)}"><div class="p" style="font-size:42px">O Inmetro mede a capacidade em laboratório, <b>com 35 °C lá fora.</b></div></div>
<div id="r" style="{ab(90,420,900)}"><div class="h" style="font-size:100px">Entregou menos de 90%? <em>Fica fora da recomendação.</em></div>
<div style="position:relative;height:200px;margin-top:140px"><div style="position:absolute;left:0;right:0;top:60px;height:40px;border-radius:20px;background:linear-gradient(90deg,#E25A4A 0%,#E25A4A 89%,#2E9E5B 90%)"></div><div style="position:absolute;left:89.5%;top:20px;width:5px;height:120px;background:#14243B"></div><div class="mono" style="position:absolute;left:84%;top:-36px;font-size:36px">90%</div>
<div id="ag" style="position:absolute;left:0;top:110px;font-size:60px;transform:translateX(-50%)">▲</div></div>
<div class="p" style="font-size:40px;margin-top:80px">O modelo continua no site, com aviso. Só não entra nas nossas indicações.</div></div>
<div id="e" style="{ab(90,600,900)}text-align:center">{LOGO(150)}<div class="h" style="font-size:96px;margin-top:50px">Calor forte? <em>Olhe o medido.</em></div><div style="font:700 34px Archivo;margin-top:50px">qualevar.com.br</div></div></div>'''
    js = JS + """
function quadro(t){
 vis('h',t,.1,6.4); ['ar','tm','g'].forEach(i=>{$(i).style.opacity=Math.min(fase(t,.4,.4),1-fase(t,6.4,.35))});
 const k=fase(t,1.6,2.4), y=236-190*(.25+.57*k); $('merc').setAttribute('y',y); $('merc').setAttribute('height',250-y);
 $('graus').textContent=Math.round(20+15*k)+' °C'; vis('x',t,2.4,6.4,40);
 $('r').style.opacity=Math.min(fase(t,6.8,.4),1-fase(t,11.8,.35));
 const a=fase(t,7.6,2.2); const pos=(a<.7? a/.7*96 : 96-(a-.7)/.3*12); $('ag').style.left=pos+'%';
 vis('e',t,12.1,0);
}"""
    return html, js, 15.0, 'r3-ar-no-teste'

def trilha(nome, dur, marcos):
    y = _b.batida(92, dur, 0.22)
    for m in marcos: _b.mix(y, _b.tom(880, 0.35, 0.12, 8) + _b.tom(1320, 0.35, 0.06, 9), m)
    _b.salvar(nome, y * 0.8)

def filmar(html, js, dur, nome, marcos):
    q = OUT / f'.{nome}'; shutil.rmtree(q, ignore_errors=True); q.mkdir()
    with sync_playwright() as pw:
        b = pw.chromium.launch(); pg = b.new_page(viewport={'width': 1080, 'height': 1920})
        pg.set_content(pagina(html + f'<script>{js}</script>', 1080, 1920)); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(150)
        for f in range(int(dur * FPS)):
            pg.evaluate(f'quadro({f / FPS})')
            pg.screenshot(path=str(q / f'{f:05d}.jpg'), type='jpeg', quality=88)
        b.close()
    trilha(str(q / 'a.wav'), dur, marcos)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', str(q / '%05d.jpg'), '-i', str(q / 'a.wav'), '-shortest',
                    '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', str(OUT / f'{nome}.mp4')], check=True)
    shutil.rmtree(q)

MARCOS = {'r1-metade-60hz': [0.1, 2.8, 6.9, 10.4, 13.2], 'r2-duas-letras': [0.1, 3.3, 5.8, 11.9], 'r3-ar-no-teste': [0.1, 1.6, 6.8, 12.1]}
if __name__ == '__main__':
    for fn in (r1, r2, r3):
        html, js, dur, nome = fn()
        if len(sys.argv) > 1 and nome not in sys.argv[1:]: continue
        filmar(html, js, dur, nome, MARCOS[nome]); print(nome, 'ok')
