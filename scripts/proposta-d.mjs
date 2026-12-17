// Proposta D: homepage para aprovação (prévia, noindex). Fotos de categoria provisórias (referência gerada por IA,
// produtos genéricos, sem marca), recortadas no padrão: 1:1, fundo #F3F4F7, produto centralizado.
//   node scripts/proposta-d.mjs   (chamado pelo build-static)
import fs from 'node:fs';
const F = k => `/assets/categorias/fotos/${k}.webp`;
const LOGOD = fs.readFileSync('site/assets/marca/horizontal-escuro.svg', 'utf8').replace(/<\?xml[^>]*>/, '').replace('<svg ', '<svg class="logo" aria-label="Qual Levar" ');
const ico = { lupa: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  seta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' };
// [foto, nome, benefício, universo, link (só categorias publicadas)]
const CATS = [
  ['tv', 'Smart TVs', 'Encontre a tecnologia ideal', 'tec', '/televisores/'],
  ['geladeira', 'Geladeiras', 'Escolha a capacidade certa', 'casa', '/geladeiras/'],
  ['lavadora', 'Lavadoras', 'Descubra o que vale a pena', 'casa', '/lavadoras/'],
  ['lavaseca', 'Lava e seca', 'Lave e seque sem varal', 'casa', '/lavadoras/selecao/lava-e-seca/'],
  ['ar', 'Ar-condicionado', 'Calcule os BTUs do cômodo', 'casa', '/ar-condicionado/'],
  ['microondas', 'Micro-ondas', 'Tamanho e potência certos', 'casa', '/micro-ondas/'],
  ['celular', 'Celulares', 'Compare os recursos que importam', 'tec'],
  ['notebook', 'Notebooks', 'Desempenho para o seu uso', 'tec'],
  ['tablet', 'Tablets', 'Estudo, trabalho ou lazer', 'tec'],
  ['monitor', 'Monitores', 'Tela certa para a mesa', 'tec'],
  ['fone', 'Fones de ouvido', 'Cancelamento de ruído e conforto', 'tec'],
  ['smartwatch', 'Smartwatches', 'Saúde, notificações e bateria', 'tec'],
  ['tenis', 'Tênis de corrida', 'Encontre o modelo para seu treino', 'esp'],
  ['creatina', 'Creatina', 'Compare o preço por grama', 'esp'],
  ['whey', 'Whey protein', 'Composição e custo-benefício', 'esp'],
  ['relogio-esportivo', 'Relógios esportivos', 'GPS, bateria e métricas de treino', 'esp'],
  ['airfryer', 'Air fryers', 'Capacidade para a família', 'casa'],
  ['cafeteira', 'Cafeteiras', 'Espresso, cápsula ou filtro', 'casa'],
  ['robo', 'Robôs aspiradores', 'Mapeamento, sucção e autonomia', 'casa'],
];
const ABAS = [['todas', 'Todas', 'Todas'], ['tec', 'Tecnologia', 'Tecnologia'], ['casa', 'Casa e eletrodomésticos', 'Casa'], ['esp', 'Esporte e bem-estar', 'Esporte']];
const card = c => c[4]
  ? `<a class="cd" href="${c[4]}" data-u="${c[3]}"><span class="ph"><img src="${F(c[0])}" alt="" loading="lazy" width="520" height="520"></span><b>${c[1]}</b><small>${c[2]}</small></a>`
  : `<div class="cd soon" data-u="${c[3]}" aria-label="${c[1]}: em breve"><span class="ph"><img src="${F(c[0])}" alt="" loading="lazy" width="520" height="520"><em>Em breve</em></span><b>${c[1]}</b><small>${c[2]}</small></div>`;
const GUIAS = [
  ['tv', 'Comparação', 'OLED ou Mini LED: qual combina com a sua sala?', '/comparativos/oled-ou-mini-led/'],
  ['tv', 'Guia', 'Quando vale a pena comprar uma TV de 120 Hz?', '/guias/tv-120-hz-vale-a-pena/'],
  ['geladeira', 'Guia', 'Qual o tamanho de geladeira ideal para a sua família?', '/guias/tamanho-de-geladeira/'],
  ['lavadora', 'Comparação', 'Lavadora frontal ou de abertura superior?', '/comparativos/lavadora-frontal-ou-abertura-superior/'],
  ['ar', 'Comparação', 'Ar-condicionado de 9.000 ou 12.000 BTUs?', '/comparativos/ar-condicionado-9000-ou-12000-btus/'],
  ['microondas', 'Guia', 'Quando vale a pena pagar mais por um produto?', '/guias/quando-vale-pagar-mais/'],
];
const PASSOS = [['Entenda', 'o que muda entre as opções'], ['Escolha', 'o nível certo para você'], ['Compare', 'modelos lado a lado'], ['Compre', 'na oferta do modelo exato']];
const vivos = CATS.filter(c => c[4]), breve = CATS.filter(c => !c[4]);
const css = `*{box-sizing:border-box}@font-face{font-family:Archivo;src:url(/assets/fonts/archivo.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%}@font-face{font-family:Inter;src:url(/assets/fonts/inter.woff2) format("woff2");font-weight:100 900}
:root{--n:#14243B;--n2:#0E1726;--y:#FFC83D;--t:#0E1726;--m:#5B6475;--l:#E6E9EF;--bg:#F3F4F7}
body{margin:0;font:16px/1.5 Inter,system-ui,sans-serif;color:var(--t);background:#fff;-webkit-font-smoothing:antialiased}a{color:inherit;text-decoration:none}img{display:block;max-width:100%;height:auto}
.w{max-width:1240px;margin:0 auto;padding:0 28px}
.top{background:var(--n);color:#fff}
.hd{display:flex;align-items:center;gap:30px;height:72px}.logo{height:30px;width:auto;flex:none}.nav{display:flex;gap:24px;font-weight:600;font-size:15px;color:#C9D2E3}.nav a:hover{color:#fff}
.sb{margin-left:auto;display:flex;align-items:center;gap:10px;background:#ffffff14;border:1px solid #ffffff1f;border-radius:999px;padding:9px 16px;color:#AEB9CD;font-size:14.5px;width:280px}.sb svg{width:18px;height:18px}
.hero{display:grid;grid-template-columns:1fr auto;align-items:end;gap:40px;padding:34px 0 40px;border-top:1px solid #ffffff14}
.hero h1{font:800 54px/1 Archivo,sans-serif;letter-spacing:-.03em;margin:0}.hero h1 span{color:var(--y)}
.hero .s{font:700 20px/1.3 Archivo,sans-serif;margin:14px 0 6px}.hero p{margin:0;color:#C9D2E3;font-size:16.5px;max-width:560px}
.steps{display:flex;gap:6px;list-style:none;margin:0;padding:0}.steps li{display:flex;flex-direction:column;gap:2px;padding:12px 16px;border-radius:14px;background:#ffffff0d;min-width:132px}.steps b{font:800 15px Archivo;display:flex;align-items:center;gap:8px}.steps b i{font:800 11.5px Inter;font-style:normal;width:20px;height:20px;border-radius:50%;background:var(--y);color:var(--n);display:grid;place-items:center}.steps small{color:#AEB9CD;font-size:12.5px}
.sec{padding:40px 0 8px}.sh{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:18px}.sh h2{font:800 30px Archivo;letter-spacing:-.02em;margin:0}
.tabs{display:flex;gap:6px;background:var(--bg);padding:4px;border-radius:999px}.tabs button{font:600 14.5px Inter;border:0;background:transparent;color:var(--m);padding:9px 16px;border-radius:999px;cursor:pointer}.tabs button[aria-selected=true]{background:#fff;color:var(--t);box-shadow:0 1px 3px #0e172622}.tabs .c{display:none}
.grid{display:grid;grid-template-columns:repeat(6,1fr);gap:16px}
.cd{display:flex;flex-direction:column;gap:2px;border-radius:16px;padding:0 0 4px;transition:transform .15s}.cd .ph{position:relative;display:block;border-radius:16px;overflow:hidden;background:var(--bg);margin-bottom:10px;transition:box-shadow .15s}
a.cd:hover .ph{box-shadow:0 0 0 2px var(--n)}a.cd:hover b{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:3px;text-decoration-color:var(--y)}
.cd b{font:750 16px/1.25 Archivo,sans-serif}.cd small{font-size:13.5px;color:var(--m);line-height:1.35}
.cd.soon{display:none}.cd.soon .ph img{opacity:.92}.cd em{position:absolute;left:10px;top:10px;font:700 11px Inter;font-style:normal;letter-spacing:.04em;text-transform:uppercase;color:var(--n);background:#fff;padding:4px 8px;border-radius:999px}
.grid[data-aba=todas] .cd.soon{display:none}.grid:not([data-aba=todas]) .cd.soon.on{display:flex}
.esp{margin-top:44px;background:var(--n);color:#fff;border-radius:24px;padding:30px 32px;display:grid;grid-template-columns:300px 1fr;gap:30px;align-items:center}
.esp .k{font:700 12px Inter;letter-spacing:.08em;text-transform:uppercase;color:var(--y)}.esp h3{font:800 28px/1.1 Archivo;margin:8px 0 10px}.esp p{color:#C9D2E3;margin:0;font-size:15px}
.esp .g{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.esp .cd b{color:#fff}.esp .cd small{color:#AEB9CD}.esp .cd{display:flex}
.mais{margin-top:30px}.mais h3{font:700 13px Inter;letter-spacing:.07em;text-transform:uppercase;color:var(--m);margin:0 0 12px}.mais .g{display:grid;grid-template-columns:repeat(9,1fr);gap:12px}.mais .cd{display:flex}.mais .cd b{font-size:14px}.mais .cd small{display:none}.mais .cd em{display:none}.mais .ph{margin-bottom:6px}
.ed .g{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}.gd{display:grid;grid-template-columns:120px 1fr;gap:16px;align-items:center;border:1px solid var(--l);border-radius:16px;padding:12px;transition:border-color .15s}.gd:hover{border-color:var(--n)}.gd .ph{border-radius:12px;overflow:hidden;background:var(--bg)}.gd small{font:700 11.5px Inter;letter-spacing:.06em;text-transform:uppercase;color:#8A6A00}.gd b{display:block;font:750 16.5px/1.3 Archivo;margin-top:4px}
.sh a{font-weight:700;color:var(--n);display:inline-flex;gap:6px;align-items:center}.sh a svg{width:16px;height:16px}
.ajuda{margin:46px 0 64px;display:grid;grid-template-columns:1fr auto;gap:24px;align-items:center;border-radius:20px;background:var(--bg);padding:26px 30px}.ajuda b{font:800 22px Archivo}.ajuda p{margin:4px 0 0;color:var(--m)}.ajuda a{background:var(--n);color:#fff;font-weight:700;border-radius:12px;padding:13px 20px;display:inline-flex;gap:8px;align-items:center}.ajuda a svg{width:18px;height:18px;color:var(--y)}
.ft{border-top:1px solid var(--l);padding:26px 0 40px;color:var(--m);font-size:14px}
.lbl{position:fixed;right:12px;bottom:12px;background:var(--n2);color:var(--y);font:700 12px Inter;padding:6px 10px;border-radius:8px;z-index:9}
@media (max-width:1100px){.grid{grid-template-columns:repeat(4,1fr)}.mais .g{grid-template-columns:repeat(6,1fr)}.hero{grid-template-columns:1fr}.steps{flex-wrap:wrap}}
@media (max-width:760px){.w{padding:0 16px}.hd{height:60px;gap:12px}.logo{height:26px}.nav{display:none}.sb{width:40px;height:40px;padding:0;justify-content:center}.sb span{display:none}
.hero{padding:18px 0 22px;gap:14px}.hero h1{font-size:36px}.hero .s{font-size:17px;margin:10px 0 4px}.hero p{font-size:14.5px}.steps{display:none}
.sec{padding:24px 0 4px}.sh{flex-direction:column;align-items:stretch;gap:12px;margin-bottom:14px}.sh h2{font-size:23px}.tabs{overflow-x:auto}.tabs button{padding:8px 12px;font-size:14px;white-space:nowrap}.tabs .l{display:none}.tabs .c{display:inline}
.grid{grid-template-columns:repeat(2,1fr);gap:14px 12px}.cd b{font-size:15px}.cd small{font-size:12.5px}
.esp{grid-template-columns:1fr;padding:22px 18px;border-radius:20px;gap:18px;margin-top:30px}.esp h3{font-size:22px}.esp .g{grid-template-columns:repeat(2,1fr);gap:12px}
.mais .g{grid-template-columns:repeat(3,1fr)}.ed .g{grid-template-columns:1fr;gap:10px}.gd{grid-template-columns:84px 1fr;padding:8px}.gd b{font-size:15px}
.ajuda{grid-template-columns:1fr;padding:20px}.sh>a{display:none}}`;
const js = `document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{const a=b.dataset.a,g=document.querySelector('.grid');g.dataset.aba=a;document.querySelectorAll('.tabs button').forEach(x=>x.setAttribute('aria-selected',x===b));g.querySelectorAll('.cd').forEach(c=>{const ok=a==='todas'||c.dataset.u===a;c.classList.toggle('on',ok);if(!c.classList.contains('soon'))c.style.display=ok?'':'none'})});`;
const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Proposta D | Qual Levar</title><link rel="icon" href="/assets/marca/favicon.svg"><style>${css}</style></head><body>
<div class="top"><div class="w"><header class="hd">${LOGOD}<nav class="nav"><a>Categorias</a><a href="/comparativos/">Comparativos</a><a href="/guias/">Guias</a><a href="/como-funciona/">Como avaliamos</a></nav><a class="sb" href="/buscar/">${ico.lupa}<span>Buscar produto ou modelo</span></a></header>
<section class="hero"><div><h1>Na dúvida, <span>compare.</span></h1><p class="s">Comprar bem vai além do preço.</p><p>Entenda as diferenças, descubra o que importa para você, escolha o produto certo e encontre a melhor oferta.</p></div>
<ol class="steps">${PASSOS.map(([t, d], i) => `<li><b><i>${i + 1}</i>${t}</b><small>${d}</small></li>`).join('')}</ol></section></div></div>
<main class="w">
<section class="sec"><div class="sh"><h2>O que você quer comprar?</h2><div class="tabs" role="tablist">${ABAS.map(([id, l, c], i) => `<button role="tab" data-a="${id}" aria-selected="${i === 0}"><span class="l">${l}</span><span class="c">${c}</span></button>`).join('')}</div></div>
<div class="grid" data-aba="todas">${[...vivos, ...breve].map(card).join('')}</div>
<div class="esp"><div><span class="k">Em breve</span><h3>Esporte e bem-estar</h3><p>Tênis de corrida, suplementos e relógios comparados com a mesma lógica: o que importa para o seu treino e quanto faz sentido pagar.</p></div><div class="g">${breve.filter(c => c[3] === 'esp').map(card).join('')}</div></div>
<div class="mais"><h3>Também chegando ao Qual Levar</h3><div class="g">${breve.filter(c => c[3] !== 'esp').map(card).join('')}</div></div></section>
<section class="sec ed"><div class="sh"><h2>Descubra antes de comprar</h2><a href="/guias/">Todos os guias ${ico.seta}</a></div><div class="g">${GUIAS.map(([f, t, h, u]) => `<a class="gd" href="${u}"><span class="ph"><img src="${F(f)}" alt="" loading="lazy" width="520" height="520"></span><span><small>${t}</small><b>${h}</b></span></a>`).join('')}</div></section>
<div class="ajuda"><div><b>Não sabe por onde começar?</b><p>Escolha a categoria e responda algumas perguntas: mostramos o nível de produto que faz sentido para o seu uso.</p></div><a href="/televisores/#assistente">${ico.seta} Me ajude a escolher</a></div>
</main><footer class="ft"><div class="w">Qual Levar · Na dúvida, compare. A comissão das lojas nunca muda a ordem das recomendações.</div></footer>
<div class="lbl">Proposta D</div><script>${js}</script></body></html>`;
fs.mkdirSync('site/propostas/d', { recursive: true });
fs.writeFileSync('site/propostas/d/index.html', html);
console.log('proposta D gerada');
