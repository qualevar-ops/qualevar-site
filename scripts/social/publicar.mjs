// Publica as peças do dia pelas APIs oficiais de cada rede, quando as credenciais existem como segredos do repositório.
// Sem credencial, a rede fica "aguardando_credencial" e nada é enviado. Toda publicação é registrada em
// content/social/publicacoes.csv (data, peça, rede, id, link) e no meta.json da peça.
//   node scripts/social/publicar.mjs [--data AAAA-MM-DD] [--slug X] [--simular]
// Segredos usados: META_TOKEN, IG_USER_ID, FB_PAGE_ID, FB_PAGE_TOKEN, PINTEREST_TOKEN, PINTEREST_BOARD_ID,
//                  YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN.
// TikTok: a API de publicação exige auditoria do aplicativo; até lá, os vídeos ficam prontos para envio assistido.
import fs from 'node:fs';
import path from 'node:path';
import { verificarCategorias } from '../../src/marketing/categoria-publicada.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const SAIDA = 'content/social', BASE = process.env.SOCIAL_BASE || 'https://qualevar.com.br/social', E = process.env;
// Horário de Brasília (UTC-3). Publica as peças de hoje cuja hora já chegou (com 20 min de folga) e recupera as de ontem não publicadas.
const AGORA = new Date(Date.now() - 3 * 36e5), HOJE = AGORA.toISOString().slice(0, 10), ONTEM = new Date(AGORA - 864e5).toISOString().slice(0, 10);
const HHMM = AGORA.toISOString().slice(11, 16);
const DATA = arg('data', null), SIMULAR = !!arg('simular'), TUDO_HOJE = !!arg('agora');
const naHora = m => TUDO_HOJE || !m.hora || m.data < HOJE || HHMM >= (([h, mm]) => `${String(h - (mm < 20 ? 1 : 0)).padStart(2, '0')}:${String((mm + 40) % 60).padStart(2, '0')}`)(m.hora.split(':').map(Number));
// Token do login do Instagram (IGAA…) usa graph.instagram.com; token de usuário do sistema/Página (EAA…) usa graph.facebook.com.
const G = String(E.META_TOKEN || '').startsWith('IG') ? 'https://graph.instagram.com/v21.0' : 'https://graph.facebook.com/v21.0';
if (arg('verificar')) {
  const r = await fetch(`${G}/${E.IG_USER_ID}?fields=username,followers_count,media_count&access_token=${E.META_TOKEN}`);
  console.log('verificação Instagram:', r.status, (await r.text()).replace(/access_token=[^&"]+/g, '').slice(0, 300));
  process.exit(0);
}
const espera = ms => new Promise(r => setTimeout(r, ms));

async function req(url, opt = {}) {
  const r = await fetch(url, opt), t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = { texto: t.slice(0, 300) }; }
  if (!r.ok || j.error) throw new Error(`${r.status} ${JSON.stringify(j.error || j).slice(0, 300)}`);
  return j;
}
const form = o => new URLSearchParams(Object.entries(o).filter(([, v]) => v != null).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)]));
async function online(url) { try { return (await fetch(url, { method: 'HEAD' })).ok; } catch { return false; } }

