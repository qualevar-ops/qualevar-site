// Kits de marketing do CMO: importação, validação técnica, agenda, publicação no Instagram e métricas por peça.
// Estrutura de um kit (enviado pelo responsável, sem redesenho): content/social/kits/<id>/
//   LEIA_ME.md, calendario.csv (dia_relativo,formato,arquivo,legenda,hashtags), feed/NN/*.jpg|png (carrossel) ou
//   feed/NN_nome.png|jpg (imagem única), stories/*.jpg|png, reels/NN.mp4 + reels/NN_capa.jpg, grade.jpg (opcional).
// Sem calendario.csv o kit é importado a partir dos arquivos (ordem alfabética) e fica bloqueado até chegarem as legendas.
// Artes fora de 1080 px ou em PNG recebem uma versão de envio em JPEG (mesma imagem, só redimensionada), gerada
// na importação; o original nunca é alterado. Kit reprovado: REPROVADO.md na pasta; nada dele é publicado.
// Aprovação: content/social/kits/<id>/APROVADO.md com "aprovado_em: AAAA-MM-DD" (e opcional "inicio: AAAA-MM-DD").
// Sem esse arquivo nada é publicado. Com ops/pausa-kits.md presente, nada é publicado.
// Kit prioritário: PRIORITARIO.md na pasta (com "fixar: sim" se as peças devem ficar fixadas no perfil). Aprovado, suas
// peças passam à frente de todos os outros kits e saem na primeira janela livre, na ordem do calendário; as peças
// dos outros kits esperam e seguem depois, na ordem original. Fixar no perfil não existe na API: o script registra
// os links em content/social/acompanhamento/FIXAR.md para fixação no app.
// Em toda execução sai no máximo UMA publicação de todos os kits juntos, com intervalo mínimo de 1,5 h entre elas.
// calendario.csv pode trazer as colunas opcionais data (AAAA-MM-DD) e hora (HH:MM, Brasília): a peça sai nesse horário exato.
//   node scripts/social/kit.mjs importar|agendar|publicar|metricas|tudo [--kit kit-01] [--simular] [--prioritarios]
// Segredos: META_TOKEN, IG_USER_ID (mesmos de publicar.mjs). Nenhum gasto: só a API oficial gratuita.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';

const RAIZ = 'content/social/kits', BASE = process.env.SOCIAL_BASE || 'https://qualevar.com.br/social', E = process.env;
// Mídia pública: repositório qualevar-midia (só arquivos de publicação), independente do deploy do site.
// Cada arquivo é publicado com o hash no nome (identificador de versão) e conferido por SHA-256 antes de ir ao Instagram.
const MIDIA = (process.env.MIDIA_BASE || 'https://raw.githubusercontent.com/qualevar-ops/qualevar-midia/main').replace(/\/$/, '');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const CMD = process.argv[2] || 'tudo', SO_KIT = arg('kit', null), SIMULAR = !!arg('simular', false);
const AGORA = new Date(process.env.AGORA || Date.now());
const brt = d => new Date(d.getTime() - 3 * 36e5); // Brasília (UTC−3, sem horário de verão)
const HOJE = brt(AGORA).toISOString().slice(0, 10), HORA = brt(AGORA).toISOString().slice(11, 16);
// Pausa só dos kits do CMO. ops/pausa-instagram.md suspende apenas o pipeline antigo (publicar.mjs), que fica desativado.
const PAUSA = fs.existsSync('ops/pausa-kits.md');
const INTERVALO_H = 1.5, SO_PRIORITARIOS = !!arg('prioritarios', false);
const HORARIOS = ['12:00', '19:00']; // testados em alternância (as rotinas rodam às 11h47 e 18h47)

// ---------- leitura ----------
export function lerCSV(txt) {
  const linhas = []; let campo = '', linha = [], aspas = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (aspas) { if (c === '"' && txt[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') aspas = false; else campo += c; }
    else if (c === '"') aspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; linha.push(campo); campo = ''; if (linha.some(x => x !== '')) linhas.push(linha); linha = []; }
    else campo += c;
  }
  linha.push(campo); if (linha.some(x => x !== '')) linhas.push(linha);
  const [cab, ...resto] = linhas;
  return resto.map(l => Object.fromEntries(cab.map((k, i) => [k.trim(), (l[i] ?? '').trim()])));
}

export function tamanhoJPEG(buf) {
  if (buf[0] !== 0xFF || buf[1] !== 0xD8) return null;
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xFF) { i++; continue; }
    const m = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (m >= 0xC0 && m <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(m)) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return null;
}

