const API_BASE = '/api';
const ADMIN_SESSION_KEY = 'ponycafe_admin_session';

const ADMIN_SVGS = {
  edit: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4Z"/></svg>',
  trash: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  cafe: '<svg class="icon-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/></svg>'
};

let adminToken = null;
let allBranches = [];
let allPadron = [];
let activeAdminTab = 'sucursales';
let uploadedBranchImageDataUrl = '';

function escapeHtml(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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
  }, 2400);
}

function getSavedAdminToken() {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) || null;
  } catch {
    return null;
  }
}

function saveAdminToken(token) {
  adminToken = token || null;
  try {
    if (token) sessionStorage.setItem(ADMIN_SESSION_KEY, token);
    else sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {}
}

function showAdminLockScreen(errorMsg = '') {
  const lockScreen = document.getElementById('admin-lock-screen');
  const workspace = document.getElementById('admin-workspace');
  const pinInput = document.getElementById('admin-login-pin');
  const errEl = document.getElementById('admin-login-error');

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

function showAdminWorkspace() {
  const lockScreen = document.getElementById('admin-lock-screen');
  const workspace = document.getElementById('admin-workspace');
  if (lockScreen) lockScreen.style.display = 'none';
  if (workspace) workspace.style.display = 'block';

  fetchAdminBranches();
  fetchAdminPadron();
}

async function adminFetch(url, options = {}) {
  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${adminToken || ''}`
  };
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) {
    saveAdminToken(null);
    showAdminLockScreen('Tu sesión administrativa expiró. Ingresa nuevamente.');
    throw new Error('Sesión expirada');
  }
  return res;
}

async function handleAdminLogin(e) {
  e.preventDefault();
  const pinInput = document.getElementById('admin-login-pin');
  const errEl = document.getElementById('admin-login-error');
  const btn = document.getElementById('btn-admin-login');
  const pin = pinInput ? pinInput.value.trim() : '';

  if (!pin) return;
  if (errEl) errEl.style.display = 'none';
  if (btn) btn.disabled = true;

  try {
    const res = await fetch(`${API_BASE}/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      if (errEl) {
        errEl.textContent = data.error || 'PIN de administrador incorrecto.';
        errEl.style.display = 'block';
      }
      if (pinInput) {
        pinInput.value = '';
        pinInput.focus();
      }
      return;
    }
    saveAdminToken(data.token);
    showToast('Sesión de administrador iniciada');
    showAdminWorkspace();
  } catch {
    if (errEl) {
      errEl.textContent = 'Error de conexión con el servidor.';
      errEl.style.display = 'block';
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function handleAdminLogout() {
  if (!confirm('¿Deseas cerrar la sesión administrativa?')) return;
  try {
    if (adminToken) {
      await fetch(`${API_BASE}/admin/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
    }
  } catch {}
  saveAdminToken(null);
  allBranches = [];
  allPadron = [];
  showAdminLockScreen();
  showToast('Sesión cerrada');
}

async function restoreAdminSession() {
  const token = getSavedAdminToken();
  if (!token) {
    showAdminLockScreen();
    return;
  }
  adminToken = token;
  try {
    const res = await fetch(`${API_BASE}/admin/session`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      saveAdminToken(null);
      showAdminLockScreen();
      return;
    }
    showAdminWorkspace();
  } catch {
    saveAdminToken(null);
    showAdminLockScreen();
  }
}

function slugifyCode(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

function compressBranchImageToDataUrl(file, maxSize = 800, quality = 0.8) {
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

        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderBranchThumbMarkup(imageUrl, altText) {
  const cleanUrl = imageUrl ? String(imageUrl).trim() : '';
  const fallbackHtml = `<div class="branch-thumb-fallback" ${cleanUrl ? 'style="display:none;"' : ''}>${ADMIN_SVGS.cafe}</div>`;
  if (cleanUrl) {
    return `
      <img
        src="${escapeHtml(cleanUrl)}"
        alt="${escapeHtml(altText || 'Sucursal')}"
        class="branch-thumb-img"
        loading="lazy"
        onerror="this.style.display='none';if(this.nextElementSibling){this.nextElementSibling.style.display='flex';}"
      >
      ${fallbackHtml}
    `;
  }
  return fallbackHtml;
}

function updateBranchImageControls(statusText = '') {
  const clearBtn = document.getElementById('btn-clear-branch-image');
  const statusEl = document.getElementById('branch-image-file-status');
  const urlInput = document.getElementById('branch-image-url');
  const hasImage = Boolean(uploadedBranchImageDataUrl || (urlInput && urlInput.value.trim()));

  if (clearBtn) clearBtn.style.display = hasImage ? 'inline-flex' : 'none';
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

function updateBranchImagePreview() {
  const previewBox = document.getElementById('branch-image-preview');
  const urlInput = document.getElementById('branch-image-url');
  const nameInput = document.getElementById('branch-name');
  if (!previewBox) return;

  const url = uploadedBranchImageDataUrl || (urlInput ? urlInput.value.trim() : '');
  const alt = nameInput ? nameInput.value.trim() : 'Vista previa sucursal';
  previewBox.innerHTML = renderBranchThumbMarkup(url, alt);
}

async function fetchAdminBranches() {
  if (!adminToken) return;
  try {
    const res = await adminFetch(`${API_BASE}/admin/cafeterias`);
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Error al cargar sucursales');
    allBranches = Array.isArray(data.cafeterias) ? data.cafeterias : [];
    renderBranchesTable();
  } catch (err) {
    if (err.message !== 'Sesión expirada') console.error(err);
  }
}

function renderBranchesTable() {
  const wrap = document.getElementById('admin-branches-wrap');
  const countBadge = document.getElementById('admin-branches-count');
  const summaryBadge = document.getElementById('branches-summary-badge');

  if (countBadge) countBadge.textContent = String(allBranches.length);
  if (summaryBadge) {
    const activeCount = allBranches.filter(b => b.activa).length;
    summaryBadge.textContent = `${activeCount} activas / ${allBranches.length} total`;
  }
  if (!wrap) return;

  if (allBranches.length === 0) {
    wrap.innerHTML = '<div class="empty-orders-state"><p>No hay sucursales registradas.</p></div>';
    return;
  }

  wrap.innerHTML = `
    <table class="orders-table">
      <thead>
        <tr>
          <th>Sucursal</th>
          <th>Código</th>
          <th>PIN</th>
          <th>Estado</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        ${allBranches.map(b => `
          <tr>
            <td>
              <div class="admin-branch-cell">
                <div class="admin-branch-thumb">${renderBranchThumbMarkup(b.imagen_url, b.nombre)}</div>
                <div>
                  <strong>${escapeHtml(b.nombre)}</strong>
                  ${b.ubicacion ? `<div class="admin-cell-sub">${escapeHtml(b.ubicacion)}</div>` : ''}
                </div>
              </div>
            </td>
            <td><span class="order-folio-badge">${escapeHtml(b.codigo)}</span></td>
            <td class="order-price tabular">${escapeHtml(b.pin_acceso)}</td>
            <td>
              <span class="vendor-status-pill ${b.activa ? 'status-lista' : 'status-cancelada'}">
                ${b.activa ? 'Activa' : 'Inactiva'}
              </span>
            </td>
            <td>
              <div class="admin-row-actions">
                <button type="button" class="btn-vendor-edit" data-branch-action="edit" data-branch-id="${b.id}" title="Editar sucursal">${ADMIN_SVGS.edit}<span>Editar</span></button>
                <button type="button" class="btn-admin-toggle ${b.activa ? 'is-off-action' : 'is-on-action'}" data-branch-action="toggle" data-branch-id="${b.id}">
                  ${b.activa ? 'Desactivar' : 'Activar'}
                </button>
              </div>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function resetBranchForm() {
  const form = document.getElementById('branch-form');
  const fileInput = document.getElementById('branch-image-file');
  if (form) form.reset();
  uploadedBranchImageDataUrl = '';
  if (fileInput) fileInput.value = '';
  document.getElementById('branch-edit-id').value = '';
  document.getElementById('branch-code').disabled = false;
  document.getElementById('branch-image-url').value = '';
  document.getElementById('branch-active').checked = true;
  document.getElementById('branch-form-title').textContent = 'Nueva Sucursal';
  document.getElementById('btn-save-branch').textContent = 'Guardar Sucursal';
  document.getElementById('btn-cancel-branch-edit').style.display = 'none';
  updateBranchImageControls('');
  updateBranchImagePreview();
}

function loadBranchIntoForm(branchId) {
  const branch = allBranches.find(b => b.id === branchId);
  const fileInput = document.getElementById('branch-image-file');
  if (!branch) return;

  if (fileInput) fileInput.value = '';
  const rawImg = branch.imagen_url ? String(branch.imagen_url).trim() : '';
  if (rawImg.startsWith('data:image/')) {
    uploadedBranchImageDataUrl = rawImg;
    document.getElementById('branch-image-url').value = '';
    updateBranchImageControls('Imagen local cargada');
  } else {
    uploadedBranchImageDataUrl = '';
    document.getElementById('branch-image-url').value = rawImg;
    updateBranchImageControls('');
  }

  document.getElementById('branch-edit-id').value = String(branch.id);
  document.getElementById('branch-name').value = branch.nombre || '';
  document.getElementById('branch-code').value = branch.codigo || '';
  document.getElementById('branch-code').disabled = true;
  document.getElementById('branch-location').value = branch.ubicacion || '';
  document.getElementById('branch-pin').value = branch.pin_acceso || '';
  document.getElementById('branch-active').checked = Boolean(branch.activa);
  document.getElementById('branch-form-title').textContent = `Editando · ${branch.nombre}`;
  document.getElementById('btn-save-branch').textContent = 'Actualizar Sucursal';
  document.getElementById('btn-cancel-branch-edit').style.display = 'inline-flex';
  updateBranchImagePreview();
  document.getElementById('branch-name').focus();
}

async function handleBranchSubmit(e) {
  e.preventDefault();
  const editId = document.getElementById('branch-edit-id').value;
  const nombre = document.getElementById('branch-name').value.trim();
  const codigo = document.getElementById('branch-code').value.trim();
  const ubicacion = document.getElementById('branch-location').value.trim();
  const pin_acceso = document.getElementById('branch-pin').value.trim();
  const imagen_url = uploadedBranchImageDataUrl || document.getElementById('branch-image-url').value.trim();
  const activa = document.getElementById('branch-active').checked;
  const saveBtn = document.getElementById('btn-save-branch');

  if (!/^\d{4}$/.test(pin_acceso)) {
    showToast('El PIN de barra debe tener exactamente 4 dígitos numéricos');
    return;
  }

  if (saveBtn) saveBtn.disabled = true;
  try {
    const url = editId ? `${API_BASE}/admin/cafeterias/${editId}` : `${API_BASE}/admin/cafeterias`;
    const method = editId ? 'PUT' : 'POST';
    const payload = editId
      ? { nombre, ubicacion, pin_acceso, imagen_url, activa }
      : { nombre, codigo, ubicacion, pin_acceso, imagen_url, activa };

    const res = await adminFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'No se pudo guardar la sucursal');
    }
    showToast(editId ? 'Sucursal actualizada' : 'Sucursal registrada');
    resetBranchForm();
    await fetchAdminBranches();
  } catch (err) {
    if (err.message !== 'Sesión expirada') {
      showToast(err.message || 'Error al guardar sucursal');
    }
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

async function toggleBranchActive(branchId) {
  const branch = allBranches.find(b => b.id === branchId);
  if (!branch) return;
  try {
    const res = await adminFetch(`${API_BASE}/admin/cafeterias/${branchId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activa: !branch.activa })
    });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'No se pudo cambiar el estado');
    showToast(data.cafeteria.activa ? 'Sucursal activada' : 'Sucursal desactivada');
    await fetchAdminBranches();
  } catch (err) {
    if (err.message !== 'Sesión expirada') {
      showToast(err.message || 'Error al cambiar estado');
    }
  }
}

function syncPadronRoleLabels() {
  const roleSelect = document.getElementById('padron-tipo');
  const ctrlLabel = document.getElementById('padron-control-label');
  const ctrlInput = document.getElementById('padron-control');
  const careerLabel = document.getElementById('padron-carrera-label');
  const careerInput = document.getElementById('padron-carrera');
  if (!roleSelect) return;

  const isProf = roleSelect.value === 'Profesor';
  if (ctrlLabel) ctrlLabel.textContent = isProf ? 'Tarjeta de Empleado' : 'Número de Control';
  if (ctrlInput) ctrlInput.placeholder = isProf ? 'Ej. EMP-1042' : 'Ej. 22120999';
  if (careerLabel) careerLabel.textContent = isProf ? 'Departamento / Academia' : 'Carrera';
  if (careerInput) careerInput.placeholder = isProf ? 'Ej. Depto. Sistemas y Computación' : 'Ej. Ingeniería en Sistemas Computacionales';
}

async function fetchAdminPadron() {
  if (!adminToken) return;
  try {
    const res = await adminFetch(`${API_BASE}/admin/padron`);
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Error al cargar padrón');
    allPadron = Array.isArray(data.students) ? data.students : [];
    renderAdminPadronTable();
  } catch (err) {
    if (err.message !== 'Sesión expirada') console.error(err);
  }
}

function renderAdminPadronTable() {
  const wrap = document.getElementById('admin-padron-wrap');
  const countTab = document.getElementById('admin-padron-count');
  const summaryBadge = document.getElementById('admin-padron-summary');
  const searchEl = document.getElementById('admin-padron-search');
  const roleEl = document.getElementById('padron-role-filter');

  if (countTab) countTab.textContent = String(allPadron.length);
  if (!wrap) return;

  const query = searchEl ? searchEl.value.trim().toLowerCase() : '';
  const roleFilter = roleEl ? roleEl.value : 'todos';

  let list = [...allPadron];
  if (roleFilter !== 'todos') {
    list = list.filter(m => (m.tipo || 'Alumno') === roleFilter);
  }
  if (query) {
    list = list.filter(m =>
      m.numero_control.toLowerCase().includes(query) ||
      m.nombre_completo.toLowerCase().includes(query) ||
      (m.carrera && m.carrera.toLowerCase().includes(query)) ||
      ((m.tipo || 'Alumno').toLowerCase().includes(query))
    );
  }

  if (summaryBadge) {
    summaryBadge.textContent = `${list.length} ${list.length === 1 ? 'registro' : 'registros'}`;
  }

  if (list.length === 0) {
    wrap.innerHTML = '<div class="empty-orders-state"><p>No hay miembros registrados que coincidan con el filtro.</p></div>';
    return;
  }

  wrap.innerHTML = `
    <table class="orders-table">
      <thead>
        <tr>
          <th>Control / Tarjeta</th>
          <th>Rol</th>
          <th>Nombre y Adscripción</th>
          <th>Beca</th>
          <th>Pony Puntos</th>
          <th>Estado</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        ${list.map(st => {
          const rol = st.tipo || 'Alumno';
          return `
            <tr>
              <td><span class="order-folio-badge">${escapeHtml(st.numero_control)}</span></td>
              <td><span class="meta-tag ${rol === 'Profesor' ? 'meta-payment' : 'meta-general'}">${escapeHtml(rol)}</span></td>
              <td>
                <strong>${escapeHtml(st.nombre_completo)}</strong>
                <div class="admin-cell-sub">${escapeHtml(st.carrera || 'IT Morelia')}</div>
              </td>
              <td>
                <span class="meta-tag ${st.tiene_beca ? 'meta-beca' : 'meta-general'}">
                  ${st.tiene_beca ? (st.beca_disponible_hoy ? 'Beca 20%' : 'Usada Hoy') : 'Sin Beca'}
                </span>
              </td>
              <td class="order-price tabular">${parseInt(st.pony_puntos || 0, 10)} pts</td>
              <td>
                <span class="vendor-status-pill ${!st.activo ? 'status-cancelada' : (st.tiene_perfil ? 'status-lista' : 'status-pendiente')}">
                  ${!st.activo ? 'Inactivo' : (st.tiene_perfil ? 'Perfil Activo' : 'Sin Activar')}
                </span>
              </td>
              <td>
                <div class="admin-row-actions">
                  <button type="button" class="btn-vendor-edit" data-padron-action="edit" data-control="${escapeHtml(st.numero_control)}" title="Editar miembro">${ADMIN_SVGS.edit}<span>Editar</span></button>
                  <button type="button" class="btn-vendor-delete" data-padron-action="delete" data-control="${escapeHtml(st.numero_control)}" title="Eliminar del padrón" aria-label="Eliminar del padrón">${ADMIN_SVGS.trash}</button>
                </div>
              </td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;
}

function resetPadronForm() {
  const form = document.getElementById('admin-padron-form');
  if (form) form.reset();
  document.getElementById('padron-edit-control').value = '';
  document.getElementById('padron-control').disabled = false;
  document.getElementById('padron-tipo').value = 'Alumno';
  document.getElementById('padron-puntos').value = '0';
  document.getElementById('padron-beca').checked = false;
  document.getElementById('padron-activo').checked = true;
  document.getElementById('padron-activo-wrap').style.display = 'none';
  document.getElementById('padron-form-title').textContent = 'Alta en Padrón';
  document.getElementById('btn-save-padron').textContent = 'Registrar en Padrón';
  document.getElementById('btn-cancel-padron-edit').style.display = 'none';
  syncPadronRoleLabels();
}

function loadPadronIntoForm(control) {
  const member = allPadron.find(m => m.numero_control.toUpperCase() === String(control || '').toUpperCase());
  if (!member) return;

  document.getElementById('padron-edit-control').value = member.numero_control;
  document.getElementById('padron-tipo').value = member.tipo || 'Alumno';
  syncPadronRoleLabels();
  document.getElementById('padron-control').value = member.numero_control;
  document.getElementById('padron-control').disabled = true;
  document.getElementById('padron-nombre').value = member.nombre_completo || '';
  document.getElementById('padron-carrera').value = member.carrera || '';
  document.getElementById('padron-puntos').value = String(parseInt(member.pony_puntos || 0, 10));
  document.getElementById('padron-beca').checked = Boolean(member.tiene_beca);
  document.getElementById('padron-activo').checked = Boolean(member.activo);
  document.getElementById('padron-activo-wrap').style.display = 'block';
  document.getElementById('padron-form-title').textContent = `Editando · ${member.numero_control}`;
  document.getElementById('btn-save-padron').textContent = 'Actualizar Registro';
  document.getElementById('btn-cancel-padron-edit').style.display = 'inline-flex';
  document.getElementById('padron-nombre').focus();
}

async function handleAdminPadronSubmit(e) {
  e.preventDefault();
  const editControl = document.getElementById('padron-edit-control').value;
  const tipo = document.getElementById('padron-tipo').value;
  const numero_control = document.getElementById('padron-control').value.trim().toUpperCase();
  const nombre_completo = document.getElementById('padron-nombre').value.trim();
  const carrera = document.getElementById('padron-carrera').value.trim();
  const pony_puntos = Math.max(0, parseInt(document.getElementById('padron-puntos').value, 10) || 0);
  const tiene_beca = document.getElementById('padron-beca').checked;
  const activo = document.getElementById('padron-activo').checked;
  const saveBtn = document.getElementById('btn-save-padron');

  if (!numero_control || !nombre_completo) {
    showToast('Identificador y Nombre Completo son obligatorios');
    return;
  }

  if (saveBtn) saveBtn.disabled = true;
  try {
    const url = editControl
      ? `${API_BASE}/admin/padron/${encodeURIComponent(editControl)}`
      : `${API_BASE}/admin/padron`;
    const method = editControl ? 'PUT' : 'POST';
    const payload = editControl
      ? { tipo, nombre_completo, carrera, pony_puntos, tiene_beca, activo }
      : { numero_control, tipo, nombre_completo, carrera, pony_puntos, tiene_beca };

    const res = await adminFetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'No se pudo guardar el registro');
    }
    showToast(editControl ? `Registro ${editControl} actualizado` : `${tipo} ${numero_control} agregado al padrón`);
    resetPadronForm();
    await fetchAdminPadron();
  } catch (err) {
    if (err.message !== 'Sesión expirada') {
      showToast(err.message || 'Error al guardar en padrón');
    }
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

async function handleDeletePadronMember(control) {
  const member = allPadron.find(m => m.numero_control.toUpperCase() === String(control || '').toUpperCase());
  const label = member ? `${member.nombre_completo} (${member.numero_control})` : control;
  if (!confirm(`¿Deseas eliminar del padrón a ${label}? Si no tiene órdenes registradas también se eliminará su perfil.`)) {
    return;
  }

  try {
    const res = await adminFetch(`${API_BASE}/admin/padron/${encodeURIComponent(control)}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'No se pudo eliminar el registro');
    }
    showToast(data.message || 'Registro eliminado');
    if (document.getElementById('padron-edit-control').value === control) {
      resetPadronForm();
    }
    await fetchAdminPadron();
  } catch (err) {
    if (err.message !== 'Sesión expirada') {
      showToast(err.message || 'Error al eliminar');
    }
  }
}

function setupAdminEvents() {
  const loginForm = document.getElementById('admin-login-form');
  if (loginForm) loginForm.addEventListener('submit', handleAdminLogin);

  const logoutBtn = document.getElementById('btn-admin-logout');
  if (logoutBtn) logoutBtn.addEventListener('click', handleAdminLogout);

  const tabBtns = document.querySelectorAll('.vendor-nav-tabs [data-admin-tab]');
  const tabContents = document.querySelectorAll('.vendor-tab-content');
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      activeAdminTab = btn.dataset.adminTab;
      const target = document.getElementById(`admin-tab-${activeAdminTab}`);
      if (target) target.classList.add('active');

      if (activeAdminTab === 'sucursales') fetchAdminBranches();
      else if (activeAdminTab === 'padron') fetchAdminPadron();
    });
  });

  const branchNameInput = document.getElementById('branch-name');
  const branchCodeInput = document.getElementById('branch-code');
  if (branchNameInput && branchCodeInput) {
    branchNameInput.addEventListener('input', () => {
      if (!document.getElementById('branch-edit-id').value) {
        branchCodeInput.value = slugifyCode(branchNameInput.value);
      }
    });
  }

  const branchForm = document.getElementById('branch-form');
  if (branchForm) branchForm.addEventListener('submit', handleBranchSubmit);

  const cancelBranchBtn = document.getElementById('btn-cancel-branch-edit');
  if (cancelBranchBtn) cancelBranchBtn.addEventListener('click', resetBranchForm);

  const btnSelectBranchImg = document.getElementById('btn-select-branch-image');
  const branchFileInput = document.getElementById('branch-image-file');
  const btnClearBranchImg = document.getElementById('btn-clear-branch-image');
  const branchUrlInput = document.getElementById('branch-image-url');

  if (btnSelectBranchImg && branchFileInput) {
    btnSelectBranchImg.addEventListener('click', () => {
      branchFileInput.click();
    });
  }

  if (branchFileInput) {
    branchFileInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showToast('Selecciona un archivo de imagen válido');
        branchFileInput.value = '';
        return;
      }
      try {
        const compressed = await compressBranchImageToDataUrl(file, 800, 0.8);
        uploadedBranchImageDataUrl = compressed;
        if (branchUrlInput) branchUrlInput.value = '';
        const approxKb = Math.max(1, Math.round((compressed.length * 3) / 4 / 1024));
        updateBranchImageControls(`${file.name} (${approxKb} KB)`);
        updateBranchImagePreview();
      } catch (err) {
        showToast(err.message || 'No se pudo procesar la imagen');
      }
    });
  }

  if (btnClearBranchImg) {
    btnClearBranchImg.addEventListener('click', () => {
      uploadedBranchImageDataUrl = '';
      if (branchFileInput) branchFileInput.value = '';
      if (branchUrlInput) branchUrlInput.value = '';
      updateBranchImageControls('');
      updateBranchImagePreview();
    });
  }

  if (branchUrlInput) {
    branchUrlInput.addEventListener('input', () => {
      if (branchUrlInput.value.trim()) {
        uploadedBranchImageDataUrl = '';
        if (branchFileInput) branchFileInput.value = '';
      }
      updateBranchImageControls('');
      updateBranchImagePreview();
    });
  }

  const refreshBranchesBtn = document.getElementById('btn-refresh-branches');
  if (refreshBranchesBtn) {
    refreshBranchesBtn.addEventListener('click', () => {
      fetchAdminBranches();
      showToast('Sucursales actualizadas');
    });
  }

  const branchesWrap = document.getElementById('admin-branches-wrap');
  if (branchesWrap) {
    branchesWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-branch-action][data-branch-id]');
      if (!btn) return;
      const id = parseInt(btn.dataset.branchId, 10);
      if (btn.dataset.branchAction === 'edit') loadBranchIntoForm(id);
      else if (btn.dataset.branchAction === 'toggle') toggleBranchActive(id);
    });
  }

  const roleSelect = document.getElementById('padron-tipo');
  if (roleSelect) roleSelect.addEventListener('change', syncPadronRoleLabels);

  const padronForm = document.getElementById('admin-padron-form');
  if (padronForm) padronForm.addEventListener('submit', handleAdminPadronSubmit);

  const cancelPadronBtn = document.getElementById('btn-cancel-padron-edit');
  if (cancelPadronBtn) cancelPadronBtn.addEventListener('click', resetPadronForm);

  const refreshPadronBtn = document.getElementById('btn-refresh-padron');
  if (refreshPadronBtn) {
    refreshPadronBtn.addEventListener('click', () => {
      fetchAdminPadron();
      showToast('Padrón actualizado');
    });
  }

  const padronSearch = document.getElementById('admin-padron-search');
  if (padronSearch) padronSearch.addEventListener('input', renderAdminPadronTable);

  const roleFilter = document.getElementById('padron-role-filter');
  if (roleFilter) roleFilter.addEventListener('change', renderAdminPadronTable);

  const padronWrap = document.getElementById('admin-padron-wrap');
  if (padronWrap) {
    padronWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-padron-action][data-control]');
      if (!btn) return;
      const ctrl = btn.dataset.control;
      if (btn.dataset.padronAction === 'edit') loadPadronIntoForm(ctrl);
      else if (btn.dataset.padronAction === 'delete') handleDeletePadronMember(ctrl);
    });
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  syncPadronRoleLabels();
  updateBranchImagePreview();
  setupAdminEvents();
  await restoreAdminSession();
});
