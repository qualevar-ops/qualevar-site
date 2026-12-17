// Adequação: quanto um modelo serve para um perfil de uso, sem premiar o que a pessoa não vai usar.
// Substitui "menor consumo" e "mais recursos" como ordem padrão. Componentes, nesta ordem de peso:
//  1. necessidade: o que o perfil exige (ex.: 120 Hz e HDMI 2.1 para PS5) — sem isso, o modelo cai muito;
//  2. características relevantes para o perfil, com retorno decrescente (OLED não vale mais que QLED para TV aberta);
//  3. orçamento: linha do produto (entrada, intermediária, topo) frente ao orçamento do perfil;
//     com preço verificado, o preço real substitui a linha e entra a relação preço × adequação;
//  4. consumo e desempenho medidos (Inmetro), com o peso que têm na conta de cada categoria;
//  5. confiança: sem a ficha que confirma as características, o modelo não passa de 50.
// Saída: { v: 0–100, linha, motivos: [frases a favor], alertas: [frases contra] }. Nada é inventado:
// cada ponto vem de um campo do registro, da ficha do fabricante ou de preço verificado.

import { NOVAS } from './novas.mjs';
const pct = (p, grupo, campo, ordem) => {
  const vs = (grupo || []).map(q => q[campo]).filter(v => v != null && v !== '').map(Number);
  const v = p[campo];
  if (v == null || v === '' || vs.length < 5) return null;
  const pior = vs.filter(x => (ordem === 'asc' ? x > v : x < v)).length;
  return pior / (vs.length - 1);
};
const limita = v => Math.max(0, Math.min(100, Math.round(v)));
const ORC = { entrada: { entrada: 8, intermediaria: 0, topo: -14 }, meio: { entrada: 0, intermediaria: 6, topo: -4 }, premium: { entrada: -10, intermediaria: 0, topo: 8 } };
const NOME_LINHA = { entrada: 'linha de entrada', intermediaria: 'linha intermediária', topo: 'topo de linha' };

// Preço verificado: posição do preço dentro do grupo (só ofertas confirmadas das lojas parceiras).
function preco(p, grupo, orc) {
  if (!p.preco_min) return { v: 0 };
  const ps = (grupo || []).map(q => q.preco_min).filter(Boolean).sort((a, b) => a - b);
  if (ps.length < 3) return { v: 0 };
  const med = ps[ps.length >> 1], rel = (med - p.preco_min) / med; // positivo = mais barato que a mediana
  const peso = orc === 'entrada' ? 24 : orc === 'premium' ? 6 : 14;
  return { v: Math.max(-peso, Math.min(peso, rel * peso * 2)), txt: rel > 0.1 ? `Preço verificado abaixo da mediana do grupo` : rel < -0.25 ? 'Preço verificado acima da maioria do grupo' : '' };
}

export const PERFIS = {
  televisores: {
    geral: { titulo: 'Uso do dia a dia', uso: 'tudo', luz: 'misto', game: 'nao', orc: 'meio' },
    games: { titulo: 'Videogame atual', uso: 'games', luz: 'misto', game: 'novo', orc: 'meio' },
    filmes: { titulo: 'Filmes na sala escura', uso: 'filmes', luz: 'escuro', game: 'nao', orc: 'premium' },
    claro: { titulo: 'Sala clara', uso: 'tudo', luz: 'claro', game: 'nao', orc: 'meio' },
    esportes: { titulo: 'Esportes', uso: 'esportes', luz: 'misto', game: 'nao', orc: 'meio' },
  },
  geladeiras: { geral: { titulo: 'Uso do dia a dia' }, luz: { titulo: 'Quedas de energia', luz: 'sim' }, freezer: { titulo: 'Congela muito', freezer: 'muito' } },
  lavadoras: { geral: { titulo: 'Uso do dia a dia' }, agua: { titulo: 'Economia de água', agua: 'sim' } },
  'ar-condicionado': { geral: { titulo: 'Uso do dia a dia', horas: 8 }, calor: { titulo: 'Calor forte', horas: 8, calor: 'sim' } },
  'micro-ondas': { geral: { titulo: 'Esquentar e descongelar', uso: 'esquentar' }, cozinhar: { titulo: 'Cozinhar', uso: 'cozinhar' } },
};