export function tamanhoImagem(buf) {
  if (buf[0] === 0x89 && buf.toString('ascii', 1, 4) === 'PNG') return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), tipo: 'png' };
  const t = tamanhoJPEG(buf); return t ? { ...t, tipo: 'jpeg' } : null;
}
const PROP = { feed: [0.8, 1.91], stories: [0.5625, 0.5625] };
const sha256 = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const mimeDe = f => /\.jpe?g$/i.test(f) ? 'image/jpeg' : /\.png$/i.test(f) ? 'image/png' : /\.mp4$/i.test(f) ? 'video/mp4' : /\.mov$/i.test(f) ? 'video/quicktime' : 'application/octet-stream';
const MANIF = {};
function manifesto(dir) {
  if (!MANIF[dir]) { const f = path.join(dir, 'midia.json'); MANIF[dir] = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { versao: 1, arquivos: {} }; }
  return MANIF[dir];
}
// Registra a versão de envio: hash do arquivo, hash do mestre que a originou, tamanho, tipo e resolução.
function registrar(dir, rel, src) {
  const b = fs.readFileSync(path.join(dir, rel)), e = { sha256: crypto.createHash('sha256').update(b).digest('hex'), bytes: b.length, mime: mimeDe(rel), src_sha256: src };
  if (/^image\//.test(e.mime)) { try { const t = tamanhoImagem(b); e.w = t.w; e.h = t.h; } catch {} }
  manifesto(dir).arquivos[rel] = e; return rel;
}
// A versão de envio só é reaproveitada se veio do mesmo mestre (hash) e não foi alterada; senão é gerada de novo.
// Com <kit>/ENVIO_TRAVADO, as versões de envio existentes são mantidas como estão (as que já estão no repositório
// público e foram conferidas); só arquivos ausentes são gerados. Evita versões diferentes entre ambientes.
function atual(dir, rel, src) {
  const e = manifesto(dir).arquivos[rel], f = path.join(dir, rel);
  if (fs.existsSync(path.join(dir, 'ENVIO_TRAVADO')) && fs.existsSync(f)) return true;
  return !!e && fs.existsSync(f) && e.src_sha256 === src && sha256(f) === e.sha256;
}
export function caminhoPublico(id, dir, rel) { const h = sha256(path.join(dir, rel)).slice(0, 12); return `kits/${id}/${rel.replace(/(\.[^./]+)$/, `.${h}$1`)}`; }

function destinoEnvio(t, formato) {
  const r = t.w / t.h;
  if (formato === 'stories') return { w: 1080, h: 1920 };
  return Math.abs(r - 0.8) < 0.005 ? { w: 1080, h: 1350 } : { w: 1080, h: Math.round(1080 / r / 2) * 2 };
}
function imagemEnvio(dir, rel, formato) {
  const t = tamanhoImagem(fs.readFileSync(path.join(dir, rel))), alvo = destinoEnvio(t, formato), src = sha256(path.join(dir, rel));
  if (t.tipo === 'jpeg' && t.w === alvo.w && t.h === alvo.h) return registrar(dir, rel, src);
  // Qualidade máxima de JPEG (q 1, cor 4:4:4): o original (mestre) nunca é alterado; o Instagram exibe a 1080 px.
  const destRel = rel.replace(/\.(png|jpe?g)$/i, '.envio.1080.jpg'), dest = path.join(dir, destRel);
  const antigo = path.join(dir, rel.replace(/\.(png|jpe?g)$/i, '.envio.jpg')); if (fs.existsSync(antigo)) fs.unlinkSync(antigo);
  if (!atual(dir, destRel, src)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, rel), '-vf', `scale=${alvo.w}:${alvo.h}:flags=lanczos+accurate_rnd+full_chroma_int`, '-q:v', '1', '-qmin', '1', '-pix_fmt', 'yuvj444p', dest]);
  return registrar(dir, destRel, src);
}

function video(f) {
  try {
    const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', f]).toString());
    const v = j.streams.find(s => s.codec_type === 'video'), a = j.streams.find(s => s.codec_type === 'audio');
    const [n, d] = (v.r_frame_rate || '0/1').split('/').map(Number);
    return { w: v.width, h: v.height, codec: v.codec_name, pix: v.pix_fmt, fps: d ? n / d : 0, dur: +j.format.duration, audio: a ? a.codec_name : null, bytes: +j.format.size };
  } catch (e) { return { erro: String(e.message).slice(0, 120) }; }
}

const ehVideo = f => /\.(mp4|mov)$/i.test(f);
// Confere um vídeo (Reel, Story em vídeo ou item de carrossel) e diz se precisa de versão de envio.
function checarVideo(f, nome, [min, max], erros, avisos) {
  const v = video(f);
  if (v.erro) { erros.push(`${nome}: ${v.erro}`); return null; }
  const r = v.w / v.h;
  if (r < min * 0.99 || r > max * 1.01) erros.push(`${nome}: proporção ${v.w}×${v.h} fora do aceito para este formato`);
  if (v.w < 720) erros.push(`${nome}: ${v.w} px de largura (mínimo recomendado 720; ideal 1080)`); else if (v.w < 1080) avisos.push(`${nome}: ${v.w} px de largura (ideal 1080)`);
  if (!['h264', 'hevc'].includes(v.codec)) erros.push(`${nome}: codec ${v.codec} (esperado H.264 ou HEVC)`);
  if (v.dur < LIMITES.reelMin || v.dur > LIMITES.reelMax) erros.push(`${nome}: ${v.dur.toFixed(1)} s`);
  if (v.fps < 23 || v.fps > 60) erros.push(`${nome}: ${v.fps} fps (aceito: 23 a 60)`);
  if (!v.audio) avisos.push(`${nome}: sem trilha de áudio; versão de envio recebe trilha silenciosa (imagem idêntica)`);
  if (v.pix !== 'yuv420p') avisos.push(`${nome}: cor em ${v.pix}; versão de envio convertida para yuv420p`);
  if (v.bytes && v.dur && v.bytes * 8 / v.dur < 1.5e6) avisos.push(`${nome}: ${Math.round(v.bytes * 8 / v.dur / 1000)} kbps; o Instagram recomprime: pedir ao CMO exportação com mais qualidade`);
  return { audio: !v.audio, pix: v.pix !== 'yuv420p' };
}

