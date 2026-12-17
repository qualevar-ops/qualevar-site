// Métricas semanais do Instagram pela API oficial (somente leitura), para o relatório semanal.
// Grava content/social/metricas/AAAA-MM-DD.json com: seguidores, alcance, visualizações, interações, visitas ao perfil,
// cliques no site e, por publicação, alcance, visualizações, salvamentos, compartilhamentos, comentários e curtidas.
// Métricas que a API não entregar ficam como null (nunca estimadas).
//   META_TOKEN=… IG_USER_ID=… node scripts/social/metricas.mjs
import fs from 'node:fs';

const E = process.env, T = E.META_TOKEN, U = E.IG_USER_ID;
if (!T || !U) { console.log('métricas: sem credenciais'); process.exit(0); }
const G = T.startsWith('IG') ? 'https://graph.instagram.com/v21.0' : 'https://graph.facebook.com/v21.0';
const HOJE = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
const ate = Math.floor(Date.now() / 1000), desde = ate - 7 * 86400;
const get = async (p) => { try { const r = await fetch(`${G}/${p}${p.includes('?') ? '&' : '?'}access_token=${T}`); const j = await r.json(); return j.error ? { erro: j.error.message } : j; } catch (e) { return { erro: String(e.message) }; } };
const total = (j, nome) => j?.data?.find(d => d.name === nome)?.total_value?.value ?? null;

const perfil = await get(`${U}?fields=username,followers_count,follows_count,media_count`);
const conta = await get(`${U}/insights?metric=reach,views,accounts_engaged,total_interactions,profile_views,website_clicks,follows_and_unfollows&period=day&metric_type=total_value&since=${desde}&until=${ate}`);
const alcanceTipo = await get(`${U}/insights?metric=reach&period=day&metric_type=total_value&breakdown=follow_type&since=${desde}&until=${ate}`);
const midia = await get(`${U}/media?fields=id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count&limit=50`);
const posts = [];
for (const m of midia.data || []) {
  const ins = await get(`${m.id}/insights?metric=reach,views,saved,shares,total_interactions`);
  const v = n => ins?.data?.find(d => d.name === n)?.values?.[0]?.value ?? null;
  posts.push({ id: m.id, tipo: m.media_product_type || m.media_type, link: m.permalink, data: m.timestamp, legenda: (m.caption || '').split('\n')[0].slice(0, 90),
    curtidas: m.like_count ?? null, comentarios: m.comments_count ?? null, alcance: v('reach'), visualizacoes: v('views'), salvamentos: v('saved'), compartilhamentos: v('shares'), interacoes: v('total_interactions') });
}
const bt = alcanceTipo?.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];
const out = {
  data: HOJE, periodo: { desde: new Date(desde * 1000).toISOString().slice(0, 10), ate: new Date(ate * 1000).toISOString().slice(0, 10) },
  perfil: { usuario: perfil.username ?? null, seguidores: perfil.followers_count ?? null, seguindo: perfil.follows_count ?? null, publicacoes: perfil.media_count ?? null },
  semana: { alcance: total(conta, 'reach'), visualizacoes: total(conta, 'views'), contas_engajadas: total(conta, 'accounts_engaged'), interacoes: total(conta, 'total_interactions'),
    visitas_perfil: total(conta, 'profile_views'), cliques_site: total(conta, 'website_clicks'), seguir_deixar: total(conta, 'follows_and_unfollows'),
    alcance_seguidores: bt.find(r => r.dimension_values?.[0] === 'FOLLOWER')?.value ?? null, alcance_nao_seguidores: bt.find(r => r.dimension_values?.[0] === 'NON_FOLLOWER')?.value ?? null },
  publicacoes: posts.sort((a, b) => (b.interacoes ?? -1) - (a.interacoes ?? -1)),
  erros: [perfil.erro, conta.erro, alcanceTipo.erro, midia.erro].filter(Boolean)
};
fs.mkdirSync('content/social/metricas', { recursive: true });
fs.writeFileSync(`content/social/metricas/${HOJE}.json`, JSON.stringify(out, null, 1));
console.log(`métricas: ${out.perfil.seguidores ?? '?'} seguidores, ${posts.length} publicações, erros: ${out.erros.length}`);
