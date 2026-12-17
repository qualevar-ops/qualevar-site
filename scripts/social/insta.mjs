// Instagram do Qual Levar — linha visual 3: fotos reais e autorizadas, perguntas, comparações e pouco texto.
// Gera o lote inicial definido em src/marketing/instagram.json: posts (carrossel 1080×1350), Reels narrados
// (1080×1920), capas de destaque (1080×1920 com ícone central) e uma prévia do feed.
//   node scripts/social/insta.mjs [--saida content/social/instagram] [--voz modelo.onnx] [--so-posts]
// Fotos de produto: só da imagem oficial do anúncio no feed da loja parceira (Awin), casada pelo EAN.
// Fotos de ambiente: banco Pexels (licença comercial), nunca para representar um modelo específico.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { COR, LOGO, FONTES } from './marca.mjs';
import { inspecionar } from '../../src/marketing/qc-visual.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const SAIDA = arg('saida', 'content/social/instagram'), VOZ = arg('voz', ''), SO_POSTS = !!arg('so-posts'), FORCAR = !!arg('forcar');
// Cada peça guarda o hash do seu roteiro: só é refeita quando o roteiro muda (ou com --forcar).
// O hash inclui a identidade visual (marca.mjs) e este gerador: mudar logo, cores ou layout refaz todas as peças.
const VISUAL = createHash('sha1').update(fs.readFileSync('scripts/social/marca.mjs') + fs.readFileSync(new URL(import.meta.url))).digest('hex');
const hash = o => createHash('sha1').update(JSON.stringify(o) + (VOZ ? 'v' : '') + VISUAL).digest('hex').slice(0, 12);
const pronta = (dir, h, arq) => !FORCAR && fs.existsSync(path.join(dir, arq)) && fs.existsSync(path.join(dir, '.hash')) && fs.readFileSync(path.join(dir, '.hash'), 'utf8') === h;
const SPEC = JSON.parse(fs.readFileSync('src/marketing/instagram.json', 'utf8'));
const FOTOS = JSON.parse(fs.readFileSync('src/marketing/fotos.json', 'utf8')).fotos;
const OFERTAS = fs.existsSync('data/ofertas/ofertas.json') ? JSON.parse(fs.readFileSync('data/ofertas/ofertas.json', 'utf8')).ofertas : [];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const realce = t => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
fs.mkdirSync(SAIDA, { recursive: true });
const cache = '.cache/insta'; fs.mkdirSync(cache, { recursive: true });
const fontesUsadas = { ambiente: new Set(), produtos: [] };

async function baixar(url, arq) {
  if (fs.existsSync(arq)) return true;
  try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) return false; fs.writeFileSync(arq, Buffer.from(await r.arrayBuffer())); return true; } catch { return false; }
}
const dataUri = arq => `data:image/jpeg;base64,${fs.readFileSync(arq).toString('base64')}`;
async function amb(chave) {
  const f = FOTOS[chave]; if (!f) throw new Error('foto de ambiente desconhecida: ' + chave);
  const arq = path.join(cache, `pexels-${f.pexels}.jpg`);
  const ok = await baixar(`https://images.pexels.com/photos/${f.pexels}/pexels-photo-${f.pexels}.jpeg?auto=compress&cs=tinysrgb&w=1600`, arq);
  fontesUsadas.ambiente.add(`Pexels ${f.pexels} (${f.mostra})`);
  return ok ? dataUri(arq) : '';
}
async function prod(ean) {
  const o = OFERTAS.find(x => String(x.ean).replace(/^0+/, '') === String(ean).replace(/^0+/, '') && x.imagem);
  if (!o) { console.warn('sem oferta com foto para EAN', ean); return null; }
  const arq = path.join(cache, `p-${ean}.jpg`);
  const ok = await baixar(o.imagem.replace(/^http:/, 'https:'), arq) || await baixar(o.imagem, arq);
  if (!ok) { console.warn('foto indisponível', ean); return null; }
  fontesUsadas.produtos.push({ ean, nome: o.nome, loja: o.loja, imagem: o.imagem });
  return { img: dataUri(arq), loja: o.loja, nome: o.nome };
}

