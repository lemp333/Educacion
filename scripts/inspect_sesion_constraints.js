const db = require('../backend/config/database');
async function run() {
  const c = await db.query(`
    SELECT c.conname, pg_get_constraintdef(c.oid) as def 
    FROM pg_constraint c 
    JOIN pg_class t ON c.conrelid = t.oid 
    WHERE t.relname = 'sesion'
  `);
  console.log('CONSTRAINTS SESION:', c.rows);

  const modulos = await db.query('SELECT * FROM modulo');
  console.log('MODULOS EN BD:', modulos.rows);

  const cursos = await db.query('SELECT id_curso, nombre, id_marca FROM curso');
  console.log('CURSOS EN BD:', cursos.rows);
  process.exit(0);
}
run().catch(e => { console.error(e); process.exit(1); });
