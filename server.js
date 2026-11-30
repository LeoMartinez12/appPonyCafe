const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const path = require('path');

if (!process.env.RENDER && process.env.NODE_ENV !== 'production') {
  require('dotenv').config();
}

const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

const vendorSessions = new Map();
const studentSessions = new Map();
const adminSessions = new Map();

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname)));

function extractBearerToken(req, fallbackHeader) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (fallbackHeader && req.headers[fallbackHeader]) {
    return String(req.headers[fallbackHeader]).trim();
  }
  return '';
}

function requireVendorAuth(req, res, next) {
  const token = extractBearerToken(req, 'x-vendor-token');
  if (!token || !vendorSessions.has(token)) {
    return res.status(401).json({ success: false, error: 'Sesión de vendedor requerida o expirada' });
  }
  const session = vendorSessions.get(token);
  req.vendorSession = session;
  req.vendorCafeteriaId = session.cafeteria.id;
  next();
}

function requireStudentAuth(req, res, next) {
  const token = extractBearerToken(req, 'x-student-token');
  if (!token || !studentSessions.has(token)) {
    return res.status(401).json({ success: false, error: 'Sesión de estudiante requerida o expirada' });
  }
  req.studentSession = studentSessions.get(token);
  req.studentControl = req.studentSession.numero_control;
  next();
}

function verifyAdminSecret(inputPin) {
  const expected = String(process.env.ADMIN_PIN || '2026').trim();
  const provided = String(inputPin || '').trim();
  if (!provided || !expected) return false;
  const bufA = Buffer.from(provided);
  const bufB = Buffer.from(expected);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function requireAdminAuth(req, res, next) {
  const token = extractBearerToken(req, 'x-admin-token');
  if (!token || !adminSessions.has(token)) {
    return res.status(401).json({ success: false, error: 'Sesión de administrador requerida o expirada' });
  }
  req.adminSession = adminSessions.get(token);
  next();
}

app.get('/api/status', (req, res) => {
  res.json({
    online: true,
    postgres_conectado: db.getConnectionStatus(),
    timestamp: new Date().toISOString()
  });
});

app.get('/api/cafeterias', async (req, res) => {
  try {
    const cafeterias = await db.getCafeterias();
    res.json(cafeterias);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/vendor/login', async (req, res) => {
  try {
    const { cafeteria_id, pin } = req.body;
    if (!cafeteria_id || !pin) {
      return res.status(400).json({ success: false, error: 'Selecciona una cafetería e ingresa el PIN de 4 dígitos' });
    }
    const cafeteria = await db.verifyVendorLogin(cafeteria_id, pin);
    if (!cafeteria) {
      return res.status(401).json({ success: false, error: 'PIN incorrecto para la cafetería seleccionada' });
    }
    const token = crypto.randomBytes(24).toString('hex');
    vendorSessions.set(token, {
      token,
      cafeteria,
      createdAt: Date.now()
    });
    res.json({ success: true, token, cafeteria });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/vendor/logout', (req, res) => {
  const token = extractBearerToken(req, 'x-vendor-token');
  if (token) {
    vendorSessions.delete(token);
  }
  res.json({ success: true });
});

app.get('/api/vendor/session', requireVendorAuth, (req, res) => {
  res.json({ success: true, cafeteria: req.vendorSession.cafeteria });
});

app.post('/api/students/validate-control', async (req, res) => {
  try {
    const { numero_control } = req.body;
    const clean = String(numero_control || '').trim().toUpperCase();
    if (!clean) {
      return res.status(400).json({ success: false, error: 'Ingresa tu Número de Control.' });
    }
    const student = await db.getStudentAccount(clean);
    if (!student) {
      return res.status(404).json({ success: false, error: `El Número de Control ${clean} no figura en el padrón del ITM.` });
    }
    if (!student.activo) {
      return res.status(403).json({ success: false, error: `El Número de Control ${clean} no está activo en el padrón.` });
    }
    res.json({ success: true, student });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/students/register', async (req, res) => {
  try {
    const { numero_control, password } = req.body;
    const student = await db.registerStudentProfile(numero_control, password);
    const token = crypto.randomBytes(24).toString('hex');
    studentSessions.set(token, {
      token,
      numero_control: student.numero_control,
      createdAt: Date.now()
    });
    res.status(201).json({ success: true, token, student });
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, error: error.message });
  }
});

app.post('/api/students/login', async (req, res) => {
  try {
    const { numero_control, password } = req.body;
    const student = await db.authenticateStudent(numero_control, password);
    const token = crypto.randomBytes(24).toString('hex');
    studentSessions.set(token, {
      token,
      numero_control: student.numero_control,
      createdAt: Date.now()
    });
    res.json({ success: true, token, student });
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, error: error.message });
  }
});

