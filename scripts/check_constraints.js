const pool = require('../backend/config/database');
async function run() {
  const c = await pool.query(`
    SELECT conname, pg_get_constraintdef(c.oid) as def 
    FROM pg_constraint c 
    JOIN pg_class t ON c.conrelid = t.oid 
    WHERE t.relname = 'usuario'
  `);
  console.log('CONSTRAINTS:', c.rows);
  process.exit(0);
}
run().catch(e => { console.error(e); process.exit(1); });
