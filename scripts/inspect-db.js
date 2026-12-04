const { Client } = require('pg');
require('dotenv').config();

async function inspect() {
  const c = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    database: process.env.DB_NAME || 'cursos_sabama',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '1234',
  });

  await c.connect();

  const roles = await c.query('SELECT * FROM rol;');
  console.log('Roles:', roles.rows);

  const constraints = await c.query(`
    SELECT conname, pg_get_constraintdef(oid) AS def
    FROM pg_constraint
    WHERE conrelid = 'usuario'::regclass;
  `);
  console.log('Usuario constraints:', constraints.rows);

  const cursoCols = await c.query(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'curso';
  `);
  console.log('Curso columns:', cursoCols.rows);

  const userCols = await c.query(`
    SELECT column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_name = 'usuario';
  `);
  console.log('Usuario columns:', userCols.rows);

  await c.end();
}

inspect().catch(console.error);
