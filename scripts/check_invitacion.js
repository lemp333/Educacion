const db = require('../backend/config/database');
async function run() {
  const cols = await db.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'invitacion'
  `);
  console.log('COLS INVITACION:', cols.rows);
  const rows = await db.query('SELECT * FROM invitacion LIMIT 5');
  console.log('ROWS INVITACION:', rows.rows);
  process.exit(0);
}
run().catch(e => { console.error(e); process.exit(1); });
