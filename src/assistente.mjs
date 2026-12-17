// Assistente de compra: perguntas simples → o que priorizar, por quê, o que não vale pagar a mais
// e os modelos compatíveis. Roda no navegador e nos testes. Sem nota de qualidade inventada:
// a ordem dos modelos usa só dados oficiais e é explicada ao consumidor.
import { fmt } from './motor.mjs';
import { telaParaDistancia, distanciaTV } from './metodologia.mjs';

const ord = (...crit) => (a, b) => {
  for (const [c, o] of crit) {
    const x = typeof c === 'function' ? c(a) : a[c], y = typeof c === 'function' ? c(b) : b[c];
    const xn = x == null || x === '', yn = y == null || y === '';
    if (xn !== yn) return xn ? 1 : -1;
    if (!xn && x !== y) return o === 'asc' ? x - y : y - x;
  }
  return 0;
};
const P = (nivel, titulo, texto) => ({ nivel, titulo, texto });
const N = (titulo, texto) => ({ titulo, texto });
const sim = { v: 'sim', t: 'Sim' }, nao = { v: 'nao', t: 'Não' };

export const ASSISTENTES = {
  televisores: {
    perguntas: [
      { id: 'uso', texto: 'Para que você mais vai usar a TV?', opcoes: [{ v: 'filmes', t: 'Filmes e séries' }, { v: 'esportes', t: 'Esportes' }, { v: 'games', t: 'Videogame' }, { v: 'aberta', t: 'TV aberta, notícias e novelas' }, { v: 'tudo', t: 'Um pouco de tudo' }] },
      { id: 'dist', texto: 'Qual a distância entre o sofá e a TV?', ajuda: 'Uma estimativa já ajuda: conte os passos (cada passo ≈ 70 cm).', opcoes: [{ v: 1.3, t: 'Até 1,5 m' }, { v: 1.75, t: '1,5 a 2 m' }, { v: 2.25, t: '2 a 2,5 m' }, { v: 2.75, t: '2,5 a 3 m' }, { v: 3.4, t: 'Mais de 3 m' }] },
      { id: 'luz', texto: 'Como é a luz do ambiente onde você assiste?', opcoes: [{ v: 'claro', t: 'Bem iluminado, com janelas' }, { v: 'misto', t: 'Claro de dia, escuro à noite' }, { v: 'escuro', t: 'Escuro, tipo cinema' }] },
      { id: 'game', texto: 'Vai jogar videogame nela?', opcoes: [{ v: 'nao', t: 'Não' }, { v: 'antigo', t: 'Sim: PS4, Xbox One ou Switch' }, { v: 'novo', t: 'Sim: PS5, Xbox Series X ou PC' }] },
      { id: 'orc', texto: 'Qual orçamento você tem em mente?', opcoes: [{ v: 'entrada', t: 'Mais em conta' }, { v: 'meio', t: 'Equilíbrio entre preço e qualidade' }, { v: 'premium', t: 'Quero a melhor imagem possível' }] },
    ],
    avaliar(r, { produtos }) {
      const t = telaParaDistancia(r.dist);
      let max = r.orc === 'entrada' ? Math.min(t.max, 55) : r.orc === 'meio' ? Math.min(t.max, 65) : t.max;
      let min = Math.min(t.min, max);
      const tamanhos = [...new Set(produtos.map(p => p.polegadas))].sort((a, b) => a - b);
      let ok = tamanhos.filter(s => s >= min - 2 && s <= max + 2);
      if (!ok.length) ok = [tamanhos.reduce((a, s) => Math.abs(s - (min + max) / 2) < Math.abs(a - (min + max) / 2) ? s : a, tamanhos[0])];
      const pri = [], nao = [];
      pri.push(P('essencial', `Tamanho: de ${ok[0]} a ${ok[ok.length - 1]} polegadas`, `Com o sofá a ${({ 1.3: 'até 1,5 m', 1.75: '1,5 a 2 m', 2.25: '2 a 2,5 m', 2.75: '2,5 a 3 m', 3.4: 'mais de 3 m' })[r.dist] || fmt(r.dist, 1) + ' m'} da TV, telas nessa faixa preenchem bem a visão sem cansar.${max < t.max ? ' Limitamos pelo orçamento: um tamanho abaixo costuma liberar dinheiro para uma imagem melhor.' : ''}`));
      if (ok[ok.length - 1] >= 43) pri.push(P('essencial', 'Resolução 4K', 'A partir de 43 polegadas, a 4K já é o padrão e deixa a imagem nítida de perto. Full HD só compensa em telas menores.'));
      else pri.push(P('importante', 'Full HD já basta', 'Em telas até 40 polegadas, a diferença do 4K quase não aparece na distância normal.'));
      const tec = r.luz === 'escuro' && r.orc === 'premium' ? 'OLED' : r.luz === 'claro' && r.orc !== 'entrada' ? 'QLED ou Mini LED com brilho alto' : r.orc === 'premium' ? 'Mini LED ou OLED' : r.orc === 'meio' ? 'QLED ou LED com painel VA' : 'LED com painel VA';
      const porque = {
        'OLED': 'Cada ponto da tela acende sozinho: preto perfeito e contraste máximo, ideal para filmes em sala escura.',
        'QLED ou Mini LED com brilho alto': 'Em sala clara, brilho alto vence o reflexo. QLED tem cores mais vivas; Mini LED controla melhor a luz por áreas e melhora o contraste.',
        'Mini LED ou OLED': 'São as tecnologias de topo: Mini LED brilha mais (bom para sala clara); OLED tem o melhor contraste (melhor no escuro).',
        'QLED ou LED com painel VA': 'Nesta faixa, QLED dá cores mais vivas. Entre LEDs, painel VA tem mais contraste que IPS (IPS perde menos cor quando vista de lado).',
        'LED com painel VA': 'Nas TVs mais em conta, painel VA entrega preto mais profundo que IPS. Vale perguntar o tipo de painel ao vendedor ou procurar na ficha.',
      }[tec];
      pri.push(P('essencial', `Tecnologia: ${tec}`, porque));
      if (r.game === 'novo') pri.push(P('essencial', '120 Hz nativos e HDMI 2.1', 'Para jogar a 120 quadros por segundo no PS5, Xbox Series X ou PC. Procure também “modo jogo automático (ALLM)” e “VRR”.'));
      else if (r.uso === 'esportes') pri.push(P('importante', '120 Hz nativos, se o orçamento permitir', 'Deixam a bola e os movimentos rápidos mais nítidos.'));
      if (r.game === 'antigo') pri.push(P('importante', 'Modo jogo com baixa latência', 'O PS4, o Xbox One e o Switch vão até 60 quadros: 60 Hz basta, mas o modo jogo evita atraso nos comandos.'));
      if (r.uso === 'filmes') pri.push(P('bom ter', 'HDR com bom brilho e, se puder, uma soundbar', 'Filmes em HDR só impressionam com brilho alto. E TVs finas têm pouco espaço para alto-falantes.'));
      pri.push(P('bom ter', 'Sistema que você já conhece', 'Google TV, webOS, Tizen e Roku têm os aplicativos principais. Prefira o que for mais familiar e de marca que atualiza o sistema.'));
      nao.push(N('8K', 'Quase não há filmes, séries ou canais em 8K, e na distância de casa a diferença para 4K é difícil de ver.'));
      if (r.game !== 'novo' && r.uso !== 'esportes') nao.push(N('120 Hz', 'Novelas, notícias e streaming têm de 24 a 60 quadros por segundo: 60 Hz dá conta.'));
      nao.push(N('“Hz efetivos”, “Motion Rate” e similares', 'São números de processamento, não a taxa nativa da tela. Procure “120 Hz nativos”.'));
      if (r.uso === 'filmes' || r.orc !== 'premium') nao.push(N('Som “premium” embutido', 'Se você pretende usar uma soundbar, o som da TV quase não importa.'));
      nao.push(N(`Tela acima de ${t.max} polegadas`, 'Nessa distância, você passa a ver mais defeitos de imagem e precisa virar a cabeça para acompanhar a cena.'));
      const quer = tec.match(/OLED|Mini LED|QLED/g) || [];
      const tela = p => (p.tecnologia_fab || p.tecnologia || '').replace(' (Neo QLED)', '');
      const temTec = (p, t) => tela(p) === t || (t === 'QLED' && tela(p) === 'QNED');
      const nota = p => (quer.some(t => temTec(p, t)) ? 4 : r.orc !== 'entrada' && /OLED|Mini|QLED|QNED/.test(tela(p)) ? 2 : 0)
        + (r.game === 'novo' ? (p.taxa_nativa_hz >= 120 && p.hdmi_120 === 'Sim' ? 5 : 0) : r.uso === 'esportes' && p.taxa_nativa_hz >= 120 ? 2 : 0)
        + ((p.resolucao_fab || p.resolucao) === '4K' && ok[0] >= 43 ? 1 : 0) + (p.fab ? 0.5 : 0);
      const lista = produtos.filter(p => ok.includes(p.polegadas)).sort(ord([nota, 'desc'], [p => Math.abs(p.polegadas - (min + max) / 2), 'asc'], ['kwh_mes', 'asc']));
      const nQuer = lista.filter(p => quer.some(t => temTec(p, t))).length, nGame = lista.filter(p => p.taxa_nativa_hz >= 120 && p.hdmi_120 === 'Sim').length;
      return {
        alerta: [quer.includes('OLED') && !produtos.some(p => tela(p) === 'OLED') ? 'Nenhum modelo OLED aparece hoje no registro oficial do Inmetro que usamos, então não podemos listá-los. Os modelos abaixo têm o tamanho certo; se quiser OLED, confira a tecnologia no anúncio.' : quer.length && !nQuer ? `Nenhum modelo nesse tamanho tem ${quer.join(' ou ')} confirmado pela ficha do fabricante ou pelo registro. Os modelos abaixo têm o tamanho certo; confira a tecnologia no anúncio.` : nQuer ? `${nQuer} ${nQuer > 1 ? 'modelos têm' : 'modelo tem'} ${quer.join(' ou ')} confirmado pela ficha do fabricante ou pelo registro e ${nQuer > 1 ? 'aparecem' : 'aparece'} primeiro.` : '', r.game === 'novo' ? `${nGame} ${nGame === 1 ? 'modelo tem' : 'modelos têm'} 120 Hz nativos e HDMI 4K 120 Hz confirmados pelo fabricante.` : ''].filter(Boolean).join(' '),
        titulo: `TVs de ${ok[0]} a ${ok[ok.length - 1]} polegadas, ${tec.split(' com')[0]}`,
        prioridades: pri, naoPagar: nao, produtos: lista,
        ordem: `Primeiro ${r.game === 'novo' ? 'os prontos para videogame atual e ' : ''}os que têm ${quer.length ? quer.join(' ou ') : 'a tecnologia indicada'} confirmado pelo fabricante ou pelo registro${ok[0] >= 43 ? ', em 4K' : ''}; depois os do tamanho mais indicado; empate pelo menor consumo. Não é nota de qualidade de imagem: ainda não temos essa medição.`,
        aviso: 'Antes de comprar, confira no anúncio a tecnologia da tela, a taxa de atualização nativa e as conexões. Esses dados não estão no registro oficial para a maioria dos modelos.',
      };
    },
  },

  geladeiras: {
    perguntas: [
      { id: 'pessoas', texto: 'Quantas pessoas moram na casa?', opcoes: [{ v: 1, t: '1' }, { v: 2, t: '2' }, { v: 4, t: '3 ou 4' }, { v: 5, t: '5 ou mais' }] },
      { id: 'tipo', texto: 'Que tipo você prefere?', ajuda: 'Duplex tem freezer separado; uma porta tem só um pequeno congelador interno.', opcoes: [{ v: 'tanto', t: 'Tanto faz, me indique' }, { v: 'duplex', t: 'Duas portas (freezer separado)' }, { v: 'uma', t: 'Uma porta' }, { v: 'frigobar', t: 'Frigobar' }] },
      { id: 'freezer', texto: 'Vocês congelam muita comida?', opcoes: [{ v: 'muito', t: 'Sim, compras do mês e marmitas' }, { v: 'pouco', t: 'Pouco: gelo e alguns itens' }] },
      { id: 'luz', texto: 'A energia costuma cair onde você mora?', opcoes: [{ v: 'sim', t: 'Sim, com alguma frequência' }, { v: 'nao', t: 'Raramente' }] },
      { id: 'frost', texto: 'Aceita descongelar a geladeira de vez em quando?', opcoes: [{ v: 'nao', t: 'Não, quero frost free' }, { v: 'sim', t: 'Aceito, se gastar menos' }] },
    ],
    avaliar(r, { produtos, tarifa = 1 }) {
      const tipo = r.tipo === 'frigobar' ? 'Frigobar' : r.tipo === 'uma' ? 'Geladeira de uma porta' : (r.tipo === 'duplex' || r.freezer === 'muito' || r.pessoas >= 4) ? 'Geladeira duplex ou combinada' : 'Geladeira de uma porta';
      const [vmin, vmax] = tipo === 'Frigobar' ? [0, 130] : r.pessoas <= 1 ? [180, 300] : r.pessoas <= 2 ? [250, 380] : r.pessoas <= 4 ? [340, 480] : [430, 9999];
      const pri = [], nao = [];
      pri.push(P('essencial', tipo === 'Frigobar' ? 'Frigobar até 130 litros' : `${tipo}, de ${vmin} a ${vmax > 2000 ? 'mais de 500' : vmax} litros`, tipo === 'Frigobar' ? 'Para quarto, escritório ou bebidas: não substitui uma geladeira.' : `Regra prática de mercado para ${r.pessoas >= 5 ? '5 ou mais pessoas' : r.pessoas >= 3 ? '3 ou 4 pessoas' : r.pessoas + (r.pessoas > 1 ? ' pessoas' : ' pessoa')}${r.freezer === 'muito' ? ', com freezer usado com frequência' : ''}.`));
      pri.push(P('essencial', 'Baixo consumo de energia', `Ela fica ligada 24 horas por dez anos ou mais. Entre modelos do mesmo tamanho, a diferença chega a dezenas de reais por ano. Compare os kWh/mês da etiqueta, não só a letra.`));
      if (r.frost === 'nao' && tipo !== 'Frigobar') pri.push(P('essencial', 'Frost free', 'Não forma gelo nas paredes e dispensa descongelar. O consumo extra, quando existe, já aparece na etiqueta.'));
      if (r.freezer === 'muito') pri.push(P('importante', 'Freezer de 3 ou 4 estrelas', 'Mantém −18 °C ou menos para guardar congelados por meses; o de 4 estrelas também congela alimentos frescos rapidamente.'));
      if (r.luz === 'sim') pri.push(P('importante', 'Segurar o frio sem energia', 'O Inmetro mede por quantas horas a geladeira mantém a temperatura desligada. Mostramos esse dado quando o registro informa.'));
      pri.push(P('essencial', 'Caber na cozinha', 'Meça altura e largura do espaço e deixe a folga de ventilação indicada no manual. Esse dado não está no registro oficial.'));
      nao.push(N('Dispenser de água, painel digital e Wi-Fi', 'São conveniências: não conservam melhor os alimentos e podem aumentar o consumo e a manutenção.'));
      nao.push(N('“Inverter” como argumento de economia', 'O compressor inverter tende a ser mais silencioso, mas a economia real já está no consumo medido. Compare os kWh/mês.'));
      nao.push(N('Litros além do necessário', 'Geladeira maior gasta mais energia e ocupa espaço. Compre para o uso real da casa.'));
      let lista = produtos.filter(p => p.tipo === tipo && p.volume_l >= vmin && p.volume_l <= vmax && (r.frost !== 'nao' || tipo === 'Frigobar' || p.degelo === 'Frost Free'));
      if (r.freezer === 'muito') { const f = lista.filter(p => !p.freezer_estrelas || p.freezer_estrelas >= 3); if (f.length >= 3) lista = f; }
      lista.sort(ord([p => p.etiqueta === 'Etiqueta atual' ? 1 : 0, 'desc'], ...(r.luz === 'sim' ? [[p => p.retencao_h >= 10 ? 1 : 0, 'desc']] : []), ['kwh_mes', 'asc']));
      return {
        titulo: pri[0].titulo, prioridades: pri, naoPagar: nao, produtos: lista,
        ordem: `Do menor para o maior consumo medido pelo Inmetro${r.luz === 'sim' ? ', priorizando os que seguram o frio por 10 horas ou mais' : ''}. Modelos da etiqueta atual vêm antes: o consumo da etiqueta anterior segue outra metodologia e não é comparável.`,
        aviso: 'Confira medidas, cor e a capacidade do freezer no anúncio antes de comprar.',
      };
    },
  },

  lavadoras: {
    perguntas: [
      { id: 'pessoas', texto: 'Quantas pessoas moram na casa?', opcoes: [{ v: 2, t: '1 ou 2' }, { v: 4, t: '3 ou 4' }, { v: 5, t: '5 ou mais' }] },
      { id: 'edredom', texto: 'Você lava edredom ou cobertor em casa?', opcoes: [sim, nao] },
      { id: 'secar', texto: 'Precisa que a máquina seque a roupa?', ajuda: 'Útil para quem não tem varal ou espaço para estender.', opcoes: [{ v: 'sim', t: 'Sim, quero lava e seca' }, { v: 'nao', t: 'Não, uso varal' }] },
      { id: 'abertura', texto: 'Tem preferência de abertura?', opcoes: [{ v: 'tanto', t: 'Tanto faz' }, { v: 'superior', t: 'Por cima (mais comum)' }, { v: 'frontal', t: 'Frontal' }] },
      { id: 'agua', texto: 'Economizar água é prioridade para você?', opcoes: [{ v: 'sim', t: 'Sim, água é cara ou falta' }, { v: 'nao', t: 'Não é a principal' }] },
    ],
    avaliar(r, { produtos }) {
      let [kmin, kmax] = r.pessoas <= 2 ? [8, 11] : r.pessoas <= 4 ? [11, 14] : [13, 99];
      if (r.edredom === 'sim') kmin = Math.max(kmin, 12), kmax = Math.max(kmax, 15);
      const tipos = r.secar === 'sim' ? ['Lava e seca'] : r.abertura === 'frontal' ? ['Automática de abertura frontal'] : r.abertura === 'superior' ? ['Automática de abertura superior'] : ['Automática de abertura superior', 'Automática de abertura frontal'];
      const pri = [], nao = [];
      pri.push(P('essencial', `Capacidade de ${kmin} a ${kmax > 50 ? 'mais de 15' : kmax} kg`, `Regra prática para ${r.pessoas <= 2 ? '1 ou 2 pessoas' : r.pessoas <= 4 ? '3 ou 4 pessoas' : '5 ou mais pessoas'}${r.edredom === 'sim' ? '; edredons pedem 12 kg ou mais (confira no manual do modelo)' : ''}.`));
      pri.push(P('essencial', 'Boa eficiência de lavagem no ensaio do Inmetro', 'É a única medição oficial de quanto a máquina limpa: o Inmetro lava tecidos com sujeira padronizada e mede o resultado. Quanto maior, melhor.'));
      if (r.agua === 'sim') pri.push(P('essencial', 'Poucos litros por quilo de roupa', 'Calculamos água por ciclo ÷ capacidade para comparar máquinas de tamanhos diferentes. Máquinas frontais costumam gastar menos água.'));
      else pri.push(P('importante', 'Consumo de água razoável', 'Mostramos os litros por quilo de cada modelo para você comparar.'));
      if (r.secar === 'sim') pri.push(P('importante', 'Capacidade de secagem', 'Em lava e seca, a secagem costuma aceitar menos roupa que a lavagem e gasta bem mais energia e tempo. Confira o número no anúncio.'));
      else pri.push(P('bom ter', 'Boa centrifugação', 'Menos umidade na roupa significa secagem mais rápida no varal. O Inmetro mede isso em parte dos modelos.'));
      if (tipos.includes('Automática de abertura frontal') && r.abertura === 'frontal') pri.push(P('bom ter', 'Paciência com o ciclo', 'Máquinas frontais costumam demorar mais por lavagem, em troca de menos água e roupa mais bem tratada.'));
      nao.push(N('Dezenas de programas', 'A maioria das famílias usa dois ou três ciclos no dia a dia.'));
      if (r.secar !== 'sim') nao.push(N('Função de secar', 'Se você tem varal, a lava e seca custa mais e gasta muita energia para secar.'));
      nao.push(N('Capacidade muito acima do necessário', 'Lavar meia carga numa máquina grande desperdiça água em muitos modelos.'));
      const lista = produtos.filter(p => tipos.includes(p.tipo) && p.capacidade_kg >= kmin && p.capacidade_kg <= kmax)
        .sort(ord(...(r.agua === 'sim' ? [[p => Math.round(p.agua_kg), 'asc']] : []), ['lavagem', 'desc'], ['agua_kg', 'asc']));
      return {
        titulo: `${tipos.length > 1 ? 'Lavadoras automáticas' : tipos[0]} de ${kmin} a ${kmax > 50 ? 'mais de 15' : kmax} kg`, prioridades: pri, naoPagar: nao, produtos: lista,
        ordem: r.agua === 'sim' ? 'Primeiro por litros de água por quilo (arredondados); empate pela maior eficiência de lavagem medida pelo Inmetro.' : 'Pela maior eficiência de lavagem medida pelo Inmetro; empate por menos água por quilo de roupa.',
        aviso: 'Confira medidas, ruído e programas no anúncio: esses dados não estão no registro oficial.',
      };
    },
  },

  'ar-condicionado': {
    perguntas: [
      { id: 'area', texto: 'Qual o tamanho do cômodo?', ajuda: 'Multiplique largura por comprimento. Um quarto comum tem de 9 a 12 m².', opcoes: [{ v: 9, t: 'Até 9 m²' }, { v: 12, t: '10 a 12 m²' }, { v: 15, t: '13 a 15 m²' }, { v: 20, t: '16 a 20 m²' }, { v: 25, t: '21 a 25 m²' }, { v: 32, t: '26 a 32 m²' }] },
      { id: 'sol', texto: 'O cômodo pega sol forte à tarde?', opcoes: [sim, nao] },
      { id: 'pessoas', texto: 'Quantas pessoas e aparelhos que esquentam (TV, computador) ficam lá?', opcoes: [{ v: 1, t: '1' }, { v: 2, t: '2' }, { v: 3, t: '3' }, { v: 4, t: '4 ou mais' }] },
      { id: 'horas', texto: 'Quantas horas por dia vai ficar ligado?', opcoes: [{ v: 3, t: 'Poucas, até 4 horas' }, { v: 8, t: 'A noite toda, cerca de 8 horas' }, { v: 12, t: 'Boa parte do dia' }] },
      { id: 'calor', texto: 'Na sua cidade, o verão passa de 35 °C com frequência?', opcoes: [sim, nao] },
      { id: 'quente', texto: 'Quer que ele também aqueça no inverno?', opcoes: [sim, nao] },
    ],
    avaliar(r, { produtos, regra, tarifa = 1 }) {
      const R = regra || { btu_por_m2: 600, btu_por_m2_sol: 800, btu_por_pessoa_ou_aparelho: 600 };
      const need = r.area * (r.sol === 'sim' ? R.btu_por_m2_sol : R.btu_por_m2) + r.pessoas * R.btu_por_pessoa_ou_aparelho;
      const caps = [...new Set(produtos.map(p => p.btu))].sort((a, b) => a - b);
      const btu = caps.find(c => c >= need);
      const pri = [], nao = [];
      if (!btu) return { titulo: 'Procure um profissional', prioridades: [P('essencial', `Cerca de ${fmt(need)} BTU/h`, 'Acima das capacidades que comparamos. Ambientes grandes pedem projeto de um instalador.')], naoPagar: [], produtos: [], ordem: '', aviso: '' };
      pri.push(P('essencial', `${fmt(btu)} BTU/h`, `O cálculo dá cerca de ${fmt(need)} BTU/h (${r.area} m²${r.sol === 'sim' ? ' com sol' : ''} e ${r.pessoas} ${r.pessoas > 1 ? 'pessoas ou aparelhos' : 'pessoa ou aparelho'}). Escolhemos a capacidade comercial logo acima. É regra prática: pé-direito alto ou muito vidro pedem avaliação de um instalador.`));
      const doGrupo = produtos.filter(p => p.btu === btu && (r.quente === 'sim' ? p.funcao === 'Quente/Frio' : true));
      const ks = doGrupo.map(p => p.kwh_ano).filter(Boolean).sort((a, b) => a - b);
      const difRs = ks.length > 3 ? Math.round((ks[Math.floor(ks.length / 2)] - ks[0]) * tarifa) : null;
      pri.push(P(r.horas >= 8 ? 'essencial' : 'importante', 'Eficiência alta (baixo consumo)', `${difRs ? `Nas condições de uso do ensaio do Inmetro, o mais econômico desta capacidade gasta cerca de R$ ${fmt(difRs)} a menos por ano que um modelo mediano (tarifa de exemplo de R$ ${fmt(tarifa, 2)}/kWh). ` : ''}${r.horas >= 8 ? 'Como você vai usar muitas horas por dia, essa diferença tende a ser maior.' : 'Com pouco uso, a diferença diminui: não vale pagar muito mais só pela eficiência.'}`));
      if (r.calor === 'sim') pri.push(P('importante', 'Bom rendimento no calor forte', 'O Inmetro mede a capacidade a 35 °C. Modelos que mantêm mais capacidade nessa temperatura sofrem menos nos dias mais quentes.'));
      if (r.quente === 'sim') pri.push(P('essencial', 'Função quente e frio', 'Aquece no inverno com eficiência maior que aquecedores elétricos comuns.'));
      pri.push(P('essencial', 'Instalação e assistência', 'Instalação malfeita derruba o desempenho. Verifique se há assistência técnica na sua cidade e as regras de garantia do fabricante para a instalação.'));
      nao.push(N('BTUs muito acima do cálculo', 'Encarecem a compra e a instalação sem benefício para o cômodo.'));
      nao.push(N('Wi-Fi e aplicativo', 'Só valem se você realmente vai ligar o aparelho pelo celular.'));
      nao.push(N('Filtros e “purificação” como diferencial', 'Não há medição oficial que compare esses recursos entre modelos.'));
      const lista = doGrupo.sort(ord(...(r.calor === 'sim' ? [[p => p.cap35_pct ? Math.floor(p.cap35_pct / 5) : null, 'desc']] : []), ['kwh_ano', 'asc'], ['idrs', 'desc']));
      return {
        titulo: `Split inverter de ${fmt(btu)} BTU/h${r.quente === 'sim' ? ', quente e frio' : ''}`, prioridades: pri, naoPagar: nao, produtos: lista,
        ordem: r.calor === 'sim' ? 'Primeiro os que mantêm mais capacidade a 35 °C (em faixas de 5 pontos percentuais); empate pelo menor consumo anual medido pelo Inmetro.' : 'Pelo menor consumo anual medido pelo Inmetro; empate pela maior eficiência (IDRS).',
        aviso: 'Confira a tensão da sua tomada (127 V ou 220 V) e o preço da instalação antes de comprar.',
      };
    },
  },

  'micro-ondas': {
    perguntas: [
      { id: 'uso', texto: 'Para que você mais usa o micro-ondas?', opcoes: [{ v: 'esquentar', t: 'Esquentar comida e bebidas' }, { v: 'cozinhar', t: 'Cozinhar e descongelar com frequência' }, { v: 'travessas', t: 'Travessas e pratos grandes' }] },
      { id: 'pessoas', texto: 'Quantas pessoas moram na casa?', opcoes: [{ v: 2, t: '1 ou 2' }, { v: 4, t: '3 ou 4' }, { v: 5, t: '5 ou mais' }] },
      { id: 'espaco', texto: 'O espaço na bancada é apertado?', opcoes: [sim, nao] },
    ],
    avaliar(r, { produtos }) {
      let [vmin, vmax] = r.uso === 'travessas' || r.pessoas >= 5 ? [30, 99] : r.pessoas >= 3 ? [25, 34] : [18, 27];
      if (r.espaco === 'sim') vmax = Math.min(vmax, 28), vmin = Math.min(vmin, 20);
      const pri = [], nao = [];
      pri.push(P('essencial', `De ${vmin} a ${vmax > 50 ? 'mais de 30' : vmax} litros`, `${r.espaco === 'sim' ? 'Limitamos o tamanho pelo espaço na bancada. ' : ''}Capacidade maior aceita pratos e travessas maiores.`));
      pri.push(P('essencial', 'Medidas e prato', 'Meça a bancada (deixe folga para ventilação) e confira o diâmetro do prato giratório no anúncio: não estão no registro oficial.'));
      if (r.uso === 'cozinhar') pri.push(P('importante', 'Potência mais alta', 'Mais watts cozinham e descongelam mais rápido.'));
      pri.push(P('bom ter', 'Eficiência', 'O impacto na conta é pequeno, mas, entre modelos parecidos, o mais eficiente desperdiça menos energia.'));
      nao.push(N('Muitas receitas pré-programadas', 'A maioria das pessoas usa o botão de tempo e a potência.'));
      if (r.uso !== 'cozinhar') nao.push(N('Grill e convecção', 'Só valem se você vai gratinar ou assar; encarecem o aparelho.'));
      const lista = produtos.filter(p => p.volume_l >= vmin && p.volume_l <= vmax).sort(ord(...(r.uso === 'cozinhar' ? [[p => Math.round(p.potencia_w / 100), 'desc']] : []), ['eficiencia_pct', 'desc']));
      return {
        titulo: `Micro-ondas de ${vmin} a ${vmax > 50 ? 'mais de 30' : vmax} litros`, prioridades: pri, naoPagar: nao, produtos: lista,
        ordem: r.uso === 'cozinhar' ? 'Primeiro os mais potentes (em faixas de 100 W); empate pela maior eficiência medida pelo Inmetro.' : 'Pela maior eficiência medida pelo Inmetro.',
        aviso: 'Confira tensão, medidas e diâmetro do prato antes de comprar.',
      };
    },
  },
};

