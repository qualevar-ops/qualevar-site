// Categorias sem dado do Inmetro: smartphones, notebooks, fones de ouvido, air fryers, robôs aspiradores e cafeteiras.
// Fonte: ficha oficial do fabricante via Open Icecat, só modelos com mercado Brasil (scripts/icecat.py).
// Tudo o que aparece ao consumidor sai de um campo da ficha; o que a ficha não tem vira limitação explícita.
// Este módulo é importado por metodologia, adequação, nomes e vitrine (servidor e navegador).

const fmt = (v, c) => v == null || v === '' ? '' : Number(v).toLocaleString('pt-BR', c == null ? {} : { minimumFractionDigits: c, maximumFractionDigits: c });
const pct = (p, grupo, campo, ordem) => {
  const vs = (grupo || []).map(q => q[campo]).filter(v => v != null && v !== '').map(Number), v = p[campo];
  if (v == null || v === '' || vs.length < 5) return null;
  return vs.filter(x => (ordem === 'asc' ? x > v : x < v)).length / (vs.length - 1);
};
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const limita = v => Math.max(0, Math.min(100, Math.round(v)));
const sim = v => v === 'Sim';
const FAB = 'fabricante';
const crit = (nome, peso, origem, porque) => ({ nome, peso, origem, porque });
const PRECO = crit('Preço e garantia', 'alta', 'loja', 'Entram quando as lojas parceiras confirmarem preço e disponibilidade.');
const BLOQ_PRECO = { titulo: 'Melhor custo-benefício', motivo: 'Depende de preço confirmado pelas lojas parceiras.' };
const S = `stroke="#0E1726" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"`;

