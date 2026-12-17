// Pesquisa semanal de tendências para o calendário dinâmico do Instagram (só fontes públicas):
//  - Google Trends: assuntos em alta no Brasil (RSS público "trending")
//  - Google Notícias: lançamentos e notícias por categoria (RSS de busca)
//  - Sugestões de busca do Google: dúvidas reais por categoria ("vale a pena", "qual escolher")
// Grava content/social/tendencias/AAAA-MM-DD.json e ops/tendencias.md (resumo com ideias de pauta por série).
//   node scripts/social/tendencias.mjs
import fs from 'node:fs';
import path from 'node:path';

const HOJE = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
const CATS = {
  'TV': ['tv', 'smart tv', 'tv oled', 'tv 55'],
  'Geladeira': ['geladeira', 'geladeira frost free'],
  'Lavadora': ['máquina de lavar', 'lava e seca'],
  'Ar-condicionado': ['ar condicionado', 'ar condicionado inverter'],
  'Air fryer': ['air fryer'],
  'Robô aspirador': ['robô aspirador'],
  'Notebook': ['notebook', 'notebook para estudar'],
  'Celular': ['celular', 'smartphone'],
  'Fone': ['fone bluetooth', 'fone com cancelamento de ruído'],
  'Cafeteira': ['cafeteira', 'cafeteira expresso'],
  'Monitor': ['monitor gamer', 'monitor']
};
const PREFIXOS = ['qual', 'melhor', 'vale a pena'];
const SERIE = [
  [/vale a pena|compensa/i, 'Vale a diferença?'],
  [/melhor .* para|para (jogar|estudar|trabalhar|família|casal)/i, 'O melhor para cada perfil'],
  [/qual .* (comprar|escolher)|ou /i, 'Qual você levaria?'],
  [/erro|cuidado|antes de comprar|problema/i, 'Não compre antes de saber disso'],
  [/caro|barato|preço/i, 'Mais caro é melhor?']
];
const txt = async (url) => { try { const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (QualLevar pesquisa de pautas)' }, signal: AbortSignal.timeout(20000) }); return r.ok ? await r.text() : ''; } catch { return ''; } };
const itens = xml => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => {
  const g = t => (m[1].match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)<\\/${t}>`)) || [])[1]?.replace(/<!\[CDATA\[|\]\]>/g, '').trim() || '';
  return { titulo: g('title'), link: g('link'), data: g('pubDate'), trafego: g('ht:approx_traffic') };
});

const out = { data: HOJE, fontes: ['Google Trends (RSS público, BR)', 'Google Notícias (RSS de busca)', 'Sugestões de busca do Google'], em_alta: [], noticias: {}, duvidas: {} };
out.em_alta = itens(await txt('https://trends.google.com/trending/rss?geo=BR')).slice(0, 25).map(i => ({ assunto: i.titulo, trafego: i.trafego }));
for (const [cat, termos] of Object.entries(CATS)) {
  const q = encodeURIComponent(`${termos[0]} lançamento OR novo OR promoção when:7d`);
  out.noticias[cat] = itens(await txt(`https://news.google.com/rss/search?q=${q}&hl=pt-BR&gl=BR&ceid=BR:pt-419`)).slice(0, 5).map(i => ({ titulo: i.titulo, link: i.link, data: i.data }));
  const sug = new Set();
  for (const t of termos.slice(0, 2)) for (const p of PREFIXOS) {
    const j = await txt(`https://suggestqueries.google.com/complete/search?client=firefox&hl=pt-BR&gl=br&q=${encodeURIComponent(`${p} ${t}`)}`);
    try { JSON.parse(j)[1].forEach(s => sug.add(s)); } catch { /* sem sugestões */ }
  }
  out.duvidas[cat] = [...sug].slice(0, 15).map(s => ({ busca: s, serie: (SERIE.find(([re]) => re.test(s)) || [, 'Qual você levaria?'])[1] }));
}
// Assuntos em alta que tocam nossas categorias (oportunidade de pauta rápida)
const todos = Object.values(CATS).flat();
out.oportunidades = out.em_alta.filter(a => todos.some(t => a.assunto.toLowerCase().includes(t.split(' ')[0])));

fs.mkdirSync('content/social/tendencias', { recursive: true });
fs.writeFileSync(path.join('content/social/tendencias', `${HOJE}.json`), JSON.stringify(out, null, 1));
const md = [`# Tendências e pautas — ${HOJE}`, '', 'Fontes públicas: Google Trends (BR), Google Notícias e sugestões de busca do Google. Uso: escolher as pautas da semana para as séries do Instagram.', '',
  '## Em alta no Brasil ligados às nossas categorias', out.oportunidades.length ? out.oportunidades.map(o => `- ${o.assunto} (${o.trafego || 's/ volume'})`).join('\n') : '- Nenhum assunto em alta ligado às categorias nesta semana.', '',
  '## Dúvidas reais de busca por categoria (com série sugerida)',
  ...Object.entries(out.duvidas).map(([c, l]) => `### ${c}\n${l.slice(0, 8).map(d => `- ${d.busca} → *${d.serie}*`).join('\n') || '- (sem dados)'}`), '',
  '## Lançamentos e notícias (7 dias)',
  ...Object.entries(out.noticias).map(([c, l]) => `### ${c}\n${l.map(n => `- [${n.titulo}](${n.link})`).join('\n') || '- (sem notícias)'}`)].join('\n');
fs.writeFileSync('ops/tendencias.md', md + '\n');
console.log(`tendências: ${out.em_alta.length} em alta, ${out.oportunidades.length} oportunidades, ${Object.values(out.duvidas).flat().length} dúvidas`);
