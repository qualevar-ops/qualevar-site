// Três propostas de homepage para aprovação visual (páginas fora do Google, só na prévia).
//   node scripts/propostas.mjs   (depois do build-static)
import fs from 'node:fs';
import { svg } from '../src/imagens.mjs';

const N = { televisores: '875', geladeiras: '638', lavadoras: '491', 'lava-e-seca': '121', 'ar-condicionado': '1.088', 'micro-ondas': '265' };
try { const cat = JSON.parse(fs.readFileSync('build/catalog.json', 'utf8')); for (const c of cat.categorias || []) if (c.status === 'publicado' && c.n_recomendaveis) N[c.id] = c.n_recomendaveis.toLocaleString('pt-BR'); } catch { }
const U = [
  { id: 'tec', nome: 'Tecnologia', frase: 'Telas, celulares e computadores', itens: [
    ['tv', 'Smart TVs', '/televisores/', 'televisores'], ['celular', 'Celulares'], ['notebook', 'Notebooks'], ['tablet', 'Tablets'], ['monitor', 'Monitores'], ['fone', 'Fones de ouvido'], ['relogio', 'Smartwatches']] },
  { id: 'casa', nome: 'Casa e eletro', frase: 'Eletrodomésticos e cozinha', itens: [
    ['geladeira', 'Geladeiras', '/geladeiras/', 'geladeiras'], ['lavadora', 'Lavadoras', '/lavadoras/', 'lavadoras'], ['lavaseca', 'Lava e seca', '/lavadoras/selecao/lava-e-seca/', 'lava-e-seca'], ['ar', 'Ar-condicionado', '/ar-condicionado/', 'ar-condicionado'], ['microondas', 'Micro-ondas', '/micro-ondas/', 'micro-ondas'], ['airfryer', 'Air fryers'], ['cafeteira', 'Cafeteiras'], ['robo', 'Robôs aspiradores']] },
  { id: 'esporte', nome: 'Esporte e bem-estar', frase: 'Corrida, treino e suplementos', itens: [
    ['tenis', 'Tênis de corrida'], ['creatina', 'Creatina'], ['whey', 'Whey protein']] },
];
const img = (k, bg = true) => svg(k, bg).replace('<svg ', '<svg class="ci" aria-hidden="true" ');
// ids únicos dos gradientes por ilustração (o mesmo SVG aparece várias vezes na página)
let seq = 0;
const ilu = (k, bg = true) => { const s = ++seq; return img(k, bg).replace(/id="(\w+)"/g, `id="$1_${s}"`).replace(/url\(#(\w+)\)/g, `url(#$1_${s})`); };
const LOGO = fs.readFileSync('site/assets/marca/horizontal-claro.svg', 'utf8').replace(/<\?xml[^>]*>/, '').replace('<svg ', '<svg class="logo" aria-label="Qual Levar" ');
const LOGOD = fs.readFileSync('site/assets/marca/horizontal-escuro.svg', 'utf8').replace(/<\?xml[^>]*>/, '').replace('<svg ', '<svg class="logo" aria-label="Qual Levar" ');
const lupa = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
const seta = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const PASSOS = [['Entenda', 'O que muda entre as tecnologias, sem jargão.'], ['Escolha', 'O nível de produto que faz sentido para o seu uso.'], ['Compare', 'Modelos lado a lado: o que ganha e o que perde.'], ['Compre', 'Ofertas do modelo exato nas lojas parceiras.']];
const base = `*{box-sizing:border-box}@font-face{font-family:Archivo;src:url(/assets/fonts/archivo.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%}@font-face{font-family:Inter;src:url(/assets/fonts/inter.woff2) format("woff2");font-weight:100 900}
body{margin:0;font:16px/1.5 Inter,system-ui,sans-serif;color:#0E1726;background:#fff;-webkit-font-smoothing:antialiased}a{color:inherit;text-decoration:none}
.w{max-width:1200px;margin:0 auto;padding:0 24px}.ci{display:block;width:100%;height:auto}
.hd{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid #E7EBF2}.hd .w{display:flex;align-items:center;gap:28px;height:68px}.logo{height:30px;width:auto;flex:none}
.nav{display:flex;gap:22px;font-weight:600;font-size:15px;color:#3B4458}.sb{margin-left:auto;display:flex;align-items:center;gap:8px;background:#F3F5F9;border-radius:999px;padding:9px 16px;color:#6B7486;font-size:14.5px;width:260px}
.tag{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#8A93A5}
.lbl{position:fixed;right:14px;bottom:14px;background:#0E1726;color:#FFC83D;font:700 12px Inter;padding:6px 10px;border-radius:8px;z-index:9}
@media (max-width:760px){.nav{display:none}.sb{width:auto;padding:9px}.sb span{display:none}.hd .w{height:60px}.logo{height:26px}}`;
const header = (extra = '') => `<header class="hd ${extra}"><div class="w">${LOGO}<nav class="nav"><a>Categorias</a><a>Comparativos</a><a>Guias</a><a>Como avaliamos</a></nav><div class="sb">${lupa}<span>Buscar produto ou modelo</span></div></div></header>`;
const pagina = (letra, nome, css, body) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Proposta ${letra}: ${nome} | Qual Levar</title><link rel="icon" href="/assets/marca/favicon.svg"><style>${base}${css}</style></head><body>${body}<div class="lbl">Proposta ${letra} · ${nome}</div></body></html>`;
const ativo = it => !!it[2];
const TODOS = U.flatMap(u => u.itens).filter((it, i, a) => a.findIndex(x => x[1] === it[1]) === i);
const VIVOS = TODOS.filter(ativo), BREVE = TODOS.filter(it => !ativo(it));
const breveCss = `.brv{margin-top:26px;border-top:1px solid #E7EBF2;padding-top:16px}.brv h3{font:700 13px Inter;letter-spacing:.06em;text-transform:uppercase;color:#8A93A5;margin:0 0 10px}.brv div{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}.brv a{display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;color:#4A5366;background:#F7F8FB;border-radius:12px;padding:6px 10px 6px 6px}.brv .ci{width:46px;flex:none;border-radius:8px}@media (max-width:760px){.brv div{grid-template-columns:repeat(2,1fr)}}`;
const breve = (lista, t = 'Chegando em breve') => `<div class="brv"><h3>${t}</h3><div>${lista.map(it => `<a>${ilu(it[0])}${it[1]}</a>`).join('')}</div></div>`;
const cont = it => ativo(it) ? `${N[it[3]] || ''} modelos` : 'Em breve';

// ---------- A. Marketplace moderno ----------
const A = pagina('A', 'Marketplace moderno', breveCss + `
.ha{background:#F6F8FC;border-bottom:1px solid #EDF0F5}.ha .w{display:grid;grid-template-columns:1.1fr .9fr;gap:40px;align-items:center;padding-top:44px;padding-bottom:40px}
.ha h1{font:800 56px/1.02 Archivo,sans-serif;letter-spacing:-.03em;margin:0}.ha h1 span{color:#2D5BFF}.ha p{font-size:19px;color:#4A5366;margin:14px 0 0;max-width:520px}.ha p b{color:#0E1726}
.jr{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.jr div{background:#fff;border:1px solid #E7EBF2;border-radius:14px;padding:14px}.jr b{display:block;font:800 15px Archivo;margin-top:6px}.jr small{color:#6B7486;font-size:12.5px;line-height:1.35;display:block;margin-top:2px}.jr i{font-style:normal;display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#14243B;color:#FFC83D;font:800 12px Inter}
.qa{padding:40px 0 10px}.qa h2{font:800 32px Archivo;letter-spacing:-.02em;margin:0 0 18px}
.tabs{display:flex;gap:8px;border-bottom:1px solid #E7EBF2;margin-bottom:24px}.tabs a{padding:12px 18px;font-weight:700;color:#6B7486;border-bottom:3px solid transparent;margin-bottom:-1px}.tabs a.on{color:#0E1726;border-color:#FFC83D}.tabs small{font-weight:600;color:#9AA2B2;margin-left:6px}
.ga{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.ca{border:1px solid #E7EBF2;border-radius:18px;overflow:hidden;background:#fff;transition:box-shadow .15s,transform .15s;display:flex;flex-direction:column}.ca:hover{box-shadow:0 12px 30px #0e172614;transform:translateY(-2px)}
.ca .ci{border-bottom:1px solid #EEF1F6}.ca div{padding:14px 16px 16px;display:flex;justify-content:space-between;align-items:center;gap:8px}.ca b{font:750 17px Archivo}.ca small{display:block;color:#6B7486;font-size:13px}.ca .go{width:34px;height:34px;border-radius:50%;background:#2D5BFF;color:#fff;display:grid;place-items:center;flex:none}
.ca.off{background:#FAFBFD}.ca.off .ci{opacity:.55;filter:grayscale(.35)}.ca.off small{color:#9AA2B2}.ca.off .go{background:#EEF1F6;color:#9AA2B2}
.mais{margin:26px 0 0;display:flex;gap:10px;flex-wrap:wrap}.mais a{border:1px solid #E7EBF2;border-radius:999px;padding:9px 14px;font-weight:600;font-size:14.5px;background:#fff}.mais a:hover{border-color:#2D5BFF;color:#2D5BFF}
.cf{margin:44px 0 60px;background:#14243B;color:#fff;border-radius:22px;padding:30px 34px;display:grid;grid-template-columns:1fr auto;gap:20px;align-items:center}.cf b{font:800 26px Archivo}.cf p{margin:6px 0 0;color:#C9D3E6}.cf a{background:#FFC83D;color:#0E1726;font-weight:800;border-radius:12px;padding:14px 20px;white-space:nowrap}
@media (max-width:760px){.jr{display:none}.ha .w{grid-template-columns:1fr;padding-top:26px;padding-bottom:24px;gap:20px}.ha h1{font-size:40px}.ha p{font-size:16.5px}.jr{grid-template-columns:repeat(2,1fr)}.qa h2{font-size:24px}.tabs{overflow-x:auto}.tabs a{padding:10px 12px;white-space:nowrap}.ga{grid-template-columns:repeat(2,1fr);gap:10px}.ca b{font-size:15px}.ca div{padding:10px 12px 12px}.ca .go{width:28px;height:28px}.cf{grid-template-columns:1fr;padding:22px}}`,
`${header()}<section class="ha"><div class="w"><div><h1>Na dúvida, <span>compare.</span></h1><p><b>Comprar bem vai além do preço.</b> Entenda as diferenças, descubra o que importa para você, escolha o produto certo e encontre a melhor oferta.</p></div>
<div class="jr">${PASSOS.map(([t, d], i) => `<div><i>${i + 1}</i><b>${t}</b><small>${d}</small></div>`).join('')}</div></div></section>
<section class="qa"><div class="w"><h2>O que você quer comprar?</h2><nav class="tabs"><a class="on">Todas</a>${U.map(u => `<a>${u.nome}<small>${u.itens.length}</small></a>`).join('')}</nav>
<div class="ga">${VIVOS.map(it => `<a class="ca${ativo(it) ? '' : ' off'}"${ativo(it) ? ` href="${it[2]}"` : ''}>${ilu(it[0])}<div><span><b>${it[1]}</b><small>${cont(it)}</small></span><span class="go">${seta}</span></div></a>`).join('')}</div>${breve(BREVE)}
<div class="mais"><span class="tag" style="align-self:center;margin-right:6px">Comece pelo uso</span><a>TV para futebol</a><a>TV para videogame</a><a>Geladeira para 4 pessoas</a><a>Ar para quarto</a><a>Lava e seca para apartamento</a></div>
<div class="cf"><div><b>Não sabe por onde começar?</b><p>Responda 4 perguntas e veja o nível de produto que faz sentido para você.</p></div><a href="/televisores/#assistente">Me ajude a escolher</a></div></div></section>`);

// ---------- B. Editorial premium ----------
const destaqueB = { tec: ['tv', 'Smart TVs', '/televisores/', 'Esportes, filmes ou videogame: o que realmente muda na imagem e o que é só marketing.'], casa: ['geladeira', 'Geladeiras', '/geladeiras/', 'Capacidade certa para a família, consumo real e o que vale pagar a mais.'], esporte: ['tenis', 'Tênis de corrida', null, 'Amortecimento, drop e peso explicados para o seu tipo de corrida.'] };
const B = pagina('B', 'Editorial premium', breveCss + `
.hb{background:radial-gradient(1200px 500px at 85% 20%,#22406A 0,#14243B 55%,#0E1726 100%);color:#fff;overflow:hidden}.hb>.w{display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:center;padding-top:64px;padding-bottom:64px}
.hb .k{color:#FFC83D;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:12.5px}.hb h1{font:800 68px/1 Archivo,sans-serif;letter-spacing:-.035em;margin:14px 0 0}.hb p{font-size:19px;color:#C9D3E6;margin:18px 0 0;max-width:470px}
.hb .cta{display:inline-flex;gap:10px;margin-top:28px}.hb .cta a{background:#FFC83D;color:#0E1726;font-weight:800;padding:14px 20px;border-radius:12px}.hb .cta a+a{background:transparent;color:#fff;border:1.5px solid #3A4E6E}
.cmp{position:relative;height:360px}.cmp .ci{position:absolute;filter:drop-shadow(0 30px 40px #0008)}.cmp .c1{width:78%;left:2%;top:0}.cmp .c2{width:44%;right:-2%;bottom:6px}.cmp .c3{width:34%;left:-4%;bottom:-10px}
.hb .hd{position:static;background:transparent;border-color:#22344F}.hb .nav{color:#C9D3E6}.hb .sb{background:#ffffff12;color:#AFBBD0}
.un{padding:64px 0 8px}.un+.un{padding-top:36px}.unh{display:flex;align-items:end;justify-content:space-between;margin-bottom:18px;border-bottom:1px solid #E7EBF2;padding-bottom:14px}.unh h2{font:800 34px Archivo;letter-spacing:-.025em;margin:0}.unh p{margin:2px 0 0;color:#6B7486}.unh a{font-weight:700;color:#2D5BFF}
.gb{display:grid;grid-template-columns:1.35fr 1fr 1fr;grid-auto-rows:auto;gap:18px}
.fb{grid-row:span 2;border-radius:22px;overflow:hidden;background:#F3F5F9;display:flex;flex-direction:column}.fb .ci{flex:1;object-fit:contain}.fb div{padding:22px 24px 26px}.fb b{font:800 28px Archivo;letter-spacing:-.02em}.fb p{margin:6px 0 14px;color:#4A5366}.fb .b{display:inline-flex;gap:8px;align-items:center;font-weight:800;background:#14243B;color:#fff;padding:11px 16px;border-radius:11px}
.sbx{border-radius:18px;overflow:hidden;background:#F3F5F9;position:relative}.sbx span{position:absolute;left:16px;bottom:12px;font:750 16px Archivo}.sbx em{position:absolute;right:12px;top:12px;font-style:normal;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#6B7486;background:#fff;padding:3px 8px;border-radius:999px}.sbx.off .ci{opacity:.6}
.ft{margin:56px 0 70px;display:grid;grid-template-columns:repeat(4,1fr);gap:0;border-top:2px solid #0E1726}.ft div{padding:18px 18px 0 0}.ft i{font:800 13px Inter;font-style:normal;color:#2D5BFF}.ft b{display:block;font:800 22px Archivo;margin:4px 0}.ft small{color:#6B7486;font-size:14.5px}
@media (max-width:760px){.hb>.w{grid-template-columns:1fr;padding-top:34px;padding-bottom:10px}.hb h1{font-size:44px}.hb p{font-size:16.5px}.cmp{height:230px}.un{padding-top:38px}.unh h2{font-size:24px}.unh p{display:none}.gb{grid-template-columns:1fr 1fr;gap:10px}.fb{grid-column:span 2;grid-row:auto}.fb b{font-size:22px}.fb div{padding:16px}.sbx span{font-size:14px;left:12px;bottom:8px}.ft{grid-template-columns:1fr 1fr;row-gap:10px}}`,
`<section class="hb">${header().replace(LOGO, LOGOD)}<div class="w"><div><span class="k">Comprar bem vai além do preço</span><h1>Na dúvida, compare.</h1><p>Entenda as diferenças, descubra o que importa para você, escolha o produto certo e encontre a melhor oferta.</p><div class="cta"><a href="#un-tec">Escolher uma categoria</a><a href="/como-funciona/">Como avaliamos</a></div></div>
<div class="cmp">${ilu('tv', false).replace('class="ci"', 'class="ci c1"')}${ilu('tenis', false).replace('class="ci"', 'class="ci c2"')}${ilu('celular', false).replace('class="ci"', 'class="ci c3"')}</div></div></section>
${[U[1], U[0]].map(u => { const d = destaqueB[u.id]; const resto = u.itens.filter(it => it[0] !== d[0]).slice(0, 4); return `<section class="un" id="un-${u.id}"><div class="w"><div class="unh"><div><h2>${u.nome}</h2><p>${u.frase}</p></div><a>Ver todas (${u.itens.length}) →</a></div>
<div class="gb"><a class="fb"${d[2] ? ` href="${d[2]}"` : ''}>${ilu(d[0])}<div><b>${d[1]}</b><p>${d[3]}</p><span class="b">${d[2] ? 'Comparar modelos ' + seta : 'Em breve'}</span></div></a>${resto.map(it => `<a class="sbx${ativo(it) ? '' : ' off'}"${ativo(it) ? ` href="${it[2]}"` : ''}>${ilu(it[0])}<span>${it[1]}</span>${ativo(it) ? '' : '<em>Em breve</em>'}</a>`).join('')}</div></div></section>`; }).join('')}
<div class="w">${breve(U[2].itens, 'Esporte e bem-estar · em breve')}<div class="ft">${PASSOS.map(([t, d], i) => `<div><i>0${i + 1}</i><b>${t}</b><small>${d}</small></div>`).join('')}</div></div>`);

// ---------- C. Assistente visual ----------
const C = pagina('C', 'Assistente de compra', breveCss + `
.hc{background:#F6F8FC;padding:34px 0 46px}.st{display:flex;gap:6px;align-items:center;margin-bottom:26px;flex-wrap:wrap}.st span{display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:14px;color:#9AA2B2;padding:8px 14px;border-radius:999px;background:#fff;border:1px solid #E7EBF2}.st span i{font-style:normal;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:#EEF1F6;font-size:11.5px}.st span.on{color:#0E1726;border-color:#14243B}.st span.on i{background:#FFC83D}.st em{color:#C3CAD5;font-style:normal}
.hc h1{font:800 50px/1.05 Archivo;letter-spacing:-.03em;margin:0}.hc h1 span{color:#2D5BFF}.hc .sub{font-size:18.5px;color:#4A5366;margin:10px 0 0;max-width:640px}.hc .sub b{color:#0E1726}
.flt{display:flex;gap:8px;margin:26px 0 16px;flex-wrap:wrap}.flt a{padding:9px 16px;border-radius:999px;font-weight:700;font-size:14.5px;background:#fff;border:1px solid #E7EBF2;color:#4A5366}.flt a.on{background:#14243B;color:#fff;border-color:#14243B}
.gc{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}.cc{background:#fff;border:1.5px solid #E7EBF2;border-radius:16px;padding:10px 10px 12px;text-align:center;transition:border-color .15s,box-shadow .15s}.cc:hover{border-color:#2D5BFF;box-shadow:0 8px 24px #2d5bff1f}.cc .ci{border-radius:10px}.cc b{display:block;font:750 15px Archivo;margin-top:8px}.cc small{display:block;font-size:12.5px;color:#6B7486}.cc.sel{border-color:#2D5BFF;box-shadow:0 0 0 3px #2d5bff33}.cc.off{background:#FAFBFD}.cc.off .ci{opacity:.5}.cc.off small{color:#A4ACBB}
.nx{padding:44px 0 70px}.pan{display:grid;grid-template-columns:320px 1fr;gap:28px;align-items:start;border:1px solid #E7EBF2;border-radius:24px;padding:28px;box-shadow:0 20px 50px #0e17260d}
.pan h3{font:800 24px Archivo;margin:0 0 4px}.pan .tag{display:block;margin-bottom:10px;color:#2D5BFF}.pan p{color:#4A5366;margin:0}
.qs{display:grid;gap:18px}.q b{display:block;font-weight:700;margin-bottom:8px}.q div{display:flex;gap:8px;flex-wrap:wrap}.q a{padding:10px 14px;border-radius:12px;border:1.5px solid #E7EBF2;font-weight:600;font-size:14.5px}.q a.on{border-color:#2D5BFF;background:#EEF3FF;color:#1E44D6}
.res{margin-top:6px;display:flex;justify-content:space-between;align-items:center;background:#14243B;color:#fff;border-radius:14px;padding:14px 18px}.res a{background:#FFC83D;color:#0E1726;font-weight:800;padding:10px 16px;border-radius:10px}
.nv{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:20px}.nv div{border:1px solid #E7EBF2;border-radius:14px;padding:12px}.nv b{font:800 15px Archivo;display:block}.nv small{color:#6B7486;font-size:12.5px;line-height:1.35;display:block}.nv .on{border:2px solid #2D5BFF;background:#F7F9FF}
@media (max-width:760px){.hc{padding:22px 0 28px}.st{gap:4px;margin-bottom:16px}.st span{padding:6px 10px;font-size:12.5px}.st em{display:none}.hc h1{font-size:34px}.hc .sub{font-size:16px}.flt{overflow-x:auto;flex-wrap:nowrap}.flt a{white-space:nowrap}.gc{grid-template-columns:repeat(3,1fr);gap:8px}.cc{padding:6px 6px 8px;border-radius:12px}.cc b{font-size:12.5px}.cc small{font-size:11px}.pan{grid-template-columns:1fr;padding:18px}.nv{grid-template-columns:1fr 1fr}}`,
`${header()}<section class="hc"><div class="w"><div class="st">${PASSOS.map(([t], i) => `<span class="${i === 0 ? 'on' : ''}"><i>${i + 1}</i>${t}</span>${i < 3 ? '<em>›</em>' : ''}`).join('')}</div>
<h1>Na dúvida, <span>compare.</span> O que você quer comprar?</h1><p class="sub"><b>Comprar bem vai além do preço.</b> Escolha a categoria e a gente conduz o resto: o que importa, o nível certo, os modelos e as ofertas.</p>
<div class="flt"><a class="on">Todas</a>${U.map(u => `<a>${u.nome}</a>`).join('')}</div>
<div class="gc">${VIVOS.map((it, i) => `<a class="cc${ativo(it) ? '' : ' off'}${i === 0 ? ' sel' : ''}"${ativo(it) ? ` href="${it[2]}"` : ''}>${ilu(it[0])}<b>${it[1]}</b><small>${cont(it)}</small></a>`).join('')}</div>${breve(BREVE)}</div></section>
<section class="nx"><div class="w"><div class="pan"><div><span class="tag">Passo 2 · Smart TVs</span><h3>Como você vai usar a TV?</h3><p>Com 3 respostas, mostramos o que faz diferença para você e o que é dispensável. Nem todo mundo precisa de 144 Hz, Mini LED ou OLED.</p>
<div class="nv">${[['Essencial', 'Uso geral, TV aberta e streaming'], ['Equilíbrio', '4K com boa imagem e cores'], ['Avançado', 'Esportes e videogame: 120 Hz ou mais'], ['Premium', 'Cinema em casa: Mini LED ou OLED']].map(([t, d], i) => `<div class="${i === 2 ? 'on' : ''}"><b>${t}</b><small>${d}</small></div>`).join('')}</div></div>
<div class="qs"><div class="q"><b>Uso principal</b><div>${['Esportes', 'Filmes e séries', 'Videogame', 'Uso geral'].map((t, i) => `<a class="${i === 0 ? 'on' : ''}">${t}</a>`).join('')}</div></div>
<div class="q"><b>Distância do sofá</b><div>${['Até 1,5 m', '1,5 a 2,5 m', 'Mais de 2,5 m'].map((t, i) => `<a class="${i === 1 ? 'on' : ''}">${t}</a>`).join('')}</div></div>
<div class="q"><b>Ambiente</b><div>${['Sala clara', 'Meia-luz', 'Escuro'].map((t, i) => `<a class="${i === 0 ? 'on' : ''}">${t}</a>`).join('')}</div></div>
<div class="res"><span><b>Nível indicado: Avançado</b><br><small style="color:#C9D3E6">120 Hz nativos e brilho alto pesam mais que OLED para esportes em sala clara</small></span><a href="/televisores/#assistente">Ver modelos</a></div></div></div></div></section>`);

fs.mkdirSync('site/propostas', { recursive: true });
for (const [l, h] of [['a', A], ['b', B], ['c', C]]) { fs.mkdirSync(`site/propostas/${l}`, { recursive: true }); fs.writeFileSync(`site/propostas/${l}/index.html`, h); }
// Imagens de categoria como arquivos (padrão: 4:3, 400x300 de base, fundo #F3F5F9; versão sem fundo para composições).
fs.mkdirSync('site/assets/categorias', { recursive: true });
const { OBJ } = await import('../src/imagens.mjs');
for (const k of Object.keys(OBJ)) { fs.writeFileSync(`site/assets/categorias/${k}.svg`, svg(k)); fs.writeFileSync(`site/assets/categorias/${k}-sem-fundo.svg`, svg(k, false)); }
console.log('propostas: a, b, c; imagens de categoria:', Object.keys(OBJ).length);
