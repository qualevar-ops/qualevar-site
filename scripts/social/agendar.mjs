// Agenda do Instagram (linha visual 3): transforma a "agenda" de src/marketing/instagram.json em peças datadas
// content/social/<data>-<id>/meta.json, que o publicar.mjs envia às redes no dia e horário marcados.
// As mídias não são copiadas: meta.base aponta para a pasta gerada pelo insta.mjs (content/social/instagram/...).
// Legendas adaptadas por rede: Instagram (link na bio + hashtags), Facebook (link direto), Pinterest (pin com link)
// e YouTube Shorts (título curto + link). Peças já publicadas mantêm o status.
//   node scripts/social/agendar.mjs
import fs from 'node:fs';
import path from 'node:path';

const SPEC = JSON.parse(fs.readFileSync('src/marketing/instagram.json', 'utf8'));
const SOCIAL = 'content/social', INSTA = path.join(SOCIAL, 'instagram');
const limpo = t => String(t || '').replace(/\*/g, '').replace(/\s*\n\s*/g, ' ').trim();
const utm = (link, rede, id) => `https://qualevar.com.br${link || '/'}${(link || '/').includes('?') ? '&' : '?'}utm_source=${rede}&utm_medium=social&utm_campaign=${id}`;
const tags = p => (p.hashtags || SPEC.hashtags_base).join(' ');

let n = 0;
for (const a of SPEC.agenda || []) {
  const post = SPEC.posts.find(p => p.id === a.id), reel = SPEC.reels.find(r => r.id === a.id);
  const peca = post || reel; if (!peca) { console.warn('agenda: peça desconhecida', a.id); continue; }
  const base = post ? `instagram/posts/${a.id}` : `instagram/reels/${a.id}`;
  const dirMidia = path.join(SOCIAL, base);
  const arquivos = post
    ? fs.readdirSync(dirMidia).filter(f => /^slide-\d+\.png$/.test(f)).sort()
    : ['reel.mp4', 'capa.jpg'];
  if (!arquivos.length || !arquivos.every(f => fs.existsSync(path.join(dirMidia, f)))) { console.warn('agenda: mídia ainda não gerada', a.id); continue; }
  if (post) arquivos.push('slide-01.png#pin');
  const titulo = limpo(post ? post.slides[0].titulo : reel.cenas[0].texto);
  const link = (post && post.link) || reel?.link || '/';
  const dir = path.join(SOCIAL, `${a.data}-${a.id}`); fs.mkdirSync(dir, { recursive: true });
  const mf = path.join(dir, 'meta.json'), antigo = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : {};
  const redes = post ? ['instagram', 'facebook', 'pinterest'] : ['instagram', 'facebook', 'youtube'];
  const meta = {
    linha: 3, slug: a.id, data: a.data, hora: a.hora || (post ? '12:00' : '19:00'), serie: peca.serie || null, fixar: !!(post && post.fixado),
    titulo, base, arquivos: arquivos.map(f => f.replace('#pin', '')).filter((f, i, l) => l.indexOf(f) === i),
    pin: post ? 'slide-01.png' : null, capa: reel ? 'capa.jpg' : null,
    legendas: {
      instagram: `${peca.legenda}\n\n🔗 Link na bio\n\n${tags(peca)}`,
      facebook: `${peca.legenda}\n\n👉 ${utm(link, 'facebook', a.id)}`,
      pinterest: { titulo: titulo.slice(0, 100), descricao: `${limpo(peca.legenda).slice(0, 450)}`, link: utm(link, 'pinterest', a.id) },
      youtube: { titulo: `${titulo} #shorts`.slice(0, 100), descricao: `${peca.legenda}\n\nCompare no Qual Levar: ${utm(link, 'youtube', a.id)}\n\n${tags(peca)}` }
    },
    status: Object.fromEntries(redes.map(r => [r, antigo.status?.[r] === 'publicado' ? 'publicado' : (antigo.status?.[r] || 'pendente')])),
    publicacoes: antigo.publicacoes || {}, erros: antigo.erros
  };
  fs.writeFileSync(mf, JSON.stringify(meta, null, 1)); n++;
}
// Peças retiradas da agenda (ex.: categoria ainda não publicada no site) deixam de ser publicadas.
// As que já saíram em alguma rede ficam como estão.
const naAgenda = new Set((SPEC.agenda || []).map(a => `${a.data}-${a.id}`));
for (const d of fs.readdirSync(SOCIAL)) {
  const mf = path.join(SOCIAL, d, 'meta.json'); if (naAgenda.has(d) || !fs.existsSync(mf)) continue;
  const m = JSON.parse(fs.readFileSync(mf, 'utf8')); if (m.linha !== 3 || Object.values(m.status || {}).includes('publicado')) continue;
  m.linha = 0; m.retirada = new Date().toISOString().slice(0, 10); fs.writeFileSync(mf, JSON.stringify(m, null, 1)); console.log('agenda: retirada', d);
}
console.log(`agenda: ${n} peças datadas`);
