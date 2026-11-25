const CART_STORAGE_KEY = 'ponycafe_cart';
const CART_CAFETERIA_KEY = 'ponycafe_cart_cafeteria_id';
const ACTIVE_CAFETERIA_KEY = 'ponycafe_cafeteria_id';
const STUDENT_TOKEN_KEY = 'ponycafe_student_token';
const API_BASE = '/api';

let studentToken = null;
let currentStudent = null;
let studentOrders = [];
let validatedRegisterControl = null;
let studentCartAutofilled = false;

const FALLBACK_CAFETERIAS = [
  { id: 1, nombre: 'Ponys Cafetería', codigo: 'principal', imagen_url: 'Recursos/ponys-cafetería.png' },
  { id: 2, nombre: 'Comedor Tec', codigo: 'mesas-rojas', imagen_url: 'Recursos/comedor-tec.png' },
  { id: 3, nombre: 'Cafetería Admin', codigo: 'admin', imagen_url: 'Recursos/cafetería-admin.png' },
  { id: 4, nombre: 'Cafetería Pony Plaza', codigo: 'pony-plaza', imagen_url: 'Recursos/pony-plaza.jpg' }
];

const SVG_ICONS = {
  cafe: '<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>',
  panaderia: '<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.6 13.11 5.79 11a4 4 0 0 1 5.47-1.46l3.2 1.85a4 4 0 0 1 1.46 5.47l-1.19 2.11a2 2 0 0 1-2.74.73l-6.66-3.85a2 2 0 0 1-.73-2.74Z"/><path d="M10.5 7.5 13 4"/><path d="M16 11.5 20 11"/></svg>',
  bebidas: '<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l-1.4 11.2a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8L6 8Z"/><path d="M5 8h14"/><path d="M12 8 15 3h3"/></svg>',
  snacks: '<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="14" cy="15" r="1" fill="currentColor"/><circle cx="9.5" cy="15" r="1" fill="currentColor"/></svg>',
  plus: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  trash: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  search: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.35-4.35"/></svg>',
  bag: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>',
  pin: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  arrowRight: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
};

const CATEGORY_VISUALS = {
  cafe: { label: 'Café', icon: SVG_ICONS.cafe, className: 'fallback-cafe' },
  panaderia: { label: 'Panadería', icon: SVG_ICONS.panaderia, className: 'fallback-panaderia' },
  bebidas: { label: 'Bebidas', icon: SVG_ICONS.bebidas, className: 'fallback-bebidas' },
  snacks: { label: 'Snacks', icon: SVG_ICONS.snacks, className: 'fallback-snacks' }
};

let cafeteriasList = [...FALLBACK_CAFETERIAS];
let activeCafeteriaId = 1;

function escapeHtml(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getActiveCafeteria() {
  return cafeteriasList.find(c => parseInt(c.id, 10) === parseInt(activeCafeteriaId, 10)) || cafeteriasList[0];
}

function getStoredCafeteriaId() {
  try {
    const raw = parseInt(localStorage.getItem(ACTIVE_CAFETERIA_KEY), 10);
    return isNaN(raw) ? 1 : raw;
  } catch {
    return 1;
  }
}

function setStoredCafeteriaId(id) {
  activeCafeteriaId = parseInt(id, 10) || 1;
  try {
    localStorage.setItem(ACTIVE_CAFETERIA_KEY, String(activeCafeteriaId));
  } catch { }
}

function getCartCafeteriaId() {
  try {
    const raw = parseInt(localStorage.getItem(CART_CAFETERIA_KEY), 10);
    return isNaN(raw) ? null : raw;
  } catch {
    return null;
  }
}

function setCartCafeteriaId(id) {
  try {
    if (id === null || id === undefined) {
      localStorage.removeItem(CART_CAFETERIA_KEY);
    } else {
      localStorage.setItem(CART_CAFETERIA_KEY, String(id));
    }
  } catch { }
}

function getCategoryVisual(categoryCode) {
  const key = String(categoryCode || 'cafe').toLowerCase();
  return CATEGORY_VISUALS[key] || CATEGORY_VISUALS.cafe;
}

function renderProductMedia(prod, extraClass = '') {
  const visual = getCategoryVisual(prod.categoria);
  const imgUrl = prod.imagen_url ? String(prod.imagen_url).trim() : '';
  const fallbackHtml = `
    <div class="product-photo-fallback ${visual.className}" ${imgUrl ? 'style="display:none;"' : ''}>
      ${visual.icon}
      <span class="fallback-label">${escapeHtml(prod.categoria_nombre || visual.label)}</span>
    </div>
  `;

  if (imgUrl) {
    return `
      <div class="product-media ${extraClass}">
        <img
          src="${escapeHtml(imgUrl)}"
          alt="${escapeHtml(prod.nombre)}"
          class="product-photo"
          loading="lazy"
          onerror="this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='flex';}"
        >
        ${fallbackHtml}
      </div>
    `;
  }

  return `<div class="product-media ${extraClass}">${fallbackHtml}</div>`;
}

function renderCartThumb(item) {
  const visual = getCategoryVisual(item.categoria);
  const imgUrl = item.imagen_url ? String(item.imagen_url).trim() : '';
  const fallbackHtml = `
    <div class="vendor-thumb-fallback ${visual.className}" ${imgUrl ? 'style="display:none;"' : ''}>
      ${visual.icon}
    </div>
  `;

  if (imgUrl) {
    return `
      <div class="cart-item-thumb">
        <img
          src="${escapeHtml(imgUrl)}"
          alt="${escapeHtml(item.nombre)}"
          class="vendor-prod-thumb-img"
          loading="lazy"
          onerror="this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='flex';}"
        >
        ${fallbackHtml}
      </div>
    `;
  }

  return `<div class="cart-item-thumb">${fallbackHtml}</div>`;
}

function formatHoraEntrega(hora) {
  if (!hora) return '';
  const match = String(hora).trim().match(/^(\d{2}):(\d{2})/);
  if (!match) return String(hora);
  const h = parseInt(match[1], 10);
  const m = match[2];
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${m} ${suffix}`;
}

function getCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    if (cart.length === 0) {
      setCartCafeteriaId(null);
    } else if (!getCartCafeteriaId()) {
      setCartCafeteriaId(activeCafeteriaId);
    }
    updateCartBadge();
  } catch (err) {
    console.error(err);
  }
}

function addToCart(product, modifiers = [], quantity = 1, notes = '', customPrice = null) {
  let cart = getCart();
  const prodCafId = parseInt(product.cafeteria_id, 10) || activeCafeteriaId;
  const cartCafId = getCartCafeteriaId();

  if (cart.length > 0 && cartCafId && cartCafId !== prodCafId) {
    const prevCaf = cafeteriasList.find(c => c.id === cartCafId);
    const nextCaf = cafeteriasList.find(c => c.id === prodCafId);
    const ok = confirm(
      `Tu carrito tiene artículos de ${prevCaf ? prevCaf.nombre : 'otra cafetería'}. ¿Deseas vaciarlo para agregar productos de ${nextCaf ? nextCaf.nombre : 'esta sucursal'}?`
    );
    if (!ok) return;
    cart = [];
  }

  setCartCafeteriaId(prodCafId);
  const priceVal = customPrice !== null ? parseFloat(customPrice) : parseFloat(product.precio);
  const modsSorted = (modifiers || []).slice().sort().join('|');
  const cartItemId = `${prodCafId}_${product.id}_${modsSorted}_${notes || ''}`;

  const existing = cart.find(item => item.cartItemId === cartItemId);

  if (existing) {
    existing.cantidad += quantity;
  } else {
    cart.push({
      cartItemId,
      cafeteria_id: prodCafId,
      id: product.id,
      nombre: product.nombre,
      categoria: product.categoria || 'cafe',
      badge_class: product.badge_class || 'badge-cafe',
      descripcion: product.descripcion || '',
      imagen_url: product.imagen_url || null,
      precio: priceVal,
      cantidad: quantity,
      notas: notes || '',
      modificadores: modifiers || []
    });
  }

  saveCart(cart);
  showToast(`Agregado: ${product.nombre}`);
}

function updateQuantityByIndex(index, delta) {
  const cart = getCart();
  const idx = parseInt(index, 10);
  if (isNaN(idx) || idx < 0 || idx >= cart.length) return;

  cart[idx].cantidad += delta;
  if (cart[idx].cantidad <= 0) {
    cart.splice(idx, 1);
  }

  saveCart(cart);
  renderCartPage();
}

function removeFromCartByIndex(index) {
  const cart = getCart();
  const idx = parseInt(index, 10);
  if (isNaN(idx) || idx < 0 || idx >= cart.length) return;

  cart.splice(idx, 1);
  saveCart(cart);
  renderCartPage();
  showToast('Producto eliminado');
}

function clearCart(silent = false) {
  localStorage.removeItem(CART_STORAGE_KEY);
  setCartCafeteriaId(null);
  orderNotesText = '';
  updateCartBadge();
  renderCartPage();
  if (!silent) showToast('Carrito vaciado');
}

function calculateTotals(cart, applyBecaDiscount = false) {
  const subtotal = cart.reduce((sum, item) => sum + (parseFloat(item.precio) * item.cantidad), 0);
  const discount = applyBecaDiscount ? (subtotal * 0.20) : 0;
  const total = Math.max(0, subtotal - discount);

  return {
    subtotal: subtotal.toFixed(2),
    discount: discount.toFixed(2),
    taxes: '0.00',
    total: total.toFixed(2),
    count: cart.reduce((sum, item) => sum + item.cantidad, 0)
  };
}

function updateCartBadge() {
  const badges = document.querySelectorAll('.cart-badge-target');
  const cart = getCart();
  const count = cart.reduce((sum, item) => sum + item.cantidad, 0);

  badges.forEach(badge => {
    badge.innerHTML = `${SVG_ICONS.bag}<span>Carrito · ${count}</span>`;
  });
}

function showToast(message) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'toast-message';
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 250);
  }, 2200);
}

async function initCafeterias() {
  try {
    const res = await fetch(`${API_BASE}/cafeterias`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        cafeteriasList = data;
      }
    }
  } catch { }

  const storedId = getStoredCafeteriaId();
  const exists = cafeteriasList.some(c => parseInt(c.id, 10) === storedId);
  setStoredCafeteriaId(exists ? storedId : cafeteriasList[0].id);

  syncHeaderCafeteriaSelect();
  renderCafeteriaSelectorCards();
  updateActiveCafeteriaLabels();
}

function syncHeaderCafeteriaSelect() {
  const select = document.getElementById('header-cafeteria-select');
  if (!select) return;

  select.innerHTML = cafeteriasList
    .map(c => `<option value="${c.id}">${escapeHtml(c.nombre)}</option>`)
    .join('');
  select.value = String(activeCafeteriaId);
}

function renderCafeteriaSelectorCards() {
  const grid = document.getElementById('cafeteria-selector-grid');
  if (!grid) return;

  grid.innerHTML = cafeteriasList.map(c => {
    const isActive = parseInt(c.id, 10) === parseInt(activeCafeteriaId, 10);
    const imgUrl = c.imagen_url ? String(c.imagen_url).trim() : '';
    const fallbackHtml = `
      <div class="cafeteria-card-fallback" ${imgUrl ? 'style="display:none;"' : ''}>
        ${SVG_ICONS.cafe}
      </div>
    `;
    const mediaHtml = imgUrl
      ? `
        <div class="cafeteria-card-media">
          <img
            src="${escapeHtml(imgUrl)}"
            alt="${escapeHtml(c.nombre)}"
            class="cafeteria-card-photo"
            loading="lazy"
            onerror="this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='flex';}"
          >
          ${fallbackHtml}
        </div>
      `
      : `<div class="cafeteria-card-media">${fallbackHtml}</div>`;

    return `
      <button type="button" class="btn-cafeteria-card ${isActive ? 'active' : ''}" data-select-cafeteria="${c.id}">
        ${mediaHtml}
        <div class="cafeteria-card-body">
          <span class="cafeteria-card-name">${escapeHtml(c.nombre)}</span>
          ${isActive ? '<span class="cafeteria-active-pill">Activa</span>' : ''}
        </div>
      </button>
    `;
  }).join('');
}

function updateActiveCafeteriaLabels() {
  const caf = getActiveCafeteria();
  if (!caf) return;

  const summaryEl = document.getElementById('active-cafeteria-summary');
  if (summaryEl) {
    summaryEl.textContent = `Sucursal activa: ${caf.nombre}.`;
  }

  const catalogTitle = document.getElementById('catalog-page-title');
  if (catalogTitle) {
    catalogTitle.textContent = `Menú · ${caf.nombre}`;
  }

  const catalogSub = document.getElementById('catalog-page-subtitle');
  if (catalogSub) {
    catalogSub.textContent = 'Personaliza leche, temperatura, endulzante o notas de barra.';
  }

  const cartBranchName = document.getElementById('cart-branch-name');
  if (cartBranchName) {
    cartBranchName.textContent = caf.nombre;
  }

  const featuredTitle = document.getElementById('featured-menu-title');
  if (featuredTitle) {
    featuredTitle.textContent = `Menú Destacado · ${caf.nombre}`;
  }

  const cartSub = document.getElementById('cart-cafeteria-subtitle');
  if (cartSub) {
    cartSub.textContent = `Pedido para recolectar en ${caf.nombre}. Aplica Beca Alimenticia, acumula o canjea Pony Puntos.`;
  }
}

function buildMarqueeGroupMarkup(items) {
  return items
    .map(label => `<span class="specialty-item">${escapeHtml(label)}<span class="specialty-dot" aria-hidden="true"></span></span>`)
    .join('');
}

async function renderSpecialtyRibbon() {
  const track = document.getElementById('specialty-ribbon-inner');
  if (!track) return;

  const caf = getActiveCafeteria();
  let items = [caf.nombre, 'Pony Puntos', 'Beca Alimenticia Diaria'];

  try {
    const res = await fetch(`${API_BASE}/products?cafeteria_id=${activeCafeteriaId}`);
    const products = res.ok ? await res.json() : [];

    if (Array.isArray(products) && products.length > 0) {
      items = [
        caf.nombre,
        ...products.map(p => `${p.nombre} · $${parseFloat(p.precio).toFixed(0)}`),
        'Pony Puntos · Beca Diaria'
      ];
    }
  } catch { }

  const groupMarkup = buildMarqueeGroupMarkup(items);
  track.style.animation = 'none';
  track.innerHTML = `
    <div class="specialty-marquee-group">${groupMarkup}</div>
    <div class="specialty-marquee-group" aria-hidden="true">${groupMarkup}</div>
  `;
  void track.offsetWidth;
  track.style.animation = '';
}

let featuredProductsList = [];

async function renderFeaturedMenuSection() {
  const grid = document.getElementById('featured-menu-grid');
  if (!grid) return;

  const caf = getActiveCafeteria();
  grid.innerHTML = '<div class="loading-state">Cargando productos destacados...</div>';

  try {
    const res = await fetch(`${API_BASE}/products?cafeteria_id=${activeCafeteriaId}`);
    const products = res.ok ? await res.json() : [];
    const featured = Array.isArray(products) ? products.slice(0, 4) : [];
    featuredProductsList = featured;

    if (featured.length === 0) {
      grid.innerHTML = `
        <div class="empty-products">
          <p>No hay productos disponibles en este momento para ${escapeHtml(caf.nombre)}.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = featured.map(prod => `
      <article class="product-card" data-id="${prod.id}">
        ${renderProductMedia(prod)}
        <div class="product-info">
          <div class="product-badges-row">
            <span class="badge ${escapeHtml(prod.badge_class || 'badge-cafe')}">${escapeHtml(prod.categoria_nombre || prod.categoria || 'Café')}</span>
            ${prod.es_especialidad ? '<span class="badge badge-especialidad">Especialidad</span>' : ''}
          </div>
          <h3 class="product-title">${escapeHtml(prod.nombre)}</h3>
          <p class="product-desc">${escapeHtml(prod.descripcion || '')}</p>
        </div>
        <div class="product-actions">
          <span class="product-price">$${parseFloat(prod.precio).toFixed(2)}</span>
          <button type="button" class="btn-add" data-featured-product-id="${prod.id}" aria-label="Agregar ${escapeHtml(prod.nombre)} al carrito">${SVG_ICONS.plus}</button>
        </div>
      </article>
    `).join('');
  } catch {
    grid.innerHTML = `
      <div class="empty-products">
        <p>No se pudo cargar el menú de ${escapeHtml(caf.nombre)}. Visita el catálogo completo.</p>
      </div>
    `;
  }
}

