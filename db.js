const { Pool } = require('pg');
const crypto = require('crypto');

if (!process.env.RENDER && process.env.NODE_ENV !== 'production') {
  require('dotenv').config();
}

const isRemoteHost = Boolean(
  process.env.DATABASE_URL ||
  process.env.RENDER ||
  process.env.PGSSLMODE === 'require' ||
  (process.env.PGHOST && process.env.PGHOST !== 'localhost' && process.env.PGHOST !== '127.0.0.1')
);

const sslConfig = isRemoteHost ? { rejectUnauthorized: false } : false;

const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: sslConfig,
      connectionTimeoutMillis: 10000
    }
  : {
      host: process.env.PGHOST || 'localhost',
      port: parseInt(process.env.PGPORT || '5432', 10),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD,
      database: process.env.PGDATABASE || 'ponycafe',
      ssl: sslConfig,
      connectionTimeoutMillis: 10000
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Error PG (pool):', err);
});

let isConnected = false;

const VALID_ORDER_STATUSES = ['Pendiente', 'En Preparación', 'Lista', 'Completada', 'Cancelada'];
const VALID_PAYMENT_METHODS = ['Efectivo', 'Pony Puntos'];

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !String(storedHash).includes(':')) return false;
  const [salt, keyHex] = String(storedHash).split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

const initialCafeterias = [
  { id: 1, nombre: 'Ponys Cafetería', codigo: 'principal', ubicacion: null, imagen_url: 'Recursos/ponys-cafetería.png', pin_acceso: '1111', activa: true },
  { id: 2, nombre: 'Comedor Tec', codigo: 'mesas-rojas', ubicacion: null, imagen_url: 'Recursos/comedor-tec.png', pin_acceso: '2222', activa: true },
  { id: 3, nombre: 'Cafetería Admin', codigo: 'admin', ubicacion: null, imagen_url: 'Recursos/cafeteria-admin.jpg', pin_acceso: '3333', activa: true },
  { id: 4, nombre: 'Cafetería Pony Plaza', codigo: 'pony-plaza', ubicacion: null, imagen_url: 'Recursos/pony-plaza.jpg', pin_acceso: '4444', activa: true }
];

const initialCategories = [
  { id: 1, nombre: 'Café', codigo: 'cafe', badge_class: 'badge-cafe' },
  { id: 2, nombre: 'Panadería', codigo: 'panaderia', badge_class: 'badge-panaderia' },
  { id: 3, nombre: 'Bebidas', codigo: 'bebidas', badge_class: 'badge-bebidas' },
  { id: 4, nombre: 'Snacks', codigo: 'snacks', badge_class: 'badge-cafe' }
];

function buildFallbackProduct(id, cafeteriaId, catId, nombre, descripcion, precio, esEspecialidad, imagenUrl) {
  const cat = initialCategories.find(c => c.id === catId) || initialCategories[0];
  return {
    id,
    cafeteria_id: cafeteriaId,
    categoria_id: catId,
    categoria: cat.codigo,
    badge_class: cat.badge_class,
    categoria_nombre: cat.nombre,
    nombre,
    descripcion,
    precio,
    disponible: true,
    es_especialidad: Boolean(esEspecialidad),
    imagen_url: imagenUrl
  };
}

let fallbackProducts = [
  buildFallbackProduct(1, 1, 1, 'Americano 12oz', 'Espresso doble diluido en agua caliente.', 30.00, true, 'img/productos/americano.jpg'),
  buildFallbackProduct(2, 1, 1, 'Capuchino Vainilla', 'Espresso, leche vaporizada y vainilla.', 45.00, true, 'img/productos/capuchino-vainilla.jpg'),
  buildFallbackProduct(3, 1, 1, 'Latte Caramelo', 'Espresso suave con leche cremosa y jarabe de caramelo artesanal.', 48.00, false, 'img/productos/latte-caramelo.jpg'),
  buildFallbackProduct(4, 1, 1, 'Espresso Doble', 'Extracción pura y concentrada de grano tostado obscuro.', 32.00, false, 'img/productos/espresso-doble.jpg'),
  buildFallbackProduct(5, 1, 2, 'Muffin de Mora', 'Muffin esponjoso relleno de moras silvestres.', 35.00, false, 'img/productos/muffin-mora.jpg'),
  buildFallbackProduct(6, 1, 2, 'Croissant Francés', 'Hojaldre crujiente horneado con mantequilla premium.', 38.00, true, 'img/productos/croissant-frances.jpg'),
  buildFallbackProduct(7, 1, 2, 'Bagel con Queso Crema', 'Bagel artesanal tostado con queso crema suave.', 42.00, false, 'img/productos/bagel-queso-crema.jpg'),
  buildFallbackProduct(8, 1, 3, 'Té Chai Frío', 'Infusión de especias chai con leche e hielo.', 50.00, false, 'img/productos/te-chai-frio.jpg'),
  buildFallbackProduct(9, 1, 3, 'Frappé Moka', 'Café batido con chocolate, leche, hielo y crema batida.', 55.00, false, 'img/productos/frappe-moka.jpg'),
  buildFallbackProduct(10, 1, 3, 'Matcha Latte Helado', 'Té verde matcha japonés batido con leche vegetal.', 52.00, true, 'img/productos/matcha-latte-helado.jpg'),
  buildFallbackProduct(11, 1, 3, 'Jugo Verde Natural', 'Espinaca, piña, apio y jugo de naranja recién exprimido.', 40.00, false, 'img/productos/jugo-verde-natural.jpg'),
  buildFallbackProduct(12, 1, 4, 'Galleta con Chispas', 'Galleta suave horneada con chispas de chocolate semiamargo.', 25.00, false, 'img/productos/galleta-chispas.jpg'),

  buildFallbackProduct(13, 2, 1, 'Cold Brew Comedor Tec', 'Extracción en frío de 14 horas con notas a cacao tostado.', 36.00, true, 'img/productos/americano.jpg'),
  buildFallbackProduct(14, 2, 1, 'Americano Express', 'Café americano recién pasado listo para llevar entre clases.', 28.00, false, 'img/productos/americano.jpg'),
  buildFallbackProduct(15, 2, 1, 'Espresso Doble Ingeniería', 'Carga intensa de espresso doble para jornadas largas.', 30.00, false, 'img/productos/espresso-doble.jpg'),
  buildFallbackProduct(16, 2, 2, 'Bagel con Queso Crema', 'Bagel de ajonjolí recién tostado con queso crema.', 40.00, true, 'img/productos/bagel-queso-crema.jpg'),
  buildFallbackProduct(17, 2, 3, 'Frappé Moka Doble', 'Frappé de café con doble chocolate oscuro y crema batida.', 52.00, true, 'img/productos/frappe-moka.jpg'),
  buildFallbackProduct(18, 2, 3, 'Té Chai Frío', 'Chai especiado frío con leche cremosa e hielo.', 46.00, false, 'img/productos/te-chai-frio.jpg'),
  buildFallbackProduct(19, 2, 3, 'Jugo Verde Energético', 'Espinaca, piña, apio y naranja fresca del día.', 38.00, false, 'img/productos/jugo-verde-natural.jpg'),
  buildFallbackProduct(20, 2, 4, 'Galleta con Chispas XXL', 'Galleta horneada tibia con trozos de chocolate semiamargo.', 24.00, true, 'img/productos/galleta-chispas.jpg'),

  buildFallbackProduct(21, 3, 1, 'Espresso Doble Reserva', 'Tueste medio-obscuro de altura con crema avellanada.', 35.00, true, 'img/productos/espresso-doble.jpg'),
  buildFallbackProduct(22, 3, 1, 'Latte Caramelo Artesanal', 'Espresso balanceado con leche sedosa y caramelo tostado.', 50.00, true, 'img/productos/latte-caramelo.jpg'),
  buildFallbackProduct(23, 3, 1, 'Americano Ejecutivo', 'Americano 12oz de grano lavado chiapaneco.', 32.00, false, 'img/productos/americano.jpg'),
  buildFallbackProduct(24, 3, 1, 'Capuchino Vainilla', 'Microespuma densa con esencia natural de vainilla.', 48.00, false, 'img/productos/capuchino-vainilla.jpg'),
  buildFallbackProduct(25, 3, 2, 'Croissant de Mantequilla', 'Hojaldre dorado estilo francés recién salido del horno.', 42.00, true, 'img/productos/croissant-frances.jpg'),
  buildFallbackProduct(26, 3, 2, 'Muffin de Mora Silvestre', 'Panqué suave con moras naturales y cubierta crujiente.', 38.00, false, 'img/productos/muffin-mora.jpg'),
  buildFallbackProduct(27, 3, 3, 'Té Chai Especiado Frío', 'Infusión artesanal de cardamomo, canela y leche fría.', 52.00, true, 'img/productos/te-chai-frio.jpg'),
  buildFallbackProduct(28, 3, 3, 'Jugo Verde Natural', 'Prensado fresco de cítricos y hojas verdes.', 42.00, false, 'img/productos/jugo-verde-natural.jpg'),

  buildFallbackProduct(29, 4, 3, 'Matcha Latte Helado', 'Matcha ceremonial batido con leche vegetal e hielo.', 54.00, true, 'img/productos/matcha-latte-helado.jpg'),
  buildFallbackProduct(30, 4, 3, 'Frappé Moka Supremo', 'Bebida fría de espresso, cacao belga y crema batida.', 58.00, true, 'img/productos/frappe-moka.jpg'),
  buildFallbackProduct(31, 4, 1, 'Capuchino Vainilla Pony', 'Capuchino cremoso con vainilla y arte latte.', 44.00, true, 'img/productos/capuchino-vainilla.jpg'),
  buildFallbackProduct(32, 4, 1, 'Americano 12oz', 'Espresso doble en agua purificada caliente.', 29.00, false, 'img/productos/americano.jpg'),
  buildFallbackProduct(33, 4, 2, 'Muffin de Mora Recién Horneado', 'Muffin tibio de moras con toque de azúcar mascabado.', 34.00, true, 'img/productos/muffin-mora.jpg'),
  buildFallbackProduct(34, 4, 2, 'Bagel Tostado', 'Bagel crujiente con queso crema batido.', 41.00, false, 'img/productos/bagel-queso-crema.jpg'),
  buildFallbackProduct(35, 4, 3, 'Jugo Verde Refrescante', 'Mezcla fresca de piña, espinaca y naranja natural.', 39.00, false, 'img/productos/jugo-verde-natural.jpg'),
  buildFallbackProduct(36, 4, 4, 'Galleta con Chispas', 'Galleta suave con chispas de chocolate oscuro.', 22.00, false, 'img/productos/galleta-chispas.jpg')
];

let fallbackOrders = [];

let fallbackPadron = [
  { numero_control: '22120666', tipo: 'Alumno', nombre_completo: 'Luis Humberto Hernández', carrera: 'Ingeniería en Sistemas Computacionales', tiene_beca: true, activo: true, pony_puntos_iniciales: 120, ultima_beca_fecha: null, creado_en: new Date().toISOString() },
  { numero_control: '22120689', tipo: 'Alumno', nombre_completo: 'María Fernanda López', carrera: 'Ingeniería Industrial', tiene_beca: true, activo: true, pony_puntos_iniciales: 60, ultima_beca_fecha: null, creado_en: new Date().toISOString() }
];

let fallbackProfiles = [];

