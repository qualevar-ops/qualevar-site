// Regressão visual do site renderizado (Playwright). Abre as páginas em várias larguras e procura:
// rolagem horizontal, elementos fora da tela, conteúdo saindo dos cards, cards/colunas espremidos,
// irmãos sobrepostos em grades e textos cortados. Salva capturas de página inteira para comparação.
//   BASE=https://qualevar.com.br node tests/visual/verificar.mjs [saida]
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const BASE = (process.env.BASE || 'https://qualevar.com.br').replace(/\/$/, '');
const OUT = process.argv[2] || 'visual-out';
const LARGURAS = (process.env.LARGURAS || '360,390,430,768,1024,1280,1440,1920,2560').split(',').map(Number);
// Zoom do navegador: numa janela de 1440 px, zoom z = viewport de 1440/z px CSS com densidade z (é o que o Chrome faz).
// Também no celular de 390 px (texto maior nas configurações de acessibilidade).
const ZOOMS = (process.env.ZOOMS ?? '0.8,1.25,1.5').split(',').filter(Boolean).map(Number);
const CONFIGS = [...LARGURAS.map(w => ({ rotulo: `${w}`, w, dsf: 1, mob: w < 768 })),
  ...ZOOMS.flatMap(z => [{ rotulo: `1440z${z}`, w: Math.round(1440 / z), dsf: z, mob: false }, { rotulo: `390z${z}`, w: Math.round(390 / z), dsf: z * 3, mob: true }]).filter(c => c.w >= 300)];
fs.mkdirSync(OUT, { recursive: true });

async function paginas(b) {
  const p = await b.newPage();
  const L = ['/', '/televisores/', '/geladeiras/', '/ar-condicionado/', '/lavadoras/', '/micro-ondas/', '/guias/', '/comparativos/', '/buscar/?q=samsung', '/como-funciona/', '/sobre/', '/transparencia/', '/termos/', '/contato/', '/privacidade/',
    '/televisores/escolher/', '/televisores/escolher/?uso=esportes&luz=claro&dist=2.5&pri=fluidez&marcas=sp&orc=3000', '/televisores/marcas/', '/televisores/entenda/',
    '/televisores/modelos/?k=tam.59.84.i&k=hz.d&k=k4.d&k=brilho.d&k=reflexo.d&k=cor.o', '/televisores/modelos/?k=tam.24.32.i&k=hz.i&k=hdmi21.i',
    '/ar-condicionado/escolher/', '/ar-condicionado/escolher/?amb=quarto&area=12&sol=s&pessoas=2&aparelhos=1&horas=8&calor=s&aquecer=n&pri=silencio&tensao=220&marcas=sp&orc=livre', '/ar-condicionado/marcas/', '/ar-condicionado/entenda/',
    '/ar-condicionado/modelos/?k=cap.12000.18000.i&k=classeA.d&k=calor.d&k=ruido.d',
    '/geladeiras/escolher/?pessoas=4&compras=quinzenal&freezer=muito&degelo=s&quedas=s&tensao=220&marcas=sp&orc=livre', '/geladeiras/marcas/',
    '/lavadoras/escolher/?pessoas=4&freq=semanal&secar=pouco&edredom=s&abertura=sp&pri=agua&tensao=127&marcas=sp&orc=livre', '/lavadoras/marcas/',
    '/micro-ondas/escolher/?uso=cozinhar&tamanho=g&tensao=220&marcas=sp&orc=livre', '/lava-e-seca/'];
  try {
    const d = await (await p.request.get(BASE + '/assets/dados/televisores.json')).json();
    const ps = (d.produtos || d).filter(x => x.rec !== false);
    const comFoto = ps.find(x => x.imagem), sem = ps.find(x => !x.imagem);
    for (const x of [comFoto, sem]) if (x) L.push(`/televisores/${x.id}/`);
    L.push(`/comparar/?c=televisores&ids=${ps.slice(0, 3).map(x => x.id).join(',')}`);
    L.push('/televisores/selecao/para-videogame/');
  } catch { }
  try {
    const h = await (await p.request.get(BASE + '/guias/')).text(); const g = h.match(/href="(\/guias\/[a-z0-9-]+\/)"/); if (g) L.push(g[1]);
    const c = await (await p.request.get(BASE + '/comparativos/')).text(); const k = c.match(/href="(\/comparativos\/[a-z0-9-]+\/)"/); if (k) L.push(k[1]);
  } catch { }
  await p.close(); return [...new Set(L)];
}

