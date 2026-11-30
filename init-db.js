const { Client } = require('pg');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function run() {
  const host = process.env.PGHOST || 'localhost';
  const port = parseInt(process.env.PGPORT || '5432', 10);
  const user = process.env.PGUSER || 'postgres';
  const password = process.env.PGPASSWORD || 'postgres';
  const dbName = process.env.PGDATABASE || 'ponycafe';

  const defaultClient = new Client({
    host,
    port,
    user,
    password,
    database: 'postgres'
  });

  try {
    await defaultClient.connect();
    const checkDb = await defaultClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName]
    );

    if (checkDb.rows.length === 0) {
      await defaultClient.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Base de datos '${dbName}' creada con éxito.`);
    } else {
      console.log(`La base de datos '${dbName}' ya existe.`);
    }
  } catch (err) {
    console.error('Error al verificar base de datos base:', err.message);
  } finally {
    await defaultClient.end();
  }

  const appClient = new Client({
    host,
    port,
    user,
    password,
    database: dbName
  });

  try {
    await appClient.connect();
    await appClient.query(`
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
      ALTER TABLE cafeterias ADD COLUMN IF NOT EXISTS imagen_url TEXT DEFAULT NULL;
      ALTER TABLE cafeterias ALTER COLUMN imagen_url TYPE TEXT;
      UPDATE cafeterias SET nombre = 'Ponys Cafetería', ubicacion = NULL, imagen_url = 'Recursos/ponys-cafetería.png' WHERE id = 1;
      UPDATE cafeterias SET nombre = 'Comedor Tec', ubicacion = NULL, imagen_url = 'Recursos/comedor-tec.png' WHERE id = 2;
      UPDATE cafeterias SET nombre = 'Cafetería Admin', ubicacion = NULL, imagen_url = 'Recursos/cafeteria-admin.jpg' WHERE id = 3;
      UPDATE cafeterias SET nombre = 'Cafetería Pony Plaza', ubicacion = NULL, imagen_url = 'Recursos/pony-plaza.jpg' WHERE id = 4;
      DO $$ BEGIN IF to_regclass('public.productos') IS NOT NULL THEN UPDATE productos SET nombre = 'Cold Brew Comedor Tec' WHERE cafeteria_id = 2 AND LOWER(nombre) = 'cold brew mesas rojas'; END IF; END $$;
    `);

    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
    await appClient.query(schemaSql);

    console.log('Tablas, cafeterías, padrón institucional y Pony Puntos actualizados correctamente.');
  } catch (err) {
    console.error('Error al aplicar el esquema:', err.message);
  } finally {
    await appClient.end();
  }
}

run();