function setupFeaturedMenuControls() {
  const grid = document.getElementById('featured-menu-grid');
  if (!grid) return;

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-add[data-featured-product-id]');
    if (!btn) return;
    const prodId = parseInt(btn.dataset.featuredProductId, 10);
    const prod = featuredProductsList.find(p => p.id === prodId);
    if (prod) {
      addToCart(prod);
    }
  });
}

function handleCafeteriaSwitch(newId) {
  const targetId = parseInt(newId, 10);
  if (isNaN(targetId) || targetId === parseInt(activeCafeteriaId, 10)) return;

  const cart = getCart();
  const cartCafId = getCartCafeteriaId() || activeCafeteriaId;
  const currentCaf = cafeteriasList.find(c => c.id === cartCafId) || getActiveCafeteria();
  const nextCaf = cafeteriasList.find(c => c.id === targetId);
  if (!nextCaf) return;

  if (cart.length > 0 && cartCafId !== targetId) {
    const count = cart.reduce((sum, i) => sum + i.cantidad, 0);
    const confirmed = confirm(
      `Tu carrito tiene ${count} ${count === 1 ? 'artículo' : 'artículos'} de ${currentCaf.nombre}. Si cambias a ${nextCaf.nombre} se vaciará el carrito actual para no mezclar sucursales. ¿Deseas continuar?`
    );
    if (!confirmed) {
      syncHeaderCafeteriaSelect();
      return;
    }
    clearCart(true);
  }

  setStoredCafeteriaId(targetId);
  syncHeaderCafeteriaSelect();
  renderCafeteriaSelectorCards();
  updateActiveCafeteriaLabels();
  showToast(`Sucursal seleccionada: ${nextCaf.nombre}`);

  if (document.getElementById('specialty-ribbon-inner')) {
    renderSpecialtyRibbon();
  }
  if (document.getElementById('featured-menu-grid')) {
    renderFeaturedMenuSection();
  }
  if (document.querySelector('.product-grid:not(#featured-menu-grid)')) {
    renderCatalogPage();
  }
  if (document.querySelector('.cart-items-section')) {
    renderCartPage();
  }
}

function setupCafeteriaSwitchers() {
  const select = document.getElementById('header-cafeteria-select');
  if (select) {
    select.addEventListener('change', (e) => {
      handleCafeteriaSwitch(e.target.value);
    });
  }

  const grid = document.getElementById('cafeteria-selector-grid');
  if (grid) {
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-cafeteria]');
      if (!btn) return;
      handleCafeteriaSwitch(btn.dataset.selectCafeteria);
    });
  }
}

let activeCategory = 'todos';
let searchQuery = '';
let catalogProducts = [];
let currentCustomizingProduct = null;
let currentCustomQuantity = 1;

function getDrinkProfile(prod) {
  const nameLower = (prod.nombre || '').toLowerCase();
  const isDrink = prod.categoria === 'cafe' || prod.categoria === 'bebidas' || prod.categoria_id === 1 || prod.categoria_id === 3;
  const isJuice = nameLower.includes('jugo') || nameLower.includes('agua');
  const isAlreadyFrappe = nameLower.includes('frappé') || nameLower.includes('frappe');
  const isColdByDefault = isAlreadyFrappe || nameLower.includes('frío') || nameLower.includes('frio') || nameLower.includes('helado') || nameLower.includes('cold brew');
  const isBlackCoffee = nameLower.includes('americano') || nameLower.includes('espresso') || nameLower.includes('cold brew');

  return {
    isDrink,
    showMilk: isDrink && !isJuice,
    showTemp: isDrink && !isJuice,
    showSweet: isDrink,
    defaultMilk: isBlackCoffee ? 'Sin Leche' : 'Leche Entera',
    defaultTemp: isAlreadyFrappe ? 'Frappé' : (isColdByDefault ? 'Frío con Hielo' : 'Caliente'),
    isAlreadyFrappe
  };
}

