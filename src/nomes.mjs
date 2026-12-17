// Nome comercial: marca + linha do fabricante + tamanho (TVs com ficha); senão o título simplificado.
import { NOVAS } from './novas.mjs';
export const nomeComercial = (p, cat = p.categoria) => {
  if (NOVAS[cat]) return NOVAS[cat].nome_c(p);
  const n = v => Number(v).toLocaleString('pt-BR');
  if (p.fab?.serie && p.polegadas) return `${p.marca} ${String(p.fab.serie).replace(/^\d+/, '')} ${p.polegadas}"`.replace(/\s+/g, ' ').trim();
  if (cat === 'televisores' && p.polegadas) return `TV ${p.marca} ${p.polegadas}"`;
  if (cat === 'geladeiras' && p.volume_l) return `Geladeira ${p.marca} ${n(p.volume_l)} L${/frost/i.test(p.degelo || '') ? ' Frost Free' : ''}`;
  if (cat === 'lavadoras' && p.capacidade_kg) return `${/seca/i.test(p.tipo || '') ? 'Lava e seca' : 'Lavadora'} ${p.marca} ${n(p.capacidade_kg)} kg`;
  if (cat === 'ar-condicionado' && p.btu) return `Ar-condicionado ${p.marca} ${n(p.btu)} BTU`;
  if (cat === 'micro-ondas' && p.volume_l) return `Micro-ondas ${p.marca} ${n(p.volume_l)} L`;
  return p.titulo || p.nome;
};

// Para quem o modelo é indicado, em linguagem do dia a dia (regras práticas dos guias do site).
export function indicado(p, cat = p.categoria) {
  if (NOVAS[cat]) return NOVAS[cat].indicado(p);
  if (cat === 'televisores') {
    const t = String(p.tecnologia_fab || '');
    if (p.taxa_nativa_hz >= 120 && p.hdmi_120 === 'Sim') return 'videogame e esportes';
    if (/OLED/i.test(t)) return 'filmes na sala escura';
    if (/Mini ?LED/i.test(t)) return 'sala clara e HDR';
    return p.polegadas >= 65 ? 'salas grandes' : p.polegadas <= 32 ? 'quarto e cozinha' : 'uso geral';
  }
  if (cat === 'geladeiras' && p.volume_l) return p.volume_l <= 300 ? '1 ou 2 pessoas' : p.volume_l <= 450 ? 'família de 3 ou 4' : 'família de 5 ou mais';
  if (cat === 'lavadoras' && p.capacidade_kg) return p.capacidade_kg <= 10 ? '1 ou 2 pessoas' : p.capacidade_kg <= 14 ? 'família de 3 ou 4' : 'família grande';
  if (cat === 'ar-condicionado' && p.btu) return p.btu <= 9000 ? 'quartos' : p.btu <= 12000 ? 'quartos e salas' : 'salas e ambientes grandes';
  if (cat === 'micro-ondas' && p.volume_l) return p.volume_l <= 25 ? '1 ou 2 pessoas' : p.volume_l <= 32 ? 'família' : 'travessas grandes';
  return '';
}
