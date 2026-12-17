// Gera imagens verticais (1000×1500) para o Pinterest a partir da mesma base do site.
// Cada pin vai para uma fila com título, descrição, texto alternativo e link de destino.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright');
const cat = JSON.parse(fs.readFileSync('build/catalog.json', 'utf8')), site = JSON.parse(fs.readFileSync('site.json', 'utf8'));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = v => Number(v).toLocaleString('pt-BR');
const fonts = `@font-face{font-family:A;src:url(data:font/woff2;base64,${fs.readFileSync('site/assets/fonts/archivo.woff2').toString('base64')}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:I;src:url(data:font/woff2;base64,${fs.readFileSync('site/assets/fonts/inter.woff2').toString('base64')}) format("woff2");font-weight:100 900}`;
const ac = cat.produtos.filter(p => p.categoria === 'ar-condicionado' && p.recomendavel);
const caps = [...new Set(ac.map(p => p.btu))].filter(b => ac.filter(p => p.btu === b).length >= 4).sort((a, b) => a - b);
const fila = [];
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1000, height: 1500 } });
for (const cap of caps) {
  const top = ac.filter(p => p.btu === cap).sort((a, b) => a.kwh_ano - b.kwh_ano);
  const best = top.slice(0, 5), worst = top.at(-1), max = worst.kwh_ano;
  const html = `<html><head><style>${fonts}*{box-sizing:border-box}body{margin:0;width:1000px;height:1500px;background:#ffd400;color:#121212;font-family:I;display:flex;flex-direction:column;padding:70px 64px}
  h1{font:780 84px/1 A;font-stretch:115%;letter-spacing:-.03em;margin:0 0 18px}p{font-size:32px;margin:0 0 46px;line-height:1.3}
  .row{background:#fff;border:3px solid #121212;border-radius:22px;padding:22px 26px;margin-bottom:18px;display:grid;grid-template-columns:64px 1fr auto;gap:20px;align-items:center}
  .n{font:800 40px A;background:#121212;color:#ffd400;border-radius:14px;height:64px;display:grid;place-items:center}.m{font:700 31px I}.s{font-size:24px;color:#444}.k{font:800 40px A;text-align:right}.k small{display:block;font:500 20px I;color:#444}
  .bar{height:10px;background:#e8e4d0;border-radius:5px;margin-top:10px}.bar i{display:block;height:100%;background:#0b7a45;border-radius:5px}
  .foot{margin-top:auto;display:flex;justify-content:space-between;align-items:end;font-size:24px}.brand{font:800 44px A;font-stretch:118%}</style></head><body>
  <h1>Ar-condicionado ${n(cap)} BTU: os 5 que menos gastam</h1>
  <p>Consumo anual oficial (Inmetro). O que mais gasta nesta capacidade consome ${n(max)} kWh/ano.</p>
  ${best.map((p, i) => `<div class="row"><div class="n">${i + 1}</div><div><div class="m">${esc(p.nome)}</div><div class="s">${p.funcao === 'Frio' ? 'Só frio' : 'Quente e frio'} · ${p.tensao} V</div><div class="bar"><i style="width:${(p.kwh_ano / max * 100).toFixed(1)}%"></i></div></div><div class="k">${n(p.kwh_ano)}<small>kWh/ano</small></div></div>`).join('')}
  <div class="foot"><span class="brand">Qual Levar</span><span>Compare melhor. Escolha certo.</span></div></body></html>`;
  await pg.setContent(html); await pg.waitForTimeout(150);
  const file = `content/pinterest/ar-condicionado-${cap}-btu.png`;
  await pg.screenshot({ path: file });
  fila.push({ arquivo: file, quadro: 'Ar-condicionado: qual comprar', titulo: `Ar-condicionado ${n(cap)} BTU mais econômico: top 5`,
    descricao: `Os 5 modelos de ${n(cap)} BTU/h que menos gastam energia, pelo consumo anual declarado ao Inmetro. Compare e descubra qual vale a pena para você.`,
    alt: `Ranking dos 5 ar-condicionados de ${n(cap)} BTU com menor consumo anual: ${best.map(p => `${p.nome} com ${p.kwh_ano} kWh por ano`).join('; ')}.`,
    link: `${site.url}/ar-condicionado/${cap}-btu/`, status: 'aguardando_publicacao', fonte_dados: best[0].fonte.versao });
}
await b.close();
fs.writeFileSync('content/pinterest/fila.json', JSON.stringify(fila, null, 1));
console.log(`${fila.length} pins gerados`);