async function fetchProducts() {
  try {
    const params = new URLSearchParams();
    params.append('cafeteria_id', String(activeCafeteriaId));
    if (activeCategory === 'especialidades') {
      params.append('especialidades', 'true');
    } else if (activeCategory !== 'todos') {
      params.append('category', activeCategory);
    }
    if (searchQuery.trim()) params.append('search', searchQuery.trim());

    const res = await fetch(`${API_BASE}/products?${params.toString()}`);
    if (!res.ok) throw new Error('Error al obtener productos');
    return await res.json();
  } catch (err) {
    console.error(err);
    return [];
  }
}

async function renderCatalogPage() {
  const grid = document.querySelector('.product-grid:not(#featured-menu-grid)');
  if (!grid) return;

  grid.innerHTML = '<div class="loading-state">Cargando menú...</div>';

  const products = await fetchProducts();
  catalogProducts = products;

  if (products.length === 0) {
    grid.innerHTML = `
      <div class="empty-products">
        <p>No se encontraron productos disponibles en esta categoría para ${escapeHtml(getActiveCafeteria().nombre)}.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = products.map(prod => `
    <article class="product-card" data-id="${prod.id}">
      ${renderProductMedia(prod)}
      <div class="product-info">
        <div class="product-badges-row">
          <span class="badge ${escapeHtml(prod.badge_class || 'badge-cafe')}">${escapeHtml(prod.categoria_nombre || prod.categoria || 'Café')}</span>
          ${prod.es_especialidad ? '<span class="badge badge-especialidad">Especialidad</span>' : ''}
        </div>
        <h3 class="product-title">${escapeHtml(prod.nombre)}</h3>
        <p class="product-desc">${escapeHtml(prod.descripcion || '')}</p>
      </div>
      <div class="product-actions">
        <span class="product-price">$${parseFloat(prod.precio).toFixed(2)}</span>
        <button type="button" class="btn-add" data-product-id="${prod.id}" aria-label="Agregar ${escapeHtml(prod.nombre)}">${SVG_ICONS.plus}</button>
      </div>
    </article>
  `).join('');
}

function handleAddToCart(prod) {
  openCustomizeProductModal(prod);
}

function openCustomizeProductModal(prod) {
  currentCustomizingProduct = prod;
  currentCustomQuantity = 1;

  const modal = document.getElementById('customize-modal');
  if (!modal) {
    addToCart(prod);
    return;
  }

  document.getElementById('customize-modal-title').textContent = prod.nombre;
  document.getElementById('customize-modal-desc').textContent = prod.descripcion || '';
  const badge = document.getElementById('customize-modal-category');
  if (badge) {
    badge.textContent = prod.categoria_nombre || prod.categoria || 'Menú';
    badge.className = `badge ${prod.badge_class || 'badge-cafe'}`;
  }

  const profile = getDrinkProfile(prod);
  const milkSection = document.getElementById('custom-milk-section');
  const tempSection = document.getElementById('custom-temp-section');
  const sweetSection = document.getElementById('custom-sweet-section');

  if (milkSection) milkSection.style.display = profile.showMilk ? 'block' : 'none';
  if (tempSection) tempSection.style.display = profile.showTemp ? 'block' : 'none';
  if (sweetSection) sweetSection.style.display = profile.showSweet ? 'block' : 'none';

  const notesInput = document.getElementById('custom-special-notes');
  if (notesInput) notesInput.value = '';

  modal.querySelectorAll('.btn-custom-chip').forEach(btn => {
    const group = btn.dataset.group;
    let isDefault = false;
    if (group === 'milk') isDefault = btn.dataset.val === profile.defaultMilk;
    if (group === 'temp') isDefault = btn.dataset.val === profile.defaultTemp;
    if (group === 'sweet') isDefault = btn.dataset.val === 'Endulzante Regular';
    btn.classList.toggle('active', isDefault);
  });

  updateCustomizeModalTotal();
  modal.classList.add('visible');
}

function closeCustomizeModal() {
  const modal = document.getElementById('customize-modal');
  if (modal) modal.classList.remove('visible');
}

function getSelectedModifiersAndExtras() {
  const modal = document.getElementById('customize-modal');
  if (!modal || !currentCustomizingProduct) return { modifiers: [], extras: 0 };

  const profile = getDrinkProfile(currentCustomizingProduct);
  const modifiers = [];
  let extras = 0;

  if (!profile.isDrink) return { modifiers, extras };

  modal.querySelectorAll('.btn-custom-chip.active').forEach(chip => {
    const group = chip.dataset.group;
    if (group === 'milk' && !profile.showMilk) return;
    if (group === 'temp' && !profile.showTemp) return;
    if (group === 'sweet' && !profile.showSweet) return;

    modifiers.push(chip.dataset.val);
    let chipCost = parseFloat(chip.dataset.cost || 0);
    if (group === 'temp' && chip.dataset.val === 'Frappé' && profile.isAlreadyFrappe) {
      chipCost = 0;
    }
    extras += chipCost;
  });

  return { modifiers, extras };
}

function updateCustomizeModalTotal() {
  if (!currentCustomizingProduct) return;
  const basePrice = parseFloat(currentCustomizingProduct.precio);
  const { extras } = getSelectedModifiersAndExtras();

  const unitTotal = basePrice + extras;
  const finalTotal = unitTotal * currentCustomQuantity;

  const totalEl = document.getElementById('custom-modal-total-price');
  const qtyEl = document.getElementById('custom-qty-val');
  if (totalEl) totalEl.textContent = `$${finalTotal.toFixed(2)}`;
  if (qtyEl) qtyEl.textContent = currentCustomQuantity;
}

function setupCustomizeModalEvents() {
  const modal = document.getElementById('customize-modal');
  if (!modal) return;

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeCustomizeModal();
  });

  modal.querySelectorAll('.btn-custom-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const group = chip.dataset.group;
      modal.querySelectorAll(`.btn-custom-chip[data-group="${group}"]`).forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      updateCustomizeModalTotal();
    });
  });

  const minusBtn = document.getElementById('btn-custom-qty-minus');
  const plusBtn = document.getElementById('btn-custom-qty-plus');
  if (minusBtn) {
    minusBtn.addEventListener('click', () => {
      if (currentCustomQuantity > 1) {
        currentCustomQuantity -= 1;
        updateCustomizeModalTotal();
      }
    });
  }
  if (plusBtn) {
    plusBtn.addEventListener('click', () => {
      currentCustomQuantity += 1;
      updateCustomizeModalTotal();
    });
  }

  const confirmBtn = document.getElementById('btn-confirm-add-custom');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      if (!currentCustomizingProduct) return;
      const { modifiers, extras } = getSelectedModifiersAndExtras();
      const notesInput = document.getElementById('custom-special-notes');
      const specialNote = notesInput ? notesInput.value.trim() : '';
      const unitPrice = parseFloat(currentCustomizingProduct.precio) + extras;

      addToCart(currentCustomizingProduct, modifiers, currentCustomQuantity, specialNote, unitPrice);
      closeCustomizeModal();
    });
  }
}

function setupCatalogControls() {
  const urlParams = new URLSearchParams(window.location.search);
  const initialSearch = urlParams.get('search');
  const onlySpecialties = urlParams.get('especialidades') === 'true';
  const searchInput = document.getElementById('catalog-search');

  if (initialSearch && initialSearch.trim()) {
    searchQuery = initialSearch.trim();
    if (searchInput) searchInput.value = searchQuery;
  }

  const categoryButtons = document.querySelectorAll('.category-nav .btn-category');
  if (onlySpecialties) {
    activeCategory = 'especialidades';
    categoryButtons.forEach(b => b.classList.toggle('active', b.dataset.category === 'especialidades'));
  }

  const grid = document.querySelector('.product-grid');
  if (grid) {
    grid.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-add[data-product-id]');
      if (!btn) return;
      const prodId = parseInt(btn.dataset.productId, 10);
      const prod = catalogProducts.find(p => p.id === prodId);
      if (prod) handleAddToCart(prod);
    });
  }

  categoryButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      categoryButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.category || 'todos';
      renderCatalogPage();
    });
  });

  if (searchInput) {
    let timeout = null;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        searchQuery = e.target.value;
        renderCatalogPage();
      }, 250);
    });
  }

  setupCustomizeModalEvents();
}

let selectedPayment = 'Efectivo';
let selectedDeliveryType = 'INMEDIATA';
let becaPanelOpen = false;
let hasBecaDiscount = false;
let becaMatricula = '';
let becaStudentName = '';
let verifiedPonyAccount = null;
let orderNotesText = '';

function populateScheduledTimeOptions() {
  const select = document.getElementById('pickup-time-select');
  const hint = document.querySelector('.delivery-hint');
  if (!select) return 0;

  const previousVal = select.value;
  const now = new Date();
  const minTimeMs = now.getTime() + 15 * 60 * 1000;

  const slots = [];
  for (let h = 7; h <= 19; h++) {
    for (const m of [0, 15, 30, 45]) {
      if (h === 7 && m < 30) continue;
      if (h === 19 && m > 30) continue;
      const slotDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m, 0, 0);
      if (slotDate.getTime() >= minTimeMs) {
        const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        slots.push({ value, label: formatHoraEntrega(value) });
      }
    }
  }

  if (slots.length === 0) {
    select.innerHTML = '<option value="">Sin horarios disponibles hoy</option>';
    select.disabled = true;
    if (hint) {
      hint.textContent = 'El horario de recolección programada (07:30 – 19:30) ya concluyó por hoy. Usa Entrega Inmediata.';
    }
    return 0;
  }

  select.disabled = false;
  select.innerHTML = slots.map(s => `<option value="${s.value}">${s.label}</option>`).join('');
  if (previousVal && slots.some(s => s.value === previousVal)) {
    select.value = previousVal;
  }
  if (hint) {
    hint.textContent = 'Horarios disponibles según hora local (mínimo 15 min de preparación).';
  }
  return slots.length;
}

function renderPonyPuntosStatus() {
  const statusBox = document.getElementById('ponypuntos-status-box');
  if (!statusBox || !verifiedPonyAccount) return;

  const cart = getCart();
  const totals = calculateTotals(cart, hasBecaDiscount);
  const requiredPts = Math.ceil(parseFloat(totals.total) || 0);
  const availablePts = parseInt(verifiedPonyAccount.pony_puntos || 0, 10);

  statusBox.style.display = 'block';

  if (!verifiedPonyAccount.tiene_perfil) {
    statusBox.className = 'ponypay-status-box pony-warning';
    statusBox.innerHTML = `
      <div class="pony-acc-row"><span>Alumno:</span> <strong>${escapeHtml(verifiedPonyAccount.nombre)}</strong></div>
      <div class="pony-insufficient-msg">Este Número de Control aún no ha activado su perfil. <a href="perfil.html" class="inline-profile-link">Activa tu cuenta en Mi Perfil</a> para usar Pony Puntos.</div>
    `;
    return;
  }

  const isSufficient = availablePts >= requiredPts;
  statusBox.className = isSufficient ? 'ponypay-status-box pony-success' : 'ponypay-status-box pony-warning';
  statusBox.innerHTML = `
    <div class="pony-acc-row"><span>Alumno:</span> <strong>${escapeHtml(verifiedPonyAccount.nombre)}</strong></div>
    <div class="pony-acc-row"><span>Saldo Pony Puntos:</span> <strong class="pony-saldo-val">${availablePts} pts ($${availablePts}.00)</strong></div>
    <div class="pony-acc-row"><span>Puntos requeridos:</span> <strong>${requiredPts} pts</strong></div>
    ${!isSufficient
      ? `<div class="pony-insufficient-msg">Saldo insuficiente. Te faltan ${requiredPts - availablePts} Pony Puntos para cubrir esta orden.</div>`
      : '<div class="pony-sufficient-msg">Tienes Pony Puntos suficientes para canjear esta orden.</div>'
    }
  `;
}

function updateCashPointsPreview(totals) {
  const previewEl = document.getElementById('cash-points-preview');
  const guestRow = document.getElementById('guest-control-row');
  if (!previewEl) return;

  if (guestRow) {
    guestRow.style.display = currentStudent ? 'none' : 'flex';
  }

  const totalNum = parseFloat(totals.total) || 0;
  const earned = Math.floor(totalNum / 15);
  if (currentStudent) {
    previewEl.textContent = earned > 0
      ? `Con tu perfil (${currentStudent.numero_control}) ganarás +${earned} ${earned === 1 ? 'Pony Punto' : 'Pony Puntos'} al pagar en efectivo.`
      : `Tu perfil (${currentStudent.numero_control}) está vinculado. Gana 1 Pony Punto por cada $15.00 en efectivo.`;
  } else {
    previewEl.textContent = earned > 0
      ? `Gana +${earned} ${earned === 1 ? 'Pony Punto' : 'Pony Puntos'} ingresando tu Número de Control con perfil activo (1 pt cada $15.00).`
      : 'Gana 1 Pony Punto por cada $15.00 en compras en efectivo (1 pt = $1.00).';
  }
}

function applyLoggedStudentToCart() {
  const banner = document.getElementById('cart-student-banner');
  const nameEl = document.getElementById('cart-student-name');
  const ptsEl = document.getElementById('cart-student-points');
  const metaEl = document.getElementById('cart-student-meta');
  const clientNameInput = document.getElementById('client-name-input');
  const puntosInput = document.getElementById('ponypuntos-control-input');
  const becaInput = document.getElementById('beca-matricula-input');
  const becaStatus = document.getElementById('beca-status-text');

  if (!currentStudent) {
    if (banner) banner.style.display = 'none';
    return;
  }

  if (banner) {
    banner.style.display = 'flex';
    if (nameEl) nameEl.textContent = currentStudent.nombre_completo;
    if (ptsEl) ptsEl.textContent = `${currentStudent.pony_puntos} pts`;
    if (metaEl) {
      const becaLabel = currentStudent.tiene_beca
        ? (currentStudent.beca_disponible_hoy ? 'Beca 20% disponible hoy' : 'Beca ya utilizada hoy')
        : 'Sin beca asignada';
      metaEl.textContent = `No. Control ${currentStudent.numero_control} · ${becaLabel}`;
    }
  }

  if (clientNameInput && !clientNameInput.value.trim()) {
    clientNameInput.value = currentStudent.nombre_completo;
  }

  if (puntosInput && !puntosInput.value.trim()) {
    puntosInput.value = currentStudent.numero_control;
  }
  verifiedPonyAccount = currentStudent;

  if (!studentCartAutofilled) {
    studentCartAutofilled = true;
    if (currentStudent.tiene_beca && currentStudent.beca_disponible_hoy) {
      becaPanelOpen = true;
      hasBecaDiscount = true;
      becaMatricula = currentStudent.numero_control;
      becaStudentName = currentStudent.nombre_completo;
      if (becaInput) becaInput.value = currentStudent.numero_control;
      if (becaStatus) {
        becaStatus.textContent = `Beca autorizada automáticamente: ${currentStudent.nombre_completo} (20% de descuento hoy).`;
        becaStatus.className = 'beca-status-text beca-valid';
      }
    } else if (currentStudent.tiene_beca && !currentStudent.beca_disponible_hoy) {
      if (becaInput) becaInput.value = currentStudent.numero_control;
      if (becaStatus) {
        becaStatus.textContent = `Tu Beca Alimenticia (${currentStudent.numero_control}) ya fue utilizada hoy (Límite: 1 al día).`;
        becaStatus.className = 'beca-status-text';
      }
    }
  }
}

function renderCartPage() {
  const itemsSection = document.querySelector('.cart-items-section');
  const countDisplay = document.querySelector('.order-item-count');
  if (!itemsSection) return;

  applyLoggedStudentToCart();

  const existingNotesEl = document.getElementById('order-notes-input');
  if (existingNotesEl) {
    orderNotesText = existingNotesEl.value;
  }

  const cart = getCart();
  const totals = calculateTotals(cart, hasBecaDiscount);

  if (countDisplay) {
    countDisplay.textContent = `${totals.count} ${totals.count === 1 ? 'artículo' : 'artículos'} en la orden`;
  }

  const subtotalEl = document.getElementById('summary-subtotal');
  const discountEl = document.getElementById('summary-discount');
  const totalEl = document.getElementById('summary-total');

  if (subtotalEl) subtotalEl.textContent = `$${totals.subtotal}`;
  if (discountEl) discountEl.textContent = `-$${totals.discount}`;
  if (totalEl) totalEl.textContent = `$${totals.total}`;

  const becaCheck = document.getElementById('beca-discount-check');
  const becaInputContainer = document.getElementById('beca-matricula-container');
  const becaStatus = document.getElementById('beca-status-text');

  if (becaCheck) {
    becaCheck.checked = becaPanelOpen || hasBecaDiscount;
  }
  if (becaInputContainer) {
    becaInputContainer.style.display = (becaPanelOpen || hasBecaDiscount) ? 'flex' : 'none';
  }
  if (becaStatus && hasBecaDiscount) {
    becaStatus.textContent = `Beca autorizada: ${becaStudentName || becaMatricula} (20% de descuento aplicado hoy).`;
    becaStatus.className = 'beca-status-text beca-valid';
  }

  updateCashPointsPreview(totals);

  if (verifiedPonyAccount && selectedPayment === 'Pony Puntos') {
    renderPonyPuntosStatus();
  }

  const checkoutBtn = document.querySelector('.btn-checkout');

  if (cart.length === 0) {
    itemsSection.innerHTML = `
      <div class="cart-empty-state">
        <div class="empty-icon">${SVG_ICONS.cafe}</div>
        <h3>Tu carrito está vacío</h3>
        <p>Añade café, panadería o bebidas desde el menú de ${escapeHtml(getActiveCafeteria().nombre)} para iniciar tu orden.</p>
        <a href="catalog.html" class="btn-primary-action">Explorar Menú</a>
      </div>
    `;
    if (checkoutBtn) checkoutBtn.disabled = true;
    return;
  }

  if (checkoutBtn) checkoutBtn.disabled = false;

  const itemsHtml = cart.map((item, idx) => {
    const modsHtml = Array.isArray(item.modificadores) && item.modificadores.length > 0
      ? `<div class="cart-item-mods">${item.modificadores.map(m => `<span class="mod-pill">${escapeHtml(m)}</span>`).join('')}</div>`
      : '';
    const noteHtml = item.notas ? `<p class="cart-item-individual-notes">Nota barra: ${escapeHtml(item.notas)}</p>` : '';

    return `
      <article class="cart-item">
        <div class="cart-item-lead">
          ${renderCartThumb(item)}
          <div class="cart-item-info">
            <div class="cart-item-header">
              <span class="badge ${escapeHtml(item.badge_class || 'badge-cafe')}">${escapeHtml(item.categoria)}</span>
              <h3 class="cart-item-title">${escapeHtml(item.nombre)}</h3>
            </div>
            ${modsHtml}
            ${noteHtml}
            <p class="cart-item-desc">${escapeHtml(item.descripcion || 'Preparación estándar')}</p>
            <span class="cart-item-unit-price">$${parseFloat(item.precio).toFixed(2)} c/u</span>
          </div>
        </div>
        <div class="cart-item-actions">
          <div class="quantity-control">
            <button type="button" class="btn-qty" data-cart-action="dec" data-cart-index="${idx}" aria-label="Disminuir cantidad">-</button>
            <span class="qty-display">${item.cantidad}</span>
            <button type="button" class="btn-qty" data-cart-action="inc" data-cart-index="${idx}" aria-label="Aumentar cantidad">+</button>
          </div>
          <span class="cart-item-total">$${(parseFloat(item.precio) * item.cantidad).toFixed(2)}</span>
          <button type="button" class="btn-remove" data-cart-action="remove" data-cart-index="${idx}" title="Eliminar producto" aria-label="Eliminar producto">${SVG_ICONS.trash}</button>
        </div>
      </article>
    `;
  }).join('');

  const notesHtml = `
    <div class="order-notes">
      <label class="notes-label" for="order-notes-input">Notas generales para el Barista</label>
      <input type="text" id="order-notes-input" placeholder="Ej: Entregar en mesa 4, servilletas extra..." class="notes-input" value="${escapeHtml(orderNotesText)}">
    </div>
  `;

  itemsSection.innerHTML = itemsHtml + notesHtml;
}

async function checkStudentAccount(numeroControl) {
  if (!numeroControl) return null;
  try {
    const res = await fetch(`${API_BASE}/students/account/${encodeURIComponent(numeroControl)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.account;
  } catch {
    return null;
  }
}

function setupCartControls() {
  const itemsSection = document.querySelector('.cart-items-section');
  if (itemsSection) {
    itemsSection.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cart-action]');
      if (!btn) return;
      const action = btn.dataset.cartAction;
      const idx = parseInt(btn.dataset.cartIndex, 10);
      if (action === 'dec') updateQuantityByIndex(idx, -1);
      else if (action === 'inc') updateQuantityByIndex(idx, 1);
      else if (action === 'remove') removeFromCartByIndex(idx);
    });

    itemsSection.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'order-notes-input') {
        orderNotesText = e.target.value;
      }
    });
  }

  const paymentBtns = document.querySelectorAll('.payment-methods .btn-payment');
  const cashSection = document.getElementById('cash-points-section');
  const puntosSection = document.getElementById('ponypuntos-section');
  const puntosInput = document.getElementById('ponypuntos-control-input');
  const btnVerificarPuntos = document.getElementById('btn-verificar-puntos');
  const puntosStatusBox = document.getElementById('ponypuntos-status-box');

  async function verifyPonyPuntosEntry() {
    if (!puntosInput) return;
    const ctrl = puntosInput.value.trim().toUpperCase();
    if (!ctrl) {
      showToast('Ingresa tu Número de Control');
      return;
    }
    if (btnVerificarPuntos) {
      btnVerificarPuntos.disabled = true;
      btnVerificarPuntos.textContent = 'Consultando...';
    }

    const acc = await checkStudentAccount(ctrl);

    if (btnVerificarPuntos) {
      btnVerificarPuntos.disabled = false;
      btnVerificarPuntos.textContent = 'Consultar';
    }

    if (!acc) {
      verifiedPonyAccount = null;
      if (puntosStatusBox) {
        puntosStatusBox.style.display = 'block';
        puntosStatusBox.className = 'ponypay-status-box pony-error';
        puntosStatusBox.innerHTML = `Número de Control <strong>${escapeHtml(ctrl)}</strong> no encontrado en el padrón del ITM.`;
      }
      return;
    }

    verifiedPonyAccount = acc;
    renderPonyPuntosStatus();
  }

  paymentBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      paymentBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedPayment = btn.dataset.payment || btn.textContent.trim();
      const isPts = selectedPayment === 'Pony Puntos';
      if (cashSection) cashSection.style.display = isPts ? 'none' : 'flex';
      if (puntosSection) {
        puntosSection.style.display = isPts ? 'block' : 'none';
        if (isPts) {
          const prefill = (currentStudent && currentStudent.numero_control) || becaMatricula || '';
          if (prefill && puntosInput && !puntosInput.value.trim()) {
            puntosInput.value = prefill;
          }
          if (verifiedPonyAccount) {
            renderPonyPuntosStatus();
          } else if (puntosInput && puntosInput.value.trim()) {
            verifyPonyPuntosEntry();
          }
        }
      }
    });
  });

  if (btnVerificarPuntos) {
    btnVerificarPuntos.addEventListener('click', verifyPonyPuntosEntry);
  }

  if (puntosInput) {
    puntosInput.addEventListener('input', () => {
      if (!currentStudent || puntosInput.value.trim().toUpperCase() !== currentStudent.numero_control) {
        verifiedPonyAccount = null;
        if (puntosStatusBox) puntosStatusBox.style.display = 'none';
      }
    });
    puntosInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        verifyPonyPuntosEntry();
      }
    });
  }

  const deliveryBtns = document.querySelectorAll('.delivery-options .btn-delivery-option');
  const scheduledContainer = document.getElementById('scheduled-time-container');
  deliveryBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      deliveryBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedDeliveryType = btn.dataset.delivery || 'INMEDIATA';
      if (scheduledContainer) {
        const isProg = selectedDeliveryType === 'PROGRAMADA';
        scheduledContainer.style.display = isProg ? 'block' : 'none';
        if (isProg) {
          populateScheduledTimeOptions();
        }
      }
    });
  });

  populateScheduledTimeOptions();

  const becaCheckbox = document.getElementById('beca-discount-check');
  const becaInputContainer = document.getElementById('beca-matricula-container');
  const becaInput = document.getElementById('beca-matricula-input');
  const btnAplicarBeca = document.getElementById('btn-aplicar-beca');
  const becaStatus = document.getElementById('beca-status-text');

  async function validateBecaEntry() {
    const val = becaInput ? becaInput.value.trim().toUpperCase() : '';
    becaPanelOpen = true;
    if (!val) {
      if (becaStatus) {
        becaStatus.textContent = 'Escribe la matrícula del alumno para validar.';
        becaStatus.className = 'beca-status-text beca-error';
      }
      hasBecaDiscount = false;
      becaMatricula = '';
      becaStudentName = '';
      renderCartPage();
      return;
    }

    if (btnAplicarBeca) {
      btnAplicarBeca.disabled = true;
      btnAplicarBeca.textContent = 'Verificando...';
    }

    const acc = await checkStudentAccount(val);

    if (btnAplicarBeca) {
      btnAplicarBeca.disabled = false;
      btnAplicarBeca.textContent = 'Validar';
    }

    if (!acc) {
      if (becaStatus) {
        becaStatus.textContent = `El Número de Control ${val} no está registrado en el padrón del ITM.`;
        becaStatus.className = 'beca-status-text beca-error';
      }
      hasBecaDiscount = false;
      becaMatricula = '';
      becaStudentName = '';
      renderCartPage();
      return;
    }

    if (!acc.tiene_beca) {
      if (becaStatus) {
        becaStatus.textContent = `El alumno ${acc.nombre} (${val}) no tiene Beca Alimenticia asignada.`;
        becaStatus.className = 'beca-status-text beca-error';
      }
      hasBecaDiscount = false;
      becaMatricula = '';
      becaStudentName = '';
      showToast('No cuenta con beca asignada');
      renderCartPage();
      return;
    }

    if (!acc.beca_disponible_hoy) {
      if (becaStatus) {
        becaStatus.textContent = `El Número de Control ${val} ya utilizó su Beca Alimenticia hoy en el campus (Límite: 1 al día).`;
        becaStatus.className = 'beca-status-text beca-error';
      }
      hasBecaDiscount = false;
      becaMatricula = '';
      becaStudentName = '';
      showToast('Beca ya utilizada hoy');
      renderCartPage();
      return;
    }

    hasBecaDiscount = true;
    becaMatricula = acc.numero_control;
    becaStudentName = acc.nombre;
    if (becaStatus) {
      becaStatus.textContent = `Beca autorizada: ${acc.nombre} (20% de descuento aplicado hoy).`;
      becaStatus.className = 'beca-status-text beca-valid';
    }
    showToast('Beca Alimenticia validada');
    renderCartPage();
  }

  if (becaCheckbox) {
    becaCheckbox.addEventListener('change', (e) => {
      if (e.target.checked) {
        becaPanelOpen = true;
        if (becaInputContainer) becaInputContainer.style.display = 'flex';
        if (becaInput && becaInput.value.trim()) {
          validateBecaEntry();
        } else {
          hasBecaDiscount = false;
          becaMatricula = '';
          becaStudentName = '';
          if (becaStatus) {
            becaStatus.textContent = 'Ingresa la matrícula del becario y pulsa Validar.';
            becaStatus.className = 'beca-status-text';
          }
          renderCartPage();
          if (becaInput) becaInput.focus();
        }
      } else {
        becaPanelOpen = false;
        hasBecaDiscount = false;
        becaMatricula = '';
        becaStudentName = '';
        if (becaInputContainer) becaInputContainer.style.display = 'none';
        if (becaStatus) {
          becaStatus.textContent = '';
          becaStatus.className = 'beca-status-text';
        }
        renderCartPage();
      }
    });
  }

  if (btnAplicarBeca) {
    btnAplicarBeca.addEventListener('click', validateBecaEntry);
  }

  if (becaInput) {
    becaInput.addEventListener('input', () => {
      if (hasBecaDiscount && becaInput.value.trim().toUpperCase() !== becaMatricula) {
        hasBecaDiscount = false;
        becaMatricula = '';
        becaStudentName = '';
        if (becaStatus) {
          becaStatus.textContent = 'Matrícula modificada. Pulsa Validar nuevamente.';
          becaStatus.className = 'beca-status-text';
        }
        renderCartPage();
      }
    });
    becaInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        validateBecaEntry();
      }
    });
  }

  const clearBtn = document.querySelector('.btn-clear');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (getCart().length === 0) return;
      if (confirm('¿Deseas vaciar todos los artículos del carrito?')) {
        clearCart();
      }
    });
  }

  const checkoutBtn = document.querySelector('.btn-checkout');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', async () => {
      const cart = getCart();
      if (cart.length === 0) {
        showToast('El carrito está vacío');
        return;
      }

      const notesInput = document.getElementById('order-notes-input');
      const finalNotes = notesInput ? notesInput.value.trim() : orderNotesText.trim();
      const nameInput = document.getElementById('client-name-input');
      const clientName = nameInput ? nameInput.value.trim() : '';
      const pickupTimeSelect = document.getElementById('pickup-time-select');

      let horaEntrega = null;
      if (selectedDeliveryType === 'PROGRAMADA') {
        const availableCount = populateScheduledTimeOptions();
        horaEntrega = pickupTimeSelect ? pickupTimeSelect.value : null;
        if (availableCount === 0 || !horaEntrega) {
          showToast('No hay horarios programados disponibles hoy. Usa Entrega Inmediata.');
          return;
        }
      }

      let puntosCtrl = null;
      const cashCtrlInput = document.getElementById('cash-control-input');
      const cashCtrl = (currentStudent && currentStudent.numero_control) || (cashCtrlInput ? cashCtrlInput.value.trim().toUpperCase() : '');

      if (selectedPayment === 'Pony Puntos') {
        const puntosInputEl = document.getElementById('ponypuntos-control-input');
        puntosCtrl = (puntosInputEl ? puntosInputEl.value.trim().toUpperCase() : '') || (currentStudent ? currentStudent.numero_control : '');
        if (!puntosCtrl) {
          showToast('Ingresa tu Número de Control o inicia sesión para pagar con Pony Puntos');
          if (puntosInputEl) puntosInputEl.focus();
          return;
        }
      }

      const orderCafeteriaId = getCartCafeteriaId() || activeCafeteriaId;
      const becaMat = hasBecaDiscount ? becaMatricula : null;
      const primaryControl = puntosCtrl || (currentStudent ? currentStudent.numero_control : null) || becaMat || cashCtrl || null;
      const totals = calculateTotals(cart, hasBecaDiscount);

      checkoutBtn.disabled = true;
      checkoutBtn.innerHTML = '<span>Procesando pedido...</span>';

      try {
        const payload = {
          cafeteria_id: orderCafeteriaId,
          cliente_nombre: clientName || (currentStudent ? currentStudent.nombre_completo : (becaStudentName || (verifiedPonyAccount ? verifiedPonyAccount.nombre : (primaryControl ? `Alumno (${primaryControl})` : 'Cliente General')))),
          cliente_matricula: primaryControl,
          numero_control: primaryControl,
          beca_matricula: becaMat,
          puntos_matricula: puntosCtrl,
          cliente_tipo: hasBecaDiscount ? `Beca Alimenticia (${becaMat})` : 'General',
          metodo_pago: selectedPayment,
          tipo_entrega: selectedDeliveryType,
          hora_entrega: horaEntrega,
          notas: finalNotes,
          subtotal: totals.subtotal,
          descuento: totals.discount,
          impuestos: '0.00',
          total: totals.total,
          items: cart
        };

        const headers = { 'Content-Type': 'application/json' };
        if (studentToken) {
          headers.Authorization = `Bearer ${studentToken}`;
        }

        const res = await fetch(`${API_BASE}/orders`, {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        });

        const data = await res.json();

        if (res.ok && data.success) {
          const createdFolio = data.order.folio || data.order.numero_orden;
          localStorage.setItem('ponycafe_last_folio', createdFolio);
          localStorage.removeItem(CART_STORAGE_KEY);
          setCartCafeteriaId(null);
          becaPanelOpen = false;
          hasBecaDiscount = false;
          becaMatricula = '';
          becaStudentName = '';
          studentCartAutofilled = false;
          orderNotesText = '';
          if (becaInput) becaInput.value = '';
          if (becaStatus) {
            becaStatus.textContent = '';
            becaStatus.className = 'beca-status-text';
          }
          if (puntosStatusBox) puntosStatusBox.style.display = 'none';
          if (studentToken) {
            await initStudentSession();
          }
          updateCartBadge();
          renderCartPage();
          showReceiptModal(data.order, cart, totals, {
            puntosGanados: data.puntos_ganados || 0,
            puntosUsados: data.puntos_usados || 0,
            nuevoSaldo: data.nuevo_saldo_puntos
          });
        } else {
          showToast('Error: ' + (data.error || 'No se pudo procesar la orden'));
        }
      } catch (err) {
        showToast('Error de conexión con el servidor');
      } finally {
        checkoutBtn.disabled = getCart().length === 0;
        checkoutBtn.innerHTML = `<span>Realizar Pedido</span>${SVG_ICONS.arrowRight}`;
      }
    });
  }
}