function getLocalDateString(value = new Date()) {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatHoraEntrega(hora) {
  if (!hora) return null;
  const match = String(hora).trim().match(/^(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]}` : String(hora).trim();
}

function normalizeImageUrl(url) {
  if (url === undefined) return undefined;
  if (url === null) return null;
  const clean = String(url).trim();
  return clean ? clean : null;
}

function normalizeControl(value) {
  return String(value || '').trim().toUpperCase();
}

function getFallbackCafeteriaMeta(cafeteriaId) {
  const id = parseInt(cafeteriaId, 10) || 1;
  return initialCafeterias.find(c => c.id === id) || initialCafeterias[0];
}

function normalizeOrderOutput(order) {
  if (!order) return order;
  const caf = getFallbackCafeteriaMeta(order.cafeteria_id);
  return {
    ...order,
    cafeteria_id: parseInt(order.cafeteria_id, 10) || 1,
    cafeteria_nombre: order.cafeteria_nombre || caf.nombre,
    cafeteria_codigo: order.cafeteria_codigo || caf.codigo,
    hora_entrega: formatHoraEntrega(order.hora_entrega),
    puntos_ganados: parseInt(order.puntos_ganados || 0, 10),
    puntos_usados: parseInt(order.puntos_usados || 0, 10)
  };
}

function createHttpError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function generateFolioCandidate() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return {
    numero_orden: 'ORD-' + num,
    folio: 'PC-' + num
  };
}

function buildPublicStudent(padronRow, profileRow, todayLocal) {
  const ultimaRaw = (profileRow && profileRow.ultima_beca_str) || (padronRow && padronRow.padron_ultima_beca_str) ||
    getLocalDateString(profileRow ? profileRow.ultima_beca_fecha : null) ||
    getLocalDateString(padronRow ? padronRow.ultima_beca_fecha : null);
  const becaUsadaHoy = Boolean(
    (profileRow && profileRow.beca_usada_hoy) ||
    (padronRow && padronRow.padron_beca_usada_hoy) ||
    (ultimaRaw && ultimaRaw === todayLocal)
  );
  const tieneBeca = Boolean(padronRow.tiene_beca);
  const tienePerfil = Boolean(profileRow && profileRow.id);
  const ponyPuntos = tienePerfil
    ? parseInt(profileRow.pony_puntos || 0, 10)
    : parseInt(padronRow.pony_puntos_iniciales || 0, 10);

  return {
    id: profileRow ? profileRow.id : null,
    numero_control: padronRow.numero_control,
    matricula: padronRow.numero_control,
    tipo: padronRow.tipo || 'Alumno',
    nombre_completo: padronRow.nombre_completo,
    nombre: padronRow.nombre_completo,
    carrera: padronRow.carrera || 'Instituto Tecnológico de Morelia',
    tiene_beca: tieneBeca,
    activo: Boolean(padronRow.activo),
    tiene_perfil: tienePerfil,
    ya_registrado: tienePerfil,
    pony_puntos: ponyPuntos,
    pony_puntos_iniciales: parseInt(padronRow.pony_puntos_iniciales || 0, 10),
    ultima_beca_fecha: ultimaRaw || null,
    beca_disponible_hoy: tieneBeca && !becaUsadaHoy
  };
}

async function initDb() {
  let client = null;
  try {
    client = await pool.connect();

    await client.query(`
      CREATE TABLE IF NOT EXISTS cafeterias (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL UNIQUE,
        codigo VARCHAR(50) NOT NULL UNIQUE,
        ubicacion VARCHAR(150) DEFAULT NULL,
        imagen_url TEXT DEFAULT NULL,
        pin_acceso VARCHAR(20) NOT NULL,
        activa BOOLEAN DEFAULT TRUE,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await client.query(`
      ALTER TABLE cafeterias ADD COLUMN IF NOT EXISTS imagen_url TEXT DEFAULT NULL;
      ALTER TABLE cafeterias ALTER COLUMN imagen_url TYPE TEXT;
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS categorias (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(50) NOT NULL UNIQUE,
        codigo VARCHAR(50) NOT NULL UNIQUE,
        badge_class VARCHAR(50) DEFAULT 'badge-cafe'
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS productos (
        id SERIAL PRIMARY KEY,
        cafeteria_id INTEGER NOT NULL DEFAULT 1 REFERENCES cafeterias(id) ON DELETE CASCADE,
        categoria_id INTEGER REFERENCES categorias(id) ON DELETE SET NULL,
        nombre VARCHAR(100) NOT NULL,
        descripcion TEXT,
        precio NUMERIC(10, 2) NOT NULL CHECK (precio >= 0),
        disponible BOOLEAN DEFAULT TRUE,
        es_especialidad BOOLEAN DEFAULT FALSE,
        imagen_url TEXT DEFAULT NULL,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS ordenes (
        id SERIAL PRIMARY KEY,
        cafeteria_id INTEGER NOT NULL DEFAULT 1 REFERENCES cafeterias(id) ON DELETE SET NULL,
        numero_orden VARCHAR(20) NOT NULL UNIQUE,
        folio VARCHAR(20) UNIQUE,
        cliente_nombre VARCHAR(120),
        cliente_matricula VARCHAR(50),
        cliente_tipo VARCHAR(50) DEFAULT 'Estudiante',
        metodo_pago VARCHAR(50) NOT NULL,
        tipo_entrega VARCHAR(20) DEFAULT 'INMEDIATA',
        hora_entrega TIME DEFAULT NULL,
        fecha_entrega DATE DEFAULT CURRENT_DATE,
        notas TEXT,
        subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
        descuento NUMERIC(10, 2) DEFAULT 0 CHECK (descuento >= 0),
        impuestos NUMERIC(10, 2) NOT NULL CHECK (impuestos >= 0),
        total NUMERIC(10, 2) NOT NULL CHECK (total >= 0),
        puntos_ganados INTEGER NOT NULL DEFAULT 0,
        puntos_usados INTEGER NOT NULL DEFAULT 0,
        estado VARCHAR(30) DEFAULT 'Pendiente',
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS detalle_orden (
        id SERIAL PRIMARY KEY,
        orden_id INTEGER NOT NULL REFERENCES ordenes(id) ON DELETE CASCADE,
        producto_id INTEGER REFERENCES productos(id) ON DELETE SET NULL,
        nombre_producto VARCHAR(100) NOT NULL,
        cantidad INTEGER NOT NULL CHECK (cantidad > 0),
        precio_unitario NUMERIC(10, 2) NOT NULL CHECK (precio_unitario >= 0),
        subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
        notas TEXT,
        modificadores JSONB DEFAULT '[]'::jsonb
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS padron_estudiantes (
        numero_control VARCHAR(20) PRIMARY KEY,
        tipo VARCHAR(30) DEFAULT 'Alumno',
        nombre_completo VARCHAR(120) NOT NULL,
        carrera VARCHAR(100),
        tiene_beca BOOLEAN NOT NULL DEFAULT FALSE,
        activo BOOLEAN NOT NULL DEFAULT TRUE,
        pony_puntos_iniciales INTEGER NOT NULL DEFAULT 0 CHECK (pony_puntos_iniciales >= 0),
        ultima_beca_fecha DATE DEFAULT NULL,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS perfiles_estudiantes (
        id SERIAL PRIMARY KEY,
        numero_control VARCHAR(20) UNIQUE NOT NULL REFERENCES padron_estudiantes(numero_control) ON DELETE CASCADE,
        password_hash TEXT NOT NULL,
        pony_puntos INTEGER NOT NULL DEFAULT 0 CHECK (pony_puntos >= 0),
        ultima_beca_fecha DATE DEFAULT NULL,
        creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    for (const caf of initialCafeterias) {
      await client.query(
        `INSERT INTO cafeterias (id, nombre, codigo, ubicacion, imagen_url, pin_acceso, activa)
         VALUES ($1, $2, $3, NULL, $4, $5, $6)
         ON CONFLICT (codigo) DO NOTHING`,
        [caf.id, caf.nombre, caf.codigo, caf.imagen_url, caf.pin_acceso, caf.activa]
      );
    }
    await client.query(
      `UPDATE cafeterias
       SET imagen_url = 'Recursos/cafeteria-admin.jpg'
       WHERE id = 3 AND (imagen_url IS NULL OR imagen_url = '' OR imagen_url = 'Recursos/cafetería-admin.png')`
    );
    await client.query(`SELECT setval(pg_get_serial_sequence('cafeterias', 'id'), COALESCE((SELECT MAX(id) FROM cafeterias), 1), true)`);

    await client.query(`
      ALTER TABLE productos ADD COLUMN IF NOT EXISTS cafeteria_id INTEGER REFERENCES cafeterias(id) ON DELETE CASCADE;
      ALTER TABLE productos ADD COLUMN IF NOT EXISTS es_especialidad BOOLEAN DEFAULT FALSE;
      ALTER TABLE productos ADD COLUMN IF NOT EXISTS imagen_url TEXT DEFAULT NULL;
      ALTER TABLE productos ALTER COLUMN imagen_url TYPE TEXT;
      UPDATE productos SET cafeteria_id = 1 WHERE cafeteria_id IS NULL;

      ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS cafeteria_id INTEGER REFERENCES cafeterias(id) ON DELETE SET NULL;
      ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS folio VARCHAR(20);
      ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS cliente_nombre VARCHAR(120);
      ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS cliente_matricula VARCHAR(50);
      ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS tipo_entrega VARCHAR(20) DEFAULT 'INMEDIATA';
      ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS hora_entrega TIME DEFAULT NULL;
      ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS fecha_entrega DATE DEFAULT CURRENT_DATE;
      ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS puntos_ganados INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE ordenes ADD COLUMN IF NOT EXISTS puntos_usados INTEGER NOT NULL DEFAULT 0;
      UPDATE ordenes SET cafeteria_id = 1 WHERE cafeteria_id IS NULL;

      ALTER TABLE padron_estudiantes ADD COLUMN IF NOT EXISTS tipo VARCHAR(30) DEFAULT 'Alumno';
      ALTER TABLE padron_estudiantes ADD COLUMN IF NOT EXISTS pony_puntos_iniciales INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE padron_estudiantes ADD COLUMN IF NOT EXISTS ultima_beca_fecha DATE DEFAULT NULL;

      ALTER TABLE detalle_orden ADD COLUMN IF NOT EXISTS modificadores JSONB DEFAULT '[]'::jsonb;
      CREATE UNIQUE INDEX IF NOT EXISTS idx_ordenes_folio_unique ON ordenes (folio) WHERE folio IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_productos_cafeteria ON productos (cafeteria_id);
      CREATE INDEX IF NOT EXISTS idx_ordenes_cafeteria ON ordenes (cafeteria_id);
      CREATE INDEX IF NOT EXISTS idx_ordenes_matricula ON ordenes (UPPER(cliente_matricula));
    `);

    for (const cat of initialCategories) {
      await client.query(
        'INSERT INTO categorias (nombre, codigo, badge_class) VALUES ($1, $2, $3) ON CONFLICT (codigo) DO NOTHING',
        [cat.nombre, cat.codigo, cat.badge_class]
      );
    }

    for (const prod of fallbackProducts) {
      await client.query(
        `INSERT INTO productos (cafeteria_id, categoria_id, nombre, descripcion, precio, disponible, es_especialidad, imagen_url)
         SELECT $1::integer, $2::integer, $3::varchar, $4::text, $5::numeric, $6::boolean, $7::boolean, $8::text
         WHERE NOT EXISTS (
           SELECT 1 FROM productos WHERE cafeteria_id = $1::integer AND LOWER(nombre) = LOWER($3::varchar)
         )`,
        [prod.cafeteria_id, prod.categoria_id, prod.nombre, prod.descripcion, prod.precio, prod.disponible, prod.es_especialidad, prod.imagen_url]
      );
      await client.query(
        `UPDATE productos
         SET imagen_url = COALESCE(NULLIF(TRIM(imagen_url), ''), $1::text),
             es_especialidad = CASE WHEN es_especialidad IS TRUE THEN TRUE ELSE $2::boolean END
         WHERE cafeteria_id = $3::integer AND LOWER(nombre) = LOWER($4::text)`,
        [prod.imagen_url, prod.es_especialidad, prod.cafeteria_id, prod.nombre]
      );
    }

    for (const st of fallbackPadron) {
      await client.query(
        `INSERT INTO padron_estudiantes (numero_control, tipo, nombre_completo, carrera, tiene_beca, activo, pony_puntos_iniciales)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (numero_control) DO NOTHING`,
        [st.numero_control, st.tipo || 'Alumno', st.nombre_completo, st.carrera, st.tiene_beca, st.activo, st.pony_puntos_iniciales]
      );
    }

    isConnected = true;
    console.log('PostgreSQL conectado correctamente');
    return true;
  } catch (err) {
    isConnected = false;
    console.error('Error PG:', err);
    return false;
  } finally {
    if (client) {
      client.release();
    }
  }
}

async function getCafeterias() {
  if (isConnected) {
    try {
      const res = await pool.query(
        'SELECT id, nombre, codigo, imagen_url, activa FROM cafeterias WHERE activa = true ORDER BY id ASC'
      );
      return res.rows;
    } catch {
      return initialCafeterias.filter(c => c.activa).map(({ pin_acceso, ubicacion, ...pub }) => pub);
    }
  }
  return initialCafeterias.filter(c => c.activa).map(({ pin_acceso, ubicacion, ...pub }) => pub);
}

async function getAllCafeteriasAdmin() {
  if (isConnected) {
    try {
      const res = await pool.query(
        'SELECT id, nombre, codigo, ubicacion, imagen_url, pin_acceso, activa, creado_en FROM cafeterias ORDER BY id ASC'
      );
      return res.rows;
    } catch {
      return initialCafeterias.map(c => ({ ...c }));
    }
  }
  return initialCafeterias.map(c => ({ ...c }));
}

function normalizeBranchCode(code, fallbackName = '') {
  const base = String(code || fallbackName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base.slice(0, 50);
}

async function createCafeteriaAdmin(data) {
  const nombre = String(data.nombre || '').trim();
  const codigo = normalizeBranchCode(data.codigo, nombre);
  const ubicacion = String(data.ubicacion || '').trim() || null;
  const pin = String(data.pin_acceso || '').trim();
  const activa = data.activa !== undefined ? Boolean(data.activa) : true;
  const imagenUrl = normalizeImageUrl(data.imagen_url) || null;

  if (!nombre) throw createHttpError('El nombre de la cafetería es obligatorio.', 400);
  if (!codigo) throw createHttpError('El código único de la cafetería es obligatorio.', 400);
  if (!/^\d{4}$/.test(pin)) throw createHttpError('El PIN de acceso debe ser exactamente de 4 dígitos numéricos.', 400);

  if (isConnected) {
    const dup = await pool.query(
      'SELECT id FROM cafeterias WHERE LOWER(codigo) = LOWER($1::text) OR LOWER(nombre) = LOWER($2::text) LIMIT 1',
      [codigo, nombre]
    );
    if (dup.rows.length > 0) {
      throw createHttpError('Ya existe una cafetería con ese nombre o código único.', 409);
    }
    const res = await pool.query(
      `INSERT INTO cafeterias (nombre, codigo, ubicacion, imagen_url, pin_acceso, activa)
       VALUES ($1::varchar, $2::varchar, $3::varchar, $4::text, $5::varchar, $6::boolean)
       RETURNING id, nombre, codigo, ubicacion, imagen_url, pin_acceso, activa, creado_en`,
      [nombre, codigo, ubicacion, imagenUrl, pin, activa]
    );
    return res.rows[0];
  }

  if (initialCafeterias.some(c => c.codigo.toLowerCase() === codigo || c.nombre.toLowerCase() === nombre.toLowerCase())) {
    throw createHttpError('Ya existe una cafetería con ese nombre o código único.', 409);
  }
  const created = {
    id: initialCafeterias.length ? Math.max(...initialCafeterias.map(c => c.id)) + 1 : 1,
    nombre,
    codigo,
    ubicacion,
    imagen_url: imagenUrl,
    pin_acceso: pin,
    activa
  };
  initialCafeterias.push(created);
  return created;
}

async function updateCafeteriaAdmin(id, data) {
  const cafId = parseInt(id, 10);
  if (isNaN(cafId)) throw createHttpError('Identificador de sucursal inválido.', 400);

  const nombre = data.nombre !== undefined ? String(data.nombre).trim() : undefined;
  const hasUbicacion = data.ubicacion !== undefined;
  const ubicacion = hasUbicacion ? (String(data.ubicacion || '').trim() || null) : undefined;
  const hasImagen = data.imagen_url !== undefined;
  const imagenUrl = hasImagen ? (normalizeImageUrl(data.imagen_url) || null) : undefined;
  const pin = data.pin_acceso !== undefined ? String(data.pin_acceso).trim() : undefined;
  const activa = data.activa !== undefined ? Boolean(data.activa) : undefined;

  if (nombre !== undefined && !nombre) {
    throw createHttpError('El nombre de la cafetería no puede quedar vacío.', 400);
  }
  if (pin !== undefined && !/^\d{4}$/.test(pin)) {
    throw createHttpError('El PIN de acceso debe ser exactamente de 4 dígitos numéricos.', 400);
  }

  if (isConnected) {
    const res = await pool.query(
      `UPDATE cafeterias
       SET nombre = COALESCE($1::varchar, nombre),
           ubicacion = CASE WHEN $2::boolean THEN $3::varchar ELSE ubicacion END,
           imagen_url = CASE WHEN $4::boolean THEN $5::text ELSE imagen_url END,
           pin_acceso = COALESCE($6::varchar, pin_acceso),
           activa = COALESCE($7::boolean, activa)
       WHERE id = $8::integer
       RETURNING id, nombre, codigo, ubicacion, imagen_url, pin_acceso, activa, creado_en`,
      [
        nombre !== undefined ? nombre : null,
        hasUbicacion,
        hasUbicacion ? ubicacion : null,
        hasImagen,
        hasImagen ? imagenUrl : null,
        pin !== undefined ? pin : null,
        activa !== undefined ? activa : null,
        cafId
      ]
    );
    if (res.rows.length === 0) throw createHttpError('Sucursal no encontrada.', 404);
    return res.rows[0];
  }

  const found = initialCafeterias.find(c => c.id === cafId);
  if (!found) throw createHttpError('Sucursal no encontrada.', 404);
  if (nombre !== undefined) found.nombre = nombre;
  if (hasUbicacion) found.ubicacion = ubicacion;
  if (hasImagen) found.imagen_url = imagenUrl;
  if (pin !== undefined) found.pin_acceso = pin;
  if (activa !== undefined) found.activa = activa;
  return { ...found };
}

async function getCafeteriaById(id) {
  const cafId = parseInt(id, 10);
  if (isNaN(cafId)) return null;
  if (isConnected) {
    try {
      const res = await pool.query(
        'SELECT id, nombre, codigo, imagen_url, activa FROM cafeterias WHERE id = $1 LIMIT 1',
        [cafId]
      );
      return res.rows[0] || null;
    } catch {
      const found = initialCafeterias.find(c => c.id === cafId);
      if (!found) return null;
      const { pin_acceso, ubicacion, ...pub } = found;
      return pub;
    }
  }
  const found = initialCafeterias.find(c => c.id === cafId);
  if (!found) return null;
  const { pin_acceso, ubicacion, ...pub } = found;
  return pub;
}

async function verifyVendorLogin(cafeteriaId, pin) {
  const cafId = parseInt(cafeteriaId, 10);
  const cleanPin = String(pin || '').trim();
  if (isNaN(cafId) || !cleanPin) return null;

  if (isConnected) {
    try {
      const res = await pool.query(
        'SELECT id, nombre, codigo, imagen_url, pin_acceso, activa FROM cafeterias WHERE id = $1 AND activa = true LIMIT 1',
        [cafId]
      );
      if (res.rows.length === 0) return null;
      const row = res.rows[0];
      if (String(row.pin_acceso).trim() !== cleanPin) return null;
      return {
        id: row.id,
        nombre: row.nombre,
        codigo: row.codigo,
        imagen_url: row.imagen_url
      };
    } catch {
      return verifyFallbackVendorLogin(cafId, cleanPin);
    }
  }

  return verifyFallbackVendorLogin(cafId, cleanPin);
}

function verifyFallbackVendorLogin(cafId, cleanPin) {
  const found = initialCafeterias.find(c => c.id === cafId && c.activa && c.pin_acceso === cleanPin);
  if (!found) return null;
  return {
    id: found.id,
    nombre: found.nombre,
    codigo: found.codigo,
    imagen_url: found.imagen_url
  };
}

async function getCategories() {
  if (isConnected) {
    try {
      const res = await pool.query('SELECT * FROM categorias ORDER BY id ASC');
      return res.rows;
    } catch {
      return initialCategories;
    }
  }
  return initialCategories;
}

async function getProducts(cafeteriaId, category, search, all = false, onlySpecialties = false) {
  const cafId = parseInt(cafeteriaId, 10) || 1;

  if (isConnected) {
    try {
      const params = [cafId];
      let query = `
        SELECT p.id, p.cafeteria_id, p.categoria_id, p.nombre, p.descripcion, p.precio::float,
               p.disponible, COALESCE(p.es_especialidad, false) AS es_especialidad, p.imagen_url,
               c.codigo as categoria, c.badge_class, c.nombre as categoria_nombre
        FROM productos p
        LEFT JOIN categorias c ON p.categoria_id = c.id
        WHERE p.cafeteria_id = $1
      `;

      if (!all) {
        query += ' AND p.disponible = true';
      }

      if (onlySpecialties) {
        query += ' AND COALESCE(p.es_especialidad, false) = true';
      }

      if (category && category !== 'todos') {
        params.push(category);
        query += ` AND c.codigo = $${params.length}`;
      }

      if (search) {
        params.push(`%${search}%`);
        query += ` AND (LOWER(p.nombre) LIKE LOWER($${params.length}::text) OR LOWER(p.descripcion) LIKE LOWER($${params.length}::text))`;
      }

      query += ' ORDER BY COALESCE(p.es_especialidad, false) DESC, p.id ASC';
      const res = await pool.query(query, params);
      return res.rows;
    } catch {
      return filterFallbackProducts(cafId, category, search, all, onlySpecialties);
    }
  }
  return filterFallbackProducts(cafId, category, search, all, onlySpecialties);
}

function filterFallbackProducts(cafId, category, search, all = false, onlySpecialties = false) {
  let list = fallbackProducts.filter(p => p.cafeteria_id === cafId);
  if (!all) {
    list = list.filter(p => p.disponible);
  }
  if (onlySpecialties) {
    list = list.filter(p => p.es_especialidad);
  }
  if (category && category !== 'todos') {
    list = list.filter(p => p.categoria === category);
  }
  if (search) {
    const s = search.toLowerCase();
    list = list.filter(p => p.nombre.toLowerCase().includes(s) || (p.descripcion && p.descripcion.toLowerCase().includes(s)));
  }
  return list.sort((a, b) => Number(b.es_especialidad) - Number(a.es_especialidad) || a.id - b.id);
}

async function createProduct(prod) {
  const { cafeteria_id, categoria_id, nombre, descripcion, precio, disponible, es_especialidad, imagen_url } = prod;
  const cafId = parseInt(cafeteria_id, 10) || 1;
  const isDisp = disponible !== undefined ? Boolean(disponible) : true;
  const isSpec = Boolean(es_especialidad);
  const catId = parseInt(categoria_id, 10) || 1;
  const priceVal = Math.max(0, parseFloat(precio) || 0);
  const imgUrl = normalizeImageUrl(imagen_url) || null;

  if (isConnected) {
    const res = await pool.query(
      `INSERT INTO productos (cafeteria_id, categoria_id, nombre, descripcion, precio, disponible, es_especialidad, imagen_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, cafeteria_id, categoria_id, nombre, descripcion, precio::float, disponible, es_especialidad, imagen_url`,
      [cafId, catId, nombre, descripcion || '', priceVal, isDisp, isSpec, imgUrl]
    );
    return { success: true, product: res.rows[0] };
  }

  const catObj = initialCategories.find(c => c.id === catId) || initialCategories[0];
  const newProd = {
    id: fallbackProducts.length ? Math.max(...fallbackProducts.map(p => p.id)) + 1 : 1,
    cafeteria_id: cafId,
    categoria_id: catId,
    categoria: catObj.codigo,
    categoria_nombre: catObj.nombre,
    badge_class: catObj.badge_class,
    nombre,
    descripcion: descripcion || '',
    precio: priceVal,
    disponible: isDisp,
    es_especialidad: isSpec,
    imagen_url: imgUrl
  };
  fallbackProducts.push(newProd);
  return { success: true, product: newProd };
}

async function updateProduct(id, cafeteriaId, prod) {
  const prodId = parseInt(id, 10);
  const cafId = parseInt(cafeteriaId, 10);
  if (isNaN(prodId) || isNaN(cafId)) return { success: false, error: 'Identificador inválido' };

  const { categoria_id, nombre, descripcion, precio, disponible, es_especialidad, imagen_url } = prod;
  const hasImageUpdate = imagen_url !== undefined;
  const cleanImg = hasImageUpdate ? normalizeImageUrl(imagen_url) : undefined;

  if (isConnected) {
    const res = await pool.query(
      `UPDATE productos
       SET categoria_id = COALESCE($1::integer, categoria_id),
           nombre = COALESCE($2::varchar, nombre),
           descripcion = COALESCE($3::text, descripcion),
           precio = COALESCE($4::numeric, precio),
           disponible = COALESCE($5::boolean, disponible),
           es_especialidad = COALESCE($6::boolean, es_especialidad),
           imagen_url = CASE WHEN $7::boolean THEN $8::text ELSE imagen_url END
       WHERE id = $9::integer AND cafeteria_id = $10::integer
       RETURNING id, cafeteria_id, categoria_id, nombre, descripcion, precio::float, disponible, es_especialidad, imagen_url`,
      [
        categoria_id !== undefined ? parseInt(categoria_id, 10) : null,
        nombre !== undefined ? nombre : null,
        descripcion !== undefined ? descripcion : null,
        precio !== undefined ? Math.max(0, parseFloat(precio)) : null,
        disponible !== undefined ? Boolean(disponible) : null,
        es_especialidad !== undefined ? Boolean(es_especialidad) : null,
        hasImageUpdate,
        hasImageUpdate ? cleanImg : null,
        prodId,
        cafId
      ]
    );
    if (res.rows.length === 0) return { success: false, error: 'Producto no encontrado en esta cafetería' };
    return { success: true, product: res.rows[0] };
  }

  const existing = fallbackProducts.find(p => p.id === prodId && p.cafeteria_id === cafId);
  if (!existing) return { success: false, error: 'Producto no encontrado en esta cafetería' };

  if (categoria_id !== undefined) {
    existing.categoria_id = parseInt(categoria_id, 10);
    const catObj = initialCategories.find(c => c.id === existing.categoria_id);
    if (catObj) {
      existing.categoria = catObj.codigo;
      existing.categoria_nombre = catObj.nombre;
      existing.badge_class = catObj.badge_class;
    }
  }
  if (nombre !== undefined) existing.nombre = nombre;
  if (descripcion !== undefined) existing.descripcion = descripcion;
  if (precio !== undefined) existing.precio = Math.max(0, parseFloat(precio));
  if (disponible !== undefined) existing.disponible = Boolean(disponible);
  if (es_especialidad !== undefined) existing.es_especialidad = Boolean(es_especialidad);
  if (hasImageUpdate) existing.imagen_url = cleanImg;

  return { success: true, product: existing };
}

async function deleteProduct(id, cafeteriaId) {
  const prodId = parseInt(id, 10);
  const cafId = parseInt(cafeteriaId, 10);
  if (isNaN(prodId) || isNaN(cafId)) return { success: false, error: 'Identificador inválido' };

  if (isConnected) {
    const res = await pool.query(
      'DELETE FROM productos WHERE id = $1 AND cafeteria_id = $2 RETURNING id',
      [prodId, cafId]
    );
    if (res.rows.length === 0) return { success: false, error: 'Producto no encontrado en esta cafetería' };
    return { success: true, id: prodId };
  }

  const idx = fallbackProducts.findIndex(p => p.id === prodId && p.cafeteria_id === cafId);
  if (idx === -1) return { success: false, error: 'Producto no encontrado en esta cafetería' };
  fallbackProducts.splice(idx, 1);
  return { success: true, id: prodId };
}

async function toggleProductAvailability(id, cafeteriaId) {
  const prodId = parseInt(id, 10);
  const cafId = parseInt(cafeteriaId, 10);
  if (isNaN(prodId) || isNaN(cafId)) return { success: false, error: 'Identificador inválido' };

  if (isConnected) {
    const res = await pool.query(
      `UPDATE productos
       SET disponible = NOT disponible
       WHERE id = $1 AND cafeteria_id = $2
       RETURNING id, cafeteria_id, nombre, precio::float, disponible, es_especialidad, imagen_url`,
      [prodId, cafId]
    );
    if (res.rows.length === 0) return { success: false, error: 'Producto no encontrado en esta cafetería' };
    return { success: true, product: res.rows[0] };
  }

  const item = fallbackProducts.find(p => p.id === prodId && p.cafeteria_id === cafId);
  if (item) {
    item.disponible = !item.disponible;
    return { success: true, product: item };
  }
  return { success: false, error: 'Producto no encontrado en esta cafetería' };
}

async function getStudentAccount(numeroControl) {
  const clean = normalizeControl(numeroControl);
  if (!clean) return null;
  const todayLocal = getLocalDateString();

  if (isConnected) {
    try {
      const res = await pool.query(
        `SELECT p.numero_control, COALESCE(p.tipo, 'Alumno') AS tipo, p.nombre_completo, p.carrera, p.tiene_beca, p.activo,
                p.pony_puntos_iniciales,
                TO_CHAR(p.ultima_beca_fecha, 'YYYY-MM-DD') AS padron_ultima_beca_str,
                (p.ultima_beca_fecha = CURRENT_DATE) AS padron_beca_usada_hoy,
                pr.id AS perfil_id, pr.pony_puntos,
                TO_CHAR(pr.ultima_beca_fecha, 'YYYY-MM-DD') AS ultima_beca_str,
                (pr.ultima_beca_fecha = CURRENT_DATE) AS beca_usada_hoy
         FROM padron_estudiantes p
         LEFT JOIN perfiles_estudiantes pr ON UPPER(pr.numero_control) = UPPER(p.numero_control)
         WHERE UPPER(p.numero_control) = $1
         LIMIT 1`,
        [clean]
      );
      if (res.rows.length === 0) return null;
      const r = res.rows[0];
      const profilePart = r.perfil_id
        ? {
          id: r.perfil_id,
          pony_puntos: r.pony_puntos,
          ultima_beca_str: r.ultima_beca_str,
          beca_usada_hoy: r.beca_usada_hoy
        }
        : null;
      return buildPublicStudent(r, profilePart, todayLocal);
    } catch {
      return findFallbackStudentAccount(clean, todayLocal);
    }
  }

  return findFallbackStudentAccount(clean, todayLocal);
}

function findFallbackStudentAccount(clean, todayLocal) {
  const padron = fallbackPadron.find(p => p.numero_control.toUpperCase() === clean);
  if (!padron) return null;
  const profile = fallbackProfiles.find(pr => pr.numero_control.toUpperCase() === clean) || null;
  return buildPublicStudent(padron, profile, todayLocal);
}

async function registerStudentProfile(numeroControl, password) {
  const clean = normalizeControl(numeroControl);
  const cleanPass = String(password || '');
  if (!clean) throw createHttpError('Ingresa tu Número de Control.', 400);
  if (cleanPass.length < 4) throw createHttpError('La contraseña debe tener al menos 4 caracteres.', 400);

  const passHash = hashPassword(cleanPass);
  const todayLocal = getLocalDateString();

  if (isConnected) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const padRes = await client.query(
        `SELECT numero_control, COALESCE(tipo, 'Alumno') AS tipo, nombre_completo, carrera, tiene_beca, activo, pony_puntos_iniciales,
                ultima_beca_fecha, TO_CHAR(ultima_beca_fecha, 'YYYY-MM-DD') AS padron_ultima_beca_str,
                (ultima_beca_fecha = CURRENT_DATE) AS padron_beca_usada_hoy
         FROM padron_estudiantes
         WHERE UPPER(numero_control) = $1
         FOR UPDATE`,
        [clean]
      );
      if (padRes.rows.length === 0) {
        throw createHttpError(`El Número de Control ${clean} no está registrado en el padrón del ITM.`, 404);
      }
      const padron = padRes.rows[0];
      if (!padron.activo) {
        throw createHttpError(`El Número de Control ${clean} no se encuentra activo en el padrón.`, 403);
      }

      const existing = await client.query(
        'SELECT id FROM perfiles_estudiantes WHERE UPPER(numero_control) = $1',
        [clean]
      );
      if (existing.rows.length > 0) {
        throw createHttpError('Este Número de Control ya tiene una cuenta activa. Inicia sesión con tu contraseña.', 409);
      }

      const ins = await client.query(
        `INSERT INTO perfiles_estudiantes (numero_control, password_hash, pony_puntos, ultima_beca_fecha)
         VALUES ($1, $2, $3, $4)
         RETURNING id, numero_control, pony_puntos,
                   TO_CHAR(ultima_beca_fecha, 'YYYY-MM-DD') AS ultima_beca_str,
                   (ultima_beca_fecha = CURRENT_DATE) AS beca_usada_hoy`,
        [padron.numero_control, passHash, parseInt(padron.pony_puntos_iniciales || 0, 10), padron.ultima_beca_fecha || null]
      );

      await client.query('COMMIT');
      client.release();
      return buildPublicStudent(padron, ins.rows[0], todayLocal);
    } catch (err) {
      await client.query('ROLLBACK');
      client.release();
      throw err;
    }
  }

  const padron = fallbackPadron.find(p => p.numero_control.toUpperCase() === clean);
  if (!padron) {
    throw createHttpError(`El Número de Control ${clean} no está registrado en el padrón del ITM.`, 404);
  }
  if (!padron.activo) {
    throw createHttpError(`El Número de Control ${clean} no se encuentra activo en el padrón.`, 403);
  }
  if (fallbackProfiles.some(pr => pr.numero_control.toUpperCase() === clean)) {
    throw createHttpError('Este Número de Control ya tiene una cuenta activa. Inicia sesión con tu contraseña.', 409);
  }

  const newProfile = {
    id: fallbackProfiles.length ? Math.max(...fallbackProfiles.map(p => p.id)) + 1 : 1,
    numero_control: padron.numero_control,
    password_hash: passHash,
    pony_puntos: parseInt(padron.pony_puntos_iniciales || 0, 10),
    ultima_beca_fecha: padron.ultima_beca_fecha || null,
    creado_en: new Date().toISOString()
  };
  fallbackProfiles.push(newProfile);
  return buildPublicStudent(padron, newProfile, todayLocal);
}

async function authenticateStudent(numeroControl, password) {
  const clean = normalizeControl(numeroControl);
  const cleanPass = String(password || '');
  if (!clean || !cleanPass) {
    throw createHttpError('Ingresa tu Número de Control y contraseña.', 400);
  }
  const todayLocal = getLocalDateString();

  if (isConnected) {
    const res = await pool.query(
      `SELECT p.numero_control, COALESCE(p.tipo, 'Alumno') AS tipo, p.nombre_completo, p.carrera, p.tiene_beca, p.activo,
              p.pony_puntos_iniciales,
              TO_CHAR(p.ultima_beca_fecha, 'YYYY-MM-DD') AS padron_ultima_beca_str,
              (p.ultima_beca_fecha = CURRENT_DATE) AS padron_beca_usada_hoy,
              pr.id AS perfil_id, pr.password_hash, pr.pony_puntos,
              TO_CHAR(pr.ultima_beca_fecha, 'YYYY-MM-DD') AS ultima_beca_str,
              (pr.ultima_beca_fecha = CURRENT_DATE) AS beca_usada_hoy
       FROM perfiles_estudiantes pr
       INNER JOIN padron_estudiantes p ON UPPER(p.numero_control) = UPPER(pr.numero_control)
       WHERE UPPER(pr.numero_control) = $1
       LIMIT 1`,
      [clean]
    );
    if (res.rows.length === 0) {
      throw createHttpError('Cuenta no encontrada. Si eres estudiante del ITM, activa tu perfil primero.', 401);
    }
    const row = res.rows[0];
    if (!row.activo) {
      throw createHttpError('Esta cuenta estudiantil está inactiva en el padrón.', 403);
    }
    if (!verifyPassword(cleanPass, row.password_hash)) {
      throw createHttpError('Contraseña incorrecta para este Número de Control.', 401);
    }
    return buildPublicStudent(row, {
      id: row.perfil_id,
      pony_puntos: row.pony_puntos,
      ultima_beca_str: row.ultima_beca_str,
      beca_usada_hoy: row.beca_usada_hoy
    }, todayLocal);
  }

  const profile = fallbackProfiles.find(pr => pr.numero_control.toUpperCase() === clean);
  if (!profile) {
    throw createHttpError('Cuenta no encontrada. Si eres estudiante del ITM, activa tu perfil primero.', 401);
  }
  const padron = fallbackPadron.find(p => p.numero_control.toUpperCase() === clean);
  if (!padron || !padron.activo) {
    throw createHttpError('Esta cuenta estudiantil está inactiva en el padrón.', 403);
  }
  if (!verifyPassword(cleanPass, profile.password_hash)) {
    throw createHttpError('Contraseña incorrecta para este Número de Control.', 401);
  }
  return buildPublicStudent(padron, profile, todayLocal);
}

async function listPadronStudents() {
  const todayLocal = getLocalDateString();
  if (isConnected) {
    try {
      const res = await pool.query(
        `SELECT p.numero_control, COALESCE(p.tipo, 'Alumno') AS tipo, p.nombre_completo, p.carrera, p.tiene_beca, p.activo,
                p.pony_puntos_iniciales, p.creado_en,
                TO_CHAR(p.ultima_beca_fecha, 'YYYY-MM-DD') AS padron_ultima_beca_str,
                (p.ultima_beca_fecha = CURRENT_DATE) AS padron_beca_usada_hoy,
                pr.id AS perfil_id, pr.pony_puntos,
                TO_CHAR(pr.ultima_beca_fecha, 'YYYY-MM-DD') AS ultima_beca_str,
                (pr.ultima_beca_fecha = CURRENT_DATE) AS beca_usada_hoy
         FROM padron_estudiantes p
         LEFT JOIN perfiles_estudiantes pr ON UPPER(pr.numero_control) = UPPER(p.numero_control)
         ORDER BY p.creado_en DESC, p.numero_control ASC`
      );
      return res.rows.map(r => buildPublicStudent(r, r.perfil_id ? {
        id: r.perfil_id,
        pony_puntos: r.pony_puntos,
        ultima_beca_str: r.ultima_beca_str,
        beca_usada_hoy: r.beca_usada_hoy
      } : null, todayLocal));
    } catch {
      return fallbackPadron.map(p => {
        const pr = fallbackProfiles.find(x => x.numero_control.toUpperCase() === p.numero_control.toUpperCase()) || null;
        return buildPublicStudent(p, pr, todayLocal);
      });
    }
  }

  return fallbackPadron.map(p => {
    const pr = fallbackProfiles.find(x => x.numero_control.toUpperCase() === p.numero_control.toUpperCase()) || null;
    return buildPublicStudent(p, pr, todayLocal);
  });
}

function normalizeMemberRole(value) {
  const raw = String(value || '').trim().toLowerCase();
  return raw === 'profesor' ? 'Profesor' : 'Alumno';
}

async function createPadronStudent(data) {
  const cleanControl = normalizeControl(data.numero_control);
  const cleanTipo = normalizeMemberRole(data.tipo);
  const cleanNombre = String(data.nombre_completo || '').trim();
  const cleanCarrera = String(data.carrera || '').trim() || 'Instituto Tecnológico de Morelia';
  const tieneBeca = Boolean(data.tiene_beca);
  const puntosIniciales = Math.max(0, parseInt(data.pony_puntos, 10) || 0);

  if (!cleanControl || cleanControl.length < 3 || cleanControl.length > 20) {
    throw createHttpError('El Número de Control / Tarjeta debe tener entre 3 y 20 caracteres.', 400);
  }
  if (!cleanNombre) {
    throw createHttpError('El nombre completo es obligatorio.', 400);
  }

  const todayLocal = getLocalDateString();

  if (isConnected) {
    const exists = await pool.query(
      'SELECT numero_control FROM padron_estudiantes WHERE UPPER(numero_control) = $1::text',
      [cleanControl]
    );
    if (exists.rows.length > 0) {
      throw createHttpError(`El identificador ${cleanControl} ya existe en el padrón.`, 409);
    }

    const res = await pool.query(
      `INSERT INTO padron_estudiantes (numero_control, tipo, nombre_completo, carrera, tiene_beca, activo, pony_puntos_iniciales)
       VALUES ($1::varchar, $2::varchar, $3::varchar, $4::varchar, $5::boolean, true, $6::integer)
       RETURNING *`,
      [cleanControl, cleanTipo, cleanNombre, cleanCarrera, tieneBeca, puntosIniciales]
    );
    return buildPublicStudent(res.rows[0], null, todayLocal);
  }

  if (fallbackPadron.some(p => p.numero_control.toUpperCase() === cleanControl)) {
    throw createHttpError(`El identificador ${cleanControl} ya existe en el padrón.`, 409);
  }

  const entry = {
    numero_control: cleanControl,
    tipo: cleanTipo,
    nombre_completo: cleanNombre,
    carrera: cleanCarrera,
    tiene_beca: tieneBeca,
    activo: true,
    pony_puntos_iniciales: puntosIniciales,
    ultima_beca_fecha: null,
    creado_en: new Date().toISOString()
  };
  fallbackPadron.unshift(entry);
  return buildPublicStudent(entry, null, todayLocal);
}

async function updatePadronStudent(numeroControl, data) {
  const cleanControl = normalizeControl(numeroControl);
  if (!cleanControl) throw createHttpError('Identificador de padrón inválido.', 400);

  const cleanTipo = data.tipo !== undefined ? normalizeMemberRole(data.tipo) : undefined;
  const cleanNombre = data.nombre_completo !== undefined ? String(data.nombre_completo).trim() : undefined;
  const cleanCarrera = data.carrera !== undefined ? (String(data.carrera).trim() || 'Instituto Tecnológico de Morelia') : undefined;
  const tieneBeca = data.tiene_beca !== undefined ? Boolean(data.tiene_beca) : undefined;
  const activo = data.activo !== undefined ? Boolean(data.activo) : undefined;
  const hasPuntos = data.pony_puntos !== undefined && data.pony_puntos !== '';
  const puntosVal = hasPuntos ? Math.max(0, parseInt(data.pony_puntos, 10) || 0) : undefined;

  if (cleanNombre !== undefined && !cleanNombre) {
    throw createHttpError('El nombre completo no puede quedar vacío.', 400);
  }

  if (isConnected) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const upd = await client.query(
        `UPDATE padron_estudiantes
         SET tipo = COALESCE($1::varchar, tipo),
             nombre_completo = COALESCE($2::varchar, nombre_completo),
             carrera = COALESCE($3::varchar, carrera),
             tiene_beca = COALESCE($4::boolean, tiene_beca),
             activo = COALESCE($5::boolean, activo),
             pony_puntos_iniciales = COALESCE($6::integer, pony_puntos_iniciales)
         WHERE UPPER(numero_control) = $7::text
         RETURNING numero_control`,
        [
          cleanTipo !== undefined ? cleanTipo : null,
          cleanNombre !== undefined ? cleanNombre : null,
          cleanCarrera !== undefined ? cleanCarrera : null,
          tieneBeca !== undefined ? tieneBeca : null,
          activo !== undefined ? activo : null,
          hasPuntos ? puntosVal : null,
          cleanControl
        ]
      );
      if (upd.rows.length === 0) {
        throw createHttpError('Usuario no encontrado en el padrón.', 404);
      }

      if (hasPuntos) {
        await client.query(
          'UPDATE perfiles_estudiantes SET pony_puntos = $1::integer WHERE UPPER(numero_control) = $2::text',
          [puntosVal, cleanControl]
        );
      }

      await client.query('COMMIT');
      client.release();
      return await getStudentAccount(cleanControl);
    } catch (err) {
      await client.query('ROLLBACK');
      client.release();
      throw err;
    }
  }

  const found = fallbackPadron.find(p => p.numero_control.toUpperCase() === cleanControl);
  if (!found) throw createHttpError('Usuario no encontrado en el padrón.', 404);
  if (cleanTipo !== undefined) found.tipo = cleanTipo;
  if (cleanNombre !== undefined) found.nombre_completo = cleanNombre;
  if (cleanCarrera !== undefined) found.carrera = cleanCarrera;
  if (tieneBeca !== undefined) found.tiene_beca = tieneBeca;
  if (activo !== undefined) found.activo = activo;
  if (hasPuntos) {
    found.pony_puntos_iniciales = puntosVal;
    const prof = fallbackProfiles.find(pr => pr.numero_control.toUpperCase() === cleanControl);
    if (prof) prof.pony_puntos = puntosVal;
  }
  return await getStudentAccount(cleanControl);
}

async function deletePadronStudent(numeroControl) {
  const cleanControl = normalizeControl(numeroControl);
  if (!cleanControl) throw createHttpError('Identificador de padrón inválido.', 400);

  if (isConnected) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const existing = await client.query(
        'SELECT numero_control FROM padron_estudiantes WHERE UPPER(numero_control) = $1::text FOR UPDATE',
        [cleanControl]
      );
      if (existing.rows.length === 0) {
        throw createHttpError('Usuario no encontrado en el padrón.', 404);
      }

      const ordersRes = await client.query(
        'SELECT COUNT(*)::integer AS total FROM ordenes WHERE UPPER(cliente_matricula) = $1::text',
        [cleanControl]
      );
      const orderCount = parseInt(ordersRes.rows[0].total || 0, 10);

      if (orderCount === 0) {
        await client.query(
          'DELETE FROM perfiles_estudiantes WHERE UPPER(numero_control) = $1::text',
          [cleanControl]
        );
        await client.query(
          'DELETE FROM padron_estudiantes WHERE UPPER(numero_control) = $1::text',
          [cleanControl]
        );
        await client.query('COMMIT');
        client.release();
        return {
          success: true,
          deleted: true,
          profile_removed: true,
          message: `Usuario ${cleanControl} y su perfil eliminados correctamente.`
        };
      }

      await client.query(
        'UPDATE padron_estudiantes SET activo = false WHERE UPPER(numero_control) = $1::text',
        [cleanControl]
      );
      await client.query('COMMIT');
      client.release();
      return {
        success: true,
        deleted: false,
        deactivated: true,
        order_count: orderCount,
        message: `El usuario ${cleanControl} tiene ${orderCount} órdenes registradas. Se desactivó para preservar su perfil e historial.`
      };
    } catch (err) {
      await client.query('ROLLBACK');
      client.release();
      throw err;
    }
  }

  const idx = fallbackPadron.findIndex(p => p.numero_control.toUpperCase() === cleanControl);
  if (idx === -1) throw createHttpError('Usuario no encontrado en el padrón.', 404);

  const orderCount = fallbackOrders.filter(o => o.cliente_matricula && o.cliente_matricula.toUpperCase() === cleanControl).length;
  if (orderCount === 0) {
    const profIdx = fallbackProfiles.findIndex(pr => pr.numero_control.toUpperCase() === cleanControl);
    if (profIdx !== -1) fallbackProfiles.splice(profIdx, 1);
    fallbackPadron.splice(idx, 1);
    return {
      success: true,
      deleted: true,
      profile_removed: true,
      message: `Usuario ${cleanControl} y su perfil eliminados correctamente.`
    };
  }

  fallbackPadron[idx].activo = false;
  return {
    success: true,
    deleted: false,
    deactivated: true,
    order_count: orderCount,
    message: `El usuario ${cleanControl} tiene ${orderCount} órdenes registradas. Se desactivó para preservar su perfil e historial.`
  };
}

async function getOrdersByControl(numeroControl) {
  const clean = normalizeControl(numeroControl);
  if (!clean) return [];

  if (isConnected) {
    try {
      const res = await pool.query(`
        SELECT o.*,
          c.nombre AS cafeteria_nombre,
          c.codigo AS cafeteria_codigo,
          COALESCE(
            json_agg(
              json_build_object(
                'id', d.id,
                'nombre', d.nombre_producto,
                'cantidad', d.cantidad,
                'precio', d.precio_unitario,
                'subtotal', d.subtotal,
                'notas', d.notas,
                'modificadores', d.modificadores
              ) ORDER BY d.id ASC
            ) FILTER (WHERE d.id IS NOT NULL),
            '[]'
          ) as items
        FROM ordenes o
        LEFT JOIN cafeterias c ON o.cafeteria_id = c.id
        LEFT JOIN detalle_orden d ON o.id = d.orden_id
        WHERE UPPER(o.cliente_matricula) = $1
        GROUP BY o.id, c.nombre, c.codigo
        ORDER BY o.creado_en DESC
        LIMIT 50
      `, [clean]);
      return res.rows.map(normalizeOrderOutput);
    } catch {
      return fallbackOrders
        .filter(o => o.cliente_matricula && o.cliente_matricula.toUpperCase() === clean)
        .map(normalizeOrderOutput);
    }
  }

  return fallbackOrders
    .filter(o => o.cliente_matricula && o.cliente_matricula.toUpperCase() === clean)
    .map(normalizeOrderOutput);
}

function validateScheduledTimeLocal(horaEntrega) {
  const formatted = formatHoraEntrega(horaEntrega);
  if (!formatted || !/^\d{2}:\d{2}$/.test(formatted)) {
    throw createHttpError('Selecciona un horario de recolección válido (HH:MM).', 400);
  }
  const [hours, minutes] = formatted.split(':').map(Number);
  if (hours < 7 || hours > 20 || minutes < 0 || minutes > 59) {
    throw createHttpError('El horario de recolección debe estar dentro del servicio de cafetería.', 400);
  }
  const now = new Date();
  const slotDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0, 0);
  const minAllowed = new Date(now.getTime() + 10 * 60 * 1000);
  if (slotDate.getTime() < minAllowed.getTime()) {
    throw createHttpError('El horario programado ya pasó o es demasiado próximo. Selecciona un horario futuro.', 400);
  }
  return formatted;
}

async function createOrder(orderData) {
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
  } = orderData;

  const cleanPayment = String(metodo_pago || 'Efectivo').trim();
  if (!VALID_PAYMENT_METHODS.includes(cleanPayment)) {
    throw createHttpError('Método de pago no permitido. Solo se acepta Efectivo o Pony Puntos.', 400);
  }

  const cafId = parseInt(cafeteria_id, 10) || 1;
  const cafeteriaMeta = await getCafeteriaById(cafId);
  if (!cafeteriaMeta) {
    throw createHttpError('La cafetería seleccionada no existe o no está disponible.', 400);
  }

  const isProgramado = tipo_entrega === 'PROGRAMADA';
  const validatedHora = isProgramado ? validateScheduledTimeLocal(hora_entrega) : null;

  const isPonyPuntos = cleanPayment === 'Pony Puntos';
  const isEfectivo = cleanPayment === 'Efectivo';
  const isBeca = (cliente_tipo && cliente_tipo.startsWith('Beca Alimenticia')) || (parseFloat(descuento) > 0);

  const cleanGeneralCtrl = normalizeControl(numero_control || cliente_matricula);
  const cleanBecaCtrl = normalizeControl(beca_matricula || (isBeca ? cleanGeneralCtrl : ''));
  const cleanPuntosCtrl = normalizeControl(puntos_matricula || (isPonyPuntos ? cleanGeneralCtrl : cleanGeneralCtrl));
  const storedControl = (isPonyPuntos ? cleanPuntosCtrl : '') || cleanBecaCtrl || cleanGeneralCtrl || null;

  const totalNum = Math.max(0, parseFloat(total) || 0);
  const puntosRequeridos = isPonyPuntos ? Math.ceil(totalNum) : 0;
  let puntosGanados = 0;
  let puntosUsados = 0;
  let nuevoSaldoPuntos = null;

  const todayLocal = getLocalDateString();

  if (isConnected) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (isBeca && !cleanBecaCtrl) {
        throw createHttpError('Se requiere el Número de Control del becario para aplicar Beca Alimenticia.', 400);
      }
      if (isPonyPuntos && !cleanPuntosCtrl) {
        throw createHttpError('Inicia sesión o ingresa tu Número de Control para pagar con Pony Puntos.', 400);
      }

      const controlsToLock = Array.from(new Set([
        ...(isBeca ? [cleanBecaCtrl] : []),
        ...(isPonyPuntos ? [cleanPuntosCtrl] : []),
        ...(isEfectivo && cleanGeneralCtrl ? [cleanGeneralCtrl] : [])
      ])).filter(Boolean).sort();

      const lockedPadron = new Map();
      const lockedProfiles = new Map();

      for (const ctrl of controlsToLock) {
        const padRes = await client.query(
          `SELECT numero_control, nombre_completo, carrera, tiene_beca, activo, pony_puntos_iniciales,
                  ultima_beca_fecha, (ultima_beca_fecha = CURRENT_DATE) AS padron_beca_usada_hoy
           FROM padron_estudiantes
           WHERE UPPER(numero_control) = $1
           FOR UPDATE`,
          [ctrl]
        );
        if (padRes.rows.length > 0) {
          lockedPadron.set(ctrl, padRes.rows[0]);
        }

        const profRes = await client.query(
          `SELECT id, numero_control, pony_puntos, ultima_beca_fecha,
                  (ultima_beca_fecha = CURRENT_DATE) AS perfil_beca_usada_hoy
           FROM perfiles_estudiantes
           WHERE UPPER(numero_control) = $1
           FOR UPDATE`,
          [ctrl]
        );
        if (profRes.rows.length > 0) {
          lockedProfiles.set(ctrl, profRes.rows[0]);
        }
      }

      let resolvedName = cliente_nombre;

      if (isBeca) {
        const padAcc = lockedPadron.get(cleanBecaCtrl);
        const profAcc = lockedProfiles.get(cleanBecaCtrl);
        if (!padAcc) {
          throw createHttpError(`El Número de Control ${cleanBecaCtrl} no está registrado en el padrón del ITM.`, 400);
        }
        if (!padAcc.activo) {
          throw createHttpError(`El Número de Control ${cleanBecaCtrl} no se encuentra activo.`, 400);
        }
        if (!padAcc.tiene_beca) {
          throw createHttpError(`El Número de Control ${cleanBecaCtrl} no cuenta con Beca Alimenticia asignada.`, 400);
        }
        if (padAcc.padron_beca_usada_hoy || (profAcc && profAcc.perfil_beca_usada_hoy)) {
          throw createHttpError('Esta Beca Alimenticia ya fue utilizada hoy en el campus (Límite: 1 por día).', 400);
        }

        await client.query(
          'UPDATE padron_estudiantes SET ultima_beca_fecha = CURRENT_DATE WHERE UPPER(numero_control) = $1',
          [cleanBecaCtrl]
        );
        if (profAcc) {
          await client.query(
            'UPDATE perfiles_estudiantes SET ultima_beca_fecha = CURRENT_DATE WHERE id = $1',
            [profAcc.id]
          );
        }
        if (!resolvedName) resolvedName = padAcc.nombre_completo;
      }

      if (isPonyPuntos) {
        const padAcc = lockedPadron.get(cleanPuntosCtrl);
        const profAcc = lockedProfiles.get(cleanPuntosCtrl);
        if (!padAcc) {
          throw createHttpError(`El Número de Control ${cleanPuntosCtrl} no está registrado en el padrón del ITM.`, 400);
        }
        if (!profAcc) {
          throw createHttpError(`El Número de Control ${cleanPuntosCtrl} aún no tiene perfil activado. Activa tu cuenta en "Mi Perfil" para usar Pony Puntos.`, 400);
        }
        const puntosActuales = parseInt(profAcc.pony_puntos || 0, 10);
        if (puntosActuales < puntosRequeridos) {
          throw createHttpError(`Pony Puntos insuficientes. Saldo actual: ${puntosActuales} pts ($${puntosActuales}.00), requeridos: ${puntosRequeridos} pts.`, 400);
        }
        const upd = await client.query(
          'UPDATE perfiles_estudiantes SET pony_puntos = pony_puntos - $1 WHERE id = $2 RETURNING pony_puntos',
          [puntosRequeridos, profAcc.id]
        );
        puntosUsados = puntosRequeridos;
        nuevoSaldoPuntos = parseInt(upd.rows[0].pony_puntos, 10);
        if (!resolvedName) resolvedName = padAcc.nombre_completo;
      }

      if (isEfectivo && cleanGeneralCtrl) {
        const padAcc = lockedPadron.get(cleanGeneralCtrl);
        const profAcc = lockedProfiles.get(cleanGeneralCtrl);
        if (padAcc && padAcc.activo && profAcc) {
          const earned = Math.floor(totalNum / 15);
          if (earned > 0) {
            const upd = await client.query(
              'UPDATE perfiles_estudiantes SET pony_puntos = pony_puntos + $1 WHERE id = $2 RETURNING pony_puntos',
              [earned, profAcc.id]
            );
            puntosGanados = earned;
            nuevoSaldoPuntos = parseInt(upd.rows[0].pony_puntos, 10);
          } else {
            nuevoSaldoPuntos = parseInt(profAcc.pony_puntos || 0, 10);
          }
          if (!resolvedName) resolvedName = padAcc.nombre_completo;
        }
      }

      let createdOrder = null;
      for (let attempt = 0; attempt < 10; attempt++) {
        const { numero_orden, folio } = generateFolioCandidate();
        try {
          const orderInsert = await client.query(
            `INSERT INTO ordenes (
               cafeteria_id, numero_orden, folio, cliente_nombre, cliente_matricula, cliente_tipo,
               metodo_pago, tipo_entrega, hora_entrega, notas, subtotal, descuento, impuestos, total,
               puntos_ganados, puntos_usados, estado
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 'Pendiente')
             RETURNING *`,
            [
              cafId,
              numero_orden,
              folio,
              resolvedName || 'Cliente General',
              storedControl,
              cliente_tipo || 'General',
              cleanPayment,
              isProgramado ? 'PROGRAMADA' : 'INMEDIATA',
              validatedHora,
              notas || '',
              subtotal,
              descuento || 0,
              impuestos || 0,
              totalNum,
              puntosGanados,
              puntosUsados
            ]
          );
          createdOrder = orderInsert.rows[0];
          break;
        } catch (insertErr) {
          if (insertErr.code === '23505' && attempt < 9) {
            continue;
          }
          throw insertErr;
        }
      }

      if (!createdOrder) {
        throw createHttpError('No se pudo generar un folio único para la orden. Intenta de nuevo.', 500);
      }

      if (Array.isArray(items)) {
        for (const item of items) {
          await client.query(
            `INSERT INTO detalle_orden (orden_id, producto_id, nombre_producto, cantidad, precio_unitario, subtotal, notas, modificadores)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              createdOrder.id,
              item.id || null,
              item.nombre,
              item.cantidad,
              item.precio,
              item.subtotal || (item.precio * item.cantidad),
              item.notas || '',
              JSON.stringify(item.modificadores || [])
            ]
          );
        }
      }

      await client.query('COMMIT');
      client.release();
      return {
        success: true,
        puntos_ganados: puntosGanados,
        puntos_usados: puntosUsados,
        nuevo_saldo_puntos: nuevoSaldoPuntos,
        order: normalizeOrderOutput({
          ...createdOrder,
          cafeteria_nombre: cafeteriaMeta.nombre,
          cafeteria_codigo: cafeteriaMeta.codigo
        })
      };
    } catch (err) {
      await client.query('ROLLBACK');
      client.release();
      throw err;
    }
  }

  let resolvedName = cliente_nombre;

  if (isBeca) {
    if (!cleanBecaCtrl) {
      throw createHttpError('Se requiere el Número de Control del becario para aplicar Beca Alimenticia.', 400);
    }
    const padAcc = fallbackPadron.find(p => p.numero_control.toUpperCase() === cleanBecaCtrl);
    const profAcc = fallbackProfiles.find(pr => pr.numero_control.toUpperCase() === cleanBecaCtrl);
    if (!padAcc) {
      throw createHttpError(`El Número de Control ${cleanBecaCtrl} no está registrado en el padrón del ITM.`, 400);
    }
    if (!padAcc.activo) {
      throw createHttpError(`El Número de Control ${cleanBecaCtrl} no se encuentra activo.`, 400);
    }
    if (!padAcc.tiene_beca) {
      throw createHttpError(`El Número de Control ${cleanBecaCtrl} no cuenta con Beca Alimenticia asignada.`, 400);
    }
    const padUsed = getLocalDateString(padAcc.ultima_beca_fecha) === todayLocal;
    const profUsed = profAcc && getLocalDateString(profAcc.ultima_beca_fecha) === todayLocal;
    if (padUsed || profUsed) {
      throw createHttpError('Esta Beca Alimenticia ya fue utilizada hoy en el campus (Límite: 1 por día).', 400);
    }
    if (!resolvedName) resolvedName = padAcc.nombre_completo;
  }

  let pointsProfTarget = null;
  if (isPonyPuntos) {
    if (!cleanPuntosCtrl) {
      throw createHttpError('Inicia sesión o ingresa tu Número de Control para pagar con Pony Puntos.', 400);
    }
    const padAcc = fallbackPadron.find(p => p.numero_control.toUpperCase() === cleanPuntosCtrl);
    const profAcc = fallbackProfiles.find(pr => pr.numero_control.toUpperCase() === cleanPuntosCtrl);
    if (!padAcc) {
      throw createHttpError(`El Número de Control ${cleanPuntosCtrl} no está registrado en el padrón del ITM.`, 400);
    }
    if (!profAcc) {
      throw createHttpError(`El Número de Control ${cleanPuntosCtrl} aún no tiene perfil activado. Activa tu cuenta en "Mi Perfil" para usar Pony Puntos.`, 400);
    }
    if (parseInt(profAcc.pony_puntos || 0, 10) < puntosRequeridos) {
      throw createHttpError(`Pony Puntos insuficientes. Saldo actual: ${profAcc.pony_puntos} pts ($${profAcc.pony_puntos}.00), requeridos: ${puntosRequeridos} pts.`, 400);
    }
    pointsProfTarget = profAcc;
    if (!resolvedName) resolvedName = padAcc.nombre_completo;
  }

  if (isBeca) {
    const padAcc = fallbackPadron.find(p => p.numero_control.toUpperCase() === cleanBecaCtrl);
    const profAcc = fallbackProfiles.find(pr => pr.numero_control.toUpperCase() === cleanBecaCtrl);
    if (padAcc) padAcc.ultima_beca_fecha = todayLocal;
    if (profAcc) profAcc.ultima_beca_fecha = todayLocal;
  }

  if (isPonyPuntos && pointsProfTarget) {
    pointsProfTarget.pony_puntos = Math.max(0, parseInt(pointsProfTarget.pony_puntos || 0, 10) - puntosRequeridos);
    puntosUsados = puntosRequeridos;
    nuevoSaldoPuntos = pointsProfTarget.pony_puntos;
  }

  if (isEfectivo && cleanGeneralCtrl) {
    const padAcc = fallbackPadron.find(p => p.numero_control.toUpperCase() === cleanGeneralCtrl && p.activo);
    const profAcc = fallbackProfiles.find(pr => pr.numero_control.toUpperCase() === cleanGeneralCtrl);
    if (padAcc && profAcc) {
      const earned = Math.floor(totalNum / 15);
      profAcc.pony_puntos = parseInt(profAcc.pony_puntos || 0, 10) + earned;
      puntosGanados = earned;
      nuevoSaldoPuntos = profAcc.pony_puntos;
      if (!resolvedName) resolvedName = padAcc.nombre_completo;
    }
  }

  let candidate = generateFolioCandidate();
  for (let i = 0; i < 10; i++) {
    const exists = fallbackOrders.some(o => o.folio === candidate.folio || o.numero_orden === candidate.numero_orden);
    if (!exists) break;
    candidate = generateFolioCandidate();
  }

  const fallbackOrder = {
    id: fallbackOrders.length ? Math.max(...fallbackOrders.map(o => o.id)) + 1 : 1,
    cafeteria_id: cafId,
    cafeteria_nombre: cafeteriaMeta.nombre,
    cafeteria_codigo: cafeteriaMeta.codigo,
    numero_orden: candidate.numero_orden,
    folio: candidate.folio,
    cliente_nombre: resolvedName || 'Cliente General',
    cliente_matricula: storedControl,
    cliente_tipo: cliente_tipo || 'General',
    metodo_pago: cleanPayment,
    tipo_entrega: isProgramado ? 'PROGRAMADA' : 'INMEDIATA',
    hora_entrega: validatedHora,
    fecha_entrega: todayLocal,
    notas: notas || '',
    subtotal,
    descuento: descuento || 0,
    impuestos: 0,
    total: totalNum,
    puntos_ganados: puntosGanados,
    puntos_usados: puntosUsados,
    estado: 'Pendiente',
    creado_en: new Date().toISOString(),
    items: (items || []).map((it, idx) => ({
      id: idx + 1,
      nombre: it.nombre,
      cantidad: it.cantidad,
      precio: it.precio,
      subtotal: it.subtotal || (it.precio * it.cantidad),
      notas: it.notas || '',
      modificadores: Array.isArray(it.modificadores) ? it.modificadores : []
    }))
  };
  fallbackOrders.unshift(fallbackOrder);
  return {
    success: true,
    puntos_ganados: puntosGanados,
    puntos_usados: puntosUsados,
    nuevo_saldo_puntos: nuevoSaldoPuntos,
    order: normalizeOrderOutput(fallbackOrder)
  };
}

