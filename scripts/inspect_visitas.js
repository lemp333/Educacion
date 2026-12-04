const pool = require('../backend/config/database');
async function run() {
  const c = await pool.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'solicitud_visita_tecnica'
  `);
  console.log('COLUMNS SOLICITUD VISITA:', c.rows);
  const rows = await pool.query('SELECT * FROM solicitud_visita_tecnica LIMIT 5');
  console.log('EXISTING VISITAS:', rows.rows);
  process.exit(0);
}
run().catch(e => { console.error(e); process.exit(1); });