app.post('/api/students/logout', (req, res) => {
  const token = extractBearerToken(req, 'x-student-token');
  if (token) {
    studentSessions.delete(token);
  }
  res.json({ success: true });
});

app.get('/api/students/me', requireStudentAuth, async (req, res) => {
  try {
    const [student, orders] = await Promise.all([
      db.getStudentAccount(req.studentControl),
      db.getOrdersByControl(req.studentControl)
    ]);
    if (!student || !student.tiene_perfil) {
      return res.status(401).json({ success: false, error: 'Perfil estudiantil no encontrado' });
    }
    res.json({ success: true, student, orders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/students/account/:numero_control', async (req, res) => {
  try {
    const { numero_control } = req.params;
    const account = await db.getStudentAccount(numero_control);
    if (!account) {
      return res.status(404).json({ success: false, error: 'Número de Control no registrado en el padrón del ITM' });
    }
    res.json({ success: true, account });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/admin/login', (req, res) => {
  const { pin, password } = req.body;
  const secret = pin !== undefined ? pin : password;
  if (!secret || !String(secret).trim()) {
    return res.status(400).json({ success: false, error: 'Ingresa el PIN o contraseña de administrador.' });
  }
  if (!verifyAdminSecret(secret)) {
    return res.status(401).json({ success: false, error: 'PIN de administrador incorrecto.' });
  }
  const token = crypto.randomBytes(24).toString('hex');
  adminSessions.set(token, { token, createdAt: Date.now() });
  res.json({ success: true, token });
});

app.post('/api/admin/logout', (req, res) => {
  const token = extractBearerToken(req, 'x-admin-token');
  if (token) {
    adminSessions.delete(token);
  }
  res.json({ success: true });
});

app.get('/api/admin/session', requireAdminAuth, (req, res) => {
  res.json({ success: true, authenticated: true });
});

app.get('/api/admin/cafeterias', requireAdminAuth, async (req, res) => {
  try {
    const cafeterias = await db.getAllCafeteriasAdmin();
    res.json({ success: true, cafeterias });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/admin/cafeterias', requireAdminAuth, async (req, res) => {
  try {
    const cafeteria = await db.createCafeteriaAdmin(req.body);
    res.status(201).json({ success: true, cafeteria });
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, error: error.message });
  }
});

app.put('/api/admin/cafeterias/:id', requireAdminAuth, async (req, res) => {
  try {
    const cafeteria = await db.updateCafeteriaAdmin(req.params.id, req.body);
    res.json({ success: true, cafeteria });
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, error: error.message });
  }
});

app.get('/api/admin/padron', requireAdminAuth, async (req, res) => {
  try {
    const students = await db.listPadronStudents();
    res.json({ success: true, students });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/admin/padron', requireAdminAuth, async (req, res) => {
  try {
    const { numero_control, tipo, nombre_completo, carrera, tiene_beca, pony_puntos } = req.body;
    const student = await db.createPadronStudent({
      numero_control,
      tipo,
      nombre_completo,
      carrera,
      tiene_beca,
      pony_puntos
    });
    res.status(201).json({ success: true, student });
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, error: error.message });
  }
});

app.put('/api/admin/padron/:numero_control', requireAdminAuth, async (req, res) => {
  try {
    const student = await db.updatePadronStudent(req.params.numero_control, req.body);
    res.json({ success: true, student });
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, error: error.message });
  }
});