// Pausa editorial do Instagram: enquanto ops/pausa-instagram.md existir, nada é enviado ao Instagram (as outras redes seguem).
const PAUSA_IG = fs.existsSync('ops/pausa-instagram.md');
if (PAUSA_IG) console.log('::notice::Instagram em pausa editorial (ops/pausa-instagram.md): nenhuma publicação será enviada.');
const REDES = {
  instagram: {
    ok: () => E.META_TOKEN && E.IG_USER_ID && !PAUSA_IG,
    async enviar(m, url) {
      const T = E.META_TOKEN, U = `${G}/${E.IG_USER_ID}`;
      let criacao;
      if (m.arquivos.includes('reel.mp4')) {
        criacao = await req(`${U}/media`, { method: 'POST', body: form({ media_type: 'REELS', video_url: url('reel.mp4'), cover_url: url(m.capa || 'story.png'), caption: m.legendas.instagram, share_to_feed: true, access_token: T }) });
        for (let k = 0; k < 40; k++) { const s = await req(`${G}/${criacao.id}?fields=status_code&access_token=${T}`); if (s.status_code === 'FINISHED') break; if (s.status_code === 'ERROR') throw new Error('processamento do vídeo falhou'); await espera(15000); }
      } else {
        const slides = m.arquivos.filter(f => f.startsWith('slide-'));
        const filhos = [];
        if (slides.length > 1) for (const f of slides) filhos.push((await req(`${U}/media`, { method: 'POST', body: form({ image_url: url(f), is_carousel_item: true, access_token: T }) })).id);
        criacao = slides.length === 1
          ? await req(`${U}/media`, { method: 'POST', body: form({ image_url: url(slides[0]), caption: m.legendas.instagram, access_token: T }) })
          : await req(`${U}/media`, { method: 'POST', body: form({ media_type: 'CAROUSEL', children: filhos.join(','), caption: m.legendas.instagram, access_token: T }) });
        await espera(8000);
      }
      const pub = await req(`${U}/media_publish`, { method: 'POST', body: form({ creation_id: criacao.id, access_token: T }) });
      const link = (await req(`${G}/${pub.id}?fields=permalink&access_token=${T}`)).permalink;
      // Story de chamada com a capa da peça (vira material para os destaques). Falha no story não desfaz o post.
      let story = null;
      try {
        const capa = m.arquivos.includes('reel.mp4') ? null : m.arquivos.find(f => f.startsWith('slide-'));
        if (capa && m.linha === 3) {
          const st = await req(`${U}/media`, { method: 'POST', body: form({ media_type: 'STORIES', image_url: url(capa), access_token: T }) });
          await espera(5000);
          story = (await req(`${U}/media_publish`, { method: 'POST', body: form({ creation_id: st.id, access_token: T }) })).id;
        }
      } catch (e) { console.log('story não publicado:', String(e.message).slice(0, 200)); }
      return { id: pub.id, link, story };
    }
  },
  facebook: {
    ok: () => E.FB_PAGE_ID && (E.FB_PAGE_TOKEN || E.META_TOKEN),
    async enviar(m, url) {
      const T = E.FB_PAGE_TOKEN || E.META_TOKEN, P = `${G}/${E.FB_PAGE_ID}`;
      if (m.arquivos.includes('reel.mp4')) {
        const r = await req(`${P}/videos`, { method: 'POST', body: form({ file_url: url('reel.mp4'), description: m.legendas.facebook, access_token: T }) });
        return { id: r.id, link: `https://www.facebook.com/${r.id}` };
      }
      const fotos = [];
      for (const f of m.arquivos.filter(f => f.startsWith('slide-'))) fotos.push({ media_fbid: (await req(`${P}/photos`, { method: 'POST', body: form({ url: url(f), published: false, access_token: T }) })).id });
      const r = await req(`${P}/feed`, { method: 'POST', body: form({ message: m.legendas.facebook, attached_media: fotos, access_token: T }) });
      return { id: r.id, link: `https://www.facebook.com/${r.id}` };
    }
  },
  pinterest: {
    ok: () => E.PINTEREST_TOKEN && E.PINTEREST_BOARD_ID,
    aplica: m => !m.linha || !!m.pin,
    async enviar(m, url) {
      const p = m.legendas.pinterest;
      const r = await req('https://api.pinterest.com/v5/pins', { method: 'POST', headers: { Authorization: `Bearer ${E.PINTEREST_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ board_id: E.PINTEREST_BOARD_ID, title: p.titulo, description: p.descricao, link: p.link, alt_text: m.titulo, media_source: { source_type: 'image_url', url: url(m.pin || 'pin.png') } }) });
      return { id: r.id, link: `https://www.pinterest.com/pin/${r.id}/` };
    }
  },
  youtube: {
    ok: () => E.YT_CLIENT_ID && E.YT_CLIENT_SECRET && E.YT_REFRESH_TOKEN,
    aplica: m => m.arquivos.includes('reel.mp4'),
    async enviar(m, url, dir) {
      const tok = (await req('https://oauth2.googleapis.com/token', { method: 'POST', body: form({ client_id: E.YT_CLIENT_ID, client_secret: E.YT_CLIENT_SECRET, refresh_token: E.YT_REFRESH_TOKEN, grant_type: 'refresh_token' }) })).access_token;
      const video = fs.readFileSync(path.join(m.base ? path.join(SAIDA, m.base) : dir, 'reel.mp4'));
      const ini = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', { method: 'POST',
        headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json', 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(video.length) },
        body: JSON.stringify({ snippet: { title: m.legendas.youtube.titulo, description: m.legendas.youtube.descricao, categoryId: '26', defaultLanguage: 'pt-BR' }, status: { privacyStatus: 'public', selfDeclaredMadeForKids: false } }) });
      if (!ini.ok) throw new Error(`${ini.status} ${(await ini.text()).slice(0, 300)}`);
      const r = await req(ini.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: video });
      return { id: r.id, link: `https://youtube.com/shorts/${r.id}` };
    }
  },
  tiktok: { ok: () => false, motivo: 'API de publicação do TikTok exige auditoria do aplicativo; vídeo pronto para envio assistido' }
};