// Roda dentro da página: devolve a lista de problemas encontrados.
const inspecionar = () => {
  const P = [], W = innerWidth, nome = el => (el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')).slice(0, 80);
  const ignorar = el => !!el.closest('.skip,.capa,.lbl,[aria-hidden="true"] *');
  const visivel = el => { if (ignorar(el)) return false; const s = getComputedStyle(el); if (parseFloat(s.fontSize) === 0) return false; if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const dentroDeRolagem = el => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (/(auto|scroll)/.test(s.overflowX)) return true; } return false; };
  const escondido = el => { if (el.checkVisibility && !el.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })) return true; for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (s.display === 'none') return true; if (a.tagName === 'DETAILS' && !a.open && el.closest('summary') == null) return true; } return false; };
  // 1. rolagem horizontal da página
  const sw = document.documentElement.scrollWidth;
  if (sw > W + 1) P.push({ tipo: 'rolagem-horizontal', detalhe: `${sw}px > ${W}px` });
  // 2. elementos fora da tela (à direita ou à esquerda)
  for (const el of document.querySelectorAll('body *')) {
    if (!visivel(el) || dentroDeRolagem(el) || escondido(el) || getComputedStyle(el).position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.right > W + 2 || r.left < -2) { P.push({ tipo: 'fora-da-tela', el: nome(el), detalhe: `${Math.round(r.left)}..${Math.round(r.right)} de ${W}` }); if (P.length > 60) break; }
  }
  // 3. cards: conteúdo saindo e largura mínima; 4. colunas espremidas (texto quebrando palavra a palavra)
  const CARDS = '.dcd,.dgd,.pc,.sel,.trust-g>div,.dh-steps>li,.daj,.desp,.cp,.gd,.q3-i,.crit-i,.dm,.foot-g>div,.menu-p a,.dtabs,.pd-head';
  for (const c of document.querySelectorAll(CARDS)) {
    if (!visivel(c) || escondido(c) || dentroDeRolagem(c) && !c.closest('.dmais')) continue;
    const r = c.getBoundingClientRect();
    if (r.width < 72) P.push({ tipo: 'card-estreito', el: nome(c), detalhe: `${Math.round(r.width)}px` });
    for (const f of c.querySelectorAll('*')) {
      // Conteúdo de <details> fechado não aparece para quem navega: não conta.
      if (!visivel(f) || getComputedStyle(f).position === 'absolute' || f.closest('details:not([open]) > :not(summary)')) continue;
      const q = f.getBoundingClientRect();
      if (q.right > r.right + 2 || q.left < r.left - 2 || q.bottom > r.bottom + 2) { P.push({ tipo: 'conteudo-saindo-do-card', el: nome(c) + ' > ' + nome(f), detalhe: `card ${Math.round(r.left)}..${Math.round(r.right)}, filho ${Math.round(q.left)}..${Math.round(q.right)}` }); break; }
    }
  }
  for (const el of document.querySelectorAll('h1,h2,h3,p,b,small,li,a,span,label,button')) {
    if (!visivel(el) || escondido(el) || el.children.length > 2) continue;
    const emRolagem = dentroDeRolagem(el);
    const t = (el.textContent || '').trim(); if (t.length < 12) continue;
    const r = el.getBoundingClientRect(), lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.3;
    const palavras = t.split(/\s+/).length, linhas = Math.round(r.height / lh);
    if (r.width < (emRolagem ? 70 : 90) && palavras >= 3 && linhas >= palavras * 0.8) P.push({ tipo: 'coluna-espremida', el: nome(el), detalhe: `${Math.round(r.width)}px, ${linhas} linhas para ${palavras} palavras: "${t.slice(0, 40)}"` });
    // texto cortado: conteúdo mais largo que a caixa, sem rolagem nem reticências intencionais
    const s = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 2 && s.overflow === 'hidden' && s.textOverflow !== 'ellipsis' && s.webkitLineClamp === 'none') P.push({ tipo: 'texto-cortado', el: nome(el), detalhe: `"${t.slice(0, 40)}"` });
  }
  // 5. irmãos sobrepostos em grades e linhas flexíveis
  for (const g of document.querySelectorAll('*')) {
    const s = getComputedStyle(g); if (!/(grid|flex)/.test(s.display) || !visivel(g) || dentroDeRolagem(g)) continue;
    const fs_ = [...g.children].filter(x => visivel(x) && !['absolute', 'fixed'].includes(getComputedStyle(x).position));
    for (let i = 0; i < fs_.length; i++) for (let j = i + 1; j < fs_.length; j++) {
      const a = fs_[i].getBoundingClientRect(), b = fs_[j].getBoundingClientRect();
      const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ix > 4 && iy > 4) { P.push({ tipo: 'sobreposicao', el: nome(fs_[i]) + ' × ' + nome(fs_[j]), detalhe: `${Math.round(ix)}×${Math.round(iy)}px` }); if (P.length > 120) return P; }
    }
  }
  // 6. imagens deformadas (proporção exibida diferente da natural, sem object-fit)
  for (const im of document.querySelectorAll('img')) {
    if (!visivel(im) || !im.naturalWidth) continue; const r = im.getBoundingClientRect(), s = getComputedStyle(im);
    if (s.objectFit === 'fill' && Math.abs(r.width / r.height - im.naturalWidth / im.naturalHeight) > 0.08) P.push({ tipo: 'imagem-deformada', el: nome(im), detalhe: im.currentSrc.split('/').pop() });
  }
  return P;
};