const telaDe = p => String(p.tecnologia_fab || '');
export function linhaTV(p) {
  const t = telaDe(p);
  if (!t) return null;
  if (/OLED|M(ini|icro) ?(LED|RGB)/i.test(t) || /8K/i.test(p.resolucao_fab || '')) return 'topo';
  if (/QLED|QNED|Nano|Neo/i.test(t) || p.taxa_nativa_hz >= 120) return 'intermediaria';
  return 'entrada';
}

export const ADEQUACAO = {
  televisores(p, perfil = PERFIS.televisores.geral, { grupo } = {}) {
    const m = [], a = []; let v = 0;
    const t = telaDe(p), res = String(p.resolucao_fab || p.resolucao || ''), quatroK = /4K|8K/i.test(res);
    // 1. Necessidade
    if (p.polegadas >= 43) { if (quatroK) { v += 18; } else { a.push(`Sem 4K confirmado numa tela de ${p.polegadas}"`); } }
    else v += 14; // até 40": Full HD basta
    const pronta = p.taxa_nativa_hz >= 120 && p.hdmi_120 === 'Sim';
    if (perfil.game === 'novo') { if (pronta) { v += 26; m.push('120 Hz nativos e HDMI 2.1 para PS5 e Xbox Series'); if (p.vrr === 'Sim') v += 4; } else a.push('Sem 120 Hz e HDMI 2.1 confirmados: limita PS5 e Xbox Series a 60 quadros'); }
    else if (perfil.uso === 'esportes') { if (p.taxa_nativa_hz >= 120) { v += 14; m.push('120 Hz nativos: movimento mais nítido'); } }
    else if (p.taxa_nativa_hz >= 120) v += 4;
    // 2. Tela, com retorno decrescente conforme o uso e a luz
    const tab = perfil.luz === 'escuro' ? { OLED: 30, Mini: 22, QLED: 14, Nano: 10, LED: 6 } : perfil.luz === 'claro' ? { OLED: 18, Mini: 30, QLED: 20, Nano: 12, LED: 6 } : { OLED: 22, Mini: 22, QLED: 18, Nano: 14, LED: 10 };
    const k = /OLED/i.test(t) ? 'OLED' : /M(ini|icro) ?(LED|RGB)/i.test(t) ? 'Mini' : /QLED|QNED|Neo/i.test(t) ? 'QLED' : /Nano/i.test(t) ? 'Nano' : t ? 'LED' : null;
    if (k) {
      v += tab[k];
      if (k === 'OLED' && perfil.luz === 'escuro') m.push('OLED: preto perfeito para a sala escura');
      else if (k === 'Mini' && perfil.luz !== 'escuro') m.push('Mini LED: contraste melhor por controle de luz em zonas');
      else if (k === 'QLED' && perfil.luz === 'claro') m.push('QLED: cores vivas e bom brilho');
      else if (k === 'OLED' && perfil.luz === 'claro') a.push('OLED brilha menos que Mini LED em sala muito clara');
      else m.push({ OLED: 'OLED: contraste máximo para filmes e séries', Mini: 'Mini LED: contraste melhor por controle de luz em zonas', QLED: `${/QNED/i.test(t) ? 'QNED' : 'QLED'}: cores mais vivas que LED comum`, Nano: 'NanoCell: cores melhores que LED comum', LED: '' }[k]);
    }
    if (perfil.game !== 'novo' && perfil.uso !== 'esportes' && p.taxa_nativa_hz >= 120) m.push('120 Hz nativos: bom para esportes e jogos');
    if (quatroK && p.polegadas >= 43) m.push(`${/8K/i.test(res) ? '8K' : '4K'} em ${p.polegadas} polegadas`);
    if (p.dolby_vision === 'Sim') v += perfil.uso === 'filmes' ? 4 : 1;
    if (p.hdr10p === 'Sim') v += perfil.uso === 'filmes' ? 2 : 1;
    if (/8K/i.test(res)) a.push('8K: quase não há conteúdo nessa resolução; você paga por algo que pouco vai usar');
    // 3. Orçamento: preço verificado quando existe; senão, a linha do produto
    const linha = linhaTV(p), orc = perfil.orc || 'meio', pr = preco(p, grupo, orc);
    if (p.preco_min && pr.txt) (pr.v > 0 ? m : a).push(pr.txt);
    v += p.preco_min ? pr.v : linha ? ORC[orc][linha] : 0;
    if (!p.preco_min && linha === 'topo' && orc !== 'premium') a.push('Topo de linha: costuma custar bem mais do que o necessário para este uso');
    // 4. Consumo (peso pequeno: TVs gastam pouco)
    const e = pct(p, grupo, 'kwh_mes', 'asc'); if (e != null) { v += e * 6; if (e >= 0.8) m.push('Consome menos que a maioria do mesmo tamanho'); }
    // 5. Confiança
    if (!t) { a.push('Sem a ficha do fabricante: não confirmamos tecnologia, taxa nativa e conexões'); v = Math.min(v, 50); }
    return { v: limita(v), linha, motivos: m.filter(Boolean).slice(0, 3), alertas: a.slice(0, 2) };
  },

  geladeiras(p, perfil = PERFIS.geladeiras.geral, { grupo } = {}) {
    const m = [], a = []; let v = 0;
    const ff = /frost/i.test(p.degelo || '');
    if (p.tipo === 'Frigobar') v += 20; else if (ff) { v += 22; m.push('Frost free: não precisa descongelar'); } else a.push('Degelo manual: precisa descongelar de tempos em tempos');
    const e = pct(p, grupo, 'kwh_mes', 'asc');
    if (e != null) { v += e * 34; if (e >= 0.75) m.push('Gasta menos energia que a maioria do mesmo tipo e tamanho'); else if (e <= 0.25) a.push('Gasta mais energia que a maioria do mesmo tipo e tamanho'); }
    if (p.etiqueta === 'Etiqueta atual') v += 10; else a.push('Etiqueta antiga: o consumo não é comparável com os modelos novos');
    const ret = Number(p.retencao_h) || 0;
    v += Math.min(ret, 20) * (perfil.luz === 'sim' ? 1.2 : 0.3);
    if (ret >= 10 && perfil.luz === 'sim') m.push(`Segura o frio por ${ret} h sem energia`);
    if (Number(p.freezer_estrelas) >= 4) { v += perfil.freezer === 'muito' ? 10 : 4; if (perfil.freezer === 'muito') m.push('Freezer 4 estrelas: congela alimentos frescos'); }
    else if (perfil.freezer === 'muito' && p.freezer_estrelas && p.freezer_estrelas < 3) a.push('Freezer de poucas estrelas para quem congela muito');
    if (/sim/i.test(String(p.inverter || ''))) v += 3;
    const pr = preco(p, grupo, 'meio'); v += pr.v; if (pr.txt) (pr.v > 0 ? m : a).push(pr.txt);
    return { v: limita(v * 1.15), linha: null, motivos: m.slice(0, 3), alertas: a.slice(0, 2) };
  },

  lavadoras(p, perfil = PERFIS.lavadoras.geral, { grupo } = {}) {
    const m = [], a = []; let v = 10;
    const l = pct(p, grupo, 'lavagem', 'desc'), ag = pct(p, grupo, 'agua_kg', 'asc'), u = pct(p, grupo, 'umidade_pct', 'asc');
    if (l != null) { v += l * 40; if (l >= 0.75) m.push('Lava melhor que a maioria no ensaio do Inmetro'); else if (l <= 0.25) a.push('Lava menos que a maioria no ensaio do Inmetro'); }
    if (ag != null) { v += ag * (perfil.agua === 'sim' ? 34 : 20); if (ag >= 0.75) m.push('Gasta menos água por quilo de roupa'); else if (ag <= 0.2 && perfil.agua === 'sim') a.push('Gasta mais água que a maioria'); }
    if (u != null) { v += u * 10; if (u >= 0.8) m.push('Roupa sai mais seca da centrifugação'); }
    const pr = preco(p, grupo, 'meio'); v += pr.v; if (pr.txt) (pr.v > 0 ? m : a).push(pr.txt);
    if (l == null) { a.push('Sem o resultado de lavagem do Inmetro'); v = Math.min(v, 50); }
    return { v: limita(v), linha: null, motivos: m.slice(0, 3), alertas: a.slice(0, 2) };
  },

  'ar-condicionado'(p, perfil = PERFIS['ar-condicionado'].geral, { grupo } = {}) {
    const m = [], a = []; let v = 10;
    const e = pct(p, grupo, 'kwh_ano', 'asc'), c = pct(p, grupo, 'cap35_pct', 'desc');
    const pesoE = (perfil.horas || 8) >= 8 ? 40 : 22;
    if (e != null) { v += e * pesoE; if (e >= 0.75) m.push('Gasta menos energia que a maioria da mesma capacidade'); else if (e <= 0.25) a.push('Gasta mais energia que a maioria da mesma capacidade'); }
    if (c != null) { v += c * (perfil.calor === 'sim' ? 34 : 22); if (c >= 0.75) m.push('Mantém mais capacidade nos dias de 35 °C'); }
    if (p.cap35_pct && p.cap35_pct < 92) a.push('Perde capacidade nos dias muito quentes');
    const pr = preco(p, grupo, 'meio'); v += pr.v; if (pr.txt) (pr.v > 0 ? m : a).push(pr.txt);
    return { v: limita(v * 1.2), linha: null, motivos: m.slice(0, 3), alertas: a.slice(0, 2) };
  },

  'micro-ondas'(p, perfil = PERFIS['micro-ondas'].geral, { grupo } = {}) {
    const m = [], a = []; let v = 20;
    const po = pct(p, grupo, 'potencia_w', 'desc'), ef = pct(p, grupo, 'eficiencia_pct', 'desc');
    if (po != null) { v += po * (perfil.uso === 'cozinhar' ? 44 : 30); if (po >= 0.75) m.push('Mais potente que a maioria: aquece mais rápido'); else if (po <= 0.2) a.push('Menos potente que a maioria'); }
    if (ef != null) { v += ef * 22; if (ef >= 0.8) m.push('Mais eficiente que a maioria'); }
    const pr = preco(p, grupo, 'meio'); v += pr.v; if (pr.txt) (pr.v > 0 ? m : a).push(pr.txt);
    return { v: limita(v * 1.1), linha: null, motivos: m.slice(0, 3), alertas: a.slice(0, 2) };
  },
};

