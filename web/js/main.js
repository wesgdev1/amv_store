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

/* ---------- Catálogo: módulo de filtros + paginación (todo en el front) ---------- */
const POR_PAGINA = 12; // productos por página
const TALLAS_CERRADA = [
  { label: '7 1/8', cm: 56.8 },
  { label: '7 1/4', cm: 57.7 },
  { label: '7 3/8', cm: 58.7 },
];
const CATS = [
  { id: 'todos', label: 'Todo' },
  { id: 'gorras', label: 'Gorras' },
  { id: 'zapatos', label: 'Zapatos' },
];
const TIPOS = [
  { id: 'CERRADA', label: 'Cerrada', sub: 'Fitted · por talla', ico: '<path d="M4 15a8 8 0 0 1 16 0"/><path d="M4 15h16"/><path d="M12 7v8"/>' },
  { id: 'BROCHE', label: 'Broche', sub: 'Ajustable · talla única', ico: '<path d="M4 15a8 8 0 0 1 16 0"/><path d="M4 15h16"/><path d="M9 18h6"/><circle cx="12" cy="18" r="1.4"/>' },
];

const grid = document.getElementById('catalog-grid');
const pager = document.querySelector('[data-pager]');
const $f = (sel) => document.querySelector(sel);
const catGroup = $f('[data-cat-group]');
const tipoGroup = $f('[data-tipo-group]');
const tipoTiles = $f('[data-tipo-tiles]');
const tallaTiles = $f('[data-talla-tiles]');
const tallaLabel = $f('[data-talla-label]');
const tallaNote = $f('[data-talla-note]');
const countEl = $f('[data-result-count]');
const clearBtn = $f('[data-clear]');

// tipo: '' | 'CERRADA' | 'BROCHE' · tallas: varias a la vez (cualquiera de ellas)
const state = { cat: 'todos', tipo: '', tallas: new Set(), page: 1 };

const disponible = (p, label) => p.tallas.some((t) => t.label === label && t.disponible !== false);
const deCat = (cat) => (cat === 'todos' ? PRODUCTS : PRODUCTS.filter((p) => p.categoria === cat));
const gorras = deCat('gorras');
const cerradas = gorras.filter((p) => !esBroche(p));

// Tallas de calzado que existen en el catálogo (EU), ordenadas
const TALLAS_CALZADO = [
  ...new Map(
    deCat('zapatos')
      .flatMap((p) => p.tallas.filter((t) => t.disponible !== false))
      .map((t) => [t.label, { label: t.label, cm: t.cm }])
  ).values(),
].sort((a, b) => Number(a.label) - Number(b.label));

const modoTallas = () => (state.cat === 'zapatos' ? 'zapatos' : 'gorras');

function filtrados() {
  let list = deCat(state.cat);
  if (state.tipo) list = list.filter((p) => p.categoria === 'gorras' && esBroche(p) === (state.tipo === 'BROCHE'));
  if (state.tallas.size) list = list.filter((p) => [...state.tallas].some((t) => disponible(p, t)));
  return list;
}

const n = (x) => `<span class="fcount">${x}</span>`;