function closeReceiptModal() {
  const modal = document.getElementById('receipt-modal');
  if (modal) modal.classList.remove('visible');
}

function showReceiptModal(order, items, totals, pointsMeta = {}) {
  let modal = document.getElementById('receipt-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'receipt-modal';
    modal.className = 'modal-backdrop';
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeReceiptModal();
    });
    document.body.appendChild(modal);
  }

  const folioText = order.folio || order.numero_orden;
  const isProg = order.tipo_entrega === 'PROGRAMADA';
  const horaLabel = formatHoraEntrega(order.hora_entrega);
  const cafName = order.cafeteria_nombre || getActiveCafeteria().nombre;
  const ptsGanados = parseInt(pointsMeta.puntosGanados || order.puntos_ganados || 0, 10);
  const ptsUsados = parseInt(pointsMeta.puntosUsados || order.puntos_usados || 0, 10);
  const saldoActual = pointsMeta.nuevoSaldo !== null && pointsMeta.nuevoSaldo !== undefined ? parseInt(pointsMeta.nuevoSaldo, 10) : null;

  let pointsBannerHtml = '';
  if (ptsGanados > 0) {
    pointsBannerHtml = `
      <div class="receipt-points-callout is-earned">
        <strong>+${ptsGanados} ${ptsGanados === 1 ? 'Pony Punto ganado' : 'Pony Puntos ganados'}</strong>
        ${saldoActual !== null ? `<span>Saldo actual: ${saldoActual} pts ($${saldoActual}.00)</span>` : ''}
      </div>
    `;
  } else if (ptsUsados > 0) {
    pointsBannerHtml = `
      <div class="receipt-points-callout is-redeemed">
        <strong>-${ptsUsados} Pony Puntos canjeados</strong>
        ${saldoActual !== null ? `<span>Saldo restante: ${saldoActual} pts ($${saldoActual}.00)</span>` : ''}
      </div>
    `;
  }

  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header receipt-modal-header">
        <div class="modal-badge-success">Orden Registrada</div>
        <h3 class="modal-title">Ticket de Venta</h3>
        <p class="modal-order-number">Folio: ${escapeHtml(folioText)}</p>
      </div>
      <div class="modal-body receipt-body">
        <div class="receipt-branch-callout">
          ${SVG_ICONS.pin}
          <div>
            <strong>${escapeHtml(cafName)}</strong>
          </div>
        </div>
        <div class="receipt-delivery-banner ${isProg ? 'receipt-scheduled' : 'receipt-immediate'}">
          ${isProg ? `Recolección programada: ${escapeHtml(horaLabel || 'Hora pactada')}` : 'Preparación Inmediata'}
        </div>
        <div class="receipt-info-row">
          <span>Hora:</span>
          <span>${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <div class="receipt-info-row">
          <span>Cliente:</span>
          <span>${escapeHtml(order.cliente_nombre || order.cliente_tipo)}</span>
        </div>
        <div class="receipt-info-row">
          <span>Método:</span>
          <span>${escapeHtml(order.metodo_pago)}</span>
        </div>
        <div class="receipt-info-row">
          <span>Estado:</span>
          <span class="vendor-status-pill status-pendiente">${escapeHtml(order.estado || 'Pendiente')}</span>
        </div>
        <div class="receipt-divider"></div>
        <div class="receipt-items-list">
          ${items.map(i => {
    const mods = Array.isArray(i.modificadores) && i.modificadores.length > 0
      ? `<div class="receipt-item-mods">${i.modificadores.map(m => `<span class="mod-pill">${escapeHtml(m)}</span>`).join('')}</div>`
      : '';
    const itemNote = i.notas
      ? `<div class="receipt-item-note">Nota: ${escapeHtml(i.notas)}</div>`
      : '';
    return `
              <div class="receipt-item-row">
                <div class="receipt-item-col">
                  <span>${i.cantidad}x ${escapeHtml(i.nombre)}</span>
                  ${mods}
                  ${itemNote}
                </div>
                <span>$${(parseFloat(i.precio) * i.cantidad).toFixed(2)}</span>
              </div>
            `;
  }).join('')}
        </div>
        <div class="receipt-divider"></div>
        <div class="receipt-info-row">
          <span>Subtotal:</span>
          <span>$${totals.subtotal}</span>
        </div>
        ${parseFloat(totals.discount) > 0 ? `
          <div class="receipt-info-row discount-text">
            <span>Beca Alimenticia:</span>
            <span>-$${totals.discount}</span>
          </div>
        ` : ''}
        <div class="receipt-info-row total-highlight">
          <span>Total Cobrado:</span>
          <span>$${totals.total}</span>
        </div>
        ${pointsBannerHtml}
      </div>
      <div class="modal-footer receipt-modal-footer">
        <button type="button" class="btn-track-action" id="btn-receipt-track" data-folio="${escapeHtml(folioText)}">${SVG_ICONS.search}<span>Rastrear este Pedido</span></button>
        <button type="button" class="btn-primary-action" onclick="closeModalAndRedirect()">Nueva Orden</button>
      </div>
    </div>
  `;

  const trackBtn = modal.querySelector('#btn-receipt-track');
  if (trackBtn) {
    trackBtn.addEventListener('click', () => {
      closeReceiptModal();
      openTrackModal(trackBtn.dataset.folio);
    });
  }

  modal.classList.add('visible');
}

function closeModalAndRedirect() {
  closeReceiptModal();
  window.location.href = 'catalog.html';
}

function openTrackModal(initialFolio) {
  let modal = document.getElementById('track-order-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'track-order-modal';
    modal.className = 'modal-backdrop';
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeTrackModal();
    });
    document.body.appendChild(modal);
  }

  const defaultFolio = initialFolio || localStorage.getItem('ponycafe_last_folio') || '';

  modal.innerHTML = `
    <div class="modal-box modal-track-box">
      <div class="modal-header">
        <h3 class="modal-title">Rastreo de Pedido en Vivo</h3>
        <button type="button" class="btn-close-modal" onclick="closeTrackModal()" aria-label="Cerrar">&times;</button>
      </div>
      <div class="modal-body">
        <div class="track-search-bar">
          <input type="text" id="track-folio-input" class="form-control" placeholder="Ingresa tu folio (ej. PC-1042 o ORD-1042)" value="${escapeHtml(defaultFolio)}">
          <button type="button" class="btn-vendor-save" onclick="handleTrackSearch()">Consultar</button>
        </div>
        <div id="track-result-container" class="track-result-container">
          <p class="track-prompt">Ingresa tu número de folio para consultar el avance de preparación y la cafetería de entrega.</p>
        </div>
      </div>
    </div>
  `;

  const input = modal.querySelector('#track-folio-input');
  if (input) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleTrackSearch();
      }
    });
  }

  modal.classList.add('visible');

  if (defaultFolio) {
    trackOrder(defaultFolio);
  }
}

function closeTrackModal() {
  const modal = document.getElementById('track-order-modal');
  if (modal) modal.classList.remove('visible');
}

function handleTrackSearch() {
  const input = document.getElementById('track-folio-input');
  if (!input || !input.value.trim()) {
    showToast('Ingresa un número de folio');
    return;
  }
  trackOrder(input.value.trim());
}

async function trackOrder(folio) {
  const container = document.getElementById('track-result-container');
  if (!container) return;

  container.innerHTML = '<div class="loading-state">Consultando estatus de tu orden...</div>';

  try {
    const res = await fetch(`${API_BASE}/orders/track/${encodeURIComponent(folio)}`);
    const data = await res.json();

    if (!res.ok || !data.success) {
      container.innerHTML = `
        <div class="track-not-found">
          <p>No se encontró ninguna orden con el folio <strong>${escapeHtml(folio)}</strong>.</p>
          <span class="track-hint">Verifica el código impreso en tu ticket o pantalla de confirmación.</span>
        </div>
      `;
      return;
    }

    const order = data.order;
    const st = (order.estado || 'Pendiente').toLowerCase();
    const isCancelled = st.includes('cancel');
    let currentStep = 1;
    if (st.includes('prep')) currentStep = 2;
    else if (st.includes('list')) currentStep = 3;
    else if (st.includes('comp') || st.includes('entr')) currentStep = 4;

    const isProg = order.tipo_entrega === 'PROGRAMADA';
    const horaLabel = formatHoraEntrega(order.hora_entrega);
    const items = Array.isArray(order.items) ? order.items : [];
    const safeFolio = order.folio || order.numero_orden;
    const cafName = order.cafeteria_nombre || 'Ponys Cafetería';

    container.innerHTML = `
      <div class="track-card">
        <div class="track-header-meta">
          <div>
            <span class="track-folio-title">${escapeHtml(safeFolio)}</span>
            <span class="track-client-name">Cliente: ${escapeHtml(order.cliente_nombre || order.cliente_tipo)}</span>
          </div>
          <span class="track-delivery-pill ${isProg ? 'pill-scheduled' : 'pill-immediate'}">
            ${isProg ? `Recolección: ${escapeHtml(horaLabel || 'Programada')}` : 'Preparación Inmediata'}
          </span>
        </div>

        <div class="receipt-branch-callout">
          ${SVG_ICONS.pin}
          <div>
            <strong>Recoger en: ${escapeHtml(cafName)}</strong>
          </div>
        </div>

        ${isCancelled ? `
          <div class="track-status-message status-cancelled-callout">
            Esta orden fue cancelada. Si necesitas ayuda, acércate al mostrador de ${escapeHtml(cafName)}.
          </div>
        ` : `
          <div class="stepper-wrapper">
            <div class="stepper-step ${currentStep >= 1 ? 'is-done' : ''} ${currentStep === 1 ? 'is-active' : ''}">
              <div class="step-circle">1</div>
              <span class="step-label">Recibida</span>
            </div>
            <div class="stepper-line ${currentStep >= 2 ? 'is-done' : ''}"></div>
            <div class="stepper-step ${currentStep >= 2 ? 'is-done' : ''} ${currentStep === 2 ? 'is-active' : ''}">
              <div class="step-circle">2</div>
              <span class="step-label">Preparando</span>
            </div>
            <div class="stepper-line ${currentStep >= 3 ? 'is-done' : ''}"></div>
            <div class="stepper-step ${currentStep >= 3 ? 'is-done' : ''} ${currentStep === 3 ? 'is-active' : ''}">
              <div class="step-circle">3</div>
              <span class="step-label">Lista en Barra</span>
            </div>
            <div class="stepper-line ${currentStep >= 4 ? 'is-done' : ''}"></div>
            <div class="stepper-step ${currentStep >= 4 ? 'is-done' : ''} ${currentStep === 4 ? 'is-active' : ''}">
              <div class="step-circle">4</div>
              <span class="step-label">Entregada</span>
            </div>
          </div>

          <div class="track-status-message ${currentStep === 3 ? 'status-ready-callout' : ''}">
            ${currentStep === 1 ? `Tu orden está en fila en ${escapeHtml(cafName)}. Pronto iniciará preparación.` : ''}
            ${currentStep === 2 ? `El barista de ${escapeHtml(cafName)} está preparando tus productos.` : ''}
            ${currentStep === 3 ? `Tu pedido está LISTO. Puedes pasar a la barra de ${escapeHtml(cafName)} con tu folio.` : ''}
            ${currentStep === 4 ? `Pedido entregado en ${escapeHtml(cafName)}. Gracias por tu compra.` : ''}
          </div>
        `}

        <div class="track-items-summary">
          <h4 class="track-items-title">Detalle del Pedido</h4>
          ${items.map(it => {
      const mods = Array.isArray(it.modificadores) && it.modificadores.length > 0
        ? `<div class="track-item-mods">${it.modificadores.map(m => `<span class="mod-pill">${escapeHtml(m)}</span>`).join('')}</div>`
        : '';
      const itemNote = it.notas
        ? `<div class="receipt-item-note">Nota: ${escapeHtml(it.notas)}</div>`
        : '';
      return `
              <div class="track-item-line">
                <div>
                  <span>${it.cantidad}x ${escapeHtml(it.nombre || it.nombre_producto)}</span>
                  ${mods}
                  ${itemNote}
                </div>
                <span>$${(parseFloat(it.precio || it.precio_unitario || 0) * parseInt(it.cantidad || 1, 10)).toFixed(2)}</span>
              </div>
            `;
    }).join('')}
          <div class="track-total-row">
            <span>Total Pagado</span>
            <strong>$${parseFloat(order.total).toFixed(2)}</strong>
          </div>
        </div>

        <button type="button" class="btn-refresh-track" id="btn-refresh-track-live" data-folio="${escapeHtml(safeFolio)}">Actualizar Estatus</button>
      </div>
    `;

    const refreshBtn = container.querySelector('#btn-refresh-track-live');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => trackOrder(refreshBtn.dataset.folio));
    }
  } catch (err) {
    container.innerHTML = '<div class="track-not-found"><p>Error de conexión al consultar el estatus.</p></div>';
  }
}

function getStoredStudentToken() {
  try {
    return localStorage.getItem(STUDENT_TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

function saveStudentToken(token) {
  studentToken = token || null;
  try {
    if (token) {
      localStorage.setItem(STUDENT_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(STUDENT_TOKEN_KEY);
    }
  } catch { }
}

function updateHeaderProfileButton() {
  const labelEl = document.getElementById('header-profile-label');
  const linkEl = document.getElementById('header-profile-link');
  if (!labelEl || !linkEl) return;

  if (currentStudent) {
    labelEl.textContent = `Mi Perfil · ${currentStudent.pony_puntos} pts`;
    linkEl.classList.add('is-signed-in');
  } else {
    labelEl.textContent = 'Acceder';
    linkEl.classList.remove('is-signed-in');
  }
}

async function initStudentSession() {
  const token = getStoredStudentToken();
  if (!token) {
    studentToken = null;
    currentStudent = null;
    studentOrders = [];
    updateHeaderProfileButton();
    return;
  }

  studentToken = token;
  try {
    const res = await fetch(`${API_BASE}/students/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      saveStudentToken(null);
      currentStudent = null;
      studentOrders = [];
      updateHeaderProfileButton();
      return;
    }
    const data = await res.json();
    currentStudent = data.student || null;
    studentOrders = Array.isArray(data.orders) ? data.orders : [];
  } catch {
    currentStudent = null;
    studentOrders = [];
  }
  updateHeaderProfileButton();
}

