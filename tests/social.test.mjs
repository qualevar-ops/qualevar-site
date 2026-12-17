// Calendário editorial: estrutura válida, textos dentro do espaço das artes e links internos com destino conhecido.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const cal = JSON.parse(fs.readFileSync('src/marketing/calendario.json', 'utf8'));
const TIPOS = new Set(['capa', 'texto', 'lista', 'dado', 'vs', 'ranking', 'estatistica', 'medianas', 'selecao', 'cta']);

test('calendário tem 30 dias únicos com slugs únicos', () => {
  assert.equal(cal.pecas.length, 30);
  assert.equal(new Set(cal.pecas.map(p => p.dia)).size, 30);
  assert.equal(new Set(cal.pecas.map(p => p.slug)).size, 30);
});

test('cada peça começa na capa, termina no CTA e cabe nas artes', () => {
  for (const p of cal.pecas) {
    assert.equal(p.slides[0].tipo, 'capa', p.slug); assert.equal(p.slides.at(-1).tipo, 'cta', p.slug);
    assert.ok(p.slides.length >= 3 && p.slides.length <= 10, p.slug);
    for (const s of p.slides) {
      assert.ok(TIPOS.has(s.tipo), `${p.slug}: ${s.tipo}`);
      if (s.titulo) assert.ok(s.titulo.replace(/\*/g, '').length <= 60, `${p.slug}: título longo "${s.titulo}"`);
      if (s.corpo) assert.ok(s.corpo.length <= 220, `${p.slug}: corpo longo`);
      if (['ranking', 'estatistica'].includes(s.tipo)) assert.ok(s.cat && s.campo && (s.filtro || s.grupo_contem), p.slug);
      if (s.tipo === 'selecao') assert.ok(s.cat && s.selecao, p.slug);
    }
    assert.ok(p.link.startsWith('/'), p.slug); assert.ok(p.legenda.length <= 400, p.slug);
  }
});

test('nenhum texto do calendário traz preço ou nota inventados', () => {
  const txt = JSON.stringify(cal.pecas);
  assert.doesNotMatch(txt, /R\$\s?\d/); assert.doesNotMatch(txt, /nota \d|\d(,\d)? estrelas de/i);
});