// ---------- estilo ----------
const CSS = (h) => `${FONTES()}*{box-sizing:border-box;margin:0}body{width:1080px;height:${h}px;overflow:hidden;font-family:I;color:${COR.tinta};-webkit-font-smoothing:antialiased}
h1,h2,h3,.A{font-family:A;font-stretch:108%;letter-spacing:-.025em;line-height:1.02;text-wrap:balance}em{font-style:normal;color:${COR.amarelo}}.s[style*="${COR.amarelo}"] em{color:inherit;background:linear-gradient(transparent 60%,#ffffffcc 60%)}.s[style*="${COR.suave}"] em{color:inherit;background:linear-gradient(transparent 60%,${COR.amarelo} 60%)}
.s{position:absolute;inset:0;overflow:hidden}.foto{position:absolute;inset:0;background-size:cover;background-position:center}
.grad{position:absolute;inset:0;background:linear-gradient(180deg,#0E172600 25%,#0E1726E0 68%,#0E1726 100%)}.gradtop{position:absolute;inset:0;background:linear-gradient(180deg,#0E1726B3 0%,#0E172600 30%)}
.marca{position:absolute;left:60px;top:54px;display:flex;align-items:center;gap:12px;color:#fff;font:800 30px A;font-stretch:112%;z-index:4}.marca.esc{color:${COR.tinta}}
.pill{display:inline-flex;align-items:center;gap:10px;background:${COR.amarelo};color:${COR.tinta};font:800 24px/1 A;font-stretch:112%;letter-spacing:.06em;text-transform:uppercase;padding:14px 22px;border-radius:999px}
.pg{position:absolute;right:60px;top:60px;font:700 24px A;color:#fff;background:#0E172680;padding:8px 16px;border-radius:999px;z-index:4}.pg.esc{color:${COR.tinta};background:#0E172612}
.prod{background:#fff;border-radius:34px;display:grid;place-items:center;overflow:hidden}.prod img{width:86%;height:86%;object-fit:contain}
.nome{font:800 36px/1.1 A;font-stretch:106%}.det{font:500 26px/1.35 I;color:${COR.mudo}}.fonte{position:absolute;left:60px;right:60px;bottom:34px;font:500 19px I;color:#9AA3B5}
.vs{width:96px;height:96px;border-radius:50%;background:${COR.amarelo};display:grid;place-items:center;font:900 36px A;box-shadow:0 10px 30px #0E172640}
.lista div{display:flex;gap:20px;align-items:flex-start;padding:22px 0;border-top:2px solid #ffffff22;font:600 38px/1.25 I}.lista div:first-child{border-top:0}
.n{flex:none;width:58px;height:58px;border-radius:18px;background:${COR.amarelo};color:${COR.tinta};display:grid;place-items:center;font:900 30px A}
.leg{position:absolute;left:60px;right:60px;bottom:330px;color:#fff;z-index:3}.leg .t{display:inline;background:${COR.tinta};box-decoration-break:clone;-webkit-box-decoration-break:clone;padding:8px 18px;font:800 66px/1.34 A;font-stretch:106%}
.prog{position:absolute;top:150px;left:60px;right:60px;display:flex;gap:10px;z-index:5}.prog i{flex:1;height:8px;border-radius:4px;background:#ffffff55}.prog i.on{background:#fff}
@keyframes kb{from{transform:scale(1.02)}to{transform:scale(1.14) translate(-2%,-2%)}}@keyframes up{from{opacity:0;transform:translateY(46px)}to{opacity:1;transform:none}}@keyframes pop{from{opacity:0;transform:scale(.85)}to{opacity:1;transform:none}}
.anim .kb{animation:kb 7s linear both}.anim .a{animation:up .7s cubic-bezier(.2,.8,.2,1) both}.anim .p{animation:pop .6s cubic-bezier(.2,.8,.2,1) both}`;
const pagina = (corpo, h, anim) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS(h)}</style></head><body class="${anim ? 'anim' : ''}">${corpo}</body></html>`;
const marca = (esc = false) => `<div class="marca${esc ? ' esc' : ''}">${LOGO(52)} Qual Levar</div>`;
const pg = (i, n, esc = false) => n > 1 ? `<div class="pg${esc ? ' esc' : ''}">${i}/${n}</div>` : '';

// ---------- slides ----------
const S = {
  // Capa com foto de ambiente e pergunta.
  async capa(s, i, n) {
    return `<div class="s"><div class="foto" style="background-image:url(${await amb(s.foto)})"></div><div class="grad"></div><div class="gradtop"></div>${marca()}${pg(i, n)}
      <div style="position:absolute;left:60px;right:60px;bottom:96px;color:#fff">${s.selo ? `<span class="pill">${esc(s.selo)}</span>` : ''}<h1 style="font-size:${s.tam || 104}px;font-weight:840;margin:26px 0 20px">${realce(s.titulo)}</h1>${s.texto ? `<p style="font-size:36px;line-height:1.3;color:#DCE3F0">${realce(s.texto)}</p>` : ''}${s.arraste ? `<p style="margin-top:28px;font:800 28px A;color:${COR.amarelo}">Arraste para o lado →</p>` : ''}</div></div>`;
  },
  // Dois produtos reais lado a lado ("Qual você levaria?").
  async duelo(s, i, n) {
    const a = await prod(s.a.ean), b = await prod(s.b.ean);
    const lado = (p, x, cor) => `<div style="display:flex;flex-direction:column;gap:18px"><div class="prod p" style="height:470px">${p ? `<img src="${p.img}">` : ''}</div><span class="pill" style="align-self:flex-start;background:${cor};${cor === COR.tinta ? 'color:#fff' : ''}">${esc(x.rotulo)}</span><b class="nome">${esc(x.nome)}</b><span class="det">${realce(x.det)}</span></div>`;
    return `<div class="s" style="background:${COR.suave}">${marca(true)}${pg(i, n, true)}<h1 style="position:absolute;left:60px;right:60px;top:150px;font-size:76px;font-weight:840">${realce(s.titulo)}</h1>
      <div style="position:absolute;left:60px;right:60px;top:${s.titulo.length > 28 ? 370 : 290}px;display:grid;grid-template-columns:1fr 1fr;gap:36px">${lado(a, s.a, COR.amarelo)}${lado(b, s.b, COR.tinta)}</div>
      <div class="vs" style="position:absolute;left:492px;top:${(s.titulo.length > 28 ? 370 : 290) + 190}px">VS</div><div class="fonte">${esc(s.fonte || `Fotos: anúncios ${[a?.loja, b?.loja].filter(Boolean)[0] || 'da loja parceira'} · características do nome oficial do produto`)}</div></div>`;
  },
  // Um produto em destaque com pontos.
  async produto(s, i, n) {
    const p = await prod(s.ean);
    return `<div class="s" style="background:${COR.tinta}">${marca()}${pg(i, n)}<div class="prod" style="position:absolute;left:60px;right:60px;top:140px;height:560px">${p ? `<img src="${p.img}">` : ''}</div>
      <div style="position:absolute;left:60px;right:60px;top:740px;color:#fff"><span class="pill">${esc(s.selo)}</span><h2 style="font-size:58px;font-weight:820;margin:22px 0 18px">${realce(s.titulo)}</h2><div class="lista">${s.pontos.map(t => `<div style="font-size:32px;padding:14px 0"><span style="color:${COR.amarelo};font:900 32px A">✓</span>${realce(t)}</div>`).join('')}</div></div>
      <div class="fonte">${esc(`Foto: anúncio ${p?.loja || 'da loja parceira'}`)}</div></div>`;
  },
  // Lista numerada sobre fundo escuro (erros, dicas, recursos dispensáveis).
  async lista(s, i, n) {
    const bg = s.foto ? await amb(s.foto) : '';
    return `<div class="s" style="background:${COR.tinta}">${bg ? `<div class="foto" style="background-image:url(${bg});opacity:.28"></div>` : ''}${marca()}${pg(i, n)}
      <div style="position:absolute;left:60px;right:60px;top:50%;transform:translateY(-50%);color:#fff"><h2 style="font-size:66px;font-weight:840;margin-bottom:34px">${realce(s.titulo)}</h2><div class="lista">${s.itens.map((t, k) => `<div><span class="n">${s.icone === 'x' ? '✕' : k + 1}</span><span>${realce(t)}</span></div>`).join('')}</div></div>${s.rodape ? `<div class="fonte" style="color:#C9D1E0;font-size:24px">${realce(s.rodape)}</div>` : ''}</div>`;
  },
  // Frase forte, sem foto (bom para pergunta ou "vale a diferença?").
  async frase(s, i, n) {
    return `<div class="s" style="background:${s.fundo === 'amarelo' ? COR.amarelo : COR.tinta}">${marca(s.fundo === 'amarelo')}${pg(i, n, s.fundo === 'amarelo')}
      <div style="position:absolute;left:60px;right:60px;top:50%;transform:translateY(-50%);color:${s.fundo === 'amarelo' ? COR.tinta : '#fff'}"><h1 style="font-size:${s.tam || 96}px;font-weight:840">${realce(s.titulo)}</h1>${s.texto ? `<p style="font-size:38px;line-height:1.32;margin-top:28px;${s.fundo === 'amarelo' ? '' : 'color:#DCE3F0'}">${realce(s.texto)}</p>` : ''}</div></div>`;
  },
  // Duas colunas de comparação com fotos de ambiente.
  async versus(s, i, n) {
    const fa = await amb(s.a.foto), fb = await amb(s.b.foto);
    const col = (x, f, left) => `<div style="position:absolute;top:0;${left ? 'left:0' : 'right:0'};width:540px;height:700px;background:url(${f}) center/cover"></div><div style="position:absolute;top:0;${left ? 'left:0' : 'right:0'};width:540px;height:700px;background:linear-gradient(180deg,#0E172600 40%,#0E1726D9)"></div><div style="position:absolute;top:520px;${left ? 'left:44px' : 'left:584px'};color:#fff"><span class="pill" ${left ? '' : 'style="background:#fff"'}>${esc(x.selo)}</span><h2 style="font-size:84px;font-weight:840;margin-top:12px">${esc(x.nome)}</h2></div>`;
    return `<div class="s" style="background:#fff">${col(s.a, fa, true)}${col(s.b, fb, false)}<div class="vs" style="position:absolute;left:492px;top:300px">VS</div>${marca()}${pg(i, n)}
      <div style="position:absolute;left:60px;right:60px;top:740px">${s.linhas.map((r, k) => `<div style="display:grid;grid-template-columns:200px 1fr 1fr;gap:22px;padding:20px 0;${k ? `border-top:2px solid ${COR.linha};` : ''}font-size:31px;line-height:1.25"><b style="font:800 24px A;letter-spacing:.06em;text-transform:uppercase;color:${COR.mudo};padding-top:6px">${esc(r[0])}</b><span>${realce(r[1])}</span><span>${realce(r[2])}</span></div>`).join('')}</div></div>`;
  },
  // Passo a passo (como funciona).
  async passos(s, i, n) {
    return `<div class="s" style="background:${COR.suave}">${marca(true)}${pg(i, n, true)}<h2 style="position:absolute;left:60px;right:60px;top:170px;font-size:70px;font-weight:840">${realce(s.titulo)}</h2>
      <div style="position:absolute;left:60px;right:60px;top:${s.titulo.length > 30 ? 400 : 330}px;display:flex;flex-direction:column;gap:30px">${s.itens.map((t, k) => `<div style="background:#fff;border-radius:28px;padding:40px 40px;display:flex;gap:24px;align-items:center;box-shadow:0 10px 30px #0E17260F"><span class="n" style="width:72px;height:72px;font-size:36px">${k + 1}</span><div><b class="A" style="font-size:46px;font-weight:800">${esc(t[0])}</b><p class="det" style="font-size:32px;margin-top:6px">${realce(t[1])}</p></div></div>`).join('')}</div></div>`;
  },
  // Fechamento com chamada.
  async cta(s, i, n) {
    return `<div class="s" style="background:${COR.amarelo}">${marca(true)}${pg(i, n, true)}<div style="position:absolute;left:60px;right:60px;top:50%;transform:translateY(-50%)"><h1 style="font-size:92px;font-weight:840">${realce(s.titulo)}</h1><p style="font-size:38px;line-height:1.3;margin-top:26px">${realce(s.texto || '')}</p>
      <div style="display:inline-flex;align-items:center;gap:16px;margin-top:40px;background:${COR.tinta};color:#fff;border-radius:999px;padding:22px 36px;font:800 34px A">${LOGO(42)} qualevar.com.br</div></div></div>`;
  },
};

// ---------- render ----------
async function posts(b) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  const prev = [];
  for (const post of SPEC.posts) {
    const dir = path.join(SAIDA, 'posts', post.id); fs.mkdirSync(dir, { recursive: true });
    const h = hash({ post, qc: 'v1-2026-12-14' }); // muda quando o template ou o controle visual mudam: força nova renderização
    if (pronta(dir, h, 'slide-01.png')) { prev.push({ id: post.id, arq: path.join(dir, 'slide-01.png'), fixado: post.fixado }); continue; }
    const qcPost = { gerado_em: new Date().toISOString(), slides: {} };
    for (const [k, s] of post.slides.entries()) {
      const html = await S[s.tipo](s, k + 1, post.slides.length);
      await p.setContent(pagina(html, 1350, false)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
      // Controle de qualidade visual antes de gerar a imagem (erros bloqueiam a publicação no publicar.mjs).
      const qc = await inspecionar(p, { w: 1080, h: 1350, capa: !k }); qcPost.slides[k + 1] = qc;
      if (qc.erros.length) console.log('::warning::QC ' + post.id + ' slide ' + (k + 1) + ': ' + qc.erros.join('; '));
      const arq = path.join(dir, `slide-${String(k + 1).padStart(2, '0')}.png`); await p.screenshot({ path: arq });
      if (!k) prev.push({ id: post.id, arq, fixado: post.fixado });
    }
    fs.writeFileSync(path.join(dir, 'qc.json'), JSON.stringify(qcPost, null, 1));
    fs.writeFileSync(path.join(dir, 'legenda.txt'), `${post.legenda}\n\n${post.link ? `🔗 Link na bio (${post.link})\n\n` : ''}${(post.hashtags || SPEC.hashtags_base).join(' ')}\n`);
    fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ id: post.id, formato: post.formato, fixado: !!post.fixado, slides: post.slides.length, link: post.link ? `https://qualevar.com.br${post.link}${post.link.includes('?') ? '&' : '?'}utm_source=instagram&utm_medium=social&utm_campaign=${post.id}` : null, legenda: post.legenda, hashtags: post.hashtags || SPEC.hashtags_base }, null, 1));
    fs.writeFileSync(path.join(dir, '.hash'), h);
    console.log('✓ post', post.id, post.slides.length, 'slides');
  }
  // Prévia do feed: fixados primeiro, depois os demais (3 colunas, proporção 4:5 do grid atual).
  const ordem = [...prev.filter(x => x.fixado), ...prev.filter(x => !x.fixado).reverse()];
  const cel = ordem.map(x => `<div style="position:relative;aspect-ratio:4/5;background:url(data:image/png;base64,${fs.readFileSync(x.arq).toString('base64')}) center/cover">${x.fixado ? `<span style="position:absolute;right:10px;top:10px;font:700 18px I;color:#fff;background:#0008;padding:4px 10px;border-radius:8px">fixado</span>` : ''}</div>`).join('');
  await p.setViewportSize({ width: 1080, height: 1800 });
  await p.setContent(`<!doctype html><html><head><style>${FONTES()}body{margin:0;width:1080px;font-family:I;background:#fff}</style></head><body><div style="display:flex;gap:40px;align-items:center;padding:40px 40px 24px"><div style="width:170px;height:170px;border-radius:50%;overflow:hidden">${LOGO(170)}</div><div><b style="font:800 34px A">qualevar</b><p style="font:600 26px I;margin:6px 0">Qual Levar | Compare antes de comprar</p><p style="font:400 24px/1.4 I;color:#333">🛒 Na dúvida sobre o que comprar?<br>🔍 Compare produtos e descubra o que vale a pena.<br>👇 Escolha melhor, sem complicação.</p></div></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px">${cel}</div></body></html>`);
  await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(SAIDA, 'previa-feed.png'), fullPage: true });
  await p.close();
}