function renderFiltros() {
  // Categoría
  catGroup.innerHTML = CATS.map(
    (c) =>
      `<button type="button" class="seg__btn" data-cat="${c.id}" aria-pressed="${state.cat === c.id}">${c.label}${n(deCat(c.id).length)}</button>`
  ).join('');

  // Tipo de gorra (no aplica a zapatos)
  tipoGroup.hidden = state.cat === 'zapatos';
  tipoTiles.innerHTML = TIPOS.map((t) => {
    const total = t.id === 'BROCHE' ? gorras.length - cerradas.length : cerradas.length;
    return `<button type="button" class="ftile ftile--tipo" data-tipo="${t.id}" aria-pressed="${state.tipo === t.id}" ${total ? '' : 'disabled'}>
        <svg class="ftile__ico" viewBox="0 0 24 24" aria-hidden="true">${t.ico}</svg>
        <span class="ftile__txt"><b>${t.label}</b><small>${t.sub}</small></span>
        ${n(total)}
      </button>`;
  }).join('');

  // Tallas: gorras cerradas o calzado según la categoría
  const zapatos = modoTallas() === 'zapatos';
  const broche = state.tipo === 'BROCHE';
  tallaLabel.textContent = zapatos ? 'Talla de calzado (EU)' : 'Talla de gorra cerrada';
  tallaNote.hidden = !broche;
  tallaNote.textContent = 'Las gorras de broche son ajustables: talla única.';
  const lista = zapatos ? TALLAS_CALZADO : TALLAS_CERRADA;
  const base = zapatos ? deCat('zapatos') : cerradas;
  tallaTiles.hidden = broche;
  tallaTiles.innerHTML = lista.length
    ? lista
        .map((t) => {
          const total = base.filter((p) => disponible(p, t.label)).length;
          const on = state.tallas.has(t.label);
          return `<button type="button" class="ftile ftile--size" data-talla="${esc(t.label)}" aria-pressed="${on}" ${total || on ? '' : 'disabled'}>
              <b>${esc(t.label)}</b>${t.cm ? `<small>${t.cm} cm</small>` : ''}${n(total)}
            </button>`;
        })
        .join('')
    : '<p class="fgroup__note">Sin tallas cargadas.</p>';

  const activos = state.cat !== 'todos' || state.tipo || state.tallas.size;
  clearBtn.hidden = !activos;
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
        .map((x) =>
          x === '…'
            ? '<span class="pager__dots" aria-hidden="true">…</span>'
            : `<button class="pager__btn" type="button" data-page="${x}" ${x === page ? 'aria-current="page"' : ''} aria-label="Página ${x}">${x}</button>`
        )
        .join('')}
      <button class="pager__btn" type="button" data-page="${page + 1}" ${page === paginas ? 'disabled' : ''} aria-label="Página siguiente">›</button>
    </div>`;
}

function render({ updateURL = true } = {}) {
  renderFiltros();

  const list = filtrados();
  const paginas = Math.max(1, Math.ceil(list.length / POR_PAGINA));
  state.page = Math.min(Math.max(1, state.page), paginas);
  const pagina = list.slice((state.page - 1) * POR_PAGINA, state.page * POR_PAGINA);
  countEl.textContent = `${list.length} ${list.length === 1 ? 'producto' : 'productos'}`;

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
    set('tipo', state.tipo.toLowerCase());
    set('talla', [...state.tallas].join(','));
    set('p', state.page > 1 && state.page);
    history.replaceState(null, '', url);
  }
}

function setCat(cat) {
  const nueva = CATS.some((c) => c.id === cat) ? cat : 'todos';
  // Las tallas de gorra y de calzado no se mezclan
  const modoAntes = modoTallas();
  state.cat = nueva;
  if (modoTallas() !== modoAntes) state.tallas.clear();
  if (nueva === 'zapatos') state.tipo = '';
}

function resetFiltros() {
  state.cat = 'todos';
  state.tipo = '';
  state.tallas.clear();
}

const irAlCatalogo = () => document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth', block: 'start' });

document.querySelector('[data-shop-filter]').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;

  if (b.dataset.cat) {
    setCat(b.dataset.cat);
  } else if (b.dataset.tipo) {
    // Tocar el tipo activo lo quita; elegir un tipo lleva a Gorras
    state.tipo = state.tipo === b.dataset.tipo ? '' : b.dataset.tipo;
    if (state.tipo && state.cat !== 'gorras') setCat('gorras');
    if (state.tipo === 'BROCHE') state.tallas.clear();
  } else if (b.dataset.talla !== undefined) {
    const t = b.dataset.talla;
    state.tallas.has(t) ? state.tallas.delete(t) : state.tallas.add(t);
    // Una talla de gorra implica gorra cerrada
    if (state.tallas.size && modoTallas() === 'gorras') {
      if (state.cat !== 'gorras') state.cat = 'gorras';
      state.tipo = 'CERRADA';
    }
  } else if (b.hasAttribute('data-clear')) {
    resetFiltros();
  } else return;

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
  resetFiltros();
  setCat(url.searchParams.get('cat'));
  state.page = 1;
  render();
  irAlCatalogo();
});

// Estado inicial desde la URL (?cat=gorras&tipo=cerrada&talla=7 1/8,7 1/4&p=2)
{
  const q = new URLSearchParams(location.search);
  setCat(q.get('cat'));
  const tipo = (q.get('tipo') || '').toUpperCase();
  if (state.cat !== 'zapatos' && TIPOS.some((t) => t.id === tipo)) state.tipo = tipo;
  const validas = (modoTallas() === 'zapatos' ? TALLAS_CALZADO : TALLAS_CERRADA).map((t) => t.label);
  if (state.tipo !== 'BROCHE') {
    (q.get('talla') || '').split(',').filter((t) => validas.includes(t)).forEach((t) => state.tallas.add(t));
  }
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