function sortFallbackOrders(orders) {
  return [...orders].sort((a, b) => {
    const aActive = a.estado !== 'Completada' && a.estado !== 'Cancelada';
    const bActive = b.estado !== 'Completada' && b.estado !== 'Cancelada';
    const aProg = a.tipo_entrega === 'PROGRAMADA' && aActive;
    const bProg = b.tipo_entrega === 'PROGRAMADA' && bActive;
    if (aProg && !bProg) return -1;
    if (!aProg && bProg) return 1;
    if (aProg && bProg) {
      const aTime = formatHoraEntrega(a.hora_entrega) || '99:99';
      const bTime = formatHoraEntrega(b.hora_entrega) || '99:99';
      if (aTime !== bTime) return aTime.localeCompare(bTime);
    }
    if (aActive && !bActive) return -1;
    if (!aActive && bActive) return 1;
    return new Date(b.creado_en).getTime() - new Date(a.creado_en).getTime();
  });
}

async function getOrders(cafeteriaId = null) {
  const hasCafFilter = cafeteriaId !== null && cafeteriaId !== undefined && cafeteriaId !== '';
  const cafId = hasCafFilter ? parseInt(cafeteriaId, 10) : null;

  if (isConnected) {
    try {
      const params = [];
      let whereClause = '';
      if (cafId && !isNaN(cafId)) {
        params.push(cafId);
        whereClause = `WHERE o.cafeteria_id = $1`;
      }

      const res = await pool.query(`
        SELECT o.*,
          c.nombre AS cafeteria_nombre,
          c.codigo AS cafeteria_codigo,
          COALESCE(
            json_agg(
              json_build_object(
                'id', d.id,
                'nombre', d.nombre_producto,
                'cantidad', d.cantidad,
                'precio', d.precio_unitario,
                'subtotal', d.subtotal,
                'notas', d.notas,
                'modificadores', d.modificadores
              ) ORDER BY d.id ASC
            ) FILTER (WHERE d.id IS NOT NULL),
            '[]'
          ) as items
        FROM ordenes o
        LEFT JOIN cafeterias c ON o.cafeteria_id = c.id
        LEFT JOIN detalle_orden d ON o.id = d.orden_id
        ${whereClause}
        GROUP BY o.id, c.nombre, c.codigo
        ORDER BY
          CASE
            WHEN o.tipo_entrega = 'PROGRAMADA' AND o.estado NOT IN ('Completada', 'Cancelada') THEN 1
            WHEN o.estado NOT IN ('Completada', 'Cancelada') THEN 2
            ELSE 3
          END,
          CASE
            WHEN o.tipo_entrega = 'PROGRAMADA' AND o.estado NOT IN ('Completada', 'Cancelada') THEN o.hora_entrega
            ELSE NULL
          END ASC NULLS LAST,
          o.creado_en DESC
        LIMIT 200
      `, params);
      return res.rows.map(normalizeOrderOutput);
    } catch {
      const list = cafId ? fallbackOrders.filter(o => o.cafeteria_id === cafId) : fallbackOrders;
      return sortFallbackOrders(list).map(normalizeOrderOutput);
    }
  }

  const list = cafId ? fallbackOrders.filter(o => o.cafeteria_id === cafId) : fallbackOrders;
  return sortFallbackOrders(list).map(normalizeOrderOutput);
}