export const NOVAS = {
  smartphones: {
    nome: 'Celulares', singular: 'celular', icone: 'celular',
    ilustra: `<rect x="40" y="6" width="40" height="78" rx="8" fill="#fff" ${S}/><rect x="45" y="14" width="30" height="58" rx="3" fill="#2D5BFF"/><circle cx="60" cy="78" r="2.5" fill="#0E1726"/><circle cx="68" cy="22" r="4" fill="#FFC83D"/>`,
    pergunta: 'Qual celular comprar?', promessa: 'Diga como você usa o celular e mostramos memória, bateria e câmera que fazem sentido, sem pagar por excesso.',
    atributos: [['tela_pol', 'Tela', 'numero', 'polegadas'], ['armazenamento_gb', 'Armazenamento', 'numero', 'GB', true], ['ram_gb', 'Memória RAM', 'numero', 'GB', true], ['bateria_mah', 'Bateria', 'numero', 'mAh', true], ['camera_mp', 'Câmera principal', 'numero', 'MP'], ['taxa_hz', 'Taxa de atualização', 'numero', 'Hz'], ['rede_5g', '5G', 'texto'], ['nfc', 'NFC (pagamento por aproximação)', 'texto'], ['tela_tipo', 'Tipo de tela', 'texto'], ['sistema', 'Sistema', 'texto'], ['processador', 'Processador', 'texto'], ['zoom_optico', 'Zoom óptico', 'numero', 'x'], ['ip', 'Proteção contra água', 'texto'], ['carga_sem_fio', 'Carregamento sem fio', 'texto']],
    grupo: { campos: [], faixa: { campo: 'armazenamento_gb', limites: [64, 128, 256], rotulos: ['até 64 GB', '128 GB', '256 GB', '512 GB ou mais'] } }, titulo: '{marca} {nome_fabricante}',
    nome_c: p => `${p.marca} ${(p.nome_fabricante || p.familia || p.modelo_ui).replace(new RegExp('^' + p.marca + '\\s*', 'i'), '')}${p.armazenamento_gb ? ` ${p.armazenamento_gb >= 1024 ? p.armazenamento_gb / 1024 + ' TB' : p.armazenamento_gb + ' GB'}` : ''}`,
    indicado: p => p.camera_mp >= 48 && p.zoom_optico >= 2 ? 'quem fotografa muito' : p.ram_gb >= 8 && p.taxa_hz >= 120 ? 'jogos e uso intenso' : p.bateria_mah >= 5000 ? 'bateria para o dia todo' : p.armazenamento_gb <= 64 ? 'uso básico' : 'uso do dia a dia',
    chips: p => [p.armazenamento_gb ? `${p.armazenamento_gb} GB` : '', p.ram_gb ? `${p.ram_gb} GB RAM` : '', p.bateria_mah ? `${fmt(p.bateria_mah)} mAh` : '', sim(p.rede_5g) ? '5G' : ''],
    ficha: p => [['Tela', p.tela_pol ? `${fmt(p.tela_pol, 1)}"` : ''], ['Armazenamento', p.armazenamento_gb ? `${p.armazenamento_gb} GB` : ''], ['Memória RAM', p.ram_gb ? `${p.ram_gb} GB` : ''], ['Bateria', p.bateria_mah ? `${fmt(p.bateria_mah)} mAh` : ''], ['Câmera principal', p.camera_mp ? `${fmt(p.camera_mp)} MP` : ''], ['5G', p.rede_5g]],
    combina: p => [['Fotos e vídeos', p.camera_mp >= 48 && (p.zoom_optico >= 2 || p.camera_mp >= 108) ? 'sim' : p.camera_mp >= 48 ? 'parcial' : p.camera_mp ? 'nao' : '?', p.camera_mp ? `${fmt(p.camera_mp)} MP${p.zoom_optico ? `, zoom óptico ${p.zoom_optico}x` : ''}` : 'Câmera não informada'],
      ['Bateria para o dia todo', p.bateria_mah >= 5000 ? 'sim' : p.bateria_mah >= 4300 ? 'parcial' : p.bateria_mah ? 'nao' : '?', p.bateria_mah ? `${fmt(p.bateria_mah)} mAh` : 'Não informado'],
      ['Guardar muitas fotos e apps', p.armazenamento_gb >= 256 ? 'sim' : p.armazenamento_gb >= 128 ? 'parcial' : 'nao', `${p.armazenamento_gb} GB`],
      ['Pagar por aproximação', p.nfc ? (sim(p.nfc) ? 'sim' : 'nao') : '?', p.nfc ? (sim(p.nfc) ? 'Tem NFC' : 'Sem NFC') : 'Não informado']],
    criterios: [crit('Armazenamento', 'alta', FAB, '128 GB é o mínimo confortável hoje; quem guarda muitas fotos e vídeos precisa de 256 GB.'), crit('Bateria', 'alta', FAB, 'A partir de 5.000 mAh costuma durar o dia todo.'), crit('Memória RAM', 'média', FAB, '8 GB deixam a troca entre apps mais fluida.'), crit('Câmera', 'média', FAB, 'Megapixels sozinhos não definem a qualidade; zoom óptico e estabilização ajudam.'), crit('5G e NFC', 'média', FAB, '5G para internet mais rápida onde há cobertura; NFC para pagar por aproximação.'), crit('Tempo de atualização do sistema', 'alta', 'sem', 'Ainda não temos esse dado por modelo.'), PRECO],
    perfis: { geral: { titulo: 'Uso do dia a dia' }, foto: { titulo: 'Fotos', uso: 'foto' }, jogos: { titulo: 'Jogos', uso: 'jogos' }, bateria: { titulo: 'Bateria', uso: 'bateria' } },
    adequacao(p, perfil = {}, { grupo } = {}) {
      const m = [], a = []; let v = 0;
      if (p.armazenamento_gb >= 128) v += 14; else a.push(`${p.armazenamento_gb} GB enche rápido com fotos e apps`);
      const b = pct(p, grupo, 'bateria_mah', 'desc'); if (b != null) { v += b * (perfil.uso === 'bateria' ? 34 : 18); if (p.bateria_mah >= 5000) m.push(`Bateria de ${fmt(p.bateria_mah)} mAh`); }
      if (p.ram_gb >= 8) { v += perfil.uso === 'jogos' ? 16 : 10; m.push(`${p.ram_gb} GB de RAM`); } else if (p.ram_gb >= 6) v += 6; else if (p.ram_gb) a.push(`${p.ram_gb} GB de RAM: pode travar com muitos apps abertos`);
      if (p.camera_mp) v += Math.min(p.camera_mp, 64) / 64 * (perfil.uso === 'foto' ? 16 : 8); if (p.zoom_optico >= 2) { v += perfil.uso === 'foto' ? 14 : 4; m.push(`Zoom óptico ${p.zoom_optico}x`); }
      if (p.taxa_hz >= 120) v += perfil.uso === 'jogos' ? 10 : 4;
      if (sim(p.rede_5g)) v += 6; if (sim(p.nfc)) v += 6; else if (p.nfc === 'Não') a.push('Sem NFC para pagar por aproximação');
      if (p.ip) { v += 4; m.push(`Proteção ${p.ip}`); }
      if (!p.bateria_mah || !p.ram_gb) { a.push('Ficha incompleta: confira bateria e memória no anúncio'); v = Math.min(v, 50); }
      return { v: limita(v * 1.25), linha: null, motivos: m.slice(0, 3), alertas: a.slice(0, 2) };
    },
    rankings: [{ id: 'bateria', titulo: 'Maior bateria', fraco: 'Bateria menor que a maioria', resumo: 'Mais mAh na ficha do fabricante', campo: 'bateria_mah', ordem: 'desc', desempate: [['ram_gb', 'desc']], explica: 'Capacidade da bateria declarada pelo fabricante. Duração real depende do uso e da eficiência do processador.' }],
    bloqueados: [BLOQ_PRECO, { titulo: 'Melhor câmera', motivo: 'Precisa de testes de imagem independentes.' }, { titulo: 'Bateria que dura mais', motivo: 'Duração real depende de testes padronizados que ainda não temos.' }],
    resumo: p => ({ oque: `Celular ${p.marca} com ${p.armazenamento_gb} GB${p.ram_gb ? ` e ${p.ram_gb} GB de RAM` : ''}${p.tela_pol ? `, tela de ${fmt(p.tela_pol, 1)}"` : ''}${p.bateria_mah ? ` e bateria de ${fmt(p.bateria_mah)} mAh` : ''}, segundo a ficha do fabricante.`, paraQuem: cap(NOVAS.smartphones.indicado(p)) + '.', limites: ['Não temos testes independentes de câmera, desempenho ou duração da bateria.', 'Confira por quantos anos o fabricante promete atualizar o sistema.'] }),
    selecoes: [{ id: 'bateria-5000', titulo: 'Bateria de 5.000 mAh ou mais', resumo: 'Para quem passa o dia fora', filtro: p => p.bateria_mah >= 5000, ordem: [['adq_bateria', 'desc']] }, { id: 'para-fotos', titulo: 'Para fotos', resumo: 'Câmera de 48 MP ou mais com zoom óptico', filtro: p => p.camera_mp >= 48 && p.zoom_optico >= 2, ordem: [['adq_foto', 'desc']] }, { id: '256-gb', titulo: '256 GB ou mais', resumo: 'Espaço de sobra para fotos e vídeos', filtro: p => p.armazenamento_gb >= 256, ordem: [['adequacao', 'desc']] }],
    filtros: [{ id: 'arm', rotulo: 'Armazenamento', campo: 'armazenamento_gb', opcoes: [64, 128, 256, 512] }, { id: 'marca', rotulo: 'Marca', campo: 'marca' }],
  },

  notebooks: {
    nome: 'Notebooks', singular: 'notebook', icone: 'notebook',
    ilustra: `<rect x="22" y="14" width="76" height="50" rx="4" fill="#fff" ${S}/><rect x="28" y="20" width="64" height="38" rx="2" fill="#2D5BFF"/><path d="M12 70h96l-6 8H18z" fill="#DCE6FF" ${S}/><circle cx="80" cy="30" r="5" fill="#FFC83D"/>`,
    pergunta: 'Qual notebook comprar?', promessa: 'Diga para que você vai usar e mostramos processador, memória e tela que dão conta, sem pagar por desempenho que você não usa.',
    atributos: [['tela_pol', 'Tela', 'numero', 'polegadas', true], ['processador', 'Processador', 'texto', null, true], ['processador_familia', 'Família do processador', 'texto'], ['ram_gb', 'Memória RAM', 'numero', 'GB', true], ['armazenamento_gb', 'Armazenamento', 'numero', 'GB', true], ['gpu_dedicada', 'Placa de vídeo dedicada', 'texto'], ['peso_kg', 'Peso', 'numero', 'kg'], ['bateria_wh', 'Bateria', 'numero', 'Wh'], ['sistema', 'Sistema', 'texto'], ['resolucao', 'Resolução', 'texto'], ['taxa_hz', 'Taxa de atualização', 'numero', 'Hz'], ['tela_tipo', 'Tipo de tela', 'texto'], ['tela_toque', 'Tela sensível ao toque', 'texto']],
    grupo: { campos: [], faixa: { campo: 'tela_pol', limites: [14.5, 16.5], rotulos: ['até 14 polegadas', '15 e 16 polegadas', '17 polegadas ou mais'] } }, titulo: '{marca} {nome_fabricante}',
    nome_c: p => `${p.marca} ${(p.serie || p.nome_fabricante || p.modelo_ui).replace(new RegExp('^' + p.marca + '\\s*', 'i'), '')}${p.tela_pol ? ` ${fmt(p.tela_pol, 1)}"` : ''}`,
    indicado: p => p.gpu_dedicada ? 'jogos e edição de vídeo' : p.peso_kg && p.peso_kg <= 1.4 ? 'levar para todo lado' : p.ram_gb >= 16 ? 'trabalho com muitos programas' : p.ram_gb <= 4 ? 'tarefas leves' : 'estudo e escritório',
    chips: p => [p.processador ? `${p.processador_familia || ''} ${p.processador}`.trim().slice(0, 28) : '', p.ram_gb ? `${p.ram_gb} GB RAM` : '', p.armazenamento_gb ? `${p.armazenamento_gb >= 1024 ? p.armazenamento_gb / 1024 + ' TB' : p.armazenamento_gb + ' GB'} SSD` : '', p.gpu_dedicada ? 'Vídeo dedicado' : ''],
    ficha: p => [['Tela', p.tela_pol ? `${fmt(p.tela_pol, 1)}"` : ''], ['Processador', [p.processador_familia, p.processador].filter(Boolean).join(' ')], ['Memória RAM', p.ram_gb ? `${p.ram_gb} GB` : ''], ['Armazenamento', p.armazenamento_gb ? `${p.armazenamento_gb} GB` : ''], ['Peso', p.peso_kg ? `${fmt(p.peso_kg, 2)} kg` : ''], ['Placa de vídeo', p.gpu_dedicada || 'Integrada']],
    combina: p => [['Estudo e escritório', p.ram_gb >= 8 ? 'sim' : p.ram_gb ? 'parcial' : '?', p.ram_gb ? `${p.ram_gb} GB de RAM` : 'RAM não informada'], ['Levar todo dia', p.peso_kg ? (p.peso_kg <= 1.5 ? 'sim' : p.peso_kg <= 1.9 ? 'parcial' : 'nao') : '?', p.peso_kg ? `${fmt(p.peso_kg, 2)} kg` : 'Peso não informado'], ['Jogos e edição de vídeo', p.gpu_dedicada ? 'sim' : 'nao', p.gpu_dedicada || 'Vídeo integrado'], ['Muitos arquivos', p.armazenamento_gb >= 512 ? 'sim' : p.armazenamento_gb >= 256 ? 'parcial' : 'nao', `${p.armazenamento_gb} GB`]],
    criterios: [crit('Memória RAM', 'alta', FAB, '8 GB é o mínimo para o dia a dia; 16 GB para quem usa muitos programas.'), crit('Armazenamento SSD', 'alta', FAB, '256 GB é o mínimo; 512 GB dá folga.'), crit('Processador', 'alta', FAB, 'Define a velocidade; comparamos pela geração e linha declaradas.'), crit('Peso e bateria', 'média', FAB, 'Importam para quem carrega o notebook todo dia.'), crit('Placa de vídeo dedicada', 'média', FAB, 'Só faz diferença para jogos e edição de vídeo.'), crit('Desempenho medido', 'alta', 'sem', 'Ainda não temos testes de desempenho com direito de uso.'), PRECO],
    perfis: { geral: { titulo: 'Estudo e trabalho' }, leve: { titulo: 'Para carregar', uso: 'leve' }, jogos: { titulo: 'Jogos', uso: 'jogos' } },
    adequacao(p, perfil = {}, { grupo } = {}) {
      const m = [], a = []; let v = 0;
      if (p.ram_gb >= 16) { v += 24; m.push(`${p.ram_gb} GB de RAM`); } else if (p.ram_gb >= 8) v += 18; else if (p.ram_gb) a.push(`${p.ram_gb} GB de RAM: lento para o uso atual`);
      if (p.armazenamento_gb >= 512) { v += 16; m.push(`${p.armazenamento_gb >= 1024 ? p.armazenamento_gb / 1024 + ' TB' : p.armazenamento_gb + ' GB'} de armazenamento`); } else if (p.armazenamento_gb >= 256) v += 12; else if (p.armazenamento_gb) a.push(`${p.armazenamento_gb} GB enche rápido`);
      if (p.gpu_dedicada) { v += perfil.uso === 'jogos' ? 26 : 4; if (perfil.uso === 'jogos') m.push(`Vídeo dedicado: ${p.gpu_dedicada}`); } else if (perfil.uso === 'jogos') a.push('Sem placa de vídeo dedicada');
      const pe = pct(p, grupo, 'peso_kg', 'asc'); if (pe != null) { v += pe * (perfil.uso === 'leve' ? 24 : 8); if (p.peso_kg <= 1.4) m.push(`Leve: ${fmt(p.peso_kg, 2)} kg`); }
      const bt = pct(p, grupo, 'bateria_wh', 'desc'); if (bt != null) v += bt * (perfil.uso === 'leve' ? 14 : 8);
      if (/1920|2560|2880|3840/.test(p.resolucao || '')) v += 6; else if (p.resolucao) a.push('Tela abaixo de Full HD');
      if (!p.processador || !p.ram_gb) { a.push('Ficha incompleta: confira processador e memória no anúncio'); v = Math.min(v, 50); }
      return { v: limita(v * 1.25), linha: null, motivos: m.slice(0, 3), alertas: a.slice(0, 2) };
    },
    rankings: [{ id: 'mais-leves', titulo: 'Mais leves', fraco: 'Mais pesado que a maioria', resumo: 'Menor peso na ficha do fabricante', campo: 'peso_kg', ordem: 'asc', desempate: [['ram_gb', 'desc']], explica: 'Peso declarado pelo fabricante, dentro do mesmo tamanho de tela.' }],
    bloqueados: [BLOQ_PRECO, { titulo: 'Mais rápido', motivo: 'Precisa de testes de desempenho padronizados.' }],
    resumo: p => ({ oque: `Notebook ${p.marca}${p.tela_pol ? ` de ${fmt(p.tela_pol, 1)} polegadas` : ''} com ${[p.processador_familia, p.processador].filter(Boolean).join(' ')}, ${p.ram_gb} GB de RAM e ${p.armazenamento_gb} GB, segundo a ficha do fabricante.`, paraQuem: cap(NOVAS.notebooks.indicado(p)) + '.', limites: ['Não temos testes independentes de desempenho, tela ou duração da bateria.', 'Confira se a memória pode ser ampliada e a garantia no Brasil.'] }),
    selecoes: [{ id: 'leves', titulo: 'Leves para levar', resumo: 'Até 1,5 kg', filtro: p => p.peso_kg && p.peso_kg <= 1.5, ordem: [['adq_leve', 'desc']] }, { id: 'para-jogos', titulo: 'Para jogos', resumo: 'Com placa de vídeo dedicada', filtro: p => !!p.gpu_dedicada, ordem: [['adq_jogos', 'desc']] }, { id: '16-gb', titulo: '16 GB de RAM ou mais', resumo: 'Para muitos programas abertos', filtro: p => p.ram_gb >= 16, ordem: [['adequacao', 'desc']] }],
    filtros: [{ id: 'ram', rotulo: 'Memória', campo: 'ram_gb', opcoes: [8, 16, 32] }, { id: 'marca', rotulo: 'Marca', campo: 'marca' }],
  },

  'fones-de-ouvido': {
    nome: 'Fones de ouvido', singular: 'fone de ouvido', icone: 'fone',
    ilustra: `<path d="M30 56V44a30 30 0 0 1 60 0v12" fill="none" ${S}/><rect x="22" y="50" width="18" height="28" rx="7" fill="#2D5BFF" ${S}/><rect x="80" y="50" width="18" height="28" rx="7" fill="#2D5BFF" ${S}/><circle cx="31" cy="64" r="3" fill="#FFC83D"/>`,
    pergunta: 'Qual fone de ouvido comprar?', promessa: 'Diga onde você vai usar e mostramos o formato, a bateria e o cancelamento de ruído que fazem diferença.',
    atributos: [['formato_br', 'Formato', 'texto', null, true], ['sem_fio', 'Sem fio', 'texto', null, true], ['anc', 'Cancelamento de ruído ativo', 'texto'], ['bateria_h', 'Bateria', 'numero', 'horas'], ['estojo_h', 'Bateria com estojo', 'numero', 'horas'], ['bluetooth', 'Bluetooth', 'texto'], ['microfone', 'Microfone', 'texto'], ['ip', 'Resistência a água e suor', 'texto']],
    grupo: { campos: ['formato_br'] }, titulo: '{marca} {nome_fabricante}',
    nome_c: p => `${p.marca} ${(p.nome_fabricante || p.familia || p.modelo_ui).replace(new RegExp('^' + p.marca + '\\s*', 'i'), '')}`,
    indicado: p => sim(p.anc) ? 'ônibus, metrô e avião' : p.ip && p.formato_br === 'Intra-auricular' ? 'treinos e corrida' : sim(p.microfone) ? 'chamadas e reuniões' : 'música no dia a dia',
    chips: p => [p.formato_br, sim(p.sem_fio) ? 'Sem fio' : 'Com fio', sim(p.anc) ? 'Cancelamento de ruído' : '', p.bateria_h ? `${fmt(p.bateria_h)} h` : ''],
    ficha: p => [['Formato', p.formato_br], ['Sem fio', p.sem_fio], ['Cancelamento de ruído', p.anc], ['Bateria', p.bateria_h ? `${fmt(p.bateria_h)} h` : ''], ['Com estojo', p.estojo_h ? `${fmt(p.estojo_h)} h` : ''], ['Resistência a água', p.ip]],
    combina: p => [['Transporte público e viagens', sim(p.anc) ? 'sim' : p.anc ? 'nao' : '?', sim(p.anc) ? 'Cancelamento de ruído ativo' : 'Sem cancelamento ativo'], ['Treinos', p.ip ? 'sim' : '?', p.ip ? `Proteção ${p.ip}` : 'Resistência a suor não informada'], ['Chamadas', p.microfone ? (sim(p.microfone) ? 'sim' : 'nao') : '?', sim(p.microfone) ? 'Tem microfone' : 'Sem microfone informado'], ['Dia inteiro sem carregar', p.bateria_h >= 20 ? 'sim' : p.bateria_h >= 6 ? 'parcial' : p.bateria_h ? 'nao' : '?', p.bateria_h ? `${fmt(p.bateria_h)} h` : 'Não informado']],
    criterios: [crit('Formato', 'alta', FAB, 'Intra-auricular é discreto e leve; sobre a orelha isola mais e costuma durar mais.'), crit('Cancelamento de ruído ativo', 'alta', FAB, 'Faz muita diferença em ônibus, metrô e avião.'), crit('Bateria', 'média', FAB, 'Horas de música declaradas pelo fabricante.'), crit('Resistência a água e suor', 'média', FAB, 'Importa para treinos.'), crit('Qualidade de som', 'alta', 'sem', 'Precisa de medição independente; não damos nota de som.'), PRECO],
    perfis: { geral: { titulo: 'Dia a dia' }, transporte: { titulo: 'Transporte', uso: 'transporte' }, treino: { titulo: 'Treino', uso: 'treino' } },
    adequacao(p, perfil = {}, { grupo } = {}) {
      const m = [], a = []; let v = 10;
      if (sim(p.anc)) { v += perfil.uso === 'transporte' ? 32 : 16; m.push('Cancelamento de ruído ativo'); } else if (perfil.uso === 'transporte') a.push('Sem cancelamento de ruído ativo');
      const b = pct(p, grupo, 'bateria_h', 'desc'); if (b != null) { v += b * 20; if (b >= 0.75) m.push(`${fmt(p.bateria_h)} h de bateria`); }
      if (sim(p.microfone)) v += 8; if (p.ip) { v += perfil.uso === 'treino' ? 24 : 6; m.push(`Resistente a água e suor (${p.ip})`); } else if (perfil.uso === 'treino') a.push('Resistência a suor não informada');
      if (sim(p.sem_fio)) v += 10;
      if (!p.bateria_h && sim(p.sem_fio)) { a.push('Bateria não informada na ficha'); v = Math.min(v, 50); }
      return { v: limita(v * 1.3), linha: null, motivos: m.slice(0, 3), alertas: a.slice(0, 2) };
    },
    rankings: [{ id: 'bateria', titulo: 'Bateria que dura mais', fraco: 'Bateria menor que a maioria', resumo: 'Mais horas de música', campo: 'bateria_h', ordem: 'desc', desempate: [], explica: 'Horas de reprodução declaradas pelo fabricante, sem contar o estojo.' }],
    bloqueados: [BLOQ_PRECO, { titulo: 'Melhor som', motivo: 'Precisa de medição independente.' }],
    resumo: p => ({ oque: `Fone ${p.formato_br ? p.formato_br.toLowerCase() : ''} ${sim(p.sem_fio) ? 'sem fio' : 'com fio'} da ${p.marca}${sim(p.anc) ? ', com cancelamento de ruído ativo' : ''}.`.replace(/\s+/g, ' '), paraQuem: cap(NOVAS['fones-de-ouvido'].indicado(p)) + '.', limites: ['Não damos nota de qualidade de som: precisa de medição independente.'] }),
    selecoes: [{ id: 'cancelamento-de-ruido', titulo: 'Com cancelamento de ruído', resumo: 'Para ônibus, metrô e avião', filtro: p => sim(p.anc), ordem: [['adq_transporte', 'desc']] }, { id: 'para-treino', titulo: 'Para treino', resumo: 'Resistentes a água e suor', filtro: p => !!p.ip, ordem: [['adq_treino', 'desc']] }],
    filtros: [{ id: 'fmt', rotulo: 'Formato', campo: 'formato_br', opcoes: ['Intra-auricular', 'Sobre a orelha'] }, { id: 'anc', rotulo: 'Cancelamento de ruído', campo: 'anc', opcoes: ['Sim'] }, { id: 'marca', rotulo: 'Marca', campo: 'marca' }],
  },

  'air-fryers': {
    nome: 'Air fryers', singular: 'air fryer', icone: 'airfryer',
    ilustra: `<rect x="30" y="12" width="60" height="70" rx="16" fill="#fff" ${S}/><rect x="38" y="44" width="44" height="30" rx="6" fill="#DCE6FF" ${S}/><path d="M50 58h20" stroke="#0E1726" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="28" r="7" fill="#FFC83D" ${S}/>`,
    pergunta: 'Qual air fryer comprar?', promessa: 'Diga para quantas pessoas você cozinha e mostramos a capacidade e a potência certas.',
    atributos: [['capacidade_l', 'Capacidade', 'numero', 'litros', true], ['potencia_w', 'Potência', 'numero', 'W', true], ['tipo', 'Tipo', 'texto'], ['cestos', 'Cestos', 'numero'], ['janela', 'Janela para ver o alimento', 'texto'], ['temp_max', 'Temperatura máxima', 'numero', '°C'], ['lava_louca', 'Peças vão à lava-louças', 'texto'], ['programas', 'Programas prontos', 'numero']],
    grupo: { campos: [], faixa: { campo: 'capacidade_l', limites: [3.5, 5.5], rotulos: ['até 3,5 L', '3,6 a 5,5 L', 'acima de 5,5 L'] } }, titulo: '{marca} {nome_fabricante}',
    nome_c: p => `Air fryer ${p.marca} ${p.capacidade_l ? fmt(p.capacidade_l, 1).replace(',0', '') + ' L' : ''}`.trim(),
    indicado: p => p.capacidade_l <= 3.5 ? '1 ou 2 pessoas' : p.capacidade_l <= 5.5 ? 'família de 3 ou 4' : 'família grande',
    chips: p => [p.capacidade_l ? `${fmt(p.capacidade_l, 1)} L` : '', p.potencia_w ? `${fmt(p.potencia_w)} W` : '', p.cestos >= 2 ? '2 cestos' : '', sim(p.janela) ? 'Janela' : ''],
    ficha: p => [['Capacidade', p.capacidade_l ? `${fmt(p.capacidade_l, 1)} L` : ''], ['Potência', p.potencia_w ? `${fmt(p.potencia_w)} W` : ''], ['Cestos', p.cestos], ['Lava-louças', p.lava_louca], ['Temperatura máxima', p.temp_max ? `${p.temp_max} °C` : '']],
    combina: p => [['Família de 3 ou 4', p.capacidade_l >= 4 ? 'sim' : p.capacidade_l >= 3 ? 'parcial' : 'nao', `${fmt(p.capacidade_l, 1)} litros`], ['Dois alimentos ao mesmo tempo', p.cestos >= 2 ? 'sim' : 'nao', p.cestos >= 2 ? 'Dois cestos' : 'Um cesto'], ['Limpeza fácil', p.lava_louca ? (sim(p.lava_louca) ? 'sim' : 'parcial') : '?', sim(p.lava_louca) ? 'Peças vão à lava-louças' : 'Lavagem à mão']],
    criterios: [crit('Capacidade', 'alta', FAB, 'Até 3,5 L para 1 ou 2 pessoas; 4 a 5,5 L para 3 ou 4; acima disso para famílias grandes.'), crit('Potência', 'média', FAB, 'Mais watts aquecem mais rápido, mas gastam mais.'), crit('Facilidade de limpeza', 'média', FAB, 'Cesto antiaderente e peças que vão à lava-louças.'), crit('Resultado no preparo', 'alta', 'sem', 'Precisa de teste independente; não damos nota.'), PRECO],
    perfis: { geral: { titulo: 'Dia a dia' } },
    adequacao(p, perfil = {}, { grupo } = {}) {
      const m = [], a = []; let v = 20;
      const po = pct(p, grupo, 'potencia_w', 'desc'); if (po != null) v += po * 20;
      if (sim(p.lava_louca)) { v += 14; m.push('Peças vão à lava-louças'); }
      if (p.cestos >= 2) { v += 10; m.push('Dois cestos'); } if (sim(p.janela)) { v += 6; m.push('Janela para acompanhar'); }
      if (p.temp_max >= 200) v += 6;
      if (!p.potencia_w) { a.push('Potência não informada'); v = Math.min(v, 50); }
      return { v: limita(v * 1.3), linha: null, motivos: m.slice(0, 3), alertas: a.slice(0, 2) };
    },
    rankings: [{ id: 'mais-potentes', titulo: 'Mais potentes', fraco: 'Menos potente que a maioria', resumo: 'Aquecem mais rápido', campo: 'potencia_w', ordem: 'desc', desempate: [], explica: 'Potência declarada pelo fabricante, dentro da mesma faixa de capacidade.' }],
    bloqueados: [BLOQ_PRECO, { titulo: 'Frita melhor', motivo: 'Precisa de teste de preparo independente.' }],
    resumo: p => ({ oque: `Air fryer ${p.marca} de ${fmt(p.capacidade_l, 1)} litros e ${fmt(p.potencia_w)} W, segundo a ficha do fabricante.`, paraQuem: cap(NOVAS['air-fryers'].indicado(p)) + '.', limites: ['Não temos teste independente de preparo, ruído ou consumo.', 'Confira a tensão (127 V ou 220 V) no anúncio.'] }),
    selecoes: [{ id: 'dois-cestos', titulo: 'Com dois cestos', resumo: 'Dois alimentos ao mesmo tempo', filtro: p => p.cestos >= 2, ordem: [['adequacao', 'desc']] }],
    filtros: [{ id: 'cap', rotulo: 'Capacidade', campo: 'capacidade_l', faixas: [[0, 3.5, 'Até 3,5 L'], [3.6, 5.5, '3,6 a 5,5 L'], [5.6, 99, 'Acima de 5,5 L']] }, { id: 'marca', rotulo: 'Marca', campo: 'marca' }],
  },

  'robos-aspiradores': {
    nome: 'Robôs aspiradores', singular: 'robô aspirador', icone: 'robo',
    ilustra: `<ellipse cx="60" cy="56" rx="44" ry="20" fill="#fff" ${S}/><ellipse cx="60" cy="50" rx="44" ry="20" fill="#DCE6FF" ${S}/><circle cx="60" cy="46" r="8" fill="#2D5BFF" ${S}/><circle cx="82" cy="46" r="3" fill="#FFC83D"/>`,
    pergunta: 'Qual robô aspirador comprar?', promessa: 'Diga como é a sua casa e mostramos a autonomia, a sucção e os recursos que fazem diferença.',
    atributos: [['funcao_br', 'Função', 'texto', null, true], ['succao_pa', 'Sucção', 'numero', 'Pa'], ['autonomia_min', 'Autonomia', 'numero', 'min', true], ['navegacao', 'Navegação', 'texto'], ['esfrega', 'Passa pano', 'texto'], ['auto_esvazia', 'Base que esvazia sozinha', 'texto'], ['app', 'Controle pelo celular', 'texto'], ['deposito_l', 'Depósito de pó', 'numero', 'L']],
    grupo: { campos: ['funcao_br'] }, titulo: '{marca} {nome_fabricante}',
    nome_c: p => `${p.marca} ${(p.nome_fabricante || p.familia || p.modelo_ui).replace(new RegExp('^' + p.marca + '\\s*', 'i'), '')}`,
    indicado: p => sim(p.auto_esvazia) ? 'quem quer mexer o mínimo' : /lidar|laser/i.test(p.navegacao || '') ? 'casas com vários cômodos' : p.autonomia_min >= 120 ? 'casas grandes' : 'apartamentos',
    chips: p => [p.funcao_br, p.autonomia_min ? `${fmt(p.autonomia_min)} min` : '', p.succao_pa ? `${fmt(p.succao_pa)} Pa` : '', sim(p.auto_esvazia) ? 'Esvazia sozinho' : ''],
    ficha: p => [['Função', p.funcao_br], ['Autonomia', p.autonomia_min ? `${fmt(p.autonomia_min)} min` : ''], ['Sucção', p.succao_pa ? `${fmt(p.succao_pa)} Pa` : ''], ['Navegação', p.navegacao], ['Esvazia sozinho', p.auto_esvazia], ['App', p.app]],
    combina: p => [['Casa com vários cômodos', /lidar|laser|camera|vslam/i.test(p.navegacao || '') ? 'sim' : p.navegacao ? 'parcial' : '?', p.navegacao || 'Navegação não informada'], ['Passar pano', sim(p.esfrega) ? 'sim' : 'nao', sim(p.esfrega) ? 'Aspira e passa pano' : 'Só aspira'], ['Pets e pelos', p.succao_pa >= 4000 ? 'sim' : p.succao_pa >= 2000 ? 'parcial' : p.succao_pa ? 'nao' : '?', p.succao_pa ? `${fmt(p.succao_pa)} Pa` : 'Sucção não informada']],
    criterios: [crit('Navegação e mapeamento', 'alta', FAB, 'Robôs com laser (LiDAR) limpam em linhas e não se perdem.'), crit('Autonomia', 'alta', FAB, 'Precisa cobrir a casa numa carga.'), crit('Sucção', 'média', FAB, 'Importa para tapetes e pelos de animais.'), crit('Base que esvazia sozinha', 'média', FAB, 'Evita esvaziar o depósito a cada limpeza.'), crit('Limpeza real', 'alta', 'sem', 'Precisa de teste independente.'), PRECO],
    perfis: { geral: { titulo: 'Dia a dia' }, pets: { titulo: 'Pets', uso: 'pets' } },
    adequacao(p, perfil = {}, { grupo } = {}) {
      const m = [], a = []; let v = 10;
      if (/lidar|laser/i.test(p.navegacao || '')) { v += 26; m.push('Navegação a laser: não se perde'); } else if (/camera|vslam|gyro/i.test(p.navegacao || '')) v += 12; else a.push('Navegação simples: pode limpar em zigue-zague');
      const au = pct(p, grupo, 'autonomia_min', 'desc'); if (au != null) { v += au * 18; if (p.autonomia_min >= 120) m.push(`${fmt(p.autonomia_min)} min de autonomia`); }
      const su = pct(p, grupo, 'succao_pa', 'desc'); if (su != null) v += su * (perfil.uso === 'pets' ? 26 : 14);
      if (sim(p.auto_esvazia)) { v += 10; m.push('Base que esvazia sozinha'); } if (sim(p.app)) v += 6;
      if (!p.autonomia_min) { a.push('Autonomia não informada'); v = Math.min(v, 50); }
      return { v: limita(v * 1.2), linha: null, motivos: m.slice(0, 3), alertas: a.slice(0, 2) };
    },
    rankings: [{ id: 'maior-autonomia', titulo: 'Maior autonomia', fraco: 'Autonomia menor que a maioria', resumo: 'Mais minutos por carga', campo: 'autonomia_min', ordem: 'desc', desempate: [['succao_pa', 'desc']], explica: 'Autonomia declarada pelo fabricante.' }],
    bloqueados: [BLOQ_PRECO, { titulo: 'Limpa melhor', motivo: 'Precisa de teste independente de limpeza.' }],
    resumo: p => ({ oque: `Robô aspirador ${p.marca}${sim(p.esfrega) ? ' que também passa pano' : ''}${p.autonomia_min ? `, com ${fmt(p.autonomia_min)} minutos de autonomia` : ''}.`, paraQuem: cap(NOVAS['robos-aspiradores'].indicado(p)) + '.', limites: ['Não temos teste independente de limpeza, ruído ou durabilidade.'] }),
    selecoes: [{ id: 'navegacao-laser', titulo: 'Com navegação a laser', resumo: 'Mapeiam a casa e não se perdem', filtro: p => /lidar|laser/i.test(p.navegacao || ''), ordem: [['adequacao', 'desc']] }, { id: 'para-pets', titulo: 'Para casa com pets', resumo: 'Sucção de 4.000 Pa ou mais', filtro: p => p.succao_pa >= 4000, ordem: [['adq_pets', 'desc']] }],
    filtros: [{ id: 'fn', rotulo: 'Função', campo: 'funcao_br', opcoes: ['Só aspira', 'Aspira e passa pano'] }, { id: 'marca', rotulo: 'Marca', campo: 'marca' }],
  },

  cafeteiras: {
    nome: 'Cafeteiras', singular: 'cafeteira', icone: 'cafeteira',
    ilustra: `<rect x="30" y="10" width="54" height="16" rx="5" fill="#fff" ${S}/><rect x="34" y="26" width="46" height="50" rx="6" fill="#DCE6FF" ${S}/><path d="M48 52h20v14a6 6 0 0 1-6 6h-8a6 6 0 0 1-6-6z" fill="#fff" ${S}/><path d="M68 56h5a4 4 0 0 1 0 8h-5" fill="none" ${S}/><circle cx="74" cy="18" r="3" fill="#FFC83D"/>`,
    pergunta: 'Qual cafeteira comprar?', promessa: 'Diga como você toma café e mostramos o tipo de máquina certo, sem pagar por funções que você não usa.',
    atributos: [['tipo_br', 'Tipo', 'texto', null, true], ['entrada', 'Café usado', 'texto'], ['pressao_bar', 'Pressão', 'numero', 'bar'], ['reservatorio_l', 'Reservatório de água', 'numero', 'L'], ['potencia_w', 'Potência', 'numero', 'W'], ['moedor', 'Moedor embutido', 'texto'], ['leite', 'Vaporizador de leite', 'texto'], ['xicaras', 'Xícaras por vez', 'numero']],
    grupo: { campos: ['tipo_br'] }, titulo: '{marca} {nome_fabricante}',
    nome_c: p => `${p.tipo_br === 'Cápsula' ? 'Cafeteira de cápsula' : p.tipo_br === 'Espresso' ? 'Cafeteira espresso' : 'Cafeteira'} ${p.marca} ${(p.serie || p.familia || '').trim()}`.replace(/\s+/g, ' ').trim(),
    indicado: p => p.tipo_br === 'Cápsula' ? 'praticidade no dia a dia' : sim(p.moedor) ? 'quem gosta de café em grão' : p.tipo_br === 'Espresso' ? 'espresso e cappuccino em casa' : 'café coado para a família',
    chips: p => [p.tipo_br, p.pressao_bar ? `${fmt(p.pressao_bar)} bar` : '', sim(p.leite) ? 'Vaporizador' : '', sim(p.moedor) ? 'Moedor' : ''],
    ficha: p => [['Tipo', p.tipo_br], ['Café usado', p.entrada], ['Pressão', p.pressao_bar ? `${fmt(p.pressao_bar)} bar` : ''], ['Reservatório', p.reservatorio_l ? `${fmt(p.reservatorio_l, 1)} L` : ''], ['Vaporizador', p.leite], ['Moedor', p.moedor]],
    combina: p => [['Espresso de verdade', p.tipo_br === 'Espresso' || p.pressao_bar >= 9 ? 'sim' : p.tipo_br === 'Cápsula' ? 'parcial' : 'nao', p.pressao_bar ? `${fmt(p.pressao_bar)} bar` : p.tipo_br], ['Cappuccino e leite vaporizado', sim(p.leite) ? 'sim' : 'nao', sim(p.leite) ? 'Tem vaporizador' : 'Sem vaporizador'], ['Café para várias pessoas', p.tipo_br === 'Filtro' || p.reservatorio_l >= 1.5 ? 'sim' : 'parcial', p.reservatorio_l ? `${fmt(p.reservatorio_l, 1)} L de água` : p.tipo_br]],
    criterios: [crit('Tipo de máquina', 'alta', FAB, 'Cápsula é prática; espresso pede mais preparo; filtro serve várias xícaras.'), crit('Pressão', 'média', FAB, 'Espresso pede ao menos 9 bar.'), crit('Vaporizador e moedor', 'média', FAB, 'Só valem se você toma cappuccino ou compra café em grão.'), crit('Custo por xícara', 'alta', 'sem', 'Depende do preço das cápsulas ou do café; ainda não calculamos.'), PRECO],
    perfis: { geral: { titulo: 'Dia a dia' } },
    adequacao(p, perfil = {}, { grupo } = {}) {
      const m = [], a = []; let v = 20;
      if (p.tipo_br === 'Espresso') { if (p.pressao_bar >= 15) { v += 18; m.push(`${fmt(p.pressao_bar)} bar de pressão`); } else if (p.pressao_bar >= 9) v += 14; else if (p.pressao_bar) a.push('Pressão baixa para espresso'); }
      if (sim(p.leite)) { v += 12; m.push('Vaporizador de leite'); } if (sim(p.moedor)) { v += 12; m.push('Moedor embutido'); }
      const r = pct(p, grupo, 'reservatorio_l', 'desc'); if (r != null) v += r * 16;
      if (p.tipo_br === 'Cápsula') a.push('Cápsulas custam mais por xícara que café em pó');
      return { v: limita(v * 1.3), linha: null, motivos: m.slice(0, 3), alertas: a.slice(0, 2) };
    },
    rankings: [{ id: 'maior-reservatorio', titulo: 'Maior reservatório', fraco: 'Reservatório menor que a maioria', resumo: 'Mais cafés sem reabastecer', campo: 'reservatorio_l', ordem: 'desc', desempate: [], explica: 'Capacidade do reservatório de água declarada pelo fabricante.' }],
    bloqueados: [BLOQ_PRECO, { titulo: 'Café mais gostoso', motivo: 'Precisa de teste de preparo independente.' }],
    resumo: p => ({ oque: `${NOVAS.cafeteiras.nome_c(p)}, segundo a ficha do fabricante.`, paraQuem: cap(NOVAS.cafeteiras.indicado(p)) + '.', limites: ['Não temos teste independente de preparo nem o custo por xícara.', 'Confira a tensão e o sistema de cápsulas compatível.'] }),
    selecoes: [{ id: 'com-vaporizador', titulo: 'Com vaporizador de leite', resumo: 'Para cappuccino em casa', filtro: p => sim(p.leite), ordem: [['adequacao', 'desc']] }],
    filtros: [{ id: 'tipo', rotulo: 'Tipo', campo: 'tipo_br', opcoes: ['Cápsula', 'Espresso', 'Filtro'] }, { id: 'marca', rotulo: 'Marca', campo: 'marca' }],
  },
};

// Configuração da categoria (categories/<id>/category.json) a partir da definição acima.
export function configCategoria(id) {
  const n = NOVAS[id];
  const campoGrupo = n.grupo.campos[0] || n.grupo.faixa?.campo;
  return {
    id, nome: n.nome, nome_singular: n.singular, descricao: `${n.nome} à venda no Brasil, com as características da ficha oficial do fabricante.`,
    atributos: [{ id: 'marca', label: 'Marca', tipo: 'texto', obrigatorio: true, origem: 'fabricante' }, { id: 'modelo_ui', label: 'Modelo', tipo: 'texto', obrigatorio: true, origem: 'fabricante' },
      ...n.atributos.map(([aid, label, tipo, unidade, rec]) => ({ id: aid, label, tipo, ...(unidade ? { unidade } : {}), ...(rec ? { obrigatorio_para_recomendar: true } : {}), origem: 'fabricante' }))],
    validacoes: [], variantes: { chave: ['marca', 'modelo_ui'], exige_campos: [], prefixo_modelo_min: 99 },
    perfil: { icone: n.icone, titulo: n.titulo, grupo: n.grupo, metrica: { campo: 'adequacao', ordem: 'desc', rotulo: 'Indicação', unidade: '', explicacao: 'adequação ao uso do dia a dia' }, desempate: [], consumo_kwh_ano: null, resumo: [campoGrupo], perguntas: [], termo_loja: `${n.singular} {marca} {modelo}` },
    fontes: [{ id: 'open-icecat', nome: 'Fichas oficiais dos fabricantes (Open Icecat), modelos com mercado Brasil', url: 'https://icecat.biz', versao: '', data_referencia: '', coletado_em: '', metodo: 'extração determinística da ficha técnica fornecida pelo fabricante ao Open Icecat (scripts/icecat.py)' }],
    afiliados: ['amazon', 'mercadolivre', 'magalu'],
    quality_gate: { min_produtos_recomendaveis: 40, min_marcas: 8, exige_verificacao_deterministica: true, max_idade_fonte_dias: 120, max_inconsistencias_pct: 5, min_completude_pct: 60 },
  };
}
