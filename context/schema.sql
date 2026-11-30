CREATE TABLE IF NOT EXISTS cafeterias (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    codigo VARCHAR(50) NOT NULL UNIQUE,
    ubicacion VARCHAR(150) DEFAULT NULL,
    imagen_url VARCHAR(255) DEFAULT NULL,
    pin_acceso VARCHAR(20) NOT NULL,
    activa BOOLEAN DEFAULT TRUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categorias (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE,
    codigo VARCHAR(50) NOT NULL UNIQUE,
    badge_class VARCHAR(50) DEFAULT 'badge-cafe'
);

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

CREATE TABLE IF NOT EXISTS padron_estudiantes (
    numero_control VARCHAR(20) PRIMARY KEY,
    nombre_completo VARCHAR(120) NOT NULL,
    carrera VARCHAR(100),
    tiene_beca BOOLEAN NOT NULL DEFAULT FALSE,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    pony_puntos_iniciales INTEGER NOT NULL DEFAULT 0 CHECK (pony_puntos_iniciales >= 0),
    ultima_beca_fecha DATE DEFAULT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS perfiles_estudiantes (
    id SERIAL PRIMARY KEY,
    numero_control VARCHAR(20) UNIQUE NOT NULL REFERENCES padron_estudiantes(numero_control) ON DELETE CASCADE,
    password_hash TEXT NOT NULL,
    pony_puntos INTEGER NOT NULL DEFAULT 0 CHECK (pony_puntos >= 0),
    ultima_beca_fecha DATE DEFAULT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE cafeterias ADD COLUMN IF NOT EXISTS imagen_url VARCHAR(255) DEFAULT NULL;
ALTER TABLE padron_estudiantes ADD COLUMN IF NOT EXISTS pony_puntos_iniciales INTEGER NOT NULL DEFAULT 0;
ALTER TABLE padron_estudiantes ADD COLUMN IF NOT EXISTS ultima_beca_fecha DATE DEFAULT NULL;

INSERT INTO cafeterias (id, nombre, codigo, ubicacion, imagen_url, pin_acceso, activa) VALUES
(1, 'Ponys Cafetería', 'principal', NULL, 'Recursos/ponys-cafetería.png', '1111', true),
(2, 'Comedor Tec', 'mesas-rojas', NULL, 'Recursos/comedor-tec.png', '2222', true),
(3, 'Cafetería Admin', 'admin', NULL, 'Recursos/cafetería-admin.png', '3333', true),
(4, 'Cafetería Pony Plaza', 'pony-plaza', NULL, 'Recursos/pony-plaza.jpg', '4444', true)
ON CONFLICT (codigo) DO UPDATE SET
    nombre = EXCLUDED.nombre,
    ubicacion = NULL,
    imagen_url = EXCLUDED.imagen_url;

SELECT setval(pg_get_serial_sequence('cafeterias', 'id'), COALESCE((SELECT MAX(id) FROM cafeterias), 1), true);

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

ALTER TABLE detalle_orden ADD COLUMN IF NOT EXISTS modificadores JSONB DEFAULT '[]'::jsonb;
CREATE UNIQUE INDEX IF NOT EXISTS idx_ordenes_folio_unique ON ordenes (folio) WHERE folio IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_productos_cafeteria ON productos (cafeteria_id);
CREATE INDEX IF NOT EXISTS idx_ordenes_cafeteria ON ordenes (cafeteria_id);
CREATE INDEX IF NOT EXISTS idx_ordenes_matricula ON ordenes (UPPER(cliente_matricula));

INSERT INTO categorias (nombre, codigo, badge_class) VALUES
('Café', 'cafe', 'badge-cafe'),
('Panadería', 'panaderia', 'badge-panaderia'),
('Bebidas', 'bebidas', 'badge-bebidas'),
('Snacks', 'snacks', 'badge-cafe')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO productos (cafeteria_id, categoria_id, nombre, descripcion, precio, disponible, es_especialidad, imagen_url)
SELECT v.cafeteria_id, v.categoria_id, v.nombre, v.descripcion, v.precio, v.disponible, v.es_especialidad, v.imagen_url
FROM (VALUES
    (1, 1, 'Americano 12oz', 'Espresso doble diluido en agua caliente.', 30.00, true, true, 'img/productos/americano.jpg'),
    (1, 1, 'Capuchino Vainilla', 'Espresso, leche vaporizada y vainilla.', 45.00, true, true, 'img/productos/capuchino-vainilla.jpg'),
    (1, 1, 'Latte Caramelo', 'Espresso suave con leche cremosa y jarabe de caramelo artesanal.', 48.00, true, false, 'img/productos/latte-caramelo.jpg'),
    (1, 1, 'Espresso Doble', 'Extracción pura y concentrada de grano tostado obscuro.', 32.00, true, false, 'img/productos/espresso-doble.jpg'),
    (1, 2, 'Muffin de Mora', 'Muffin esponjoso relleno de moras silvestres.', 35.00, true, false, 'img/productos/muffin-mora.jpg'),
    (1, 2, 'Croissant Francés', 'Hojaldre crujiente horneado con mantequilla premium.', 38.00, true, true, 'img/productos/croissant-frances.jpg'),
    (1, 2, 'Bagel con Queso Crema', 'Bagel artesanal tostado con queso crema suave.', 42.00, true, false, 'img/productos/bagel-queso-crema.jpg'),
    (1, 3, 'Té Chai Frío', 'Infusión de especias chai con leche e hielo.', 50.00, true, false, 'img/productos/te-chai-frio.jpg'),
    (1, 3, 'Frappé Moka', 'Café batido con chocolate, leche, hielo y crema batida.', 55.00, true, false, 'img/productos/frappe-moka.jpg'),
    (1, 3, 'Matcha Latte Helado', 'Té verde matcha japonés batido con leche vegetal.', 52.00, true, true, 'img/productos/matcha-latte-helado.jpg'),
    (1, 3, 'Jugo Verde Natural', 'Espinaca, piña, apio y jugo de naranja recién exprimido.', 40.00, true, false, 'img/productos/jugo-verde-natural.jpg'),
    (1, 4, 'Galleta con Chispas', 'Galleta suave horneada con chispas de chocolate semiamargo.', 25.00, true, false, 'img/productos/galleta-chispas.jpg'),

    (2, 1, 'Cold Brew Comedor Tec', 'Extracción en frío de 14 horas con notas a cacao tostado.', 36.00, true, true, 'img/productos/americano.jpg'),
    (2, 1, 'Americano Express', 'Café americano recién pasado listo para llevar entre clases.', 28.00, true, false, 'img/productos/americano.jpg'),
    (2, 1, 'Espresso Doble Ingeniería', 'Carga intensa de espresso doble para jornadas largas.', 30.00, true, false, 'img/productos/espresso-doble.jpg'),
    (2, 2, 'Bagel con Queso Crema', 'Bagel de ajonjolí recién tostado con queso crema.', 40.00, true, true, 'img/productos/bagel-queso-crema.jpg'),
    (2, 3, 'Frappé Moka Doble', 'Frappé de café con doble chocolate oscuro y crema batida.', 52.00, true, true, 'img/productos/frappe-moka.jpg'),
    (2, 3, 'Té Chai Frío', 'Chai especiado frío con leche cremosa e hielo.', 46.00, true, false, 'img/productos/te-chai-frio.jpg'),
    (2, 3, 'Jugo Verde Energético', 'Espinaca, piña, apio y naranja fresca del día.', 38.00, true, false, 'img/productos/jugo-verde-natural.jpg'),
    (2, 4, 'Galleta con Chispas XXL', 'Galleta horneada tibia con trozos de chocolate semiamargo.', 24.00, true, true, 'img/productos/galleta-chispas.jpg'),

    (3, 1, 'Espresso Doble Reserva', 'Tueste medio-obscuro de altura con crema avellanada.', 35.00, true, true, 'img/productos/espresso-doble.jpg'),
    (3, 1, 'Latte Caramelo Artesanal', 'Espresso balanceado con leche sedosa y caramelo tostado.', 50.00, true, true, 'img/productos/latte-caramelo.jpg'),
    (3, 1, 'Americano Ejecutivo', 'Americano 12oz de grano lavado chiapaneco.', 32.00, true, false, 'img/productos/americano.jpg'),
    (3, 1, 'Capuchino Vainilla', 'Microespuma densa con esencia natural de vainilla.', 48.00, true, false, 'img/productos/capuchino-vainilla.jpg'),
    (3, 2, 'Croissant de Mantequilla', 'Hojaldre dorado estilo francés recién salido del horno.', 42.00, true, true, 'img/productos/croissant-frances.jpg'),
    (3, 2, 'Muffin de Mora Silvestre', 'Panqué suave con moras naturales y cubierta crujiente.', 38.00, true, false, 'img/productos/muffin-mora.jpg'),
    (3, 3, 'Té Chai Especiado Frío', 'Infusión artesanal de cardamomo, canela y leche fría.', 52.00, true, true, 'img/productos/te-chai-frio.jpg'),
    (3, 3, 'Jugo Verde Natural', 'Prensado fresco de cítricos y hojas verdes.', 42.00, true, false, 'img/productos/jugo-verde-natural.jpg'),

    (4, 3, 'Matcha Latte Helado', 'Matcha ceremonial batido con leche vegetal e hielo.', 54.00, true, true, 'img/productos/matcha-latte-helado.jpg'),
    (4, 3, 'Frappé Moka Supremo', 'Bebida fría de espresso, cacao belga y crema batida.', 58.00, true, true, 'img/productos/frappe-moka.jpg'),
    (4, 1, 'Capuchino Vainilla Pony', 'Capuchino cremoso con vainilla y arte latte.', 44.00, true, true, 'img/productos/capuchino-vainilla.jpg'),
    (4, 1, 'Americano 12oz', 'Espresso doble en agua purificada caliente.', 29.00, true, false, 'img/productos/americano.jpg'),
    (4, 2, 'Muffin de Mora Recién Horneado', 'Muffin tibio de moras con toque de azúcar mascabado.', 34.00, true, true, 'img/productos/muffin-mora.jpg'),
    (4, 2, 'Bagel Tostado', 'Bagel crujiente con queso crema batido.', 41.00, true, false, 'img/productos/bagel-queso-crema.jpg'),
    (4, 3, 'Jugo Verde Refrescante', 'Mezcla fresca de piña, espinaca y naranja natural.', 39.00, true, false, 'img/productos/jugo-verde-natural.jpg'),
    (4, 4, 'Galleta con Chispas', 'Galleta suave con chispas de chocolate oscuro.', 22.00, true, false, 'img/productos/galleta-chispas.jpg')
) AS v(cafeteria_id, categoria_id, nombre, descripcion, precio, disponible, es_especialidad, imagen_url)
WHERE NOT EXISTS (
    SELECT 1 FROM productos p
    WHERE p.cafeteria_id = v.cafeteria_id
      AND LOWER(p.nombre) = LOWER(v.nombre)
);

UPDATE productos p
SET imagen_url = COALESCE(NULLIF(TRIM(p.imagen_url), ''), v.imagen_url),
    es_especialidad = CASE WHEN p.es_especialidad IS TRUE THEN TRUE ELSE v.es_especialidad END
FROM (VALUES
    (1, 'Americano 12oz', true, 'img/productos/americano.jpg'),
    (1, 'Capuchino Vainilla', true, 'img/productos/capuchino-vainilla.jpg'),
    (1, 'Latte Caramelo', false, 'img/productos/latte-caramelo.jpg'),
    (1, 'Espresso Doble', false, 'img/productos/espresso-doble.jpg'),
    (1, 'Muffin de Mora', false, 'img/productos/muffin-mora.jpg'),
    (1, 'Croissant Francés', true, 'img/productos/croissant-frances.jpg'),
    (1, 'Bagel con Queso Crema', false, 'img/productos/bagel-queso-crema.jpg'),
    (1, 'Té Chai Frío', false, 'img/productos/te-chai-frio.jpg'),
    (1, 'Frappé Moka', false, 'img/productos/frappe-moka.jpg'),
    (1, 'Matcha Latte Helado', true, 'img/productos/matcha-latte-helado.jpg'),
    (1, 'Jugo Verde Natural', false, 'img/productos/jugo-verde-natural.jpg'),
    (1, 'Galleta con Chispas', false, 'img/productos/galleta-chispas.jpg')
) AS v(cafeteria_id, nombre, es_especialidad, imagen_url)
WHERE p.cafeteria_id = v.cafeteria_id
  AND LOWER(p.nombre) = LOWER(v.nombre);

INSERT INTO padron_estudiantes (numero_control, nombre_completo, carrera, tiene_beca, activo, pony_puntos_iniciales) VALUES
('22120666', 'Luis Humberto Hernández', 'Ingeniería en Sistemas Computacionales', true, true, 120),
('22120689', 'María Fernanda López', 'Ingeniería Industrial', true, true, 60),
('2024TEST', 'Juan Pablo Pérez', 'Ingeniería Mecatrónica', true, true, 250),
('2024PONY', 'Carlos Mendoza', 'Ingeniería Bioquímica', false, true, 300),
('2024BECA', 'Ana Sofía Rodríguez', 'Ingeniería en Gestión Empresarial', true, true, 180)
ON CONFLICT (numero_control) DO NOTHING;