function getOrderStatusPillClass(estado) {
  const st = (estado || 'Pendiente').toLowerCase();
  if (st.includes('cancel')) return 'status-cancelada';
  if (st.includes('prep')) return 'status-preparacion';
  if (st.includes('list')) return 'status-lista';
  if (st.includes('comp') || st.includes('entr')) return 'status-completada';
  return 'status-pendiente';
}

function switchProfileAuthTab(tabName) {
  const tabBtns = document.querySelectorAll('.profile-auth-tabs .profile-tab-btn');
  const panels = document.querySelectorAll('.profile-auth-panel');
  tabBtns.forEach(b => b.classList.toggle('active', b.dataset.authTab === tabName));
  panels.forEach(p => p.classList.toggle('active', p.id === `auth-panel-${tabName}`));
}

function renderProfilePage() {
  const authView = document.getElementById('student-auth-view');
  const profileView = document.getElementById('student-profile-view');
  if (!authView || !profileView) return;

  if (!currentStudent) {
    authView.style.display = 'flex';
    profileView.style.display = 'none';
    return;
  }

  authView.style.display = 'none';
  profileView.style.display = 'flex';

  const initials = (currentStudent.nombre_completo || 'IT')
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0] || '')
    .join('')
    .toUpperCase();

  const initEl = document.getElementById('profile-initials');
  const nameEl = document.getElementById('profile-student-name');
  const ctrlEl = document.getElementById('profile-student-control');
  const careerEl = document.getElementById('profile-student-career');
  const ptsEl = document.getElementById('profile-points-balance');
  const ptsMxnEl = document.getElementById('profile-points-mxn');
  const becaEl = document.getElementById('profile-beca-status');
  const becaSubEl = document.getElementById('profile-beca-sub');
  const ordersCountEl = document.getElementById('profile-orders-count');
  const earnedTotalEl = document.getElementById('profile-points-earned-total');
  const historyContainer = document.getElementById('profile-orders-container');

  const pts = parseInt(currentStudent.pony_puntos || 0, 10);
  const totalEarned = studentOrders.reduce((sum, o) => sum + parseInt(o.puntos_ganados || 0, 10), 0);

  if (initEl) initEl.textContent = initials || 'IT';
  if (nameEl) nameEl.textContent = currentStudent.nombre_completo;
  if (ctrlEl) ctrlEl.textContent = currentStudent.numero_control;
  if (careerEl) careerEl.textContent = currentStudent.carrera || 'Instituto Tecnológico de Morelia';
  if (ptsEl) ptsEl.textContent = `${pts} pts`;
  if (ptsMxnEl) ptsMxnEl.textContent = `Equivale a $${pts}.00 MXN en cafetería`;

  if (becaEl && becaSubEl) {
    if (!currentStudent.tiene_beca) {
      becaEl.textContent = 'No asignada';
      becaSubEl.textContent = 'Sin beca registrada en el padrón actual';
    } else if (currentStudent.beca_disponible_hoy) {
      becaEl.textContent = 'Disponible (20%)';
      becaSubEl.textContent = 'Lista para aplicarse automáticamente en tu carrito';
    } else {
      becaEl.textContent = 'Utilizada hoy';
      becaSubEl.textContent = 'Tu beneficio diario se renueva mañana';
    }
  }

  if (ordersCountEl) ordersCountEl.textContent = String(studentOrders.length);
  if (earnedTotalEl) earnedTotalEl.textContent = `${totalEarned} pts acumulados en compras`;

  if (!historyContainer) return;

  if (studentOrders.length === 0) {
    historyContainer.innerHTML = `
      <div class="empty-orders-state">
        <p>Aún no tienes pedidos registrados con tu perfil. Explora el menú y empieza a acumular Pony Puntos.</p>
      </div>
    `;
    return;
  }

  historyContainer.innerHTML = `
    <div class="orders-table-wrapper">
      <table class="orders-table">
        <thead>
          <tr>
            <th>Folio</th>
            <th>Cafetería</th>
            <th>Método</th>
            <th>Pony Puntos</th>
            <th>Total</th>
            <th>Estado</th>
            <th>Fecha</th>
          </tr>
        </thead>
        <tbody>
          ${studentOrders.map(o => {
    const folio = o.folio || o.numero_orden;
    const ptsText = o.puntos_ganados > 0
      ? `+${o.puntos_ganados} pts`
      : (o.puntos_usados > 0 ? `-${o.puntos_usados} pts` : '—');
    return `
              <tr>
                <td><button type="button" class="order-folio-btn" data-track-folio="${escapeHtml(folio)}">${escapeHtml(folio)}</button></td>
                <td>${escapeHtml(o.cafeteria_nombre || 'Ponys Cafetería')}</td>
                <td>${escapeHtml(o.metodo_pago)}</td>
                <td class="order-price">${ptsText}</td>
                <td class="order-price">$${parseFloat(o.total).toFixed(2)}</td>
                <td><span class="vendor-status-pill ${getOrderStatusPillClass(o.estado)}">${escapeHtml(o.estado || 'Pendiente')}</span></td>
                <td class="order-date">${new Date(o.creado_en).toLocaleDateString()} ${new Date(o.creado_en).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
              </tr>
            `;
  }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function setupProfilePageControls() {
  const authView = document.getElementById('student-auth-view');
  if (!authView) return;

  document.querySelectorAll('.profile-auth-tabs .profile-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      switchProfileAuthTab(btn.dataset.authTab);
    });
  });

  const loginForm = document.getElementById('student-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ctrl = document.getElementById('student-login-control').value.trim().toUpperCase();
      const password = document.getElementById('student-login-password').value;
      const errEl = document.getElementById('student-login-error');
      const btn = document.getElementById('btn-student-login');

      if (errEl) errEl.style.display = 'none';
      if (btn) btn.disabled = true;

      try {
        const res = await fetch(`${API_BASE}/students/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ numero_control: ctrl, password })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          if (errEl) {
            errEl.textContent = data.error || 'Credenciales incorrectas.';
            errEl.style.display = 'block';
          }
          return;
        }
        saveStudentToken(data.token);
        await initStudentSession();
        renderProfilePage();
        showToast(`Bienvenido, ${data.student.nombre_completo}`);
      } catch {
        if (errEl) {
          errEl.textContent = 'Error de conexión con el servidor.';
          errEl.style.display = 'block';
        }
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  const validateForm = document.getElementById('student-validate-form');
  const registerForm = document.getElementById('student-register-form');
  const valBox = document.getElementById('register-validation-box');

  if (validateForm) {
    validateForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ctrlInput = document.getElementById('register-control-input');
      const btnVal = document.getElementById('btn-validate-control');
      const ctrl = ctrlInput ? ctrlInput.value.trim().toUpperCase() : '';

      validatedRegisterControl = null;
      if (registerForm) registerForm.style.display = 'none';
      if (!ctrl) return;

      if (btnVal) {
        btnVal.disabled = true;
        btnVal.textContent = 'Validando...';
      }

      try {
        const res = await fetch(`${API_BASE}/students/validate-control`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ numero_control: ctrl })
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          if (valBox) {
            valBox.style.display = 'block';
            valBox.className = 'profile-validation-box pony-error';
            valBox.innerHTML = `<p>${escapeHtml(data.error || 'Número de Control no encontrado en el padrón.')}</p>`;
          }
          return;
        }

        const st = data.student;
        if (st.ya_registrado) {
          if (valBox) {
            valBox.style.display = 'block';
            valBox.className = 'profile-validation-box pony-warning';
            valBox.innerHTML = `
              <p><strong>${escapeHtml(st.nombre_completo)}</strong> (${escapeHtml(st.numero_control)}) ya tiene una cuenta activa.</p>
              <button type="button" class="btn-vendor-save" id="btn-jump-to-login" data-control="${escapeHtml(st.numero_control)}">Ir a Iniciar Sesión</button>
            `;
            const jumpBtn = valBox.querySelector('#btn-jump-to-login');
            if (jumpBtn) {
              jumpBtn.addEventListener('click', () => {
                const loginCtrl = document.getElementById('student-login-control');
                if (loginCtrl) loginCtrl.value = jumpBtn.dataset.control;
                switchProfileAuthTab('login');
                const passInput = document.getElementById('student-login-password');
                if (passInput) passInput.focus();
              });
            }
          }
          return;
        }

        validatedRegisterControl = st.numero_control;
        if (valBox) {
          valBox.style.display = 'block';
          valBox.className = 'profile-validation-box pony-success';
          valBox.innerHTML = `
            <div class="pony-acc-row"><span>Estudiante:</span> <strong>${escapeHtml(st.nombre_completo)}</strong></div>
            <div class="pony-acc-row"><span>Carrera:</span> <strong>${escapeHtml(st.carrera || 'IT Morelia')}</strong></div>
            <div class="pony-acc-row"><span>Beca Alimenticia:</span> <strong>${st.tiene_beca ? 'Activa (20% diario)' : 'No asignada'}</strong></div>
            <div class="pony-acc-row"><span>Pony Puntos iniciales:</span> <strong>${parseInt(st.pony_puntos_iniciales || 0, 10)} pts</strong></div>
          `;
        }
        if (registerForm) {
          registerForm.style.display = 'flex';
          const passEl = document.getElementById('register-password-input');
          if (passEl) passEl.focus();
        }
      } catch {
        if (valBox) {
          valBox.style.display = 'block';
          valBox.className = 'profile-validation-box pony-error';
          valBox.innerHTML = '<p>Error de conexión al validar el padrón.</p>';
        }
      } finally {
        if (btnVal) {
          btnVal.disabled = false;
          btnVal.textContent = 'Validar';
        }
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const pass = document.getElementById('register-password-input').value;
      const confirmPass = document.getElementById('register-password-confirm').value;
      const errEl = document.getElementById('student-register-error');
      const btn = document.getElementById('btn-student-register');

      if (errEl) errEl.style.display = 'none';
      if (!validatedRegisterControl) {
        if (errEl) {
          errEl.textContent = 'Valida primero tu Número de Control en el Paso 1.';
          errEl.style.display = 'block';
        }
        return;
      }
      if (pass.length < 4) {
        if (errEl) {
          errEl.textContent = 'La contraseña debe tener al menos 4 caracteres.';
          errEl.style.display = 'block';
        }
        return;
      }
      if (pass !== confirmPass) {
        if (errEl) {
          errEl.textContent = 'Las contraseñas no coinciden.';
          errEl.style.display = 'block';
        }
        return;
      }

      if (btn) btn.disabled = true;
      try {
        const res = await fetch(`${API_BASE}/students/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ numero_control: validatedRegisterControl, password: pass })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          if (errEl) {
            errEl.textContent = data.error || 'No se pudo activar la cuenta.';
            errEl.style.display = 'block';
          }
          return;
        }
        saveStudentToken(data.token);
        await initStudentSession();
        renderProfilePage();
        showToast('Perfil activado correctamente');
      } catch {
        if (errEl) {
          errEl.textContent = 'Error de conexión al registrar tu perfil.';
          errEl.style.display = 'block';
        }
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  const logoutBtn = document.getElementById('btn-student-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        if (studentToken) {
          await fetch(`${API_BASE}/students/logout`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${studentToken}` }
          });
        }
      } catch { }
      saveStudentToken(null);
      currentStudent = null;
      studentOrders = [];
      studentCartAutofilled = false;
      updateHeaderProfileButton();
      renderProfilePage();
      showToast('Sesión cerrada');
    });
  }

  const historyWrap = document.getElementById('profile-orders-container');
  if (historyWrap) {
    historyWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-track-folio]');
      if (!btn) return;
      openTrackModal(btn.dataset.trackFolio);
    });
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeCustomizeModal();
    closeTrackModal();
    closeReceiptModal();
  }
});

document.addEventListener('DOMContentLoaded', async () => {
  updateCartBadge();
  await Promise.all([initCafeterias(), initStudentSession()]);
  setupCafeteriaSwitchers();

  if (document.getElementById('specialty-ribbon-inner')) {
    renderSpecialtyRibbon();
  }

  if (document.getElementById('featured-menu-grid')) {
    setupFeaturedMenuControls();
    renderFeaturedMenuSection();
  }

  if (document.querySelector('.product-grid:not(#featured-menu-grid)')) {
    setupCatalogControls();
    renderCatalogPage();
  }

  if (document.querySelector('.cart-items-section')) {
    setupCartControls();
    renderCartPage();
  }

  if (document.getElementById('student-auth-view')) {
    setupProfilePageControls();
    renderProfilePage();
  }
});