async function updateOrderStatus(id, cafeteriaId, estado) {
  const orderId = parseInt(id, 10);
  const cafId = parseInt(cafeteriaId, 10);
  if (isNaN(orderId) || isNaN(cafId)) return { success: false, error: 'Identificador inválido' };
  if (!VALID_ORDER_STATUSES.includes(estado)) {
    return { success: false, error: 'Estado de orden no permitido' };
  }

  if (isConnected) {
    const res = await pool.query(
      'UPDATE ordenes SET estado = $1 WHERE id = $2 AND cafeteria_id = $3 RETURNING *',
      [estado, orderId, cafId]
    );
    if (res.rows.length === 0) return { success: false, error: 'Orden no encontrada en esta cafetería' };
    return { success: true, order: normalizeOrderOutput(res.rows[0]) };
  }

  const item = fallbackOrders.find(o => o.id === orderId && o.cafeteria_id === cafId);
  if (item) {
    item.estado = estado;
    return { success: true, order: normalizeOrderOutput(item) };
  }
  return { success: false, error: 'Orden no encontrada en esta cafetería' };
}

async function getOrderByFolio(folio) {
  const cleanFolio = (folio || '').trim();
  if (!cleanFolio) return null;

  if (isConnected) {
    try {
      const res = await pool.query(`
        SELECT o.*,
          c.nombre AS cafeteria_nombre,
          c.codigo AS cafeteria_codigo,
          COALESCE(
            json_agg(
              json_build_object(
                'id', d.id,
                'nombre', d.nombre_producto,
                'cantidad', d.cantidad,
                'precio', d.precio_unitario,
                'subtotal', d.subtotal,
                'notas', d.notas,
                'modificadores', d.modificadores
              ) ORDER BY d.id ASC
            ) FILTER (WHERE d.id IS NOT NULL),
            '[]'
          ) as items
        FROM ordenes o
        LEFT JOIN cafeterias c ON o.cafeteria_id = c.id
        LEFT JOIN detalle_orden d ON o.id = d.orden_id
        WHERE UPPER(o.folio) = UPPER($1::text) OR UPPER(o.numero_orden) = UPPER($1::text)
        GROUP BY o.id, c.nombre, c.codigo
        LIMIT 1
      `, [cleanFolio]);

      return res.rows.length > 0 ? normalizeOrderOutput(res.rows[0]) : null;
    } catch {
      return normalizeOrderOutput(findFallbackOrder(cleanFolio));
    }
  }

  return normalizeOrderOutput(findFallbackOrder(cleanFolio));
}