// Só a linha visual 3 (agenda do Instagram aprovada em 07/12/2026) é publicada; peças antigas da linha 2 ficam como arquivo.
const pastas = fs.existsSync(SAIDA) ? fs.readdirSync(SAIDA).filter(d => (DATA ? d.startsWith(DATA) : (d.startsWith(HOJE) || d.startsWith(ONTEM))) && fs.existsSync(path.join(SAIDA, d, 'meta.json'))).sort() : [];
const reg = path.join(SAIDA, 'publicacoes.csv');
fs.mkdirSync(SAIDA, { recursive: true });
if (!fs.existsSync(reg)) fs.writeFileSync(reg, 'publicado_em,data,peca,rede,id,link\n');
for (const d of pastas.filter(d => !arg('slug') || d.endsWith(arg('slug')))) {
  const dir = path.join(SAIDA, d), mf = path.join(dir, 'meta.json'), m = JSON.parse(fs.readFileSync(mf, 'utf8'));
  if (m.amostra) { console.log(`${d}: amostra com dados de teste, não publicada`); continue; }
  if (m.linha !== 3) continue;
  if (!naHora(m)) { console.log(`${d}: agendada para ${m.hora}`); continue; }
  const url = f => `${BASE}/${m.base || d}/${f}`;
  if (!(await online(url(m.arquivos[0])))) { console.log(`${d}: mídias ainda não estão no ar (${url(m.arquivos[0])}); tentarei na próxima execução`); continue; }
  // Trava visual: a peça só sai se o controle de qualidade da renderização (qc.json, gerado pelo insta.mjs) passou.
  const qcArq = path.join(SAIDA, m.base || d, 'qc.json');
  const qc = fs.existsSync(qcArq) ? JSON.parse(fs.readFileSync(qcArq, 'utf8')) : null;
  const errosQc = qc ? Object.values(qc.slides || {}).flatMap(s => s.erros || []) : (m.base && !m.arquivos.includes('reel.mp4') ? ['peça sem controle de qualidade visual (qc.json ausente)'] : []);
  if (errosQc.length) {
    m.bloqueio = `controle visual: ${errosQc.slice(0, 3).join('; ')}`;
    fs.writeFileSync(mf, JSON.stringify(m, null, 1));
    fs.appendFileSync(path.join(SAIDA, 'bloqueios.log'), `${new Date().toISOString()} ${d} ${m.bloqueio}\n`);
    console.log(`::warning::${d}: não publicada (${m.bloqueio})`);
    continue;
  }
  // Trava editorial: categoria citada na peça precisa estar publicada e funcionando no site.
  const texto = [m.titulo, m.serie, JSON.stringify(m.legendas || {})].join(' ');
  const cat = await verificarCategorias(texto);
  if (!cat.ok) {
    m.bloqueio = `categoria não publicada no site: ${cat.faltando.join(', ')}`;
    fs.writeFileSync(mf, JSON.stringify(m, null, 1));
    fs.appendFileSync(path.join(SAIDA, 'bloqueios.log'), `${new Date().toISOString()} ${d} ${m.bloqueio}\n`);
    console.log(`::warning::${d}: não publicada (${m.bloqueio})`);
    continue;
  }
  for (const [rede, R] of Object.entries(REDES)) {
    if (m.status[rede] === 'publicado' || (R.aplica && !R.aplica(m))) continue;
    if (!R.ok()) { m.status[rede] = R.motivo ? 'envio_assistido' : 'aguardando_credencial'; continue; }
    if (SIMULAR) { console.log(`${d} → ${rede}: simulado`); continue; }
    try {
      const r = await R.enviar(m, url, dir);
      m.status[rede] = 'publicado'; (m.publicacoes ||= {})[rede] = { ...r, em: new Date().toISOString() };
      fs.appendFileSync(reg, [new Date().toISOString(), m.data, m.slug, rede, r.id, r.link].join(',') + '\n');
      console.log(`${d} → ${rede}: publicado ${r.link}`);
    } catch (e) { m.status[rede] = 'erro'; (m.erros ||= {})[rede] = String(e.message).slice(0, 300); console.log(`${d} → ${rede}: erro ${e.message}`); }
  }
  fs.writeFileSync(mf, JSON.stringify(m, null, 1));
}
if (!pastas.length) console.log(`nenhuma peça para ${DATA || HOJE}`);
