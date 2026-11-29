/* ==========================================================================
   AMV STORE — Página de inicio
   ========================================================================== */
import { CONFIG, instagramURL, mapsURL } from './config.js';
import { PRODUCTS, esBroche } from './products.js';
import { initShell, productCard, watchImages, observeReveal, icon, esc } from './ui.js';

initShell();

/* ---------- Promociones ---------- */
const promos = PRODUCTS.filter((p) => p.etiqueta === 'PROMOCION');
const promoGrid = document.getElementById('promo-grid');
if (promos.length) {
  document.getElementById('promociones').hidden = false;
  promoGrid.innerHTML = promos.map(productCard).join('');
  watchImages(promoGrid);
}

/* ---------- Destacados ---------- */
const featured = document.getElementById('featured-grid');
featured.innerHTML = PRODUCTS.filter((p) => p.destacado).map(productCard).join('');

/* ---------- Catálogo: filtros + paginación (todo en el front) ---------- */
const POR_PAGINA = 12; // productos por página
const TALLAS_CERRADA = ['7 1/8', '7 1/4', '7 3/8'];
const CATS = ['todos', 'gorras', 'zapatos'];
const TIPOS = ['todas', 'CERRADA', 'BROCHE'];

const grid = document.getElementById('catalog-grid');
const filterBtns = [...document.querySelectorAll('[data-filter]')];
const subBox = document.querySelector('[data-subfilters]');
const tipoBox = document.querySelector('[data-tipo-filters]');
const tallaBox = document.querySelector('[data-talla-filters]');
const pager = document.querySelector('[data-pager]');

const state = { cat: 'todos', tipo: 'todas', talla: '', page: 1 };

const gorras = PRODUCTS.filter((p) => p.categoria === 'gorras');
const esTipo = (p, tipo) => (tipo === 'BROCHE' ? esBroche(p) : !esBroche(p));
const tieneTalla = (p, talla) => p.tallas.some((t) => t.label === talla && t.disponible !== false);

// Contadores en los chips de categoría
filterBtns.forEach((b) => {
  const f = b.dataset.filter;
  const n = f === 'todos' ? PRODUCTS.length : PRODUCTS.filter((p) => p.categoria === f).length;
  b.querySelector('[data-n]').textContent = n;
});

function filtrados() {
  let list = state.cat === 'todos' ? PRODUCTS : PRODUCTS.filter((p) => p.categoria === state.cat);
  if (state.cat === 'gorras') {
    if (state.tipo !== 'todas') list = list.filter((p) => esTipo(p, state.tipo));
    if (state.tipo === 'CERRADA' && state.talla) list = list.filter((p) => tieneTalla(p, state.talla));
  }
  return list;
}

const chip = (label, n, pressed, attrs) =>
  `<button class="chip chip--sm" type="button" ${attrs} aria-pressed="${pressed}">${esc(label)} <span>${n}</span></button>`;

function renderSubfilters() {
  const enGorras = state.cat === 'gorras';
  subBox.hidden = !enGorras;
  if (!enGorras) return;

  const cerradas = gorras.filter((p) => !esBroche(p));
  tipoBox.innerHTML = [
    chip('Todas', gorras.length, state.tipo === 'todas', 'data-tipo="todas"'),
    chip('Cerradas', cerradas.length, state.tipo === 'CERRADA', 'data-tipo="CERRADA"'),
    chip('Broche', gorras.length - cerradas.length, state.tipo === 'BROCHE', 'data-tipo="BROCHE"'),
  ].join('');

  // Tallas: solo para gorras cerradas
  tallaBox.hidden = state.tipo !== 'CERRADA';
  if (state.tipo === 'CERRADA') {
    tallaBox.innerHTML = [
      chip('Todas las tallas', cerradas.length, !state.talla, 'data-talla=""'),
      ...TALLAS_CERRADA.map((t) =>
        chip(t, cerradas.filter((p) => tieneTalla(p, t)).length, state.talla === t, `data-talla="${t}"`)
      ),
    ].join('');
  }
}

