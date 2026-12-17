// Amostras da linha visual 2 das redes: fotografia real de ambiente (banco Pexels, licença comercial),
// produtos específicos escolhidos pelas mesmas seleções do site e chamadas comerciais.
// Gera 6 posts (1080×1350) e 3 vídeos (1080×1920): dois com narração Piper e um só com texto.
//   node scripts/social/amostras.mjs [--saida content/social/amostras-v2] [--dados URL] [--voz modelo.onnx]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { COR, LOGO, FONTES } from './marca.mjs';
import { SELECOES } from '../../src/metodologia.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const SAIDA = arg('saida', 'content/social/amostras-v2'), DADOS = arg('dados', 'https://qualevar.com.br/assets/dados'), VOZ = arg('voz', '');
const FOTOS = JSON.parse(fs.readFileSync('src/marketing/fotos.json', 'utf8')).fotos;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const realce = t => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const fmt = (v, c = 0) => Number(v).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c });
fs.mkdirSync(SAIDA, { recursive: true });

// ---------- fotos (baixadas uma vez, embutidas na arte) ----------
const cacheDir = '.cache/fotos'; fs.mkdirSync(cacheDir, { recursive: true });
async function foto(chave) {
  const f = FOTOS[chave]; if (!f) throw new Error('foto desconhecida ' + chave);
  const arq = path.join(cacheDir, `${f.pexels}.jpg`);
  if (!fs.existsSync(arq)) {
    const r = await fetch(`https://images.pexels.com/photos/${f.pexels}/pexels-photo-${f.pexels}.jpeg?auto=compress&cs=tinysrgb&w=1600`);
    if (!r.ok) throw new Error(`foto ${chave}: HTTP ${r.status}`);
    fs.writeFileSync(arq, Buffer.from(await r.arrayBuffer()));
  }
  return `data:image/jpeg;base64,${fs.readFileSync(arq).toString('base64')}`;
}

// ---------- produtos: mesma seleção e ordem das páginas do site ----------
async function dados(cat) { return JSON.parse(await (await fetch(`${DADOS}/${cat}.json`)).text()); }
function selecao(d, cat, id, extra = () => true) {
  const s = SELECOES[cat].find(x => x.id === id);
  const ord = s.ordem, cmp = (a, b) => { for (let i = 0; i < ord.length; i += 2) { const k = ord[i], dir = ord[i + 1] === 'desc' ? -1 : 1, x = a[k] ?? null, y = b[k] ?? null; if (x === y) continue; if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : -1) * dir; } return 0; };
  const flat = p => ({ ...p, ...(p.fab || {}) });
  return d.produtos.map(flat).filter(p => p.rec && s.filtro(p) && extra(p)).sort(cmp);
}
import { nomeComercial as nc } from '../../src/nomes.mjs';
const nomeComercial = p => nc(p, p.categoria || (p.polegadas ? 'televisores' : p.volume_l ? 'geladeiras' : ''));

