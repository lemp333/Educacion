const pool = require('../backend/config/database');
async function run() {
  const c = await pool.query(`
    SELECT conname, pg_get_constraintdef(c.oid) as def, t.relname 
    FROM pg_constraint c 
    JOIN pg_class t ON c.conrelid = t.oid 
    WHERE pg_get_constraintdef(c.oid) LIKE '%regional%'
  `);
  console.log('REFS TO REGIONAL:', c.rows);
  const curReg = await pool.query('SELECT * FROM regional');
  console.log('CURRENT REGIONAL ROWS:', curReg.rows);
  process.exit(0);
}
run().catch(e => { console.error(e); process.exit(1); });