const b = await chromium.launch();
const L = await paginas(b), rel = [];
for (const cf of CONFIGS) {
  const w = cf.rotulo;
  const ctx = await b.newContext({ viewport: { width: cf.w, height: cf.mob ? 844 : 900 }, isMobile: cf.mob, hasTouch: cf.mob, deviceScaleFactor: cf.dsf });
  const pg = await ctx.newPage();
  for (const u of L) {
    try {
      await pg.goto(BASE + u, { waitUntil: 'networkidle', timeout: 45000 });
      await pg.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } scrollTo(0, 0); });
      await pg.waitForTimeout(300);
      const P = await pg.evaluate(inspecionar);
      const arq = `${OUT}/${w}${u.replace(/[^a-z0-9]+/gi, '_').replace(/_+$/, '') || '_inicio'}.png`;
      if (cf.dsf <= 1.5) await pg.screenshot({ path: arq, fullPage: true });
      rel.push({ largura: w, pagina: u, problemas: P, captura: arq });
      console.log(`${P.length ? '✗' : '✓'} ${w}px ${u}${P.length ? ' — ' + P.length + ' problema(s)' : ''}`);
      for (const x of P.slice(0, 6)) console.log(`    ${x.tipo}: ${x.el || ''} ${x.detalhe || ''}`);
    } catch (e) { rel.push({ largura: w, pagina: u, problemas: [{ tipo: 'erro-ao-abrir', detalhe: String(e).slice(0, 200) }] }); console.log(`✗ ${w}px ${u} — erro: ${String(e).slice(0, 120)}`); }
  }
  await ctx.close();
}
await b.close();
fs.writeFileSync(`${OUT}/relatorio.json`, JSON.stringify(rel, null, 1));
const tot = rel.reduce((a, r) => a + r.problemas.length, 0);
const md = [`# Verificação visual — ${BASE}`, '', `${L.length} páginas × ${CONFIGS.length} configurações (larguras ${LARGURAS.join(', ')} e zoom ${ZOOMS.map(z => z * 100 + '%').join(', ')}). Problemas: ${tot}.`, '', '| Largura | Página | Problemas |', '| --- | --- | --- |', ...rel.filter(r => r.problemas.length).map(r => `| ${r.largura} | ${r.pagina} | ${[...new Set(r.problemas.map(p => p.tipo + (p.el ? ' (' + p.el + ')' : '')))].slice(0, 4).join('; ')} |`)].join('\n');
fs.writeFileSync(`${OUT}/relatorio.md`, md);
console.log(`\n${tot} problema(s) em ${rel.filter(r => r.problemas.length).length} combinações de página e largura.`);
process.exit(tot ? 1 : 0);