for (const [id, n] of Object.entries(NOVAS)) { ADEQUACAO[id] = (p, perfil, ctx) => n.adequacao(p, perfil, ctx); PERFIS[id] = n.perfis; }

export const nomeLinha = l => NOME_LINHA[l] || '';

// Três opções para uma decisão: a mais indicada, uma mais simples que ainda atende e uma superior.
// "Mais simples" e "superior" usam a linha do produto (ou o preço verificado, quando existe).
export function opcoes(lista, aval) {
  if (!lista.length) return [];
  const ord = { entrada: 0, intermediaria: 1, topo: 2 };
  const melhor = lista[0], am = aval(melhor);
  const atende = q => aval(q).v >= am.v * 0.7;
  const out = [{ tipo: 'melhor', rotulo: 'A mais indicada para você', p: melhor }];
  const precoOu = (q, alvo) => melhor.preco_min && q.preco_min ? (alvo < 0 ? q.preco_min < melhor.preco_min * 0.85 : q.preco_min > melhor.preco_min * 1.15) : null;
  const simples = lista.find(q => q !== melhor && atende(q) && (precoOu(q, -1) ?? (am.linha && aval(q).linha && ord[aval(q).linha] < ord[am.linha])));
  if (simples) out.push({ tipo: 'simples', rotulo: simples.preco_min ? 'Opção mais barata que ainda atende' : 'Opção mais simples que ainda atende', nota: simples.preco_min ? '' : 'Costuma custar menos; confirme o preço na loja.', p: simples });
  const sup = lista.find(q => q !== melhor && q !== simples && (precoOu(q, 1) ?? (am.linha && aval(q).linha && ord[aval(q).linha] > ord[am.linha])));
  if (sup) out.push({ tipo: 'superior', rotulo: 'Opção superior, se quiser investir mais', nota: sup.preco_min ? '' : `${nomeLinha(aval(sup).linha).replace(/^./, c => c.toUpperCase())}: mais recursos, preço maior.`, p: sup });
  return out;
}