function renderPager(total, paginas) {
  pager.hidden = paginas <= 1;
  if (paginas <= 1) return (pager.innerHTML = '');
  const { page } = state;
  const desde = (page - 1) * POR_PAGINA + 1;
  const hasta = Math.min(total, page * POR_PAGINA);

  // Números con "…" cuando hay muchas páginas: 1 … 4 5 6 … 12
  const nums = [];
  for (let i = 1; i <= paginas; i++) {
    if (i === 1 || i === paginas || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }

  pager.innerHTML = `
    <p class="pager__info">Mostrando <b>${desde}–${hasta}</b> de <b>${total}</b></p>
    <div class="pager__nav">
      <button class="pager__btn" type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Página anterior">‹</button>
      ${nums
        .map((n) =>
          n === '…'
            ? '<span class="pager__dots" aria-hidden="true">…</span>'
            : `<button class="pager__btn" type="button" data-page="${n}" ${n === page ? 'aria-current="page"' : ''} aria-label="Página ${n}">${n}</button>`
        )
        .join('')}
      <button class="pager__btn" type="button" data-page="${page + 1}" ${page === paginas ? 'disabled' : ''} aria-label="Página siguiente">›</button>
    </div>`;
}

function render({ updateURL = true } = {}) {
  filterBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === state.cat)));
  renderSubfilters();

  const list = filtrados();
  const paginas = Math.max(1, Math.ceil(list.length / POR_PAGINA));
  state.page = Math.min(Math.max(1, state.page), paginas);
  const pagina = list.slice((state.page - 1) * POR_PAGINA, state.page * POR_PAGINA);

  grid.innerHTML = pagina.length
    ? pagina.map(productCard).join('')
    : PRODUCTS.length
      ? `<div class="empty" style="grid-column:1/-1">
          <h3 class="empty__title">Sin resultados</h3>
          <p class="empty__text">No hay productos con ese filtro por ahora. Escríbenos por WhatsApp y te lo conseguimos bajo pedido.</p>
        </div>`
      : `<div class="empty" style="grid-column:1/-1">
          <h3 class="empty__title">Pronto nuevos drops</h3>
          <p class="empty__text">Estamos cargando la colección. Escríbenos por WhatsApp y te mostramos lo disponible.</p>
        </div>`;
  watchImages(grid);
  observeReveal(grid);
  renderPager(list.length, paginas);

  if (updateURL) {
    const url = new URL(location.href);
    const set = (k, v) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k));
    set('cat', state.cat !== 'todos' && state.cat);
    set('tipo', state.cat === 'gorras' && state.tipo !== 'todas' && state.tipo.toLowerCase());
    set('talla', state.cat === 'gorras' && state.tipo === 'CERRADA' && state.talla);
    set('p', state.page > 1 && state.page);
    history.replaceState(null, '', url);
  }
}

function setFilter(cat, opts) {
  state.cat = CATS.includes(cat) ? cat : 'todos';
  state.tipo = 'todas';
  state.talla = '';
  state.page = 1;
  render(opts);
}

const irAlCatalogo = () => document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth', block: 'start' });

filterBtns.forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.filter)));
tipoBox.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tipo]');
  if (!b) return;
  state.tipo = b.dataset.tipo;
  state.talla = '';
  state.page = 1;
  render();
});
tallaBox.addEventListener('click', (e) => {
  const b = e.target.closest('[data-talla]');
  if (!b) return;
  state.talla = b.dataset.talla;
  state.page = 1;
  render();
});
pager.addEventListener('click', (e) => {
  const b = e.target.closest('[data-page]');
  if (!b || b.disabled) return;
  state.page = Number(b.dataset.page);
  render();
  irAlCatalogo();
});

// Enlaces del navbar/footer a categorías: filtrar sin recargar
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href*="?cat="]');
  if (!a) return;
  const url = new URL(a.href);
  const norm = (p) => p.replace(/index\.html$/, '');
  if (norm(url.pathname) !== norm(location.pathname)) return;
  e.preventDefault();
  setFilter(url.searchParams.get('cat'));
  irAlCatalogo();
});

// Estado inicial desde la URL (?cat=gorras&tipo=cerrada&talla=7 1/4&p=2)
{
  const q = new URLSearchParams(location.search);
  state.cat = CATS.includes(q.get('cat')) ? q.get('cat') : 'todos';
  const tipo = (q.get('tipo') || '').toUpperCase();
  if (state.cat === 'gorras' && TIPOS.includes(tipo)) state.tipo = tipo;
  if (state.tipo === 'CERRADA' && TALLAS_CERRADA.includes(q.get('talla'))) state.talla = q.get('talla');
  state.page = Number(q.get('p')) || 1;
  render({ updateURL: false });
}

/* ---------- Sedes ---------- */
document.getElementById('sedes-grid').innerHTML = CONFIG.sedes
  .map(
    (s, i) => `
  <article class="sede reveal">
    <span class="sede__num">0${i + 1}</span>
    <p class="sede__pais">${esc(s.pais)}</p>
    <h3 class="sede__city">${esc(s.ciudad)}</h3>
    <p class="sede__addr">${icon.pin}<span><strong>${esc(s.lugar)}</strong><br>${esc(s.detalle)}</span></p>
    <a class="btn btn--ghost btn--sm" href="${mapsURL(s)}" target="_blank" rel="noopener">Cómo llegar ${icon.arrow}</a>
  </article>`
  )
  .join('');

document.querySelectorAll('[data-instagram]').forEach((a) => {
  a.href = instagramURL();
  a.querySelector('[data-ig-handle]').textContent = '@' + CONFIG.instagram;
});

observeReveal();
watchImages(featured);