// ---------- estilo ----------
const CSS = v => `${FONTES()}*{box-sizing:border-box;margin:0}body{width:1080px;height:${v ? 1920 : 1350}px;overflow:hidden;font-family:I;color:${COR.tinta};-webkit-font-smoothing:antialiased;background:#000}
h1,h2,h3,.A{font-family:A;font-stretch:108%;letter-spacing:-.025em;line-height:1.02;text-wrap:balance}em{font-style:normal;color:${COR.amarelo}}
.s{position:absolute;inset:0;overflow:hidden}.foto{position:absolute;inset:0;background-size:cover;background-position:center}
.grad{position:absolute;inset:0;background:linear-gradient(180deg,#0E172600 30%,#0E1726E6 72%,#0E1726 100%)}
.gradtop{position:absolute;inset:0;background:linear-gradient(180deg,#0E1726CC 0%,#0E172600 38%)}
.marca{position:absolute;left:64px;top:56px;display:flex;align-items:center;gap:14px;color:#fff;font:800 34px A;font-stretch:112%}
.pill{display:inline-flex;align-items:center;gap:10px;background:${COR.amarelo};color:${COR.tinta};font:800 24px/1 A;font-stretch:112%;letter-spacing:.06em;text-transform:uppercase;padding:14px 22px;border-radius:999px}
.bottom{position:absolute;left:64px;right:64px;bottom:${v ? 340 : 72}px;color:#fff}
.bottom h1{font-size:${v ? 112 : 100}px;font-weight:820;margin:26px 0 22px}.bottom p{font-size:${v ? 42 : 36}px;line-height:1.3;color:#DCE3F0}
.cta{display:inline-flex;align-items:center;gap:14px;margin-top:34px;background:#fff;color:${COR.tinta};border-radius:999px;padding:20px 32px;font:800 32px A;font-stretch:106%}
.card{background:#fff;border-radius:28px;box-shadow:0 20px 60px #0E172640}
.mini{font:600 22px I;color:${COR.mudo}}.fonte{font:500 20px I;color:#B9C2D3}
@keyframes kb{from{transform:scale(1.02) translate(0,0)}to{transform:scale(1.14) translate(-2%,-2%)}}@keyframes up{from{opacity:0;transform:translateY(50px)}to{opacity:1;transform:none}}@keyframes fade{from{opacity:0}to{opacity:1}}@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.anim .kb{animation:kb 6s linear both}.anim .a{animation:up .7s cubic-bezier(.2,.8,.2,1) both}.anim .f{animation:fade .6s both}.anim .g{transform-origin:left;animation:grow .9s cubic-bezier(.2,.8,.2,1) both}
.leg{position:absolute;left:64px;right:64px;bottom:360px;color:#fff}.leg .t{display:inline;background:${COR.tinta};box-decoration-break:clone;-webkit-box-decoration-break:clone;padding:6px 16px;font:800 64px/1.32 A;font-stretch:106%}
.prog{position:absolute;top:150px;left:64px;right:64px;display:flex;gap:10px;z-index:5}.prog i{flex:1;height:8px;border-radius:4px;background:#ffffff55}.prog i.on{background:#fff}`;
const pagina = (corpo, v, anim) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS(v)}</style></head><body class="${anim ? 'anim' : ''}">${corpo}</body></html>`;
const marca = () => `<div class="marca">${LOGO(56)} Qual Levar</div>`;

// ---------- posts ----------
async function posts() {
  const tv = await dados('televisores'), gel = await dados('geladeiras');
  const p55 = p => p.polegadas === 55;
  const oled = selecao(tv, 'televisores', 'oled', p55), mini = selecao(tv, 'televisores', 'mini-led', p55), game = selecao(tv, 'televisores', 'para-videogame', p55);
  const fam = selecao(gel, 'geladeiras', 'familia-4-pessoas');
  const fonteTv = `Seleções do Qual Levar · fichas dos fabricantes e Inmetro · ${tv.fonte?.data_referencia?.split('-').reverse().join('/') || ''}`;
  const L = [];
  // 1. Capa com foto
  L.push(['01-capa-foto', `<div class="s"><div class="foto" style="background-image:url(${await foto('sala-tv-moderna')})"></div><div class="grad"></div><div class="gradtop"></div>${marca()}
    <div class="bottom"><span class="pill">Guia de compra</span><h1>Vai trocar de TV? <em>Comece pelo tamanho.</em></h1><p>Depois a tecnologia de tela. A marca vem por último.</p><div class="cta">${LOGO(40)} Descubra a sua em 3 perguntas</div></div></div>`]);
  // 2. Uma escolha por tipo de sala (produtos reais, ordem do site)
  const card = (rot, p, det, cor) => p ? `<div class="card" style="padding:30px 32px;display:grid;grid-template-columns:1fr auto;gap:6px 20px;align-items:center"><span class="A" style="grid-column:1/3;font-size:24px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:${cor}">${esc(rot)}</span><b class="A" style="font-size:40px;font-weight:780">${esc(nomeComercial(p))}</b><span class="A" style="font-size:22px;font-weight:700;background:${COR.suave};padding:10px 14px;border-radius:12px;white-space:nowrap">${esc(p.marca)}</span><span class="mini" style="grid-column:1/3">${esc(p.modelo_ui)} · ${esc(det(p))}</span></div>` : '';
  L.push(['02-escolhas-por-sala', `<div class="s" style="background:${COR.suave}"><div class="foto" style="height:520px;bottom:auto;background-image:url(${await foto('sala-tv-clara')})"></div><div class="gradtop" style="height:520px"></div>${marca()}
    <div style="position:absolute;left:56px;right:56px;top:380px;display:flex;flex-direction:column;gap:20px">
      <div class="card" style="padding:34px 36px;background:${COR.tinta};color:#fff"><span class="pill" style="font-size:20px">55 polegadas</span><h2 style="font-size:66px;font-weight:820;margin-top:18px">Uma TV para <em>cada tipo de sala</em></h2></div>
      ${card('Sala escura, filmes', oled[0], p => `${p.tecnologia_fab || 'OLED'}${p.taxa_nativa_hz ? ' · ' + p.taxa_nativa_hz + ' Hz' : ''}`, COR.azul)}
      ${card('Sala clara, uso geral', mini[0], p => `${p.tecnologia_fab || 'Mini LED'}${p.taxa_nativa_hz ? ' · ' + p.taxa_nativa_hz + ' Hz' : ''}`, COR.ok)}
      ${card('Videogame', game[0], p => `${p.taxa_nativa_hz} Hz nativos · HDMI 2.1 · VRR`, COR.alerta)}
      <span class="mini" style="text-align:center;font-size:20px">${esc(fonteTv)} · sem patrocínio na ordem</span></div></div>`]);
  // 3. Duelo com fotos
  L.push(['03-duelo-oled-miniled', `<div class="s" style="background:${COR.tinta}"><div style="position:absolute;inset:0 540px 560px 0;background:url(${await foto('sala-tv-minimal')}) center/cover;filter:brightness(.55)"></div><div style="position:absolute;inset:0 0 560px 540px;background:url(${await foto('sala-tv-clara')}) center/cover"></div>
    <div style="position:absolute;left:0;top:0;width:540px;height:790px;display:flex;align-items:flex-end;padding:40px"><div><span class="pill">Sala escura</span><h2 style="color:#fff;font-size:88px;font-weight:820;margin-top:16px">OLED</h2></div></div>
    <div style="position:absolute;left:540px;top:0;width:540px;height:790px;display:flex;align-items:flex-end;padding:40px"><div><span class="pill" style="background:#fff">Sala clara</span><h2 style="color:#fff;font-size:88px;font-weight:820;margin-top:16px;text-shadow:0 4px 30px #0008">Mini LED</h2></div></div>
    <div style="position:absolute;left:520px;top:360px;width:84px;height:84px;border-radius:50%;background:${COR.amarelo};display:grid;place-items:center;font:900 34px A;transform:translateX(-12px)">VS</div>
    <div class="card" style="position:absolute;left:56px;right:56px;bottom:64px;padding:30px 36px">${[['Preto', 'Perfeito: cada ponto apaga', 'Muito bom, com zonas de luz'], ['Brilho', 'Em geral, menor', 'Muito alto'], ['Ideal para', 'Filmes e séries no escuro', 'Sala clara e esporte de dia']].map(r => `<div style="display:grid;grid-template-columns:170px 1fr 1fr;gap:18px;padding:16px 0;border-top:2px solid ${COR.linha};font-size:30px;line-height:1.25"><b class="mini" style="font-size:20px;letter-spacing:.06em;text-transform:uppercase;padding-top:6px">${r[0]}</b><span>${r[1]}</span><span>${r[2]}</span></div>`).join('').replace('border-top:2px', 'border-top:0px')}</div>${marca()}</div>`]);
  // 4. Tamanho certo sobre a foto
  L.push(['04-tamanho-certo', `<div class="s"><div class="foto" style="background-image:url(${await foto('sala-tv-moderna')})"></div><div class="grad"></div>${marca()}
    <div style="position:absolute;left:64px;right:64px;top:300px;height:6px;background:${COR.amarelo};border-radius:3px"></div><div style="position:absolute;left:64px;top:270px;width:6px;height:66px;background:${COR.amarelo}"></div><div style="position:absolute;right:64px;top:270px;width:6px;height:66px;background:${COR.amarelo}"></div>
    <div class="pill" style="position:absolute;left:50%;top:268px;transform:translateX(-50%)">2,5 m do sofá</div>
    <div class="bottom"><span class="pill" style="background:#fff">Faça a conta</span><h1 style="font-size:150px;margin:24px 0 12px"><em>60" a 82"</em></h1><p style="font-size:40px;color:#fff;font-weight:600">Distância em metros × 24 = confortável<br>× 33 = experiência de cinema</p></div></div>`]);
  // 5. Checklist sobre foto
  L.push(['05-checklist-geladeira', `<div class="s"><div class="foto" style="background-image:url(${await foto('cozinha-geladeira-amarela')})"></div><div class="gradtop"></div>${marca()}
    <div class="card" style="position:absolute;left:56px;right:56px;bottom:64px;padding:42px 44px"><span class="pill">Antes de comprar</span><h2 style="font-size:64px;font-weight:820;margin:20px 0 18px">Geladeira para 4 pessoas</h2>
    ${['300 a 450 litros costumam atender', 'Duplex ou inverse se congela bastante', 'Frost free: compare o consumo na etiqueta', 'Confira as medidas do espaço e da porta'].map(t => `<div style="display:flex;gap:18px;align-items:center;padding:16px 0;border-top:2px solid ${COR.linha};font-size:34px;font-weight:560"><span style="flex:none;width:48px;height:48px;border-radius:14px;background:${COR.okCl};color:${COR.ok};display:grid;place-items:center;font:900 28px A">✓</span>${t}</div>`).join('')}</div></div>`]);
  // 6. Ranking com foto: escolhas reais para família de 4
  L.push(['06-ranking-geladeira-familia', `<div class="s" style="background:${COR.suave}"><div class="foto" style="height:470px;bottom:auto;background-image:url(${await foto('cozinha-geladeira-inox')})"></div><div class="gradtop" style="height:470px"></div>${marca()}
    <div style="position:absolute;left:56px;right:56px;top:330px;display:flex;flex-direction:column;gap:16px"><div class="card" style="padding:30px 36px;background:${COR.tinta};color:#fff"><span class="pill" style="font-size:20px">Família de 4</span><h2 style="font-size:60px;font-weight:820;margin-top:16px">As geladeiras que <em>mais combinam</em></h2></div>
    ${fam.slice(0, 3).map((p, i) => `<div class="card" style="padding:26px 30px;display:grid;grid-template-columns:72px 1fr auto;gap:4px 22px;align-items:center"><span class="A" style="grid-row:span 2;width:72px;height:72px;border-radius:20px;background:${i ? COR.tinta : COR.amarelo};color:${i ? COR.amarelo : COR.tinta};display:grid;place-items:center;font-size:38px;font-weight:820">${i + 1}</span><b class="A" style="font-size:36px;font-weight:780">${esc(nomeComercial(p))}</b><span class="A" style="font-size:34px;font-weight:820;text-align:right">${fmt(p.volume_l)} L</span><span class="mini">${esc(p.modelo_ui)} · ${p.degelo ? esc(p.degelo) + ' · ' : ''}${fmt(p.kwh_mes, 1)} kWh/mês</span><span></span></div>`).join('')}
    <span class="mini" style="text-align:center;font-size:20px">Ordem da seleção "família de 4" do site · dados oficiais do Inmetro · sem patrocínio</span></div></div>`]);
  return { L, picks: { oled: oled[0], mini: mini[0], game: game[0] } };
}

// ---------- vídeos ----------
const cenaFoto = (img, texto, k, n, extra = '') => `<div class="cena" style="display:none"><div class="s"><div class="foto kb" style="background-image:url(${img})"></div><div class="grad"></div><div class="gradtop"></div>
  <div class="prog">${Array.from({ length: n }, (_, j) => `<i class="${j <= k ? 'on' : ''}"></i>`).join('')}</div><div class="marca" style="top:60px">${LOGO(52)} Qual Levar</div>${extra}<div class="leg"><span class="t a">${realce(texto)}</span></div></div></div>`;
async function video(nome, cenas, falas) {
  const dir = path.join(SAIDA, nome), q = path.join(dir, '.q'); fs.mkdirSync(q, { recursive: true });
  let dur = cenas.map(() => 3.6), audio = null;
  if (falas && VOZ) {
    fs.writeFileSync(path.join(dir, 'falas.json'), JSON.stringify(falas));
    execFileSync('python3', ['scripts/social/narrar.py', VOZ, path.join(dir, 'falas.json'), path.join(dir, '.voz')], { stdio: 'inherit' });
    const d = JSON.parse(fs.readFileSync(path.join(dir, '.voz', 'duracoes.json'), 'utf8'));
    dur = d.map(x => Math.max(2.6, x + 0.5));
    // trilha: cada fala começa no início da sua cena
    const lista = d.map((x, i) => `file '${path.resolve(dir, '.voz', `fala-${String(i + 1).padStart(2, '0')}.wav`)}'\nduration ${dur[i]}`).join('\n');
    fs.writeFileSync(path.join(dir, '.voz', 'lista.txt'), lista + '\n');
    audio = path.join(dir, '.voz', 'trilha.wav');
    // apad em cada fala até a duração da cena
    const parts = d.map((x, i) => { const o = path.join(dir, '.voz', `p${i}.wav`); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, '.voz', `fala-${String(i + 1).padStart(2, '0')}.wav`), '-af', `apad=whole_dur=${dur[i]}`, '-ar', '44100', '-ac', '1', o]); return o; });
    fs.writeFileSync(path.join(dir, '.voz', 'cat.txt'), parts.map(p => `file '${path.resolve(p)}'`).join('\n') + '\n');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, '.voz', 'cat.txt'), audio]);
  }
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.setContent(pagina(cenas.join(''), true, true)); await pg.evaluate(() => document.fonts.ready);
  let n = 0;
  for (let k = 0; k < cenas.length; k++) {
    await pg.evaluate(k => document.querySelectorAll('.cena').forEach((c, j) => c.style.display = j === k ? 'block' : 'none'), k);
    for (let f = 0; f < Math.round(dur[k] * 30); f++) {
      await pg.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), f / 30 * 1000);
      await pg.screenshot({ path: path.join(q, `${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 86 });
    }
  }
  await b.close();
  const args = ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(q, '%05d.jpg')];
  if (audio) args.push('-i', audio); else args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo');
  args.push('-shortest', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', path.join(dir, 'video.mp4'));
  execFileSync('ffmpeg', args);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, 'video.mp4'), '-vf', 'select=eq(n\\,45)', '-frames:v', '1', path.join(dir, 'capa.jpg')]);
  fs.rmSync(q, { recursive: true }); fs.rmSync(path.join(dir, '.voz'), { recursive: true, force: true });
  console.log(`✓ vídeo ${nome}: ${dur.reduce((a, b) => a + b, 0).toFixed(1)} s${audio ? ', narrado' : ', sem narração'}`);
}