function findFallbackOrder(folio) {
  const upper = folio.toUpperCase();
  return fallbackOrders.find(o =>
    (o.folio && o.folio.toUpperCase() === upper) ||
    (o.numero_orden && o.numero_orden.toUpperCase() === upper)
  ) || null;
}

async function getShiftSummary(cafeteriaId = null) {
  const todayLocal = getLocalDateString();
  const hasCafFilter = cafeteriaId !== null && cafeteriaId !== undefined && cafeteriaId !== '';
  const cafId = hasCafFilter ? parseInt(cafeteriaId, 10) : null;

  if (isConnected) {
    try {
      const params = [];
      let cafSql = '';
      if (cafId && !isNaN(cafId)) {
        params.push(cafId);
        cafSql = ' AND cafeteria_id = $1';
      }

      const summaryRes = await pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE estado != 'Cancelada') AS total_ordenes,
          COALESCE(SUM(total) FILTER (WHERE estado != 'Cancelada'), 0) AS total_ventas,
          COALESCE(SUM(descuento) FILTER (WHERE estado != 'Cancelada'), 0) AS total_descuentos,
          COUNT(*) FILTER (WHERE estado != 'Cancelada' AND (LOWER(COALESCE(cliente_tipo, '')) LIKE '%beca%' OR descuento > 0)) AS total_becas,
          COUNT(*) FILTER (WHERE estado = 'Cancelada') AS ordenes_canceladas,
          COUNT(*) FILTER (WHERE estado != 'Cancelada' AND tipo_entrega = 'PROGRAMADA') AS ordenes_programadas,
          COUNT(*) FILTER (WHERE estado != 'Cancelada' AND COALESCE(tipo_entrega, 'INMEDIATA') != 'PROGRAMADA') AS ordenes_inmediatas,
          COUNT(*) FILTER (WHERE estado IN ('Pendiente', 'En Preparación', 'Lista')) AS ordenes_activas
        FROM ordenes
        WHERE DATE(creado_en) = CURRENT_DATE${cafSql}
      `, params);

      const methodsRes = await pool.query(`
        SELECT
          COALESCE(metodo_pago, 'Efectivo') AS metodo,
          COUNT(*) AS count,
          COALESCE(SUM(total), 0) AS total
        FROM ordenes
        WHERE DATE(creado_en) = CURRENT_DATE AND estado != 'Cancelada'${cafSql}
        GROUP BY COALESCE(metodo_pago, 'Efectivo')
        ORDER BY total DESC
      `, params);

      const row = summaryRes.rows[0];
      return {
        fecha: todayLocal,
        cafeteria_id: cafId || null,
        total_ordenes: parseInt(row.total_ordenes, 10),
        total_ventas: parseFloat(row.total_ventas).toFixed(2),
        total_descuentos: parseFloat(row.total_descuentos).toFixed(2),
        total_becas: parseInt(row.total_becas, 10),
        ordenes_canceladas: parseInt(row.ordenes_canceladas, 10),
        ordenes_programadas: parseInt(row.ordenes_programadas, 10),
        ordenes_inmediatas: parseInt(row.ordenes_inmediatas, 10),
        ordenes_activas: parseInt(row.ordenes_activas, 10),
        metodos: methodsRes.rows.map(m => ({
          metodo: m.metodo,
          count: parseInt(m.count, 10),
          total: parseFloat(m.total).toFixed(2)
        }))
      };
    } catch {
      return getFallbackShiftSummary(todayLocal, cafId);
    }
  }

  return getFallbackShiftSummary(todayLocal, cafId);
}

function getFallbackShiftSummary(todayLocal, cafId = null) {
  const todayOrders = fallbackOrders.filter(o => {
    const matchDate = getLocalDateString(o.creado_en) === todayLocal;
    const matchCaf = cafId ? o.cafeteria_id === cafId : true;
    return matchDate && matchCaf;
  });
  const validOrders = todayOrders.filter(o => o.estado !== 'Cancelada');
  const cancelledOrders = todayOrders.filter(o => o.estado === 'Cancelada');

  const totalVentas = validOrders.reduce((sum, o) => sum + (parseFloat(o.total) || 0), 0);
  const totalDescuentos = validOrders.reduce((sum, o) => sum + (parseFloat(o.descuento) || 0), 0);
  const totalBecas = validOrders.filter(o => (o.cliente_tipo && o.cliente_tipo.toLowerCase().includes('beca')) || parseFloat(o.descuento || 0) > 0).length;
  const ordenesProgramadas = validOrders.filter(o => o.tipo_entrega === 'PROGRAMADA').length;
  const ordenesInmediatas = validOrders.length - ordenesProgramadas;
  const ordenesActivas = validOrders.filter(o => o.estado !== 'Completada').length;

  const methodsMap = {};
  validOrders.forEach(o => {
    const m = o.metodo_pago || 'Efectivo';
    if (!methodsMap[m]) methodsMap[m] = { count: 0, total: 0 };
    methodsMap[m].count += 1;
    methodsMap[m].total += parseFloat(o.total || 0);
  });

  const metodos = Object.keys(methodsMap)
    .map(k => ({
      metodo: k,
      count: methodsMap[k].count,
      total: methodsMap[k].total.toFixed(2)
    }))
    .sort((a, b) => parseFloat(b.total) - parseFloat(a.total));

  return {
    fecha: todayLocal,
    cafeteria_id: cafId || null,
    total_ordenes: validOrders.length,
    total_ventas: totalVentas.toFixed(2),
    total_descuentos: totalDescuentos.toFixed(2),
    total_becas: totalBecas,
    ordenes_canceladas: cancelledOrders.length,
    ordenes_programadas: ordenesProgramadas,
    ordenes_inmediatas: ordenesInmediatas,
    ordenes_activas: ordenesActivas,
    metodos
  };
}

async function getStats(cafeteriaId = null) {
  const hasCafFilter = cafeteriaId !== null && cafeteriaId !== undefined && cafeteriaId !== '';
  const cafId = hasCafFilter ? parseInt(cafeteriaId, 10) : null;

  if (isConnected) {
    try {
      const params = [];
      let orderWhere = '';
      let prodWhere = 'WHERE disponible = true';
      if (cafId && !isNaN(cafId)) {
        params.push(cafId);
        orderWhere = 'WHERE cafeteria_id = $1';
        prodWhere = 'WHERE disponible = true AND cafeteria_id = $1';
      }

      const countRes = await pool.query(`
        SELECT
          COUNT(*) FILTER (WHERE estado != 'Cancelada') AS total_ordenes,
          COALESCE(SUM(total) FILTER (WHERE estado != 'Cancelada'), 0) AS total_ventas
        FROM ordenes
        ${orderWhere}
      `, params);
      const prodRes = await pool.query(`SELECT COUNT(*) as total_productos FROM productos ${prodWhere}`, params);
      return {
        cafeteria_id: cafId || null,
        total_ordenes: parseInt(countRes.rows[0].total_ordenes, 10),
        total_ventas: parseFloat(countRes.rows[0].total_ventas).toFixed(2),
        total_productos: parseInt(prodRes.rows[0].total_productos, 10),
        postgres_conectado: true
      };
    } catch {
      return getFallbackStats(cafId);
    }
  }
  return getFallbackStats(cafId);
}

function getFallbackStats(cafId = null) {
  const validOrders = fallbackOrders.filter(o => o.estado !== 'Cancelada' && (cafId ? o.cafeteria_id === cafId : true));
  const totalVentas = validOrders.reduce((sum, o) => sum + (parseFloat(o.total) || 0), 0);
  const totalDisponibles = fallbackProducts.filter(p => p.disponible && (cafId ? p.cafeteria_id === cafId : true)).length;
  return {
    cafeteria_id: cafId || null,
    total_ordenes: validOrders.length,
    total_ventas: totalVentas.toFixed(2),
    total_productos: totalDisponibles,
    postgres_conectado: false
  };
}

module.exports = {
  pool,
  VALID_ORDER_STATUSES,
  VALID_PAYMENT_METHODS,
  initDb,
  getCafeterias,
  getAllCafeteriasAdmin,
  createCafeteriaAdmin,
  updateCafeteriaAdmin,
  getCafeteriaById,
  verifyVendorLogin,
  getCategories,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  createOrder,
  getOrders,
  getOrdersByControl,
  getOrderByFolio,
  getStudentAccount,
  registerStudentProfile,
  authenticateStudent,
  listPadronStudents,
  createPadronStudent,
  updatePadronStudent,
  deletePadronStudent,
  updateOrderStatus,
  toggleProductAvailability,
  getShiftSummary,
  getStats,
  getConnectionStatus: () => isConnected
};