export { distanciaTV };

// Resultado final do assistente: os filtros de cada categoria (tamanho, capacidade, tipo) e, dentro deles,
// a ordem pela adequação às respostas, com três opções de decisão (a mais indicada, uma mais simples e uma superior).
import { ADEQUACAO, PERFIS, opcoes } from './adequacao.mjs';
export function recomendar(cat, r, ctx) {
  const res = ASSISTENTES[cat].avaliar(r, ctx);
  if (!res.produtos?.length || !ADEQUACAO[cat]) return res;
  const perfil = { ...PERFIS[cat].geral, ...r }, grupo = res.produtos, memo = new Map();
  const av = q => memo.get(q) || memo.set(q, ADEQUACAO[cat](q, perfil, { grupo })).get(q);
  res.produtos = [...res.produtos].sort((a, b) => av(b).v - av(a).v);
  res.opcoes = opcoes(res.produtos, av).map(o => ({ ...o, motivos: av(o.p).motivos, alertas: av(o.p).alertas }));
  res.ordem = 'Do mais indicado para as suas respostas: primeiro o que você disse precisar, depois as características que fazem diferença nesse uso, o orçamento (pela linha do produto ou pelo preço verificado, quando houver) e o consumo. Não é nota de qualidade de imagem ou de durabilidade.';
  return res;
}
