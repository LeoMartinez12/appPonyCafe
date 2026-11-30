const API_BASE = '/api';
const VENDOR_SESSION_KEY = 'ponycafe_vendor_session';

const VENDOR_SVGS = {
  cafe: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/></svg>',
  panaderia: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.6 13.11 5.79 11a4 4 0 0 1 5.47-1.46l3.2 1.85a4 4 0 0 1 1.46 5.47l-1.19 2.11a2 2 0 0 1-2.74.73l-6.66-3.85a2 2 0 0 1-.73-2.74Z"/></svg>',
  bebidas: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8h12l-1.4 11.2a2 2 0 0 1-2 1.8H9.4a2 2 0 0 1-2-1.8L6 8Z"/><path d="M12 8 15 3h3"/></svg>',
  snacks: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="9" r="1" fill="currentColor"/><circle cx="14" cy="15" r="1" fill="currentColor"/></svg>',
  edit: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>',
  trash: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>'
};

const CATEGORY_VISUALS = {
  cafe: { label: 'Café', icon: VENDOR_SVGS.cafe, className: 'fallback-cafe' },
  panaderia: { label: 'Panadería', icon: VENDOR_SVGS.panaderia, className: 'fallback-panaderia' },
  bebidas: { label: 'Bebidas', icon: VENDOR_SVGS.bebidas, className: 'fallback-bebidas' },
  snacks: { label: 'Snacks', icon: VENDOR_SVGS.snacks, className: 'fallback-snacks' }
};

let vendorToken = null;
let vendorCafeteria = null;
let allOrders = [];
let allProducts = [];
let allCategories = [];
let allPadronStudents = [];
let shiftSummary = null;
let currentFilter = 'todas';
let activeTab = 'comandas';
let selectedMenuCategory = 'todos';
let autoRefreshTimer = null;
let uploadedImageDataUrl = '';

function escapeHtml(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSavedSession() {
  try {
    const raw = sessionStorage.getItem(VENDOR_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(token, cafeteria) {
  vendorToken = token;
  vendorCafeteria = cafeteria;
  try {
    sessionStorage.setItem(VENDOR_SESSION_KEY, JSON.stringify({ token, cafeteria }));
  } catch { }
}

function clearSession() {
  vendorToken = null;
  vendorCafeteria = null;
  allOrders = [];
  allProducts = [];
  allPadronStudents = [];
  shiftSummary = null;
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer);
    autoRefreshTimer = null;
  }
  try {
    sessionStorage.removeItem(VENDOR_SESSION_KEY);
  } catch { }
}

function showLockScreen(errorMsg = '') {
  const lockScreen = document.getElementById('vendor-lock-screen');
  const workspace = document.getElementById('vendor-workspace');
  const pinInput = document.getElementById('vendor-login-pin');
  const errEl = document.getElementById('vendor-login-error');

  closeProductModal();
  if (workspace) workspace.style.display = 'none';
  if (lockScreen) lockScreen.style.display = 'flex';
  if (pinInput) {
    pinInput.value = '';
    pinInput.focus();
  }
  if (errEl) {
    if (errorMsg) {
      errEl.textContent = errorMsg;
      errEl.style.display = 'block';
    } else {
      errEl.textContent = '';
      errEl.style.display = 'none';
    }
  }
}

function showWorkspace() {
  const lockScreen = document.getElementById('vendor-lock-screen');
  const workspace = document.getElementById('vendor-workspace');
  const branchNameEl = document.getElementById('vendor-branch-name');
  const branchSubEl = document.getElementById('vendor-branch-subtitle');

  if (lockScreen) lockScreen.style.display = 'none';
  if (workspace) workspace.style.display = 'block';

  if (vendorCafeteria) {
    if (branchNameEl) branchNameEl.textContent = vendorCafeteria.nombre;
    if (branchSubEl) branchSubEl.textContent = 'Consola de Barra y Turno';
    document.title = `PonyCafe - ${vendorCafeteria.nombre}`;
  }

  fetchCategories();
  fetchOrders();
  fetchProducts();
  fetchShiftSummary();
  fetchPadronStudents();

  if (autoRefreshTimer) clearInterval(autoRefreshTimer);
  autoRefreshTimer = setInterval(() => {
    if (!vendorToken) return;
    if (activeTab === 'comandas') {
      fetchOrders();
    } else if (activeTab === 'caja') {
      fetchShiftSummary();
    }
  }, 6000);
}

async function vendorFetch(url, options = {}) {
  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${vendorToken || ''}`
  };
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) {
    clearSession();
    showLockScreen('Tu sesión expiró o se cerró. Inicia turno nuevamente con tu PIN.');
    throw new Error('Sesión expirada');
  }
  return res;
}

async function loadLoginCafeterias() {
  const select = document.getElementById('vendor-login-cafeteria');
  if (!select) return;
  try {
    const res = await fetch(`${API_BASE}/cafeterias`);
    if (!res.ok) return;
    const list = await res.json();
    if (Array.isArray(list) && list.length > 0) {
      select.innerHTML = list
        .map(c => `<option value="${c.id}">${escapeHtml(c.nombre)}</option>`)
        .join('');
    }
  } catch { }
}

async function handleVendorLoginSubmit(e) {
  e.preventDefault();
  const cafSelect = document.getElementById('vendor-login-cafeteria');
  const pinInput = document.getElementById('vendor-login-pin');
  const errEl = document.getElementById('vendor-login-error');
  const submitBtn = document.getElementById('btn-vendor-login');

  const cafeteria_id = parseInt(cafSelect ? cafSelect.value : '1', 10);
  const pin = pinInput ? pinInput.value.trim() : '';

  if (!pin || pin.length !== 4) {
    if (errEl) {
      errEl.textContent = 'Ingresa el PIN numérico de 4 dígitos de tu cafetería.';
      errEl.style.display = 'block';
    }
    return;
  }

  if (errEl) errEl.style.display = 'none';
  if (submitBtn) submitBtn.disabled = true;

  try {
    const res = await fetch(`${API_BASE}/vendor/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cafeteria_id, pin })
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      if (errEl) {
        errEl.textContent = data.error || 'PIN incorrecto para esta cafetería.';
        errEl.style.display = 'block';
      }
      if (pinInput) {
        pinInput.value = '';
        pinInput.focus();
      }
      return;
    }

    saveSession(data.token, data.cafeteria);
    showToast(`Turno iniciado en ${data.cafeteria.nombre}`);
    showWorkspace();
  } catch {
    if (errEl) {
      errEl.textContent = 'Error de conexión con el servidor PonyCafe.';
      errEl.style.display = 'block';
    }
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

async function handleVendorLogout() {
  if (!confirm('¿Deseas cerrar turno y bloquear la consola de esta sucursal?')) return;
  try {
    if (vendorToken) {
      await fetch(`${API_BASE}/vendor/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${vendorToken}` }
      });
    }
  } catch { }
  clearSession();
  document.title = 'PonyCafe - Consola de Vendedor y Barista';
  showLockScreen();
  showToast('Turno cerrado correctamente');
}

