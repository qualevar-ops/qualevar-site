// Linhas comerciais dos fabricantes, identificadas pelo código do modelo registrado no Inmetro.
// Cada regra tem evidência (página do fabricante ou anúncio com o mesmo código). Código sem regra
// confirmada fica como "linha não identificada": nunca deduzimos a linha por semelhança de nome.
// O nome da linha é posicionamento comercial; a comparação usa só dados medidos (Inmetro).

export const LINHAS = {
  'ar-condicionado': [
    { marca: 'Samsung', re: /^AR\d{2}DYF/, linha: 'WindFree AI', ev: 'https://shop.samsung.com/br/ar-condicionado-split-inverter-windfree-ai-12000-btus-ar12dyfaawknaz/p' },
    { marca: 'Samsung', re: /^AR\d{2}BSE/, linha: 'WindFree Connect', ev: 'https://www.kabum.com.br/produto/395358/ar-condicionado-split-samsung-wind-free-connect-inverter-12000-btus-220v-quente-e-frio-ar12bseaawknaz' },
    { marca: 'Samsung', re: /^AR\d{2}CSE.*BT/, linha: 'WindFree Black Edition', ev: 'https://ushl.samsung.com/br/air-conditioners/wall-mount/ac-black-edition-12000-h-c-220v-f-ar12csecabt' },
    { marca: 'Samsung', re: /^AR\d{2}BVF/, linha: 'WindFree PowerVolt', ev: 'https://www.samsung.com/br/air-conditioners/wall-mount/ar9500t-wind-free-ar09bvfavwknaz' },
    { marca: 'Samsung', re: /^AR50F/, linha: 'Digital Inverter Ultra AI', ev: 'https://www.samsung.com/br/air-conditioners/wall-mount/air-conditioner-split-digital-inverter-ultra-ai-f-ar50f24d1ah/' },
    { marca: 'LG', re: /^S3N?[QW]\d{2}(AA|JA)3/, linha: 'Dual Inverter Voice', ev: 'https://www.lg.com/br/ar-condicionado-residencial/dual-inverter-split/s3-q09aa31b/' },
    { marca: 'Electrolux', re: /^[JY]I\d{2}/, linha: 'Color Adapt', ev: 'https://loja.electrolux.com.br/ar-condicionado-split-electrolux-inverter-12000-btus-color-adapt-frio-ji12f-je12f/p' },
    { marca: 'Electrolux', re: /^NI\d{2}/, linha: 'MaxComfort Full Inverter', ev: 'https://loja.electrolux.com.br/ar-condicionado-split-electrolux-maxcomfort-full-inverter-frio-12-000-btus-ni12f-ne12f/p' },
    { marca: /^(Springer )?Midea$/, re: /^42(AG|MG)V[CQ]I/, linha: 'Xtreme Save Connect', ev: 'https://www.buscape.com.br/ar-condicionado/ar-condicionado-split-hi-wall-midea-xtreme-save-connect-12000-btus-frio-inverter-agvci12m5' },
    { marca: 'Elgin', re: /^(45)?HJ[QF]I\d{2}C2W[BCD]/, linha: 'Eco Inverter II', ev: 'https://www.kabum.com.br/produto/885223/ar-condicionado-split-elgin-hi-wall-eco-inverter-ii-12-000-btu-h-frio-monofasico-branco-45hjfi12c2wc-45hjfe12c2cc-220v' },
    { marca: 'Elgin', re: /^(45)?HJ[QF]I\d{2}C2WG/, linha: 'Eco Inverter III', ev: 'https://www.buscape.com.br/ar-condicionado/ar-condicionado-split-hi-wall-elgin-12000-btus-frio-inverter-eco-iii-hjqe12c2cg-hjqi12c2wg' },
  ],
};

const casa = (m, x) => (m instanceof RegExp ? m.test(x) : m === x);

export function linhaDe(cat, p) {
  const r = (LINHAS[cat] || []).find(l => casa(l.marca, p.marca) && l.re.test(String(p.modelo_ui || '').toUpperCase()));
  return r ? { linha: r.linha, ev: r.ev } : null;
}

const med = v => { const s = [...v].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };

// Resumo por linha com dados medidos e comparáveis de outras marcas (ar-condicionado: IDRS do Inmetro).
export function linhasCategoria(cat, rec) {
  if (cat !== 'ar-condicionado') return [];
  const M = new Map();
  for (const p of rec) {
    const l = linhaDe(cat, p); if (!l) continue;
    const marcaN = p.marca, k = marcaN + '|' + l.linha;
    if (!M.has(k)) M.set(k, { marca: marcaN, linha: l.linha, ev: l.ev, ps: [] });
    M.get(k).ps.push(p);
  }
  // mediana de IDRS do catálogo por capacidade, para comparar cada linha com o mercado nas mesmas capacidades
  const porCap = {}; rec.forEach(p => { if (p.idrs) (porCap[p.btu] ||= []).push(p.idrs); });
  const medCap = Object.fromEntries(Object.entries(porCap).map(([c, v]) => [c, med(v)]));
  const L = [...M.values()].map(x => {
    const ps = x.ps, id = ps.map(p => p.idrs).filter(Boolean);
    const rel = ps.filter(p => p.idrs && medCap[p.btu]).map(p => p.idrs / medCap[p.btu] - 1);
    const caps = [...new Set(ps.map(p => p.btu))].sort((a, b) => a - b);
    return { marca: x.marca, linha: x.linha, ev: x.ev, n: ps.length, caps, qf: ps.filter(p => p.funcao === 'Quente/Frio').length, classeA: ps.filter(p => p.classe === 'A').length,
      idrs: id.length ? [Math.min(...id), Math.max(...id)] : null, idrsMed: med(id), vsMercado: rel.length ? med(rel) : null };
  }).filter(x => x.n >= 2);
  for (const x of L) {
    const nivel = v => v == null ? null : v >= 0.08 ? 'acima' : v <= -0.08 ? 'abaixo' : 'na';
    x.eficiencia = nivel(x.vsMercado);
    const grupo = m => /Midea/.test(m) ? 'Midea' : m;
    x.equivalentes = L.filter(y => grupo(y.marca) !== grupo(x.marca) && nivel(y.vsMercado) === x.eficiencia && y.caps.filter(c => x.caps.includes(c)).length >= 2).map(y => `${y.marca} ${y.linha}`);
  }
  return L.sort((a, b) => a.marca.localeCompare(b.marca) || (b.idrsMed ?? 0) - (a.idrsMed ?? 0));
}
