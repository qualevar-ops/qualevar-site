// Medição com consentimento (LGPD): o Google Analytics 4 só carrega depois que o visitante aceita.
// Sem aceite, nada do Google é carregado; a contagem agregada e sem cookies do Cloudflare Web Analytics
// e o registro próprio de cliques nas lojas (/ir) continuam funcionando.
// Eventos enviados ao GA4: clique_loja, busca, comparar_adicionar, comparar_ver, assistente_resultado,
// filtro_catalogo, ordenar. Nenhum dado pessoal é enviado (sem e-mail, nome ou identificador próprio).
const GA = 'G-XN15SJQCTM', CHAVE = 'ql_consent_v1';
const ler = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
const gravar = v => { try { localStorage.setItem(CHAVE, v); } catch { } };
let ativo = false;

function carregar() {
  if (ativo) return; ativo = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date());
  gtag('config', GA, { anonymize_ip: true, allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${GA}`; document.head.appendChild(s);
}
export function evento(nome, params = {}) { if (ativo && window.gtag) gtag('event', nome, params); }
window.qlEvento = evento;

function aviso() {
  const d = document.createElement('div');
  d.className = 'consent'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Cookies de medição');
  d.innerHTML = '<p>Usamos cookies de medição (Google Analytics) para entender quais páginas ajudam e melhorar o site. Nada de publicidade. <a href="/privacidade/">Saiba mais</a></p><div><button type="button" data-c="nao" class="btn ghost">Recusar</button><button type="button" data-c="sim" class="btn">Aceitar</button></div>';
  d.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; gravar(b.dataset.c); d.remove(); if (b.dataset.c === 'sim') carregar(); });
  document.body.appendChild(d);
}

const c = ler();
if (c === 'sim') carregar(); else if (c !== 'nao') (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', aviso) : aviso());

// Marca de interação real: o link para a loja só ganha h=1 quando recebe toque, clique ou tecla no navegador.
// Rastreadores que leem o HTML seguem o link sem a marca e o clique fica fora dos relatórios ('sem-clique').
const marcar = e => { const a = e.target.closest && e.target.closest('a[href^="/ir?"]'); if (a && !/[?&]h=1/.test(a.getAttribute('href'))) a.setAttribute('href', a.getAttribute('href') + '&h=1'); };
['pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach(t => document.addEventListener(t, marcar, { capture: true, passive: true }));

// Eventos de navegação comercial (capturados por delegação; não alteram o comportamento do site)
document.addEventListener('click', e => {
  marcar(e);
  const a = e.target.closest('a[href^="/ir?"]');
  if (a) { const u = new URL(a.href, location.href); evento('clique_loja', { loja: u.searchParams.get('l') || '', produto: u.searchParams.get('p') || '', categoria: u.searchParams.get('c') || '', pagina: location.pathname }); return; }
  if (e.target.closest('[data-cmp], .cmp-add, input[name="cmp"]')) evento('comparar_adicionar', { pagina: location.pathname });
}, true);
document.addEventListener('submit', e => { const q = e.target.querySelector('input[name="q"]'); if (q && q.value.trim()) evento('busca', { termo: q.value.trim().slice(0, 60) }); }, true);
document.addEventListener('change', e => {
  if (e.target.closest('[data-ordem]')) evento('ordenar', { criterio: e.target.value });
  else if (e.target.closest('.filtros')) evento('filtro_catalogo', { campo: e.target.name || '' });
}, true);
if (location.pathname.startsWith('/comparar/')) evento('comparar_ver', {});
new MutationObserver(() => { const r = document.querySelector('.as-res:not([data-medido])'); if (r) { r.dataset.medido = '1'; evento('assistente_resultado', { pagina: location.pathname }); } }).observe(document.documentElement, { childList: true, subtree: true });