async function restoreVendorSession() {
  const saved = getSavedSession();
  if (!saved || !saved.token) {
    showLockScreen();
    return;
  }

  vendorToken = saved.token;
  try {
    const res = await fetch(`${API_BASE}/vendor/session`, {
      headers: { Authorization: `Bearer ${vendorToken}` }
    });
    if (!res.ok) {
      clearSession();
      showLockScreen();
      return;
    }
    const data = await res.json();
    saveSession(vendorToken, data.cafeteria);
    showWorkspace();
  } catch {
    clearSession();
    showLockScreen();
  }
}

function getCategoryCodeById(catId) {
  const numeric = parseInt(catId, 10);
  const found = allCategories.find(c => parseInt(c.id, 10) === numeric);
  if (found && found.codigo) return found.codigo;
  if (numeric === 2) return 'panaderia';
  if (numeric === 3) return 'bebidas';
  if (numeric === 4) return 'snacks';
  return 'cafe';
}

function getCategoryVisual(categoryCode) {
  const key = String(categoryCode || 'cafe').toLowerCase();
  return CATEGORY_VISUALS[key] || CATEGORY_VISUALS.cafe;
}

function renderThumbMarkup(imageUrl, categoryCode, altText) {
  const visual = getCategoryVisual(categoryCode);
  const cleanUrl = imageUrl ? String(imageUrl).trim() : '';
  const fallbackHtml = `
    <div class="vendor-thumb-fallback ${visual.className}" ${cleanUrl ? 'style="display:none;"' : ''}>
      ${visual.icon}
    </div>
  `;

  if (cleanUrl) {
    return `
      <img
        src="${escapeHtml(cleanUrl)}"
        alt="${escapeHtml(altText || visual.label)}"
        class="vendor-prod-thumb-img"
        loading="lazy"
        onerror="this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='flex';}"
      >
      ${fallbackHtml}
    `;
  }
  return fallbackHtml;
}