// ---------- importar e validar ----------
const LIMITES = { legenda: 2200, hashtags: 30, jpegMB: 8, reelMin: 3, reelMax: 900 };
function validar(dir, p) {
  const erros = [], avisos = [];
  const arq = p.arquivos.map(f => path.join(dir, f));
  for (const f of arq) if (!fs.existsSync(f)) erros.push(`arquivo ausente: ${path.relative(dir, f)}`);
  if (erros.length) return { erros, avisos };
  if (p.formato === 'feed' || p.formato === 'stories') {
    if (p.formato === 'feed' && p.arquivos.length > 20) erros.push(`carrossel com ${p.arquivos.length} imagens (máximo 20)`);
    if (p.formato === 'stories' && p.arquivos.length !== 1) erros.push('Story com mais de um arquivo');
    const [min, max] = PROP[p.formato];
    p.envio_videos = {};
    for (const f of arq) {
      if (ehVideo(f)) { const e = checarVideo(f, path.relative(dir, f), [min, max], erros, avisos); if (e) p.envio_videos[path.relative(dir, f)] = e; continue; }
      const t = tamanhoImagem(fs.readFileSync(f)), nome = path.relative(dir, f);
      if (!t) { erros.push(`${nome}: não é JPEG nem PNG`); continue; }
      const r = t.w / t.h;
      if (r < min - 0.005 || r > max + 0.005) erros.push(`${nome}: proporção ${t.w}×${t.h} fora do aceito pelo Instagram (${p.formato === 'feed' ? '4:5 a 1,91:1' : '9:16'})`);
      if (t.w < 1080) avisos.push(`${nome}: ${t.w} px de largura (o Instagram exibe a 1080 px; pode perder nitidez)`);
      if (t.tipo !== 'jpeg' || t.w !== 1080) avisos.push(`${nome}: ${t.tipo.toUpperCase()} ${t.w}×${t.h}; versão de envio em JPEG ${destinoEnvio(t, p.formato).w}×${destinoEnvio(t, p.formato).h} (mesma arte, só redimensionada)`);
    }
  } else if (p.formato === 'reels') {
    const e = checarVideo(arq[0], p.arquivos[0], [0.5625, 0.5625], erros, avisos);
    if (e) p.envio = e;
    const capa = p.arquivos[1] && fs.existsSync(path.join(dir, p.arquivos[1])) && tamanhoImagem(fs.readFileSync(path.join(dir, p.arquivos[1])));
    if (!capa) erros.push('capa do Reel ausente (reels/NN_capa.jpg ou .png)');
    else if (Math.abs(capa.w / capa.h - 0.5625) > 0.006) erros.push(`capa ${capa.w}×${capa.h} (esperado 9:16)`);
  } else erros.push(`formato desconhecido: ${p.formato}`);
  const tags = (p.hashtags.match(/#\S+/g) || []).length;
  if ((p.legenda + '\n\n' + p.hashtags).length > LIMITES.legenda) erros.push('legenda acima de 2.200 caracteres');
  if (tags > LIMITES.hashtags) erros.push(`${tags} hashtags (máximo 30)`);
  if (!String(p.legenda || '').trim()) erros.push('legenda ausente (aguardando o CMO)');
  if (/R\$\s?\d/.test(p.legenda)) avisos.push('legenda cita preço: confirmar fonte e data antes de publicar');
  return { erros, avisos };
}

function arquivosDa(dir, linha) {
  const a = linha.arquivo.replace(/^\.?\//, '');
  const img = f => /\.(jpe?g|png|mp4|mov)$/i.test(f) && !/\.envio\./i.test(f) && !/_capa\./i.test(f);
  if (linha.formato === 'feed' && fs.existsSync(path.join(dir, a)) && fs.statSync(path.join(dir, a)).isDirectory()) return fs.readdirSync(path.join(dir, a)).filter(img).sort().map(f => `${a}/${f}`);
  if (linha.formato === 'reels') { const c = a.replace(/\.(mp4|mov)$/i, '_capa'); return [a, fs.existsSync(path.join(dir, c + '.png')) ? c + '.png' : c + '.jpg']; }
  return [a];
}

function importar(id) {
  const dir = path.join(RAIZ, id), mf = path.join(dir, 'kit.json');
  const antigo = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : null;
  const reprovado = fs.existsSync(path.join(dir, 'REPROVADO.md'));
  const cal = fs.existsSync(path.join(dir, 'calendario.csv')) ? lerCSV(fs.readFileSync(path.join(dir, 'calendario.csv'), 'utf8')) : calendarioPelosArquivos(dir);
  const pecas = cal.map((l, i) => {
    const p = { n: i + 1, dia_relativo: +l.dia_relativo, formato: l.formato, arquivos: arquivosDa(dir, l), legenda: l.legenda, hashtags: l.hashtags, ...(/^\d{4}-\d{2}-\d{2}$/.test(l.data || '') ? { data_fixa: l.data, hora_fixa: /^\d{2}:\d{2}$/.test(l.hora || '') ? l.hora : '12:00' } : {}) };
    const v = validar(dir, p);
    // A versão de envio do Reel é gerada já na importação, para estar publicada no site antes da data de postagem.
    if (p.formato === 'reels' && p.arquivos[1] && fs.existsSync(path.join(dir, p.arquivos[1])) && !v.erros.some(x => /capa/.test(x))) { try { p.capa_envio = imagemEnvio(dir, p.arquivos[1], 'stories'); } catch (e) { v.erros.push(`capa de envio não gerada: ${String(e.message).slice(0, 80)}`); } }
    if (p.formato === 'reels' && p.envio && !v.erros.length) { try { p.arquivo_envio = versaoEnvio(dir, p); } catch (e) { v.avisos.push(`versão de envio não gerada: ${String(e.message).slice(0, 80)}`); } }
    if ((p.formato === 'feed' || p.formato === 'stories') && !v.erros.some(x => /proporção|não é JPEG|ausente:/.test(x))) {
      try { p.arquivos_envio = p.arquivos.map(f => ehVideo(f) ? versaoEnvio(dir, { arquivos: [f], envio: p.envio_videos?.[f] }) : imagemEnvio(dir, f, p.formato)); } catch (e) { v.erros.push(`versão de envio não gerada: ${String(e.message).slice(0, 80)}`); }
    }
    const velho = antigo?.pecas?.find(x => x.n === p.n && x.arquivos.join() === p.arquivos.join());
    const st = velho ? { status: velho.status, data: velho.data, hora: velho.hora, ig: velho.ig, metricas: velho.metricas, erro: velho.erro, tentativas: velho.tentativas } : { status: 'aguardando_aprovacao' };
    if (reprovado && st.status !== 'publicado') { st.status = 'reprovado'; delete st.data; delete st.hora; }
    return { ...p, validacao: v, ...st };
  });
  const dias = pecas.map(p => p.dia_relativo), repetidos = dias.filter((d, i) => dias.indexOf(d) !== i);
  const kit = { id, reprovado, calendario: fs.existsSync(path.join(dir, 'calendario.csv')), recebido_em: antigo?.recebido_em || new Date().toISOString(), aprovacao: lerAprovacao(dir), prioridade: lerPrioridade(dir), pecas,
    resumo: { pecas: pecas.length, erros: pecas.reduce((s, p) => s + p.validacao.erros.length, 0), avisos: pecas.reduce((s, p) => s + p.validacao.avisos.length, 0), dias_repetidos: [...new Set(repetidos)] } };
  fs.writeFileSync(mf, JSON.stringify(kit, null, 1));
  const man = manifesto(dir); for (const r of Object.keys(man.arquivos)) if (!fs.existsSync(path.join(dir, r))) delete man.arquivos[r];
  // Lista do que precisa estar no repositório público (hash no nome); usada pela sincronização e pela conferência.
  const usados = pecas.flatMap(p => p.status === 'reprovado' ? [] : arquivosEnvio(p)).filter(r => fs.existsSync(path.join(dir, r)));
  man.publicos = Object.fromEntries(usados.map(r => [r, caminhoPublico(id, dir, r)]));
  fs.writeFileSync(path.join(dir, 'midia.json'), JSON.stringify(man, null, 1));
  fs.writeFileSync(path.join(dir, 'VALIDACAO.md'), relatorioValidacao(kit));
  console.log(`${id}: ${pecas.length} peças, ${kit.resumo.erros} erros, ${kit.resumo.avisos} avisos`);
  return kit;
}

function calendarioPelosArquivos(dir) {
  const img = f => /\.(jpe?g|png)$/i.test(f) && !/\.envio\./i.test(f), ls = d => fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d)).sort() : [];
  const linhas = [];
  for (const f of ls('feed')) if (img(f) || fs.statSync(path.join(dir, 'feed', f)).isDirectory()) linhas.push({ formato: 'feed', arquivo: `feed/${f}` });
  for (const f of ls('reels')) if (/\.mp4$/i.test(f) && !/\.envio\./.test(f)) linhas.push({ formato: 'reels', arquivo: `reels/${f}` });
  for (const f of ls('stories')) if (img(f) || (ehVideo(f) && !/\.envio\./.test(f))) linhas.push({ formato: 'stories', arquivo: `stories/${f}` });
  return linhas.map((l, i) => ({ dia_relativo: String(i + 1), legenda: '', hashtags: '', ...l }));
}

function lerAprovacao(dir) {
  const f = path.join(dir, 'APROVADO.md'); if (!fs.existsSync(f)) return null;
  const t = fs.readFileSync(f, 'utf8'), m = k => (t.match(new RegExp(`${k}:\\s*(\\d{4}-\\d{2}-\\d{2})`)) || [])[1];
  return { aprovado_em: m('aprovado_em'), inicio: m('inicio') || null };
}

function lerPrioridade(dir) {
  const f = path.join(dir, 'PRIORITARIO.md'); if (!fs.existsSync(f)) return null;
  return { fixar: /fixar:\s*(sim|true|yes)/i.test(fs.readFileSync(f, 'utf8')) };
}

function relatorioValidacao(k) {
  const estado = (k.prioridade ? `PRIORITÁRIO${k.prioridade.fixar ? ' (fixar no perfil)' : ''}: passa à frente dos outros kits assim que aprovado. ` : '') + (k.reprovado ? 'REPROVADO: nenhuma peça deste kit será publicada.' : k.aprovacao ? `Aprovado em ${k.aprovacao.aprovado_em}.` : 'Aguardando aprovação do responsável (sem APROVADO.md nada é publicado).');
  const l = [`# ${k.id}: validação técnica`, '', `Recebido em ${k.recebido_em.slice(0, 10)}. ${estado}${k.calendario === false ? ' Sem calendario.csv: peças listadas pelos arquivos, aguardando legendas e ordem do CMO.' : ''}`, '',
    '| Nº | Dia | Formato | Arquivos | Data | Status | Erros | Avisos |', '| --- | --- | --- | --- | --- | --- | --- | --- |'];
  for (const p of k.pecas) l.push(`| ${p.n} | ${p.dia_relativo} | ${p.formato} | ${p.arquivos.length} | ${p.data ? `${p.data} ${p.hora}` : '—'} | ${p.status} | ${p.validacao.erros.join('; ') || '—'} | ${p.validacao.avisos.join('; ') || '—'} |`);
  return l.join('\n') + '\n';
}

// ---------- agenda ----------
function somaDias(d, n) { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
function agendar(k) {
  if (k.reprovado || !k.aprovacao?.aprovado_em) return k;
  const inicio = k.aprovacao.inicio || somaDias(k.aprovacao.aprovado_em, 1);
  for (const p of k.pecas) {
    if (p.status === 'publicado') continue;
    if (p.validacao.erros.length) { p.status = 'bloqueado_validacao'; continue; }
    if (p.data_fixa) { p.data = p.data_fixa; p.hora = p.hora_fixa; }
    else if (k.prioridade) { p.data = k.aprovacao.inicio || k.aprovacao.aprovado_em; p.hora = '00:00'; } // primeira janela livre
    else { p.data = somaDias(inicio, p.dia_relativo - 1); p.hora = HORARIOS[p.dia_relativo % 2]; }
    if (p.status === 'aguardando_aprovacao' || p.status === 'bloqueado_validacao') p.status = 'agendado';
  }
  return k;
}

// ---------- publicação (API oficial do Instagram) ----------
const G = String(E.META_TOKEN || '').startsWith('IG') ? 'https://graph.instagram.com/v21.0' : 'https://graph.facebook.com/v21.0';
const form = o => new URLSearchParams(Object.entries(o).filter(([, v]) => v != null));
async function req(url, opt = {}) {
  const r = await fetch(url, opt); const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(j.error?.message || `HTTP ${r.status}`);
  return j;
}
async function aguardar(id, tentativas = 40) {
  for (let i = 0; i < tentativas; i++) {
    const s = await req(`${G}/${id}?fields=status_code,status&access_token=${E.META_TOKEN}`);
    if (s.status_code === 'FINISHED') return;
    if (s.status_code === 'ERROR' || s.status_code === 'EXPIRED') throw new Error(`processamento: ${s.status || s.status_code}`);
    await new Promise(r => setTimeout(r, 6000));
  }
  throw new Error('processamento da mídia não terminou a tempo');
}
// Falhas passageiras da API: a peça volta para a fila (até 3 tentativas). Antes de QUALQUER envio o perfil é consultado:
// se a mesma legenda já está no ar (outra execução, disparo externo ou manual), a peça é marcada como publicada e nada é reenviado.
const TRANSITORIO = /not available|not ready|try again|temporar|unexpected error|HTTP 5\d\d|processamento da m[ií]dia n[aã]o terminou/i;
async function jaPublicada(p) {
  const ini = String(`${p.legenda || ''}`).trim().slice(0, 80);
  if (!ini) return null;
  const r = await req(`${G}/${E.IG_USER_ID}/media?fields=id,caption,permalink,timestamp&limit=10&access_token=${E.META_TOKEN}`).catch(() => ({ data: [] }));
  const m = (r.data || []).find(x => String(x.caption || '').trim().startsWith(ini) && (AGORA - new Date(x.timestamp)) < 48 * 36e5);
  return m ? { id: m.id, permalink: m.permalink || null, publicado_em: m.timestamp } : null;
}
function versaoEnvio(dir, p) {
  const orig = path.join(dir, p.arquivos[0]), src = sha256(orig);
  if (!p.envio || (!p.envio.audio && !p.envio.pix)) return registrar(dir, p.arquivos[0], src);
  const destRel = p.arquivos[0].replace(/\.(mp4|mov)$/i, '.envio.mp4'), dest = path.join(dir, destRel);
  if (!atual(dir, destRel, src)) {
    const a = ['-y', '-loglevel', 'error', '-i', orig];
    if (p.envio.audio) a.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest');
    a.push('-map', '0:v:0'); if (p.envio.audio) a.push('-map', '1:a:0'); else a.push('-map', '0:a?');
    a.push('-c:v', 'libx264', '-crf', '16', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', dest);
    execFileSync('ffmpeg', a);
  }
  return registrar(dir, destRel, src);
}
function arquivosEnvio(p) { const a = [...(p.arquivos_envio || p.arquivos)]; if (p.formato === 'reels') { a.splice(0, a.length, p.arquivo_envio || p.arquivos[0], p.capa_envio || p.arquivos[1]); } return a; }
// Confere, antes de publicar, cada arquivo no endereço público: disponível (200), tipo de conteúdo correto,
// SHA-256 idêntico ao do arquivo de envio do repositório e resolução esperada. Qualquer diferença bloqueia.
async function midiaNoAr(k, p) {
  const dir = path.join(RAIZ, k.id), problemas = [];
  for (const f of arquivosEnvio(p)) {
    const u = `${MIDIA}/${caminhoPublico(k.id, dir, f)}`, esperado = sha256(path.join(dir, f)), tipo = mimeDe(f);
    try {
      const r = await fetch(u, { cache: 'no-store' });
      if (!r.ok) { problemas.push(`${f}: ${r.status}`); continue; }
      const ct = (r.headers.get('content-type') || '').split(';')[0].trim(), b = Buffer.from(await r.arrayBuffer());
      const h = crypto.createHash('sha256').update(b).digest('hex');
      if (h !== esperado) { problemas.push(`${f}: hash diferente`); continue; }
      if (/^image\//.test(tipo) && ct !== tipo) problemas.push(`${f}: tipo ${ct || '?'} (esperado ${tipo})`);
      if (/^video\//.test(tipo) && !/^video\/|application\/octet-stream/.test(ct)) problemas.push(`${f}: tipo ${ct}`);
      if (/^image\//.test(tipo)) { const t = tamanhoImagem(b); if (t.w !== 1080) problemas.push(`${f}: largura ${t.w}`); }
    } catch (e) { problemas.push(`${f}: ${String(e.message).slice(0, 40)}`); }
  }
  return problemas;
}

async function enviar(k, p) {
  const dir = path.join(RAIZ, k.id), U = `${G}/${E.IG_USER_ID}`, T = E.META_TOKEN, url = f => `${MIDIA}/${caminhoPublico(k.id, dir, f)}`;
  const legenda = `${p.legenda}\n\n${p.hashtags}`.trim();
  let criacao;
  const env = p.arquivos_envio || p.arquivos;
  if (p.formato === 'feed' && env.length === 1) {
    criacao = await req(`${U}/media`, { method: 'POST', body: form({ image_url: url(env[0]), caption: legenda, access_token: T }) });
    await aguardar(criacao.id);
  } else if (p.formato === 'feed') {
    const filhos = [];
    for (const f of env) {
      if (ehVideo(f)) { const c = await req(`${U}/media`, { method: 'POST', body: form({ media_type: 'VIDEO', video_url: url(f), is_carousel_item: true, access_token: T }) }); await aguardar(c.id); filhos.push(c.id); }
      else { const c = await req(`${U}/media`, { method: 'POST', body: form({ image_url: url(f), is_carousel_item: true, access_token: T }) }); await aguardar(c.id); filhos.push(c.id); }
    }
    criacao = await req(`${U}/media`, { method: 'POST', body: form({ media_type: 'CAROUSEL', children: filhos.join(','), caption: legenda, access_token: T }) });
    await aguardar(criacao.id);
  } else if (p.formato === 'reels') {
    const v = p.arquivo_envio || p.arquivos[0];
    criacao = await req(`${U}/media`, { method: 'POST', body: form({ media_type: 'REELS', video_url: url(v), cover_url: url(p.capa_envio || p.arquivos[1]), caption: legenda, share_to_feed: true, access_token: T }) });
    await aguardar(criacao.id);
  } else {
    if (ehVideo(env[0])) { criacao = await req(`${U}/media`, { method: 'POST', body: form({ media_type: 'STORIES', video_url: url(env[0]), access_token: T }) }); await aguardar(criacao.id); }
    else { criacao = await req(`${U}/media`, { method: 'POST', body: form({ media_type: 'STORIES', image_url: url(env[0]), access_token: T }) }); await aguardar(criacao.id); }
  }
  // O contêiner pode levar alguns segundos para ficar disponível mesmo após FINISHED ("Media ID is not available").
  let pub;
  for (let i = 0; ; i++) {
    try { pub = await req(`${U}/media_publish`, { method: 'POST', body: form({ creation_id: criacao.id, access_token: T }) }); break; }
    catch (e) { if (i >= 5 || !TRANSITORIO.test(e.message)) throw e; await new Promise(r => setTimeout(r, 10000)); }
  }
  const info = await req(`${G}/${pub.id}?fields=permalink,timestamp&access_token=${T}`).catch(() => ({}));
  return { id: pub.id, permalink: info.permalink || null, publicado_em: info.timestamp || new Date().toISOString() };
}

// Escolhe UMA peça entre todos os kits: primeiro as dos kits prioritários (ordem do calendário), depois as vencidas dos
// demais (pela data e hora originais). Respeita o intervalo mínimo desde a última publicação de qualquer kit.
function escolher(kits) {
  const limite = brt(new Date(AGORA.getTime() + 25 * 6e4)).toISOString().slice(11, 16);
  // Peças com hora fixa do CMO não saem antes do horário; as demais podem sair até 25 min antes (rotinas de 11h52 e 18h52).
  const vence = p => (p.status === 'agendado' || (p.status === 'erro' && TRANSITORIO.test(p.erro || '') && (p.tentativas || 0) < 3)) && (p.data < HOJE || (p.data === HOJE && p.hora <= (p.data_fixa ? HORA : limite)));
  const aptos = kits.filter(k => !k.reprovado && k.aprovacao?.aprovado_em && (!SO_PRIORITARIOS || k.prioridade));
  const fila = aptos.flatMap(k => k.pecas.filter(vence).map(p => ({ k, p })))
    .sort((x, y) => (!!y.k.prioridade - !!x.k.prioridade) || (x.k.prioridade ? x.k.id.localeCompare(y.k.id) || x.p.dia_relativo - y.p.dia_relativo : (x.p.data + x.p.hora).localeCompare(y.p.data + y.p.hora)));
  return fila[0] || null;
}

function ultimaPublicacao(kits) {
  const t = kits.flatMap(k => k.pecas.map(p => p.ig?.publicado_em)).filter(Boolean).map(x => new Date(x).getTime());
  return t.length ? Math.max(...t) : 0;
}

async function publicar(kits) {
  if (PAUSA) { console.log('::notice::kits em pausa (ops/pausa-kits.md), nada publicado'); return; }
  if (!E.META_TOKEN || !E.IG_USER_ID) { console.log('::warning::credenciais do Instagram ausentes'); return; }
  const esc = escolher(kits);
  if (!esc) { console.log('nenhuma peça para agora'); return; }
  const { k, p } = esc;
  const desde = (AGORA - ultimaPublicacao(kits)) / 36e5;
  if (desde < INTERVALO_H) { console.log(`${k.id}#${p.n} aguarda: última publicação há ${desde.toFixed(1)} h (mínimo ${INTERVALO_H} h)`); return; }
  const faltando = await midiaNoAr(k, p);
  if (faltando.length) { p.aviso_midia = `mídia pública não conferida: ${faltando.slice(0, 3).join('; ')}`; console.log(`::warning::${k.id}#${p.n} aguarda: ${p.aviso_midia}`); return; }
  delete p.aviso_midia;
  if (SIMULAR) { console.log(`simularia ${k.id}#${p.n} (${p.formato}, ${p.arquivos.length} arquivo(s))${k.prioridade ? ' [prioritário]' : ''}`); return; }
  // Uma peça por execução, para nunca duplicar nem atropelar a ordem.
  const eraErro = p.status === 'erro';
  p.tentativas = (p.tentativas || 0) + 1;
  p.status = 'publicando'; fs.writeFileSync(path.join(RAIZ, k.id, 'kit.json'), JSON.stringify(k, null, 1));
  try {
    p.ig = (await jaPublicada(p)) || await enviar(k, p); p.status = 'publicado'; delete p.erro;
    if (k.prioridade?.fixar) p.fixar = 'pendente';
    fs.appendFileSync('content/social/publicacoes.csv', [p.ig.publicado_em, `${k.id}#${p.n}`, 'instagram', p.ig.id, p.ig.permalink || ''].join(',') + '\n');
    console.log(`${k.id}#${p.n} publicado: ${p.ig.permalink || p.ig.id}`);
  } catch (e) { p.status = 'erro'; p.erro = String(e.message).slice(0, 300); console.log(`::error::${k.id}#${p.n}: ${p.erro}`); }
}

// Lista do que deve ficar fixado no perfil (a API não fixa; a fixação é feita no app).
function relatorioFixar(kits) {
  const fix = kits.filter(k => k.prioridade?.fixar);
  const f = 'content/social/acompanhamento/FIXAR.md';
  if (!fix.length) return;
  const l = ['# Publicações para fixar no topo do perfil', '', 'A API do Instagram não fixa publicações: a fixação é feita no app (⋯ na publicação → Fixar no perfil).',
    'O Instagram permite até 3 fixadas. Fixe na ordem inversa (a última fixada aparece primeiro), para que a peça 1 fique à esquerda.', '',
    '| Kit | Peça | Status | Link |', '| --- | --- | --- | --- |'];
  for (const k of fix) for (const p of [...k.pecas].sort((a, b) => b.dia_relativo - a.dia_relativo)) l.push(`| ${k.id} | ${p.n} | ${p.status === 'publicado' ? 'publicada, fixar no app' : p.status} | ${p.ig?.permalink || '—'} |`);
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, l.join('\n') + '\n');
}

// ---------- métricas por peça (48 h e 7 dias; Stories só têm dados nas primeiras 24 h) ----------
const METRICAS = { feed: ['reach', 'saved', 'shares', 'total_interactions', 'views', 'profile_visits', 'follows'], reels: ['reach', 'saved', 'shares', 'total_interactions', 'views'], stories: ['reach', 'views', 'shares', 'total_interactions', 'follows', 'profile_visits', 'navigation'] };
async function insights(id, lista) {
  const r = {};
  for (const m of lista) {
    try { const j = await req(`${G}/${id}/insights?metric=${m}&access_token=${E.META_TOKEN}`); r[m] = j.data?.[0]?.values?.[0]?.value ?? j.data?.[0]?.total_value?.value ?? null; }
    catch (e) { r[m] = `indisponível (${String(e.message).slice(0, 60)})`; }
  }
  r.alcance_nao_seguidores = 'indisponível pela API por publicação';
  r.cliques_link = 'indisponível por publicação (link da bio)';
  return r;
}
async function metricas(k) {
  if (!E.META_TOKEN) return k;
  for (const p of k.pecas.filter(p => p.status === 'publicado' && p.ig?.id)) {
    const h = (AGORA - new Date(p.ig.publicado_em)) / 36e5; p.metricas ||= {};
    const janelas = p.formato === 'stories' ? [['24h', 1, 24]] : [['48h', 48, 72], ['7d', 168, 216]];
    for (const [nome, de, ate] of janelas) {
      if (h >= de && h < ate && !p.metricas[nome]) { p.metricas[nome] = { coletado_em: AGORA.toISOString(), ...(await insights(p.ig.id, METRICAS[p.formato])) }; console.log(`${k.id}#${p.n}: métricas ${nome}`); }
      if (h >= ate && !p.metricas[nome]) p.metricas[nome] = { coletado_em: AGORA.toISOString(), indisponivel: 'janela de coleta perdida' };
    }
  }
  fs.writeFileSync(path.join(RAIZ, k.id, 'RESULTADOS.md'), relatorioResultados(k));
  return k;
}
function relatorioResultados(k) {
  const v = (p, j, m) => { const x = p.metricas?.[j]?.[m]; return x == null ? '—' : (typeof x === 'number' ? String(x) : 'indisp.'); };
  const l = [`# ${k.id}: resultados por publicação (para o CMO)`, '', 'Janelas: 48 h e 7 dias após a publicação (Stories: 24 h). "indisp." = a API não fornece; "—" = ainda não coletado.',
    'Alcance de não seguidores e cliques por publicação não são fornecidos pela API oficial por peça.', '',
    '| Nº | Formato | Publicado | Link | Alcance 48h | Salvos 48h | Compart. 48h | Visitas ao perfil 48h | Seguidores 48h | Alcance 7d | Salvos 7d | Compart. 7d |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |'];
  for (const p of k.pecas) {
    const j = p.formato === 'stories' ? '24h' : '48h';
    l.push(`| ${p.n} | ${p.formato} | ${p.ig?.publicado_em?.slice(0, 16).replace('T', ' ') || p.status} | ${p.ig?.permalink || '—'} | ${v(p, j, 'reach')} | ${v(p, j, 'saved')} | ${v(p, j, 'shares')} | ${v(p, j, 'profile_visits')} | ${v(p, j, 'follows')} | ${v(p, '7d', 'reach')} | ${v(p, '7d', 'saved')} | ${v(p, '7d', 'shares')} |`);
  }
  return l.join('\n') + '\n';
}

// ---------- execução ----------
if (import.meta.url === `file://${process.argv[1]}`) {
  if (!fs.existsSync(RAIZ)) { console.log('nenhum kit'); process.exit(0); }
  const ehKit = d => ['calendario.csv', 'feed', 'stories', 'reels'].some(x => fs.existsSync(path.join(RAIZ, d, x)));
  const ids = fs.readdirSync(RAIZ).filter(d => ehKit(d) && (!SO_KIT || d === SO_KIT)).sort();
  const kits = ids.map(id => { let k = importar(id); if (['agendar', 'publicar', 'tudo'].includes(CMD)) k = agendar(k); return k; });
  if (['publicar', 'tudo'].includes(CMD)) await publicar(kits);
  for (const k of kits) {
    if (['metricas', 'tudo'].includes(CMD)) Object.assign(k, await metricas(k));
    fs.writeFileSync(path.join(RAIZ, k.id, 'kit.json'), JSON.stringify(k, null, 1));
    fs.writeFileSync(path.join(RAIZ, k.id, 'VALIDACAO.md'), relatorioValidacao(k));
  }
  relatorioFixar(kits);
}
