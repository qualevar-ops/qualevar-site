// Sincroniza a mídia de envio dos kits com o repositório público qualevar-midia, que só guarda arquivos de
// publicação (imagens e vídeos já aprovados). O Instagram e as demais plataformas buscam a mídia lá, sem depender
// do deploy do site. Os arquivos são endereçados pelo hash (SHA-256 no nome): nada publicado é sobrescrito.
// Envio automático: segredo MIDIA_TOKEN (token refinado com "Contents: read and write" só em qualevar-midia).
// Sem o segredo, lista o que falta em content/social/acompanhamento/MIDIA-PENDENTE.md e não falha.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const RAIZ = 'content/social/kits', REPO = process.env.MIDIA_REPO || 'qualevar-ops/qualevar-midia';
const RAW = (process.env.MIDIA_BASE || `https://raw.githubusercontent.com/${REPO}/main`).replace(/\/$/, '');
const T = process.env.MIDIA_TOKEN, sha = b => crypto.createHash('sha256').update(b).digest('hex');
const pendentes = [], erros = [];
let enviados = 0, conferidos = 0;

for (const id of fs.existsSync(RAIZ) ? fs.readdirSync(RAIZ).sort() : []) {
  const dir = path.join(RAIZ, id), mf = path.join(dir, 'midia.json');
  if (!fs.existsSync(mf) || fs.existsSync(path.join(dir, 'REPROVADO.md'))) continue;
  const man = JSON.parse(fs.readFileSync(mf, 'utf8'));
  for (const [rel, pub] of Object.entries(man.publicos || {})) {
    const local = fs.readFileSync(path.join(dir, rel)), h = sha(local);
    if (!pub.includes(`.${h.slice(0, 12)}.`)) { erros.push(`${id}/${rel}: hash do nome não confere`); continue; }
    const r = await fetch(`${RAW}/${pub}`, { cache: 'no-store' }).catch(() => null);
    if (r && r.ok) { const b = Buffer.from(await r.arrayBuffer()); if (sha(b) === h) { conferidos++; continue; } erros.push(`${pub}: conteúdo público diferente do esperado`); continue; }
    if (!T) { pendentes.push(`kits/${id}/${rel} → ${pub}`); continue; }
    const put = await fetch(`https://api.github.com/repos/${REPO}/contents/${pub}`, { method: 'PUT',
      headers: { Authorization: `Bearer ${T}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: JSON.stringify({ message: `Mídia: ${pub}`, content: local.toString('base64') }) });
    if (put.ok || put.status === 422) enviados++; else erros.push(`${pub}: envio falhou (${put.status})`);
  }
}

const f = 'content/social/acompanhamento/MIDIA-PENDENTE.md';
if (pendentes.length) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, `# Mídia pública pendente\n\nArquivos que ainda não estão em ${REPO} (sem MIDIA_TOKEN configurado):\n\n${pendentes.map(p => `- ${p}`).join('\n')}\n`); }
else if (fs.existsSync(f)) fs.unlinkSync(f);
console.log(`mídia pública: ${conferidos} conferidos, ${enviados} enviados, ${pendentes.length} pendentes, ${erros.length} erros`);
for (const e of erros) console.log(`::error::${e}`);
if (pendentes.length) console.log(`::warning::${pendentes.length} arquivo(s) de mídia sem cópia pública (ver ${f})`);