function compressImageFileToDataUrl(file, maxSize = 400, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo de imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo seleccionado no es una imagen válida'));
      img.onload = () => {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function updateImageControlsVisibility(statusText = '') {
  const clearBtn = document.getElementById('btn-clear-image');
  const statusEl = document.getElementById('prod-image-file-status');
  const urlInput = document.getElementById('prod-image-url');
  const hasImage = Boolean(uploadedImageDataUrl || (urlInput && urlInput.value.trim()));

  if (clearBtn) {
    clearBtn.style.display = hasImage ? 'inline-flex' : 'none';
  }
  if (statusEl) {
    if (statusText) {
      statusEl.textContent = statusText;
      statusEl.style.display = 'block';
    } else {
      statusEl.textContent = '';
      statusEl.style.display = 'none';
    }
  }
}

function updateModalImagePreview() {
  const previewBox = document.getElementById('prod-image-preview');
  const urlInput = document.getElementById('prod-image-url');
  const catSelect = document.getElementById('prod-category');
  const nameInput = document.getElementById('prod-name');
  if (!previewBox) return;

  const url = uploadedImageDataUrl || (urlInput ? urlInput.value.trim() : '');
  const catCode = getCategoryCodeById(catSelect ? catSelect.value : 1);
  const altText = nameInput ? nameInput.value.trim() : 'Vista previa';

  previewBox.innerHTML = renderThumbMarkup(url, catCode, altText);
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

function updateClock() {
  const el = document.getElementById('vendor-clock');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

setInterval(updateClock, 1000);
updateClock();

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

async function fetchCategories() {
  try {
    const res = await fetch(`${API_BASE}/categories`);
    if (!res.ok) return;
    const categories = await res.json();
    allCategories = Array.isArray(categories) ? categories : [];
    const select = document.getElementById('prod-category');
    if (select && allCategories.length > 0) {
      select.innerHTML = allCategories
        .map(c => `<option value="${c.id}">${escapeHtml(c.nombre)}</option>`)
        .join('');
    }
  } catch (err) {
    console.error(err);
  }
}

async function fetchOrders() {
  if (!vendorToken) return;
  try {
    const res = await vendorFetch(`${API_BASE}/vendor/orders`);
    if (!res.ok) throw new Error('Error al consultar comandas');
    allOrders = await res.json();
    renderOrders();
  } catch (err) {
    console.error(err);
  }
}

async function fetchShiftSummary() {
  if (!vendorToken) return;
  try {
    const res = await vendorFetch(`${API_BASE}/vendor/shift-summary`);
    if (!res.ok) throw new Error('Error al consultar arqueo diario');
    shiftSummary = await res.json();
    renderCaja();
  } catch (err) {
    console.error(err);
  }
}

async function fetchProducts() {
  if (!vendorToken) return;
  try {
    const res = await vendorFetch(`${API_BASE}/vendor/products`);
    if (!res.ok) throw new Error('Error al consultar productos');
    allProducts = await res.json();
    renderProducts();
  } catch (err) {
    console.error(err);
    const container = document.getElementById('vendor-menu-grid');
    if (container && allProducts.length === 0) {
      container.innerHTML = '<div class="empty-products"><p>Error de conexión al cargar productos del catálogo.</p></div>';
    }
  }
}

function getNormalizedStatus(order) {
  const st = (order.estado || 'Pendiente').toLowerCase();
  if (st.includes('cancel')) return 'cancelada';
  if (st.includes('prep')) return 'preparacion';
  if (st.includes('list')) return 'lista';
  if (st.includes('comp') || st.includes('entr')) return 'completada';
  return 'pendiente';
}

function renderOrders() {
  const container = document.getElementById('vendor-orders-grid');
  const countBadge = document.getElementById('active-orders-count');
  if (!container) return;

  const activeCount = allOrders.filter(o => {
    const s = getNormalizedStatus(o);
    return s !== 'completada' && s !== 'cancelada';
  }).length;

  if (countBadge) {
    countBadge.textContent = activeCount;
  }

  let filtered = [...allOrders];
  if (currentFilter !== 'todas') {
    filtered = filtered.filter(o => getNormalizedStatus(o) === currentFilter);
  }

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-orders-state">
        <p>No hay comandas ${currentFilter !== 'todas' ? 'con estado: ' + escapeHtml(currentFilter) : 'registradas en esta cafetería'}.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(order => {
    const status = getNormalizedStatus(order);
    const isBeca = (order.cliente_tipo && order.cliente_tipo.toLowerCase().includes('beca')) || parseFloat(order.descuento || 0) > 0;
    const isProgramado = order.tipo_entrega === 'PROGRAMADA';
    const horaLabel = formatHoraEntrega(order.hora_entrega);
    const items = Array.isArray(order.items) ? order.items : [];
    const timeFormatted = new Date(order.creado_en).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let statusLabel = 'Pendiente';
    let statusClass = 'status-pendiente';
    let nextActionBtn = '';
    let secondaryActions = '';

    if (status === 'pendiente') {
      statusLabel = 'Pendiente';
      statusClass = 'status-pendiente';
      nextActionBtn = `<button type="button" class="btn-vendor-action btn-action-prep" data-order-id="${order.id}" data-next-status="En Preparación">Iniciar Preparación</button>`;
      secondaryActions = `<button type="button" class="btn-vendor-cancel-order" data-order-id="${order.id}" data-next-status="Cancelada" data-confirm="true" title="Cancelar orden">Cancelar</button>`;
    } else if (status === 'preparacion') {
      statusLabel = 'En Preparación';
      statusClass = 'status-preparacion';
      nextActionBtn = `<button type="button" class="btn-vendor-action btn-action-ready" data-order-id="${order.id}" data-next-status="Lista">Marcar Lista</button>`;
      secondaryActions = `
        <button type="button" class="btn-vendor-revert" data-order-id="${order.id}" data-next-status="Pendiente" title="Regresar a Pendiente">Volver</button>
        <button type="button" class="btn-vendor-cancel-order" data-order-id="${order.id}" data-next-status="Cancelada" data-confirm="true" title="Cancelar orden">Cancelar</button>
      `;
    } else if (status === 'lista') {
      statusLabel = 'Lista para Entrega';
      statusClass = 'status-lista';
      nextActionBtn = `<button type="button" class="btn-vendor-action btn-action-done" data-order-id="${order.id}" data-next-status="Completada">Entregar</button>`;
      secondaryActions = `
        <button type="button" class="btn-vendor-revert" data-order-id="${order.id}" data-next-status="En Preparación" title="Regresar a Preparación">Volver</button>
      `;
    } else if (status === 'cancelada') {
      statusLabel = 'Cancelada';
      statusClass = 'status-cancelada';
      nextActionBtn = `<span class="order-cancelled-text">Cancelada</span>`;
    } else {
      statusLabel = 'Completada';
      statusClass = 'status-completada';
      nextActionBtn = `<span class="order-finished-text">Entregada</span>`;
    }

    const folioText = order.folio || order.numero_orden;

    return `
      <article class="vendor-order-card ${statusClass}-border ${isProgramado && status !== 'completada' && status !== 'cancelada' ? 'is-scheduled-card' : ''}">
        <div class="vendor-order-header">
          <div>
            <span class="order-folio-badge">${escapeHtml(folioText)}</span>
            <span class="order-time-text">${escapeHtml(timeFormatted)}</span>
          </div>
          <span class="vendor-status-pill ${statusClass}">${statusLabel}</span>
        </div>

        <div class="vendor-delivery-badge-row">
          ${isProgramado
        ? `<span class="badge-scheduled">Programada · ${escapeHtml(horaLabel || 'Hora pactada')}</span>`
        : `<span class="badge-immediate">Entrega Inmediata</span>`
      }
          ${order.cliente_nombre ? `<span class="badge-client-name">${escapeHtml(order.cliente_nombre)}</span>` : ''}
        </div>

        <div class="vendor-client-meta">
          <span class="meta-tag ${isBeca ? 'meta-beca' : 'meta-general'}">${escapeHtml(order.cliente_tipo || 'General')}</span>
          <span class="meta-tag meta-payment">${escapeHtml(order.metodo_pago)}</span>
          ${order.cliente_matricula ? `<span class="meta-tag meta-matricula">ID: ${escapeHtml(order.cliente_matricula)}</span>` : ''}
        </div>

        ${order.notas ? `<div class="vendor-order-notes"><strong>Nota general:</strong> ${escapeHtml(order.notas)}</div>` : ''}

        <div class="vendor-order-items">
          ${items.map(it => {
        const mods = Array.isArray(it.modificadores) && it.modificadores.length > 0
          ? `<div class="vendor-item-mods">${it.modificadores.map(m => `<span class="mod-pill">${escapeHtml(m)}</span>`).join('')}</div>`
          : '';
        const itemNote = it.notas
          ? `<div class="vendor-item-note">Nota barra: ${escapeHtml(it.notas)}</div>`
          : '';
        return `
              <div class="vendor-item-line">
                <div class="vendor-item-main-desc">
                  <span class="vendor-item-qty">${it.cantidad}x</span>
                  <span class="vendor-item-name">${escapeHtml(it.nombre || it.nombre_producto)}</span>
                  ${mods}
                  ${itemNote}
                </div>
                <span class="vendor-item-price">$${(parseFloat(it.precio || it.precio_unitario || 0) * parseInt(it.cantidad || 1, 10)).toFixed(2)}</span>
              </div>
            `;
      }).join('')}
        </div>

        <div class="vendor-order-footer">
          <div class="vendor-total-box">
            <span class="vendor-total-label">Total</span>
            <span class="vendor-total-val">$${parseFloat(order.total).toFixed(2)}</span>
          </div>
          <div class="vendor-action-wrap">
            ${secondaryActions}
            ${nextActionBtn}
          </div>
        </div>
      </article>
    `;
  }).join('');
}

async function changeOrderStatus(orderId, newStatus, triggerBtn = null) {
  if (triggerBtn) triggerBtn.disabled = true;
  try {
    const res = await vendorFetch(`${API_BASE}/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado: newStatus })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'No se pudo actualizar el estado');
    showToast(`Orden actualizada: ${newStatus}`);
    await Promise.all([fetchOrders(), fetchShiftSummary()]);
  } catch (err) {
    if (err.message !== 'Sesión expirada') {
      showToast(err.message || 'Error al cambiar estado de orden');
    }
    if (triggerBtn) triggerBtn.disabled = false;
  }
}

function renderProducts() {
  const container = document.getElementById('vendor-menu-grid');
  const searchInput = document.getElementById('menu-search-input');
  if (!container) return;

  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

  let list = [...allProducts];

  if (selectedMenuCategory === 'especialidades') {
    list = list.filter(p => Boolean(p.es_especialidad));
  } else if (selectedMenuCategory !== 'todos') {
    list = list.filter(p => p.categoria === selectedMenuCategory);
  }

  if (query) {
    list = list.filter(p =>
      p.nombre.toLowerCase().includes(query) ||
      (p.descripcion && p.descripcion.toLowerCase().includes(query)) ||
      (p.categoria && p.categoria.toLowerCase().includes(query))
    );
  }

  if (list.length === 0) {
    container.innerHTML = `
      <div class="empty-products">
        <p>No se encontraron productos en esta categoría o búsqueda.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = list.map(prod => `
    <div class="vendor-product-card ${prod.disponible ? 'is-available' : 'is-unavailable'}">
      <div class="vendor-prod-top-row">
        <div class="vendor-prod-thumb">
          ${renderThumbMarkup(prod.imagen_url, prod.categoria, prod.nombre)}
        </div>
        <div class="vendor-prod-info">
          <div class="vendor-prod-header">
            <div class="product-badges-row">
              <span class="badge ${escapeHtml(prod.badge_class || 'badge-cafe')}">${escapeHtml(prod.categoria_nombre || prod.categoria || 'Menú')}</span>
              ${prod.es_especialidad ? '<span class="badge badge-especialidad">Especialidad</span>' : ''}
            </div>
            <span class="vendor-prod-price">$${parseFloat(prod.precio).toFixed(2)}</span>
          </div>
          <h4 class="vendor-prod-name">${escapeHtml(prod.nombre)}</h4>
          <p class="product-desc">${escapeHtml(prod.descripcion || '')}</p>
        </div>
      </div>
      <div class="vendor-prod-bottom-bar">
        <button
          type="button"
          class="btn-toggle-availability ${prod.disponible ? 'btn-is-on' : 'btn-is-off'}"
          data-prod-action="toggle"
          data-prod-id="${prod.id}"
          title="Cambiar disponibilidad en tienda"
        >
          ${prod.disponible ? 'Disponible' : 'Agotado'}
        </button>
        <div class="vendor-crud-btns">
          <button type="button" class="btn-vendor-edit" data-prod-action="edit" data-prod-id="${prod.id}" title="Editar producto">${VENDOR_SVGS.edit}<span>Editar</span></button>
          <button type="button" class="btn-vendor-delete" data-prod-action="delete" data-prod-id="${prod.id}" title="Eliminar producto" aria-label="Eliminar producto">${VENDOR_SVGS.trash}</button>
        </div>
      </div>
    </div>
  `).join('');
}

async function toggleProductStock(productId, triggerBtn = null) {
  if (triggerBtn) triggerBtn.disabled = true;
  try {
    const res = await vendorFetch(`${API_BASE}/products/${productId}/toggle`, {
      method: 'PATCH'
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Error al actualizar disponibilidad');
    showToast(data.product.disponible ? 'Producto disponible' : 'Producto marcado como agotado');
    fetchProducts();
  } catch (err) {
    if (err.message !== 'Sesión expirada') {
      showToast(err.message || 'Error al modificar producto');
    }
    if (triggerBtn) triggerBtn.disabled = false;
  }
}

function openNewProductModal() {
  const modal = document.getElementById('product-modal');
  const title = document.getElementById('modal-product-title');
  const form = document.getElementById('product-form');
  const fileInput = document.getElementById('prod-image-file');
  if (!modal || !form) return;

  title.textContent = 'Agregar Producto al Catálogo';
  form.reset();
  uploadedImageDataUrl = '';
  if (fileInput) fileInput.value = '';
  document.getElementById('prod-id').value = '';
  document.getElementById('prod-image-url').value = '';
  document.getElementById('prod-especialidad').checked = false;
  document.getElementById('prod-disponible').checked = true;
  updateImageControlsVisibility('');
  updateModalImagePreview();
  modal.classList.add('active');
}

function openEditProductModal(productId) {
  const prod = allProducts.find(p => p.id === productId);
  if (!prod) return;

  const modal = document.getElementById('product-modal');
  const title = document.getElementById('modal-product-title');
  const fileInput = document.getElementById('prod-image-file');
  if (!modal) return;

  title.textContent = 'Editar Producto';
  if (fileInput) fileInput.value = '';
  const rawImg = prod.imagen_url ? String(prod.imagen_url).trim() : '';
  if (rawImg.startsWith('data:image/')) {
    uploadedImageDataUrl = rawImg;
    document.getElementById('prod-image-url').value = '';
    updateImageControlsVisibility('Imagen local cargada');
  } else {
    uploadedImageDataUrl = '';
    document.getElementById('prod-image-url').value = rawImg;
    updateImageControlsVisibility('');
  }

  document.getElementById('prod-id').value = prod.id;
  document.getElementById('prod-name').value = prod.nombre;
  document.getElementById('prod-category').value = prod.categoria_id || 1;
  document.getElementById('prod-price').value = prod.precio;
  document.getElementById('prod-desc').value = prod.descripcion || '';
  document.getElementById('prod-especialidad').checked = Boolean(prod.es_especialidad);
  document.getElementById('prod-disponible').checked = prod.disponible;

  updateModalImagePreview();
  modal.classList.add('active');
}

function closeProductModal() {
  const modal = document.getElementById('product-modal');
  if (modal) modal.classList.remove('active');
}

async function handleProductFormSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('prod-id').value;
  const nombre = document.getElementById('prod-name').value.trim();
  const categoria_id = parseInt(document.getElementById('prod-category').value, 10);
  const precio = parseFloat(document.getElementById('prod-price').value);
  const imagen_url = uploadedImageDataUrl || document.getElementById('prod-image-url').value.trim();
  const descripcion = document.getElementById('prod-desc').value.trim();
  const es_especialidad = document.getElementById('prod-especialidad').checked;
  const disponible = document.getElementById('prod-disponible').checked;

  if (!nombre || isNaN(precio) || precio < 0) {
    showToast('Por favor completa nombre y un precio válido (>= 0)');
    return;
  }

  const payload = { nombre, categoria_id, precio, descripcion, disponible, es_especialidad, imagen_url };

  try {
    let res;
    if (id) {
      res = await vendorFetch(`${API_BASE}/products/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      res = await vendorFetch(`${API_BASE}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Error al guardar el producto');

    showToast(id ? 'Producto actualizado correctamente' : 'Producto agregado al catálogo');
    closeProductModal();
    fetchProducts();
  } catch (err) {
    if (err.message !== 'Sesión expirada') {
      showToast(err.message || 'No se pudo guardar el producto');
    }
  }
}

async function handleDeleteProduct(productId) {
  const prod = allProducts.find(p => p.id === productId);
  const name = prod ? prod.nombre : `#${productId}`;
  if (!confirm(`¿Deseas eliminar permanentemente "${name}" del catálogo de esta cafetería?`)) return;

  try {
    const res = await vendorFetch(`${API_BASE}/products/${productId}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Error al eliminar');

    showToast(`Producto "${name}" eliminado`);
    fetchProducts();
  } catch (err) {
    if (err.message !== 'Sesión expirada') {
      showToast(err.message || 'No se pudo eliminar el producto');
    }
  }
}

function renderCaja() {
  const totalVentasEl = document.getElementById('caja-total-ventas');
  const totalOrdenesEl = document.getElementById('caja-total-ordenes');
  const totalBecasEl = document.getElementById('caja-total-becas');
  const totalDescEl = document.getElementById('caja-total-descuentos');
  const shiftDateEl = document.getElementById('caja-shift-date');
  const metaInmEl = document.getElementById('caja-meta-inmediatas');
  const metaProgEl = document.getElementById('caja-meta-programadas');
  const metaCancEl = document.getElementById('caja-meta-canceladas');
  const methodsListEl = document.getElementById('caja-methods-list');

  if (!shiftSummary) return;

  const branchLabel = vendorCafeteria ? ` · ${vendorCafeteria.nombre}` : '';
  if (shiftDateEl) {
    shiftDateEl.textContent = `Corte del día ${shiftSummary.fecha}${branchLabel} (hora local, excluye canceladas)`;
  }
  if (totalVentasEl) totalVentasEl.textContent = `$${shiftSummary.total_ventas}`;
  if (totalOrdenesEl) totalOrdenesEl.textContent = shiftSummary.total_ordenes;
  if (totalBecasEl) totalBecasEl.textContent = shiftSummary.total_becas;
  if (totalDescEl) totalDescEl.textContent = `$${shiftSummary.total_descuentos} en descuentos`;
  if (metaInmEl) metaInmEl.textContent = `Inmediatas: ${shiftSummary.ordenes_inmediatas}`;
  if (metaProgEl) metaProgEl.textContent = `Programadas: ${shiftSummary.ordenes_programadas}`;
  if (metaCancEl) metaCancEl.textContent = `Canceladas: ${shiftSummary.ordenes_canceladas}`;

  if (!methodsListEl) return;

  const metodos = Array.isArray(shiftSummary.metodos) ? shiftSummary.metodos : [];
  if (metodos.length === 0) {
    methodsListEl.innerHTML = '<div class="empty-orders-state"><p>No se han registrado cobros hoy en esta cafetería.</p></div>';
    return;
  }

  methodsListEl.innerHTML = metodos.map(m => `
    <div class="caja-method-row">
      <div class="caja-method-info">
        <span class="caja-method-name">${escapeHtml(m.metodo)}</span>
        <span class="caja-method-count">${m.count} ${m.count === 1 ? 'transacción' : 'transacciones'}</span>
      </div>
      <span class="caja-method-amount">$${m.total}</span>
    </div>
  `).join('');
}

async function fetchPadronStudents() {
  if (!vendorToken) return;
  try {
    const res = await vendorFetch(`${API_BASE}/admin/padron`);
    if (!res.ok) throw new Error('Error al consultar padrón');
    const data = await res.json();
    allPadronStudents = Array.isArray(data.students) ? data.students : [];
    renderPadronTable();
  } catch (err) {
    console.error(err);
  }
}

function renderPadronTable() {
  const wrap = document.getElementById('vendor-padron-table-wrap');
  const countEl = document.getElementById('padron-total-count');
  const searchInput = document.getElementById('padron-search-input');
  if (!wrap) return;

  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  let list = [...allPadronStudents];
  if (query) {
    list = list.filter(s =>
      s.numero_control.toLowerCase().includes(query) ||
      s.nombre_completo.toLowerCase().includes(query) ||
      (s.carrera && s.carrera.toLowerCase().includes(query))
    );
  }

  if (countEl) {
    countEl.textContent = `${list.length} ${list.length === 1 ? 'alumno' : 'alumnos'}`;
  }

  if (list.length === 0) {
    wrap.innerHTML = '<div class="empty-orders-state"><p>No hay estudiantes que coincidan con el filtro.</p></div>';
    return;
  }

  wrap.innerHTML = `
    <table class="orders-table">
      <thead>
        <tr>
          <th>No. Control</th>
          <th>Nombre Completo</th>
          <th>Carrera</th>
          <th>Beca</th>
          <th>Pony Puntos</th>
          <th>Perfil</th>
        </tr>
      </thead>
      <tbody>
        ${list.map(st => `
          <tr>
            <td><span class="order-folio-badge">${escapeHtml(st.numero_control)}</span></td>
            <td><strong>${escapeHtml(st.nombre_completo)}</strong></td>
            <td>${escapeHtml(st.carrera || 'IT Morelia')}</td>
            <td>
              <span class="meta-tag ${st.tiene_beca ? 'meta-beca' : 'meta-general'}">
                ${st.tiene_beca ? (st.beca_disponible_hoy ? 'Beca Activa' : 'Usada Hoy') : 'Sin Beca'}
              </span>
            </td>
            <td class="order-price">${parseInt(st.pony_puntos || 0, 10)} pts</td>
            <td>
              <span class="vendor-status-pill ${st.tiene_perfil ? 'status-lista' : 'status-pendiente'}">
                ${st.tiene_perfil ? 'Activado' : 'Pendiente'}
              </span>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

async function handlePadronFormSubmit(e) {
  e.preventDefault();
  const controlEl = document.getElementById('padron-control');
  const nombreEl = document.getElementById('padron-nombre');
  const carreraEl = document.getElementById('padron-carrera');
  const puntosEl = document.getElementById('padron-puntos');
  const becaEl = document.getElementById('padron-beca');
  const saveBtn = document.getElementById('btn-save-padron');

  const payload = {
    numero_control: controlEl ? controlEl.value.trim().toUpperCase() : '',
    nombre_completo: nombreEl ? nombreEl.value.trim() : '',
    carrera: carreraEl ? carreraEl.value.trim() : '',
    pony_puntos: puntosEl ? Math.max(0, parseInt(puntosEl.value, 10) || 0) : 0,
    tiene_beca: becaEl ? becaEl.checked : false
  };

  if (!payload.numero_control || !payload.nombre_completo) {
    showToast('Número de Control y Nombre Completo son obligatorios');
    return;
  }

  if (saveBtn) saveBtn.disabled = true;
  try {
    const res = await vendorFetch(`${API_BASE}/admin/padron`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'No se pudo registrar el alumno');
    }
    showToast(`Alumno ${data.student.numero_control} agregado al padrón`);
    e.target.reset();
    if (puntosEl) puntosEl.value = '0';
    await fetchPadronStudents();
  } catch (err) {
    if (err.message !== 'Sesión expirada') {
      showToast(err.message || 'Error al guardar alumno');
    }
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

function setupVendorTabs() {
  const loginForm = document.getElementById('vendor-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', handleVendorLoginSubmit);
  }

  const logoutBtn = document.getElementById('btn-vendor-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleVendorLogout);
  }

  const ordersGrid = document.getElementById('vendor-orders-grid');
  if (ordersGrid) {
    ordersGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-order-id][data-next-status]');
      if (!btn) return;
      const orderId = parseInt(btn.dataset.orderId, 10);
      const nextStatus = btn.dataset.nextStatus;
      if (btn.dataset.confirm === 'true') {
        if (!confirm('¿Confirmas cancelar esta orden? No se contará en las ventas del turno.')) return;
      }
      changeOrderStatus(orderId, nextStatus, btn);
    });
  }

  const menuGrid = document.getElementById('vendor-menu-grid');
  if (menuGrid) {
    menuGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-prod-action][data-prod-id]');
      if (!btn) return;
      const action = btn.dataset.prodAction;
      const prodId = parseInt(btn.dataset.prodId, 10);
      if (action === 'toggle') toggleProductStock(prodId, btn);
      else if (action === 'edit') openEditProductModal(prodId);
      else if (action === 'delete') handleDeleteProduct(prodId);
    });
  }

  const tabButtons = document.querySelectorAll('.vendor-nav-tabs .vendor-tab-btn');
  const tabContents = document.querySelectorAll('.vendor-tab-content');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      activeTab = btn.dataset.tab;
      const target = document.getElementById(`tab-${activeTab}`);
      if (target) target.classList.add('active');

      if (activeTab === 'menu') {
        renderProducts();
        fetchProducts();
      } else if (activeTab === 'caja') {
        fetchShiftSummary();
      } else if (activeTab === 'padron') {
        renderPadronTable();
        fetchPadronStudents();
      } else if (activeTab === 'comandas') {
        renderOrders();
        fetchOrders();
      }
    });
  });

  const filterButtons = document.querySelectorAll('.order-filter-group .btn-filter-status');
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.status;
      renderOrders();
    });
  });

  const categoryButtons = document.querySelectorAll('.vendor-category-nav .btn-category');
  categoryButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      categoryButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedMenuCategory = btn.dataset.category || 'todos';
      renderProducts();
    });
  });

  const btnRefresh = document.getElementById('btn-manual-refresh');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', () => {
      if (activeTab === 'menu') {
        fetchProducts();
      } else if (activeTab === 'caja') {
        fetchShiftSummary();
      } else {
        fetchOrders();
      }
      showToast('Datos actualizados');
    });
  }

  const btnRefreshCaja = document.getElementById('btn-refresh-caja');
  if (btnRefreshCaja) {
    btnRefreshCaja.addEventListener('click', () => {
      fetchShiftSummary();
      showToast('Arqueo actualizado');
    });
  }

  const btnRefreshPadron = document.getElementById('btn-refresh-padron');
  if (btnRefreshPadron) {
    btnRefreshPadron.addEventListener('click', () => {
      fetchPadronStudents();
      showToast('Padrón actualizado');
    });
  }

  const padronSearch = document.getElementById('padron-search-input');
  if (padronSearch) {
    padronSearch.addEventListener('input', () => {
      renderPadronTable();
    });
  }

  const padronForm = document.getElementById('padron-create-form');
  if (padronForm) {
    padronForm.addEventListener('submit', handlePadronFormSubmit);
  }

  const searchInput = document.getElementById('menu-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      renderProducts();
    });
  }

  const prodImageInput = document.getElementById('prod-image-url');
  const prodImageFile = document.getElementById('prod-image-file');
  const btnSelectFile = document.getElementById('btn-select-image-file');
  const btnClearImage = document.getElementById('btn-clear-image');
  const prodCatSelect = document.getElementById('prod-category');

  if (btnSelectFile && prodImageFile) {
    btnSelectFile.addEventListener('click', () => {
      prodImageFile.click();
    });
  }

  if (prodImageFile) {
    prodImageFile.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast('Selecciona un archivo de imagen válido');
        prodImageFile.value = '';
        return;
      }
      try {
        const compressed = await compressImageFileToDataUrl(file, 400, 0.8);
        uploadedImageDataUrl = compressed;
        if (prodImageInput) prodImageInput.value = '';
        const approxKb = Math.max(1, Math.round((compressed.length * 3) / 4 / 1024));
        updateImageControlsVisibility(`${file.name} (${approxKb} KB)`);
        updateModalImagePreview();
      } catch (err) {
        showToast(err.message || 'No se pudo procesar la imagen');
      }
    });
  }

  if (btnClearImage) {
    btnClearImage.addEventListener('click', () => {
      uploadedImageDataUrl = '';
      if (prodImageFile) prodImageFile.value = '';
      if (prodImageInput) prodImageInput.value = '';
      updateImageControlsVisibility('');
      updateModalImagePreview();
    });
  }

  if (prodImageInput) {
    prodImageInput.addEventListener('input', () => {
      if (prodImageInput.value.trim()) {
        uploadedImageDataUrl = '';
        if (prodImageFile) prodImageFile.value = '';
      }
      updateImageControlsVisibility('');
      updateModalImagePreview();
    });
  }
  if (prodCatSelect) {
    prodCatSelect.addEventListener('change', updateModalImagePreview);
  }

  const btnNewProd = document.getElementById('btn-open-new-product');
  if (btnNewProd) {
    btnNewProd.addEventListener('click', openNewProductModal);
  }

  const btnCloseModal = document.getElementById('btn-close-product-modal');
  if (btnCloseModal) {
    btnCloseModal.addEventListener('click', closeProductModal);
  }

  const btnCancelModal = document.getElementById('btn-cancel-product');
  if (btnCancelModal) {
    btnCancelModal.addEventListener('click', closeProductModal);
  }

  const prodForm = document.getElementById('product-form');
  if (prodForm) {
    prodForm.addEventListener('submit', handleProductFormSubmit);
  }

  const modalOverlay = document.getElementById('product-modal');
  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeProductModal();
    });
  }
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeProductModal();
  }
});

document.addEventListener('DOMContentLoaded', async () => {
  setupVendorTabs();
  await loadLoginCafeterias();
  await restoreVendorSession();
});
