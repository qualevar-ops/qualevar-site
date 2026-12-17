// Motor genérico de categorias: grupos comparáveis, ordenação pelo critério da categoria,
// títulos legíveis e números formatados. Usado no build (Node) e no navegador.
import { slugify } from './lib.mjs';

export const fmt = (v, casas) => v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', casas == null ? {} : { minimumFractionDigits: casas, maximumFractionDigits: casas });

export function faixaDe(valor, faixa) {
  if (!faixa || valor == null || valor === '') return null;
  const i = faixa.limites.findIndex(l => Number(valor) <= l);
  return faixa.rotulos[i === -1 ? faixa.rotulos.length - 1 : i];
}

// Grupo = produtos que fazem sentido comparar entre si (mesma capacidade, mesmo tipo...).
export function grupoDe(p, perfil) {
  const g = perfil.grupo || {};
  const partes = (g.campos || []).map(c => p[c]);
  if (partes.some(v => v == null || v === '')) return null;
  const faixa = g.faixa ? faixaDe(p[g.faixa.campo], g.faixa) : null;
  if (g.faixa && !faixa) return null;
  const rotulo = rotuloGrupo(p, perfil, faixa);
  return { id: slugify(rotulo), rotulo };
}

export function rotuloGrupo(p, perfil, faixa) {
  const g = perfil.grupo || {};
  const partes = (g.campos || []).map(c => {
    if (c === 'btu') return `${fmt(p.btu)} BTU/h`;
    if (c === 'polegadas') return `${p.polegadas} polegadas`;
    return p[c];
  });
  if (faixa) partes.push(faixa);
  return partes.join(', ');
}

export function titulo(p, perfil) {
  return perfil.titulo.replace(/\{(\w+)\}/g, (_, k) => {
    const v = p[k];
    if (v == null || v === '') return '';
    return typeof v === 'number' ? fmt(v) : v;
  }).replace(/\s+/g, ' ').trim();
}

export function ordenar(ps, perfil) {
  const crit = [[perfil.metrica.campo, perfil.metrica.ordem], ...(perfil.desempate || [])];
  return [...ps].sort((a, b) => {
    for (const [c, o] of crit) {
      const x = a[c], y = b[c];
      const xn = x == null || x === '', yn = y == null || y === '';
      if (xn !== yn) return xn ? 1 : -1;
      if (!xn && x !== y) return o === 'asc' ? x - y : y - x;
    }
    return a.nome.localeCompare(b.nome);
  });
}

export const kwhAno = (p, perfil) => perfil.consumo_kwh_ano && p[perfil.consumo_kwh_ano.campo] ? p[perfil.consumo_kwh_ano.campo] * perfil.consumo_kwh_ano.fator : null;

export const mediana = xs => { const s = xs.filter(x => x != null && x !== '').map(Number).sort((a, b) => a - b); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// Texto curto da métrica principal ("342 kWh/ano", "8,9 L por kg").
export function metricaTxt(p, perfil) {
  const v = p[perfil.metrica.campo];
  if (v == null || v === '') return '';
  const casas = Number.isInteger(v) ? 0 : 1;
  return `${fmt(v, casas)} ${perfil.metrica.unidade}`;
}

// Quanto a mais vale pagar pelo mais eficiente: economia de energia em N anos.
export function economia(pBom, pRef, perfil, tarifa, anos = 5) {
  const a = kwhAno(pBom, perfil), b = kwhAno(pRef, perfil);
  if (a == null || b == null || b <= a) return null;
  return { kwh_ano: b - a, rs_ano: (b - a) * tarifa, rs_periodo: (b - a) * tarifa * anos, anos };
}

// Busca de loja: o código do modelo é o que mais acha o produto exato.
const modeloLimpo = p => String(p.modelo_ui || '').replace(/[_-](IDU|IN|INT|I)$/i, '').replace(/_/g, ' ');
// Termo de busca nas lojas: tipo + marca + tamanho + código. O código do Inmetro nem sempre é o código comercial
// da loja; os termos descritivos garantem resultados da categoria certa quando o código exato não aparece.
export const termoBusca = (p, perfil) => (perfil?.termo_loja || '{marca} {modelo}').replace(/\{(\w+)\}/g, (_, k) => k === 'modelo' ? modeloLimpo(p) : (p[k] == null ? '' : String(p[k]).replace(/\.0$/, ''))).replace(/\s+/g, ' ').trim();
