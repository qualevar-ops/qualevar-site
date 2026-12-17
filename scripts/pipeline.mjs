// Ingestão → validação → variantes → quality gate → catálogo. Determinístico.
import fs from 'node:fs';
import { parseCSV, toProducts, validate, groupVariants, applyIssues, qualityGate, foraDaFaixaDoGrupo, scoreCategoria, normModel, slugify } from '../src/lib.mjs';
import { grupoDe, titulo } from '../src/motor.mjs';
import { enriquecer } from '../src/fabricantes.mjs';
const reg = JSON.parse(fs.readFileSync('categories/registry.json', 'utf8'));
const HOJE = process.env.QL_HOJE || new Date().toISOString().slice(0, 10);
const out = { gerado_em: HOJE, categorias: [], produtos: [] };
fs.mkdirSync('build', { recursive: true }); fs.mkdirSync('ops/quality', { recursive: true });
for (const c of reg.categorias) {
  const dir = `categories/${c.id}`, cfgPath = `${dir}/category.json`;
  const entry = { id: c.id, nome: c.nome, criterio_principal: c.criterio_principal, score: scoreCategoria(c, reg.pesos), fonte_dados: c.fonte_dados, observacao: c.observacao, status: 'planejada' };
  if (fs.existsSync(cfgPath)) {
    const cat = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    const csvs = fs.readdirSync(dir).filter(f => f.endsWith('.csv'));
    if (!csvs.length && !fs.existsSync(`data/produtos/${c.id}.json`)) { entry.status = 'em_preparacao'; entry.motivo = 'configurada; aguardando ingestão da fonte'; }
    else {
      let ps = csvs.flatMap(f => toProducts(parseCSV(fs.readFileSync(`${dir}/${f}`, 'utf8')), cat, cat.fontes[0]));
      // Produtos de outras fontes (fabricantes, catálogos comerciais): entram mesmo sem registro no Inmetro,
      // com a fonte rastreada e sem os campos oficiais que não tiverem.
      const extraPath = `data/produtos/${c.id}.json`;
      if (fs.existsSync(extraPath)) {
        const vistos = new Set(ps.map(p => normModel(p.modelo_ui)));
        const extra = JSON.parse(fs.readFileSync(extraPath, 'utf8')).produtos.filter(p => !vistos.has(normModel(p.modelo_ui)));
        for (const e of extra) ps.push({ ...e, categoria: c.id, id: slugify(`${e.marca}-${e.modelo_ui}`), nome: `${e.marca} ${e.modelo_ui}`, fonte_tipo: 'fabricante' });
        console.log(`${c.id}: ${extra.length} produtos de outras fontes (fora do registro do Inmetro)`);
      }
      const fabPath = `data/fabricantes/${c.id}.json`;
      const fab = fs.existsSync(fabPath) ? enriquecer(ps, JSON.parse(fs.readFileSync(fabPath, 'utf8'))) : null;
      if (fab) console.log(`${c.id}: ${fab.enriquecidos} produtos com ficha do fabricante; ${fab.avisos.length} divergências`);
      const issues = validate(ps, cat);
      if (fab) issues.push(...fab.avisos);
      applyIssues(ps, issues);
      const brutos = ps.length;
      ps = groupVariants(ps, cat);
      if (cat.perfil) for (const p of ps) { const g = grupoDe(p, cat.perfil); p.grupo = g?.id || null; p.grupo_rotulo = g?.rotulo || null; p.titulo = titulo(p, cat.perfil); if (!g && p.recomendavel) { p.recomendavel = false; p.problemas.push({ nivel: 'aviso', regra: 'incompleto', msg: 'Sem os dados que definem o grupo de comparação' }); } }
      const implausiveis = foraDaFaixaDoGrupo(ps, cat);
      if (implausiveis) console.log(`${c.id}: ${implausiveis} produtos com métrica fora da faixa plausível do grupo (fora das recomendações)`);
      const gate = qualityGate(ps, cat, HOJE);
      Object.assign(entry, { status: gate.status, gate, config: cat, n_registros: brutos, n_produtos: ps.length, n_recomendaveis: ps.filter(p => p.recomendavel).length, marcas: [...new Set(ps.map(p => p.marca))].sort() });
      out.produtos.push(...ps);
      fs.writeFileSync(`ops/quality/${c.id}.json`, JSON.stringify({ gate, issues }, null, 1));
      console.log(`${c.id}: ${brutos} registros → ${ps.length} produtos (${entry.n_recomendaveis} recomendáveis); gate: ${gate.status}`);
      for (const k of gate.checks) console.log(`   ${k.ok ? 'ok ' : 'NÃO'} ${k.txt}`);
    }
  }
  out.categorias.push(entry);
}
out.categorias.sort((a, b) => b.score - a.score);
fs.writeFileSync('build/catalog.json', JSON.stringify(out));
