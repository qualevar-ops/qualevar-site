// Portão de publicação: roda depois do build no Cloudflare Pages. Se falhar, nada é publicado
// e a versão anterior continua no ar. Critérios: qualidade (quality gate), segurança e funcionamento.
import fs from 'node:fs';
import crypto from 'node:crypto';
const falhas = [], ok = [];
const exige = (cond, txt) => (cond ? ok : falhas).push(txt);
const cat = JSON.parse(fs.readFileSync('build/catalog.json', 'utf8'));
const pub = cat.categorias.filter(c => c.status === 'publicado');
exige(pub.length >= 1, `categorias aprovadas no quality gate: ${pub.map(c => c.id).join(', ') || 'nenhuma'}`);
const essenciais = ['site/index.html', 'site/assets/qs.js', 'site/assets/motor.js', 'site/assets/lib.js', 'site/assets/busca.json', 'site/sitemap.xml', 'site/robots.txt', 'site/404.html', 'site/comparar/index.html', 'site/buscar/index.html', 'site/assets/assistente.js', 'site/assets/metodologia.js', 'site/assets/vitrine.js', 'site/guias/index.html', 'site/como-funciona/index.html'];
for (const c of pub) essenciais.push(`site/${c.id}/index.html`, `site/assets/dados/${c.id}.json`);
for (const c of pub) exige(fs.readFileSync(`site/${c.id}/index.html`, 'utf8').includes(`data-assistente="${c.id}"`), `${c.id}: assistente presente na página da categoria`);
exige(fs.existsSync('site/comparativos/index.html') && fs.readdirSync('site/comparativos').length >= 5, `comparativos publicados: ${fs.existsSync('site/comparativos') ? fs.readdirSync('site/comparativos').length - 1 : 0}`);
for (const c of pub) exige(fs.existsSync(`site/${c.id}/modelos/index.html`) && fs.existsSync(`site/${c.id}/caracteristicas/index.html`), `${c.id}: catálogo e características publicados`);
exige(fs.readdirSync('site/guias').length >= 8, `guias publicados: ${fs.readdirSync('site/guias').length - 1}`);
for (const f of essenciais) exige(fs.existsSync(f) && fs.statSync(f).size > 0, `arquivo presente: ${f}`);
const home = fs.readFileSync('site/index.html', 'utf8');
const prodDir = pub.length ? fs.readdirSync(`site/${pub[0].id}`).find(d => fs.existsSync(`site/${pub[0].id}/${d}/index.html`) && fs.readFileSync(`site/${pub[0].id}/${d}/index.html`, 'utf8').includes('data-loja')) : null;
const prod = prodDir ? fs.readFileSync(`site/${pub[0].id}/${prodDir}/index.html`, 'utf8') : '';
exige(/comiss/i.test(home), 'aviso de comissão no rodapé');
exige(/rel="sponsored/.test(prod) && /busca da loja/.test(prod), 'links de loja marcados como patrocinados e identificados como busca');
const _PB = new Set(['adafb449e23d0fef21afb8f6', '3920c0b91673b170427c3a4f', 'b6e3d8099a059c3000528c38', '0c9453f9cd26d56ee3eb86fa']); // termos pessoais proibidos, só em hash
const _hs = new Map(); const _h = w => { if (!_hs.has(w)) _hs.set(w, crypto.createHash('sha256').update(w).digest('hex').slice(0, 24)); return _hs.get(w); };
const temDadoPessoal = t => (String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]{4,}/g) || []).some(w => _PB.has(_h(w)));
exige(!temDadoPessoal(home + prod + fs.readFileSync('site/assets/config.js', 'utf8')), 'nenhum dado pessoal do responsável no site');
const sm = fs.readFileSync('site/sitemap.xml', 'utf8');
exige((sm.match(/<loc>/g) || []).length >= 20, `sitemap com URLs indexáveis: ${(sm.match(/<loc>/g) || []).length}`);
exige(!/<script[^>]+src=["']https?:/i.test(home + prod), 'sem scripts de terceiros carregados no HTML');
for (const c of pub) { const n = fs.readdirSync(`site/${c.id}`).length; exige(n >= 10, `${c.id}: ${n} páginas geradas`); }
// Links internos quebrados: todo href="/..." precisa apontar para um arquivo gerado (ou para um redirect configurado).
const redir = fs.existsSync('site/_redirects') ? fs.readFileSync('site/_redirects', 'utf8').split('\n').map(l => l.split(' ')[0]).filter(Boolean) : [];
const quebrados = new Set();
const varrer = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) varrer(p); else if (e.name.endsWith('.html')) for (const m of fs.readFileSync(p, 'utf8').matchAll(/href="(\/[^"#?]*)/g)) { const u = m[1]; if (u.startsWith('/assets/') || u === '/ir' || redir.includes(u)) continue; const f = u.endsWith('/') ? `site${u}index.html` : `site${u}`; if (!fs.existsSync(f)) quebrados.add(u); } } };
varrer('site');
exige(quebrados.size === 0, `links internos quebrados: ${quebrados.size}${quebrados.size ? ' (' + [...quebrados].slice(0, 5).join(', ') + ')' : ''}`);
// Saídas para lojas: todo destino de /ir precisa estar na lista de domínios aceitos pela função de redirecionamento
// (senão o clique cai na home e a comissão se perde).
{
  const { PERMITIDOS } = await import('../functions/ir.js');
  const bloqueados = new Set(); let nIr = 0;
  const ver = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) ver(p); else if (e.name.endsWith('.html')) for (const m of fs.readFileSync(p, 'utf8').matchAll(/href="\/ir\?([^"]+)"/g)) { nIr++; try { const h = new URL(new URLSearchParams(m[1].replace(/&amp;/g, '&')).get('u')).hostname; if (!PERMITIDOS.test(h)) bloqueados.add(h); } catch { bloqueados.add('url inválida'); } } } };
  ver('site');
  exige(bloqueados.size === 0, `links de saída para lojas aceitos pelo /ir: ${nIr}${bloqueados.size ? ' (bloqueados: ' + [...bloqueados].slice(0, 5).join(', ') + ')' : ''}`);
}
for (const t of ok) console.log('ok ', t);
for (const t of falhas) console.log('NÃO', t);
if (falhas.length) { console.log('\nPublicação bloqueada pelo portão de qualidade.'); process.exit(1); }
console.log('\nPortão aprovado: publicação liberada.');
