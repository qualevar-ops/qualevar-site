// Token do Instagram: diagnóstico das permissões e renovação automática pelos mecanismos oficiais.
//   node scripts/social/token.mjs diagnostico   → tipo do token, conta, permissões de insights (nunca imprime o token)
//   node scripts/social/token.mjs renovar       → renova o token de longa duração (Login do Instagram:
//        GET graph.instagram.com/refresh_access_token, válido por mais 60 dias; o token precisa ter mais de 24 h).
//        Se a Meta devolver um token diferente, grava no segredo META_TOKEN pela API oficial do GitHub
//        (criptografado com a chave pública do repositório), usando GH_SECRETS_TOKEN (token do GitHub com
//        permissão só de "Secrets: write" neste repositório). Sem ele, registra o aviso e o vencimento.
// Estado (sem o token) em content/social/acompanhamento/token.json.
import fs from 'node:fs';

const E = process.env, T = E.META_TOKEN || '', U = E.IG_USER_ID || '', CMD = process.argv[2] || 'diagnostico';
const ARQ = 'content/social/acompanhamento/token.json', REPO = E.GITHUB_REPOSITORY || 'qualevar-ops/qualevar';
const estado = (() => { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch { return {}; } })();
const salvar = () => { fs.mkdirSync('content/social/acompanhamento', { recursive: true }); fs.writeFileSync(ARQ, JSON.stringify(estado, null, 1) + '\n'); };
const tipo = T.startsWith('IG') ? 'login_instagram' : T.startsWith('EA') ? 'login_facebook' : (T ? 'desconhecido' : 'ausente');
const IG = 'https://graph.instagram.com/v21.0', FB = 'https://graph.facebook.com/v21.0', G = tipo === 'login_instagram' ? IG : FB;
async function get(url) {
  try { const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'access_token=' + encodeURIComponent(T)); const j = await r.json(); return j; }
  catch (e) { return { error: { message: String(e.message) } }; }
}
const erro = j => j?.error ? { mensagem: j.error.message?.slice(0, 160), codigo: j.error.code, subcodigo: j.error.error_subcode ?? null, tipo: j.error.type } : null;

async function diagnostico() {
  const d = { verificado_em: new Date().toISOString(), tipo_token: tipo };
  const me = await get(`${G}/me?fields=${tipo === 'login_instagram' ? 'user_id,username,account_type' : 'id,name'}`);
  d.conta = erro(me) || { usuario: me.username ?? me.name ?? null, tipo_conta: me.account_type ?? null, id_confere_com_IG_USER_ID: (me.user_id ?? me.id) ? String(me.user_id ?? me.id) === String(U) : null };
  if (tipo === 'login_facebook') {
    const p = await get(`${FB}/me/permissions`);
    d.permissoes_concedidas = erro(p) || (p.data || []).filter(x => x.status === 'granted').map(x => x.permission);
    const dbg = await get(`${FB}/debug_token?input_token=${encodeURIComponent(T)}`);
    const x = dbg.data || {};
    d.validade = erro(dbg) || { valido: x.is_valid ?? null, expira: x.expires_at === 0 ? 'nunca' : (x.expires_at ? new Date(x.expires_at * 1000).toISOString().slice(0, 10) : null),
      acesso_a_dados_expira: x.data_access_expires_at ? new Date(x.data_access_expires_at * 1000).toISOString().slice(0, 10) : null, escopos: x.scopes || null };
  }
  const alvo = String((me.user_id ?? null) || U);
  const t1 = await get(`${G}/${U}/insights?metric=reach&period=day`);
  d.insights_conta_IG_USER_ID = erro(t1) || 'ok';
  if (alvo !== String(U)) { const t2 = await get(`${G}/${alvo}/insights?metric=reach&period=day`); d.insights_conta_id_do_token = erro(t2) || 'ok'; }
  const t3 = await get(`${G}/me/insights?metric=reach&period=day`);
  d.insights_conta_me = erro(t3) || 'ok';
  const m = await get(`${G}/${U}/media?fields=id&limit=1`);
  d.leitura_publicacoes = erro(m) || 'ok';
  if (m.data?.[0]) { const t4 = await get(`${G}/${m.data[0].id}/insights?metric=reach`); d.insights_publicacao = erro(t4) || 'ok'; }
  d.insights_ok = [d.insights_conta_IG_USER_ID, d.insights_conta_me, d.insights_publicacao].some(x => x === 'ok');
  Object.assign(estado, { diagnostico: d });
  console.log(JSON.stringify(d, null, 1));
  return d;
}

async function gravarSegredo(valor) {
  const G2 = E.GH_SECRETS_TOKEN;
  if (!G2) return 'sem GH_SECRETS_TOKEN: o token novo não pôde ser gravado';
  const sodium = (await import('libsodium-wrappers')).default; await sodium.ready;
  const h = { Authorization: `Bearer ${G2}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  const pk = await (await fetch(`https://api.github.com/repos/${REPO}/actions/secrets/public-key`, { headers: h })).json();
  const cif = sodium.crypto_box_seal(sodium.from_string(valor), sodium.from_base64(pk.key, sodium.base64_variants.ORIGINAL));
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/secrets/META_TOKEN`, { method: 'PUT', headers: h, body: JSON.stringify({ encrypted_value: sodium.to_base64(cif, sodium.base64_variants.ORIGINAL), key_id: pk.key_id }) });
  return r.ok ? 'gravado' : `falhou (HTTP ${r.status})`;
}

async function renovar() {
  const r = { tentado_em: new Date().toISOString(), tipo_token: tipo };
  if (tipo !== 'login_instagram') {
    r.resultado = 'token do Login do Facebook não tem renovação por chamada simples; o caminho oficial sem vencimento é um token de Usuário do Sistema no portfólio empresarial';
  } else {
    const j = await get(`${IG.replace('/v21.0', '')}/refresh_access_token?grant_type=ig_refresh_token`);
    if (j.error) r.resultado = `erro: ${erro(j).mensagem}`;
    else {
      console.log(`::add-mask::${j.access_token}`);
      r.expira_em = new Date(Date.now() + (j.expires_in || 0) * 1000).toISOString().slice(0, 10);
      r.token_mudou = j.access_token !== T;
      r.resultado = r.token_mudou ? `renovado; segredo: ${await gravarSegredo(j.access_token)}` : 'renovado (mesmo token, validade estendida)';
      estado.expira_em = r.expira_em;
    }
  }
  estado.renovacao = r;
  console.log(JSON.stringify(r, null, 1));
  if (/erro|não pôde|falhou/.test(r.resultado)) console.log(`::warning::token do Instagram: ${r.resultado}`);
}

if (!T) { console.log('::warning::META_TOKEN ausente'); process.exit(0); }
if (CMD === 'diagnostico') await diagnostico();
if (CMD === 'renovar') { await renovar(); await diagnostico(); }
salvar();
