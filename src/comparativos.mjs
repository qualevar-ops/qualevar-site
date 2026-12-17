// Comparativos orientados à decisão: perguntas reais respondidas com características comprováveis
// e estatísticas do nosso catálogo. Nunca elegemos um modelo vencedor sem dados para isso.
import { fmt, mediana } from './motor.mjs';

const pct = (n, d) => d ? Math.round(n / d * 100) + '%' : '—';
const med = (ps, k, casas = 1) => { const v = mediana(ps.map(p => p[k])); return v == null ? '—' : fmt(v, casas); };
const tela = p => p.tecnologia_fab || p.tecnologia || '';

export function comparativos(get) {
  const L = [];
  const tv = get('televisores'), gel = get('geladeiras'), lav = get('lavadoras'), ac = get('ar-condicionado');

  if (tv) {
    const marca = m => tv.rec.filter(p => p.marca === m), S = marca('Samsung'), G = marca('LG');
    const fab = ps => ps.filter(p => p.fab), hz = ps => fab(ps).filter(p => p.taxa_nativa_hz >= 120).length;
    const t55 = ps => ps.filter(p => p.polegadas === 55);
    const dist = ps => { const c = {}; for (const p of fab(ps)) { const t = tela(p).replace(' (Neo QLED)', ''); c[t] = (c[t] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, fab(ps).length)}`).join(', ') || '—'; };
    L.push({ id: 'samsung-ou-lg-tv', cat: 'televisores', titulo: 'TV Samsung ou LG: quais diferenças considerar?',
      curta: 'As duas marcas têm opções da entrada ao topo. As diferenças mais práticas estão no sistema (Tizen × webOS), nos formatos de HDR (a Samsung aposta no HDR10+; a LG, no Dolby Vision) e na tecnologia de tela de cada linha. Escolha primeiro o tamanho e a tecnologia; a marca vem depois.',
      colunas: ['Samsung', 'LG'],
      linhas: [
        ['Modelos no nosso catálogo', S.length, G.length, 'oficial'],
        ['Com ficha do fabricante', pct(fab(S).length, S.length), pct(fab(G).length, G.length), 'fabricante'],
        ['Tecnologias de tela (entre os com ficha)', dist(S), dist(G), 'fabricante'],
        ['Com 120 Hz nativos (entre os com ficha)', pct(hz(S), fab(S).length), pct(hz(G), fab(G).length), 'fabricante'],
        ['Sistema', 'Tizen', 'webOS', 'fabricante'],
        ['Com Dolby Vision (segundo a ficha)', fab(S).filter(p => p.dolby_vision === 'Sim').length + ' modelos', fab(G).filter(p => p.dolby_vision === 'Sim').length + ' modelos', 'fabricante'],
        ['Com HDR10+ (segundo a ficha)', fab(S).filter(p => p.hdr10p === 'Sim').length + ' modelos', fab(G).filter(p => p.hdr10p === 'Sim').length + ' modelos', 'fabricante'],
        ['Consumo mediano em 55"', med(t55(S), 'kwh_mes') + ' kWh/mês', med(t55(G), 'kwh_mes') + ' kWh/mês', 'oficial'],
      ],
      perfis: [['Samsung', 'Combina com quem já usa o ecossistema Samsung (celular, SmartThings) e assiste a conteúdos em HDR10+. As linhas Neo QLED usam Mini LED.'], ['LG', 'Combina com quem assiste muito streaming em Dolby Vision e prefere o webOS. As linhas QNED Mini LED atendem sala clara.']],
      ressalva: 'Comparamos características declaradas nas fichas e dados oficiais de consumo. Não temos medições de qualidade de imagem; por isso, não apontamos uma marca melhor.',
      cta: ['Ver TVs Samsung', '/televisores/modelos/?marca=Samsung', 'Ver TVs LG', '/televisores/modelos/?marca=LG'] });

    const nO = tv.rec.filter(p => tela(p) === 'OLED').length, nM = tv.rec.filter(p => /Mini/.test(tela(p))).length;
    L.push({ id: 'oled-ou-mini-led', cat: 'televisores', titulo: 'OLED ou Mini LED: qual combina com a sua sala?',
      curta: 'Sala escura e muitos filmes: OLED, pelo preto perfeito. Sala clara, janelas e esportes de dia: Mini LED tende a ir melhor, porque costuma brilhar mais que OLED; confirme o brilho de cada modelo. Os dois são tecnologias de topo; a diferença está no ambiente.',
      colunas: ['OLED', 'Mini LED'],
      linhas: [
        ['Como funciona', 'Cada ponto acende sozinho', 'Milhares de LEDs pequenos atrás da tela, em zonas'],
        ['Preto e contraste', 'Perfeitos', 'Muito bons; pode haver halo em volta de objetos claros'],
        ['Brilho em sala clara', 'Bom; costuma ser menor', 'Muito alto'],
        ['Ângulo de visão', 'Excelente', 'Bom; varia por modelo'],
        ['Imagens fixas por horas', 'Pode marcar a tela; há proteções', 'Sem esse risco'],
        ['Modelos no catálogo', nO, nM, 'fabricante'],
      ],
      perfis: [['OLED', 'Para quem assiste filmes e séries à noite, com a luz apagada, e quer a melhor imagem.'], ['Mini LED', 'Para salas com janelas, uso de dia, esportes e quem deixa a TV ligada muitas horas com logotipos fixos.']],
      ressalva: `Comparação geral entre tecnologias. Há diferenças grandes entre modelos de uma mesma tecnologia.${nO ? '' : ' O registro oficial do Inmetro que usamos ainda não traz TVs OLED vigentes; por isso elas não aparecem no nosso catálogo por enquanto.'}`,
      cta: nO >= 3 ? ['Ver TVs OLED', '/televisores/selecao/oled/', 'Ver TVs Mini LED', '/televisores/selecao/mini-led/'] : ['Ver TVs Mini LED', '/televisores/selecao/mini-led/', 'Guia: tecnologias de tela', '/guias/oled-qled-mini-led-ou-led/'] });

    const faixas = [[0, 43, 'Até 43"'], [44, 55, '50 a 55"'], [56, 200, '58" ou mais']];
    L.push({ id: 'tv-120-hz-vale-a-pena', cat: 'televisores', titulo: 'Vale a pena pagar mais por uma TV de 120 Hz?',
      curta: 'Vale se você tem PS5, Xbox Series X ou PC, ou vê muito esporte. Para novelas, notícias e streaming, 60 Hz dá conta, e o dinheiro rende mais em tela melhor ou tamanho certo.',
      colunas: ['60 Hz', '120 Hz ou mais'],
      linhas: [
        ['Novelas, notícias, streaming', 'Atende bem', 'Ganho pequeno'],
        ['Esportes', 'Bom', 'Movimento mais nítido'],
        ['PS5, Xbox Series X, PC', 'Limitado a 60 quadros em 4K', 'Até 120 quadros (com HDMI 4K 120 Hz)'],
        ['Preço', 'Menor', 'Costuma ser maior'],
        ...faixas.map(([a, b, r]) => { const ps = tv.rec.filter(p => p.fab && p.polegadas >= a && p.polegadas <= b); const n = ps.filter(p => p.taxa_nativa_hz >= 120).length; return [`Modelos ${r} com ficha`, `${ps.length - n}`, `${n}`, 'fabricante']; }),
      ],
      perfis: [['60 Hz', 'TV para a família assistir TV aberta e streaming.'], ['120 Hz', 'Gamers com console atual e fãs de esporte.']],
      ressalva: 'Desconfie de “Hz efetivos” e “Motion Rate”: procure “taxa nativa”.',
      cta: ['TVs prontas para videogame', '/televisores/selecao/para-videogame/', 'Guia: 120 Hz', '/guias/tv-120-hz-vale-a-pena/'] });
  }

  if (gel) {
    const fam = gel.rec.filter(p => p.tipo === 'Geladeira duplex ou combinada' && p.degelo === 'Frost Free' && p.volume_l >= 340 && p.volume_l <= 480 && p.etiqueta === 'Etiqueta atual');
    L.push({ id: 'geladeira-para-familia-de-4-pessoas', cat: 'geladeiras', etiqueta: 'Família de 4 pessoas', titulo: 'Qual geladeira é mais adequada para uma família de quatro pessoas?',
      curta: 'Regra prática: duas portas, frost free, de 340 a 480 litros. Entre essas, a diferença de consumo é grande: escolha pelos kWh/mês e confira as medidas da sua cozinha.',
      colunas: ['O que procurar', 'Por quê'],
      linhas: [['Duas portas (duplex ou inverse)', 'Freezer separado para compras e marmitas'], ['340 a 480 litros', 'Espaço para a semana sem sobrar'], ['Frost free', 'Sem descongelar'], ['Menor consumo da etiqueta', 'Ligada 24 h por mais de dez anos'], ['Freezer 3 ou 4 estrelas', 'Congelados por meses com segurança']],
      dados: [['Modelos que atendem a todos esses critérios', fmt(fam.length), 'oficial'], ['Consumo mediano', med(fam, 'kwh_mes') + ' kWh/mês', 'oficial'], ['Menor consumo', fam.length ? fmt(Math.min(...fam.map(p => p.kwh_mes)), 1) + ' kWh/mês' : '—', 'oficial']],
      lista: { cat: 'geladeiras', itens: [...fam].sort((a, b) => a.kwh_mes - b.kwh_mes).slice(0, 4), rotulo: 'Os que menos consomem entre eles' },
      ressalva: 'Medidas externas não estão no registro oficial: confira no anúncio antes de comprar.',
      cta: ['Ver todos os que atendem', '/geladeiras/selecao/familia-4-pessoas/', 'Fazer o assistente', '/geladeiras/#assistente'] });

    const ff = gel.rec.filter(p => p.etiqueta === 'Etiqueta atual' && p.tipo !== 'Frigobar');
    const bandas = [[0, 300, 'Até 300 L'], [301, 400, '301 a 400 L'], [401, 9999, 'Acima de 400 L']];
    L.push({ id: 'frost-free-ou-degelo-manual', cat: 'geladeiras', titulo: 'Frost free ou degelo manual: qual gasta menos e vale mais?',
      curta: 'Frost free dá menos trabalho e, para a maioria das famílias, vale a pena. Mas o consumo varia muito entre modelos: compare os kWh/mês dentro da mesma faixa de tamanho.',
      colunas: ['Frost free', 'Degelo manual'],
      linhas: [['Descongelar', 'Não precisa', 'De tempos em tempos'], ['Temperatura', 'Mais uniforme', 'Varia mais'], ['Preço', 'Maior', 'Menor'],
        ...bandas.map(([a, b, r]) => { const x = ff.filter(p => p.volume_l >= a && p.volume_l <= b); return [`Consumo mediano, ${r}`, med(x.filter(p => p.degelo === 'Frost Free'), 'kwh_mes') + ' kWh/mês', med(x.filter(p => p.degelo === 'Manual'), 'kwh_mes') + ' kWh/mês', 'oficial']; })],
      perfis: [['Frost free', 'Quem quer praticidade e congela bastante.'], ['Degelo manual', 'Frigobares, uso leve e orçamento apertado.']],
      ressalva: 'Medianas da etiqueta atual do Inmetro; não misturamos metodologias.',
      cta: ['Fazer o assistente', '/geladeiras/#assistente', 'Guia de tamanho', '/guias/tamanho-de-geladeira/'] });
  }

  if (lav) {
    const T = t => lav.rec.filter(p => p.tipo === t), sup = T('Automática de abertura superior'), fr = T('Automática de abertura frontal');
    L.push({ id: 'lavadora-frontal-ou-abertura-superior', cat: 'lavadoras', titulo: 'Lavadora frontal ou de abertura superior: qual escolher?',
      curta: 'Pelos dados do Inmetro, as frontais gastam menos água por quilo e deixam a roupa mais seca; as de abertura superior lavam mais rápido e custam menos. Escolha pelo que pesa mais na sua casa: água e espaço ou tempo e preço.',
      colunas: ['Abertura superior', 'Frontal'],
      linhas: [
        ['Modelos no catálogo', sup.length, fr.length, 'oficial'],
        ['Água por kg (mediana)', med(sup, 'agua_kg') + ' L', med(fr, 'agua_kg') + ' L', 'calculado'],
        ['Eficiência de lavagem (mediana)', med(sup, 'lavagem', 2), med(fr, 'lavagem', 2), 'oficial'],
        ['Umidade após centrifugar (mediana)', med(sup, 'umidade_pct', 0) + '%', med(fr, 'umidade_pct', 0) + '%', 'oficial'],
        ['Tempo do ciclo (mediana)', med(sup, 'tempo_min', 0) + ' min', med(fr, 'tempo_min', 0) + ' min', 'oficial'],
        ['Energia por ciclo (mediana)', med(sup, 'kwh_ciclo', 2) + ' kWh', med(fr, 'kwh_ciclo', 2) + ' kWh', 'oficial'],
      ],
      perfis: [['Abertura superior', 'Quem quer ciclos rápidos e menor preço.'], ['Frontal', 'Quem paga água cara, seca no varal ou quer embutir sob a bancada.']],
      ressalva: 'Medianas do registro do Inmetro para modelos recomendáveis. Um modelo específico pode fugir da mediana: compare na página de cada um.',
      cta: ['Fazer o assistente', '/lavadoras/#assistente', 'Economia de água', '/lavadoras/selecao/economia-de-agua/'] });
  }

  if (ac) {
    const caps = [9000, 12000, 18000];
    L.push({ id: 'ar-condicionado-9000-ou-12000-btus', cat: 'ar-condicionado', titulo: 'Ar-condicionado de 9.000 ou 12.000 BTUs: qual preciso?',
      curta: 'Pela regra prática (600 BTU/h por m², 800 com sol, mais 600 por pessoa), 9.000 BTUs atendem quartos de até cerca de 13 m² sem sol forte (ou 9 m² com sol); acima disso, ou com sol à tarde, vá de 12.000.',
      colunas: ['9.000 BTU/h', '12.000 BTU/h'],
      linhas: [['Área sem sol forte (2 pessoas)', 'até ~13 m²', 'até ~18 m²'], ['Área com sol forte (2 pessoas)', 'até ~9 m²', 'até ~13 m²'],
        ['Consumo anual mediano', med(ac.rec.filter(p => p.btu === 9000), 'kwh_ano', 0) + ' kWh', med(ac.rec.filter(p => p.btu === 12000), 'kwh_ano', 0) + ' kWh', 'oficial'],
        ['Modelos no catálogo', ac.rec.filter(p => p.btu === 9000).length, ac.rec.filter(p => p.btu === 12000).length, 'oficial']],
      perfis: [['9.000', 'Quartos pequenos, sem sol forte.'], ['12.000', 'Quartos maiores, com sol, ou salas pequenas.']],
      ressalva: 'Regra prática; pé-direito alto, muito vidro ou cozinha integrada pedem avaliação de um instalador.',
      cta: ['Calcular para o meu cômodo', '/ar-condicionado/escolher/', 'Tabela de BTUs', '/ar-condicionado/quantos-btus-preciso/'] });
  }
  return L;
}