async function destaques(b) {
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); const dir = path.join(SAIDA, 'destaques'); fs.mkdirSync(dir, { recursive: true });
  for (const d of SPEC.destaques) {
    await p.setContent(pagina(`<div class="s" style="background:${d.fundo === 'escuro' ? COR.tinta : COR.amarelo}"><div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:520px;height:520px;border-radius:50%;background:${d.fundo === 'escuro' ? COR.amarelo : COR.tinta};display:grid;place-items:center"><svg width="300" height="300" viewBox="0 0 24 24" fill="none" stroke="${d.fundo === 'escuro' ? COR.tinta : COR.amarelo}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d.svg}</svg></div><p style="position:absolute;left:0;right:0;top:1360px;text-align:center;font:800 64px A;color:${d.fundo === 'escuro' ? '#fff' : COR.tinta}">${esc(d.nome)}</p></div>`, 1920, false));
    await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: path.join(dir, `${d.id}.png`) });
  }
  await p.close(); console.log('✓ capas de destaque', SPEC.destaques.length);
}

// Reels: cenas com foto (ambiente ou produto), legenda grande, barra de progresso e narração Piper.
async function reel(b, r) {
  const dir = path.join(SAIDA, 'reels', r.id), q = path.join(dir, '.q'), h = hash({ r, capa: 'v2-2026-12-14' });
  if (pronta(dir, h, 'reel.mp4')) return;
  fs.mkdirSync(q, { recursive: true });
  const cenas = []; let fundo0 = '';
  for (const [k, c] of r.cenas.entries()) {
    let fundo;
    if (c.ean) { const pr = await prod(c.ean); fundo = `<div class="s" style="background:${COR.suave}"></div><div class="prod p" style="position:absolute;left:90px;right:90px;top:330px;height:820px">${pr ? `<img src="${pr.img}">` : ''}</div>`; }
    else fundo = `<div class="foto kb" style="background-image:url(${await amb(c.foto)})"></div><div class="grad"></div>`;
    if (!k) fundo0 = fundo;
    cenas.push(`<div class="cena" style="display:none"><div class="s">${fundo}<div class="gradtop"></div><div class="prog">${r.cenas.map((_, j) => `<i class="${j <= k ? 'on' : ''}"></i>`).join('')}</div><div class="marca" style="top:66px">${LOGO(52)} Qual Levar</div><div class="leg"><span class="t a">${realce(c.texto)}</span></div></div></div>`);
  }
  let dur = r.cenas.map(c => c.seg || 3.2), audio = null;
  if (VOZ) {
    fs.writeFileSync(path.join(dir, 'falas.json'), JSON.stringify(r.cenas.map(c => c.fala)));
    execFileSync('python3', ['scripts/social/narrar.py', VOZ, path.join(dir, 'falas.json'), path.join(dir, '.voz')], { stdio: 'inherit' });
    const d = JSON.parse(fs.readFileSync(path.join(dir, '.voz', 'duracoes.json'), 'utf8')); dur = d.map(x => Math.max(2.4, x + 0.45));
    const parts = d.map((x, i) => { const o = path.join(dir, '.voz', `p${i}.wav`); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, '.voz', `fala-${String(i + 1).padStart(2, '0')}.wav`), '-af', `apad=whole_dur=${dur[i]}`, '-ar', '44100', '-ac', '1', o]); return o; });
    fs.writeFileSync(path.join(dir, '.voz', 'cat.txt'), parts.map(p => `file '${path.resolve(p)}'`).join('\n') + '\n'); audio = path.join(dir, '.voz', 'trilha.wav');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, '.voz', 'cat.txt'), audio]);
  }
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.setContent(pagina(cenas.join(''), 1920, true)); await p.evaluate(() => document.fonts.ready);
  let n = 0;
  for (let k = 0; k < cenas.length; k++) {
    await p.evaluate(k => document.querySelectorAll('.cena').forEach((c, j) => c.style.display = j === k ? 'block' : 'none'), k);
    for (let f = 0; f < Math.round(dur[k] * 30); f++) { await p.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), f / 30 * 1000); await p.screenshot({ path: path.join(q, `${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 86 }); }
  }
  await p.close();
  const args = ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(q, '%05d.jpg')];
  if (audio) args.push('-i', audio); else args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo');
  args.push('-shortest', '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', path.join(dir, 'reel.mp4'));
  execFileSync('ffmpeg', args);
  // Capa própria do Reel (não um quadro do vídeo): título grande centrado dentro do recorte 3:4 da grade,
  // logo dentro da área visível e sem barras de progresso. Passa pelo controle visual antes de virar capa.jpg.
  const tituloCapa = r.capa || r.cenas[0].texto, pc = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await pc.setContent(pagina(`<div class="s">${fundo0}<div style="position:absolute;inset:0;background:#0E1726C7;z-index:2"></div><div class="marca" style="top:300px;left:50%;transform:translateX(-50%)">${LOGO(64)} Qual Levar</div><div style="position:absolute;left:90px;right:90px;top:50%;transform:translateY(-50%);z-index:3;text-align:center;color:#fff;font:800 ${tituloCapa.length > 60 ? 84 : 100}px/1.1 A;font-stretch:106%">${realce(tituloCapa)}</div><div style="position:absolute;left:0;right:0;bottom:300px;z-index:3;text-align:center;color:${COR.amarelo};font:800 40px A">Na dúvida, compare.</div></div>`, 1920, true));
  await pc.evaluate(() => document.fonts.ready); await pc.evaluate(() => document.getAnimations().forEach(a => a.finish()));
  const qcCapa = await inspecionar(pc, { w: 1080, h: 1920, capa: true });
  if (qcCapa.erros.length) console.log(`::warning::QC capa do reel ${r.id}: ${qcCapa.erros.join('; ')}`);
  fs.writeFileSync(path.join(dir, 'qc.json'), JSON.stringify({ gerado_em: new Date().toISOString(), slides: { capa: qcCapa } }, null, 1));
  await pc.screenshot({ path: path.join(dir, 'capa.jpg'), type: 'jpeg', quality: 90 }); await pc.close();
  fs.writeFileSync(path.join(dir, '.hash'), h);
  fs.rmSync(q, { recursive: true }); fs.rmSync(path.join(dir, '.voz'), { recursive: true, force: true });
  fs.writeFileSync(path.join(dir, 'legenda.txt'), `${r.legenda}\n\n${(r.hashtags || SPEC.hashtags_base).join(' ')}\n`);
  fs.writeFileSync(path.join(dir, 'roteiro.json'), JSON.stringify({ id: r.id, gancho: r.cenas[0].texto, duracao_s: +dur.reduce((a, x) => a + x, 0).toFixed(1), narrado: !!audio, cenas: r.cenas }, null, 1));
  console.log(`✓ reel ${r.id}: ${dur.reduce((a, x) => a + x, 0).toFixed(1)} s${audio ? ', narrado' : ''}`);
}

// Galeria para revisão (servida em /social/instagram/, fora do índice de busca).
function galeria() {
  const ps = SPEC.posts.map(p => { const dir = `posts/${p.id}`, n = p.slides.length; return `<section><h2>${p.fixado ? '📌 ' : ''}${esc(p.id)} <small>${esc(p.formato)}</small></h2><div class="row">${Array.from({ length: n }, (_, k) => `<img src="${dir}/slide-${String(k + 1).padStart(2, '0')}.png" loading="lazy">`).join('')}</div><pre>${esc(fs.readFileSync(path.join(SAIDA, dir, 'legenda.txt'), 'utf8'))}</pre></section>`; }).join('');
  const rs = SO_POSTS ? '' : SPEC.reels.map(r => `<section><h2>Reel: ${esc(r.id)}</h2><video src="reels/${r.id}/reel.mp4" controls preload="none" poster="reels/${r.id}/capa.jpg"></video><pre>${esc(fs.readFileSync(path.join(SAIDA, 'reels', r.id, 'legenda.txt'), 'utf8'))}</pre></section>`).join('');
  const ds = SPEC.destaques.map(d => `<figure><img src="destaques/${d.id}.png" style="width:120px;border-radius:50%;aspect-ratio:1;object-fit:cover"><figcaption>${esc(d.nome)}</figcaption></figure>`).join('');
  fs.writeFileSync(path.join(SAIDA, 'index.html'), `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Instagram — lote inicial</title><style>body{font-family:system-ui;margin:24px;background:#f3f5fa;color:#0e1726}section{background:#fff;border-radius:16px;padding:16px;margin:16px 0}.row{display:flex;gap:8px;overflow-x:auto}.row img{height:420px;border-radius:8px}video{height:560px;border-radius:12px}pre{white-space:pre-wrap;font:14px/1.45 system-ui;color:#333}small{color:#888;font-weight:400}.ds{display:flex;gap:18px;flex-wrap:wrap}figure{margin:0;text-align:center}</style></head><body><h1>Instagram @qualevar — lote inicial</h1><p><a href="previa-feed.png">Prévia do feed</a> · gerado em ${new Date().toISOString().slice(0, 10)}</p><h2>Destaques</h2><div class="ds">${ds}</div>${ps}${rs}</body></html>`);
}

const b = await chromium.launch();
await posts(b); await destaques(b);
if (!SO_POSTS) for (const r of SPEC.reels) await reel(b, r);
await b.close();
galeria();
fs.writeFileSync(path.join(SAIDA, 'fontes.json'), JSON.stringify({ ambiente: [...fontesUsadas.ambiente], produtos: fontesUsadas.produtos, voz: VOZ ? 'Piper pt_BR-faber-medium (MIT; dados CC0)' : 'sem narração', regra: 'Foto de produto só do anúncio oficial no feed da loja parceira, casada pelo EAN; ambiente do Pexels nunca representa modelo específico.' }, null, 1));
console.log('pronto:', SAIDA);