app.delete('/api/admin/padron/:numero_control', requireAdminAuth, async (req, res) => {
  try {
    const result = await db.deletePadronStudent(req.params.numero_control);
    res.json(result);
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, error: error.message });
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    const categories = await db.getCategories();
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const { cafeteria_id, category, search, especialidades } = req.query;
    const cafId = parseInt(cafeteria_id, 10) || 1;
    const products = await db.getProducts(cafId, category, search, false, especialidades === 'true');
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/vendor/products', requireVendorAuth, async (req, res) => {
  try {
    const { category, search } = req.query;
    const products = await db.getProducts(req.vendorCafeteriaId, category, search, true, false);
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/products', requireVendorAuth, async (req, res) => {
  try {
    const { nombre, categoria_id, descripcion, precio, disponible, es_especialidad, imagen_url } = req.body;
    const parsedPrice = parseFloat(precio);
    if (!nombre || !String(nombre).trim() || precio === undefined || precio === null || precio === '' || isNaN(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({ success: false, error: 'Nombre y un precio válido (>= 0) son obligatorios' });
    }
    const result = await db.createProduct({
      cafeteria_id: req.vendorCafeteriaId,
      nombre: String(nombre).trim(),
      categoria_id,
      descripcion,
      precio: parsedPrice,
      disponible: disponible !== undefined ? disponible : true,
      es_especialidad: Boolean(es_especialidad),
      imagen_url
    });
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/products/:id', requireVendorAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre, categoria_id, descripcion, precio, disponible, es_especialidad, imagen_url } = req.body;
    if (precio !== undefined && (isNaN(parseFloat(precio)) || parseFloat(precio) < 0)) {
      return res.status(400).json({ success: false, error: 'El precio debe ser un número mayor o igual a 0' });
    }
    const result = await db.updateProduct(id, req.vendorCafeteriaId, {
      nombre: nombre !== undefined ? String(nombre).trim() : undefined,
      categoria_id,
      descripcion,
      precio,
      disponible,
      es_especialidad,
      imagen_url
    });
    if (!result.success) {
      return res.status(404).json(result);
    }
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/products/:id', requireVendorAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.deleteProduct(id, req.vendorCafeteriaId);
    if (!result.success) {
      return res.status(404).json(result);
    }
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.patch('/api/products/:id/toggle', requireVendorAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.toggleProductAvailability(id, req.vendorCafeteriaId);
    if (!result.success) {
      return res.status(404).json(result);
    }
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/vendor/orders', requireVendorAuth, async (req, res) => {
  try {
    const orders = await db.getOrders(req.vendorCafeteriaId);
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/orders/:id/status', requireVendorAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;
    if (!estado || !db.VALID_ORDER_STATUSES.includes(estado)) {
      return res.status(400).json({ success: false, error: 'Estado de orden inválido' });
    }
    const result = await db.updateOrderStatus(id, req.vendorCafeteriaId, estado);
    if (!result.success) {
      return res.status(404).json(result);
    }
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/vendor/shift-summary', requireVendorAuth, async (req, res) => {
  try {
    const summary = await db.getShiftSummary(req.vendorCafeteriaId);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const {
      cafeteria_id,
      cliente_nombre,
      cliente_matricula,
      numero_control,
      beca_matricula,
      puntos_matricula,
      cliente_tipo,
      metodo_pago,
      tipo_entrega,
      hora_entrega,
      notas,
      subtotal,
      descuento,
      impuestos,
      total,
      items
    } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'La orden no tiene productos' });
    }

    const paymentMethod = String(metodo_pago || 'Efectivo').trim();
    if (!db.VALID_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({ success: false, error: 'Método de pago inválido. Usa Efectivo o Pony Puntos.' });
    }

    const studentToken = extractBearerToken(req, 'x-student-token');
    const sessionControl = studentToken && studentSessions.has(studentToken)
      ? studentSessions.get(studentToken).numero_control
      : null;

    const result = await db.createOrder({
      cafeteria_id: parseInt(cafeteria_id, 10) || 1,
      cliente_nombre,
      cliente_matricula: cliente_matricula || sessionControl,
      numero_control: numero_control || sessionControl,
      beca_matricula,
      puntos_matricula: puntos_matricula || sessionControl,
      cliente_tipo,
      metodo_pago: paymentMethod,
      tipo_entrega,
      hora_entrega,
      notas,
      subtotal: parseFloat(subtotal) || 0,
      descuento: parseFloat(descuento) || 0,
      impuestos: parseFloat(impuestos) || 0,
      total: parseFloat(total) || 0,
      items
    });

    res.status(201).json(result);
  } catch (error) {
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, error: error.message });
  }
});

app.get('/api/orders/track/:folio', async (req, res) => {
  try {
    const { folio } = req.params;
    const order = await db.getOrderByFolio(folio);
    if (!order) {
      return res.status(404).json({ success: false, error: 'No se encontró ninguna orden con ese folio' });
    }
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/orders', async (req, res) => {
  try {
    const { cafeteria_id } = req.query;
    const orders = await db.getOrders(cafeteria_id || null);
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/shift-summary', async (req, res) => {
  try {
    const { cafeteria_id } = req.query;
    const summary = await db.getShiftSummary(cafeteria_id || null);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const { cafeteria_id } = req.query;
    const stats = await db.getStats(cafeteria_id || null);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, async () => {
  console.log('Servidor PonyCafe corriendo en el puerto ' + PORT);
  await db.initDb();
});