const { L, picks } = await posts();
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1080, height: 1350 } });
for (const [nome, html] of L) { await pg.setContent(pagina(html, false, false)); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(200); await pg.screenshot({ path: path.join(SAIDA, nome + '.png') }); console.log('✓ post', nome); }
await b.close();

const salaM = await foto('sala-tv-moderna'), salaC = await foto('sala-tv-clara'), salaMin = await foto('sala-tv-minimal'), compra = await foto('compra-celular');
const roteiroTamanho = [
  ['Vai comprar TV? *Não erre no tamanho.*', 'Vai comprar TV? Não erre no tamanho.', salaM],
  ['Meça a distância do *sofá até a tela.*', 'Meça a distância do sofá até a tela, em metros.', salaC],
  ['Metros × 24 = *tamanho confortável*', 'Multiplique por vinte e quatro para um tamanho confortável.', salaMin],
  ['Metros × 33 = *experiência de cinema*', 'Por trinta e três, para experiência de cinema.', salaM],
  ['A 2,5 m: de *60" a 82"*', 'A dois metros e meio, de sessenta a oitenta e duas polegadas.', salaC],
  ['Compare as TVs no *Qual Levar*', 'Compare os modelos de cada tamanho no Qual Levar. Link na bio.', compra]
];
await video('v1-tamanho-narrado', roteiroTamanho.map(([t, , img], k) => cenaFoto(img, t, k, roteiroTamanho.length)), roteiroTamanho.map(r => r[1]));
await video('v2-tamanho-sem-narracao', roteiroTamanho.map(([t, , img], k) => cenaFoto(img, t, k, roteiroTamanho.length)), null);
const chip = (txt, p) => p ? `<div class="card a" style="position:absolute;left:64px;right:64px;top:300px;padding:28px 32px;animation-delay:.3s"><span class="mini" style="font-size:22px;text-transform:uppercase;letter-spacing:.06em">${esc(txt)}</span><b class="A" style="display:block;font-size:44px;font-weight:780;margin-top:6px">${esc(nomeComercial(p))}</b><span class="mini">${esc(p.modelo_ui)}</span></div>` : '';
const duelo = [
  ['OLED ou Mini LED: *qual combina com sua sala?*', 'O L E D ou Mini LED? Depende da luz da sua sala.', salaMin, ''],
  ['Sala escura e filmes: *OLED*', 'Para filmes no escuro, O L E D: cada ponto apaga sozinho e o preto é perfeito.', salaMin, chip('Escolha OLED de 55" no site', picks.oled)],
  ['Sala clara e esporte: *Mini LED*', 'Em sala clara, Mini LED: brilha muito mais e segura bem o contraste.', salaC, chip('Escolha Mini LED de 55" no site', picks.mini)],
  ['Veja os modelos no *Qual Levar*', 'Veja os modelos de cada tecnologia no Qual Levar. Link na bio.', compra, '']
];
await video('v3-duelo-narrado', duelo.map(([t, , img, ex], k) => cenaFoto(img, t, k, duelo.length, ex)), duelo.map(r => r[1]));
fs.writeFileSync(path.join(SAIDA, 'fontes.json'), JSON.stringify({ fotos: 'src/marketing/fotos.json (Pexels)', produtos: DADOS, escolhas: Object.fromEntries(Object.entries(picks).map(([k, p]) => [k, p ? `${p.marca} ${p.modelo_ui}` : null])), voz: VOZ ? 'Piper pt_BR-faber-medium (MIT; dados CC0)' : 'sem voz' }, null, 1));
