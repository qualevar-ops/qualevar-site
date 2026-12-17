// Identidade visual das redes sociais do Qual Levar.
// Mesma base do site: tinta azul-marinho, azul de ação, amarelo da etiqueta como marca e realce,
// Archivo nos títulos e Inter no texto (ambas sob licença OFL, livres para uso comercial).
import fs from 'node:fs';

export const COR = { marinho: '#14243B', tinta: '#0E1726', azul: '#2D5BFF', azulEsc: '#1E44D6', azulCl: '#E8EEFF', amarelo: '#FFC83D', amareloCl: '#FFF6DA',
  papel: '#FFFFFF', suave: '#F5F7FB', linha: '#E3E7EF', mudo: '#5B6475', ok: '#0B8A5C', okCl: '#E6F6EF', alerta: '#B25E00', alertaCl: '#FFF3E3' };

export const LOGO = (s = 64) => `<svg width="${s}" height="${s}" viewBox="0 0 130 130"><circle cx="65" cy="65" r="65" fill="#14243B"/><circle cx="62" cy="58.5" r="31.5" fill="none" stroke="#fff" stroke-width="11"/><path d="M72.5 80.5L90.5 99" fill="none" stroke="#fff" stroke-width="10.5" stroke-linecap="round"/><path d="M46.5 58L61 72L96 36" fill="none" stroke="${COR.amarelo}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const b64 = f => fs.readFileSync(f).toString('base64');
export const FONTES = () => `@font-face{font-family:A;src:url(data:font/woff2;base64,${b64('site/assets/fonts/archivo.woff2')}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:I;src:url(data:font/woff2;base64,${b64('site/assets/fonts/inter.woff2')}) format("woff2");font-weight:100 900}`;

// Ícones de linha próprios (sem banco de imagens): usados como apoio visual discreto.
export const ICONE = {
  televisores: '<rect x="14" y="18" width="92" height="56" rx="6"/><path d="M48 84h24M60 74v10"/>',
  geladeiras: '<rect x="36" y="8" width="48" height="104" rx="7"/><path d="M36 44h48M44 22v12M44 56v18"/>',
  lavadoras: '<rect x="26" y="12" width="68" height="96" rx="8"/><circle cx="60" cy="66" r="24"/><circle cx="60" cy="66" r="13"/><path d="M36 28h14"/>',
  'ar-condicionado': '<rect x="10" y="26" width="100" height="40" rx="8"/><path d="M22 54h76M36 80c4 6-4 10 0 16M60 80c4 6-4 10 0 16M84 80c4 6-4 10 0 16"/>',
  'micro-ondas': '<rect x="10" y="24" width="100" height="66" rx="7"/><rect x="20" y="34" width="60" height="46" rx="4"/><path d="M92 38v6M92 54v6M92 70v6"/>',
  geral: '<path d="M18 30h84l-8 58H26z"/><path d="M42 30c0-12 8-20 18-20s18 8 18 20"/><path d="M44 58l10 10 22-22"/>'
};
export const icone = (cat, cor, larg = 420) => `<svg width="${larg}" height="${larg}" viewBox="0 0 120 120" fill="none" stroke="${cor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${ICONE[cat] || ICONE.geral}</svg>`;
