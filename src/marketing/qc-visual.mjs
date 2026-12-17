// Controle de qualidade visual das peças de redes sociais (14/12/2026).
// Roda dentro do navegador que renderiza a peça (Playwright), antes de gerar a imagem, e mede a composição real:
// texto fora da área segura, texto que ultrapassa a própria caixa, sobreposição, fonte pequena, contraste,
// área vazia demais e recorte da grade do Instagram (3:4). Erros bloqueiam a publicação; avisos ficam registrados.

export const REGRAS = {
  margem: 40,          // px de área segura em cada borda (1080 de largura)
  fonteMin: 24,        // abaixo disso é erro
  fonteBoa: 28,        // abaixo disso é aviso (leitura difícil no celular)
  contrasteMin: 4.5,   // texto comum
  contrasteGrande: 3,  // texto de 40 px ou mais
  ocupacaoMin: 0.42,   // fração da altura ocupada por conteúdo
};

// Função serializada e executada na página. Não pode usar nada de fora dela.
function medir({ w, h, regras, recorte }) {
  const erros = [], avisos = [];
  const lum = c => { const m = c.match(/[\d.]+/g); if (!m) return null; const [r, g, b, a = 1] = m.map(Number); if (a < 0.5) return null; return [r, g, b].map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0); };
  const fundoDe = el => { for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.backgroundImage && cs.backgroundImage !== 'none') return { imagem: true }; const l = lum(cs.backgroundColor); if (l != null) return { l }; } return { l: 1 }; };
  const textos = [];
  for (const el of document.querySelectorAll('body *')) {
    const proprio = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!proprio) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    textos.push({ el, r, fs: parseFloat(cs.fontSize), cor: cs.color, txt: el.textContent.trim().slice(0, 40) });
  }
  const M = regras.margem;
  for (const t of textos) {
    if (t.r.left < M - 1 || t.r.top < M - 1 || t.r.right > w - M + 1 || t.r.bottom > h - M + 1) erros.push(`fora da área segura: "${t.txt}"`);
    if (t.fs < regras.fonteMin) erros.push(`fonte de ${Math.round(t.fs)} px: "${t.txt}"`);
    else if (t.fs < regras.fonteBoa) avisos.push(`fonte de ${Math.round(t.fs)} px: "${t.txt}"`);
    if (t.el.scrollWidth > t.el.clientWidth + 2 && getComputedStyle(t.el).overflow !== 'visible') erros.push(`texto cortado na caixa: "${t.txt}"`);
    const f = fundoDe(t.el), lt = lum(t.cor);
    if (!f.imagem && lt != null) { const c = (Math.max(lt, f.l) + 0.05) / (Math.min(lt, f.l) + 0.05); const min = t.fs >= 40 ? regras.contrasteGrande : regras.contrasteMin; if (c < min) erros.push(`contraste ${c.toFixed(1)}:1: "${t.txt}"`); }
    if (recorte && (t.r.top < recorte.top || t.r.bottom > recorte.bottom || t.r.left < recorte.left || t.r.right > recorte.right) && t.fs >= 40) erros.push(`título fora do recorte da grade: "${t.txt}"`);
  }
  for (let i = 0; i < textos.length; i++) for (let j = i + 1; j < textos.length; j++) {
    const a = textos[i], b = textos[j]; if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (x > 4 && y > 4 && x * y > 0.15 * Math.min(a.r.width * a.r.height, b.r.width * b.r.height)) erros.push(`textos sobrepostos: "${a.txt}" e "${b.txt}"`);
  }
  if (textos.length) {
    const topo = Math.min(...textos.filter(t => t.fs >= 40).map(t => t.r.top), h), base = Math.max(...textos.map(t => t.r.bottom));
    const blocos = [...document.querySelectorAll('img, svg, [style*="background:url"], [style*="background: url"]')].map(e => e.getBoundingClientRect()).filter(r => r.width > w * 0.3);
    const cobre = blocos.some(r => r.height > h * 0.35);
    if (!cobre && (base - Math.min(topo, ...textos.map(t => t.r.top))) / h < regras.ocupacaoMin) avisos.push('composição vazia: o conteúdo ocupa menos de 42% da altura');
  }
  return { erros: [...new Set(erros)], avisos: [...new Set(avisos)] };
}

// Correção automática: reduz em passos de 8% a fonte dos textos que saem da área ou da caixa (nunca abaixo de 28 px).
function corrigirNaPagina({ w, h, margem }) {
  let mexeu = 0;
  for (const el of document.querySelectorAll('h1, h2, h3, p, b, span, div')) {
    const r = el.getBoundingClientRect(); if (!r.width) continue;
    const fora = r.right > w - margem || r.bottom > h - margem || el.scrollWidth > el.clientWidth + 2;
    if (!fora) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize); if (fs <= 28) continue;
    el.style.fontSize = Math.max(28, Math.round(fs * 0.92)) + 'px'; mexeu++;
  }
  return mexeu;
}

export async function inspecionar(page, { w = 1080, h = 1350, capa = false } = {}) {
  // Grade do Instagram: recorte 3:4 centralizado. 4:5 perde ~34 px de cada lado; 9:16 perde 240 px em cima e embaixo.
  const recorte = capa ? (h / w > 1.6 ? { top: 240 + 20, bottom: h - 240 - 20, left: 40, right: w - 40 } : { top: 40, bottom: h - 40, left: (w - h * 0.75) / 2 + 20, right: w - (w - h * 0.75) / 2 - 20 }) : null;
  let qc = await page.evaluate(medir, { w, h, regras: REGRAS, recorte }), tentativas = 0;
  while (qc.erros.some(e => /área segura|cortado|recorte/.test(e)) && tentativas < 3) {
    tentativas++;
    if (!(await page.evaluate(corrigirNaPagina, { w, h, margem: REGRAS.margem }))) break;
    qc = await page.evaluate(medir, { w, h, regras: REGRAS, recorte });
  }
  return { ...qc, corrigido: tentativas > 0 && !qc.erros.length, tentativas };
}
