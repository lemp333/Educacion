const db = require('../backend/config/database');

async function run() {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Add id_vendedor to cliente if not exists
    console.log('1. Adding id_vendedor to cliente table...');
    await client.query(`
      ALTER TABLE cliente 
      ADD COLUMN IF NOT EXISTS id_vendedor INTEGER REFERENCES usuario(id_usuario) ON DELETE SET NULL;
    `);

    // 2. Clear old regionals and insert the 10 requested ones
    console.log('2. Updating regionals table...');
    await client.query(`UPDATE usuario SET id_regional = NULL WHERE id_regional IS NOT NULL;`);
    await client.query(`UPDATE grupo SET id_regional = NULL WHERE id_regional IS NOT NULL;`);
    await client.query(`DELETE FROM regional;`);

    const regionals = [
      'Regional_Antioquia_Alfaparf',
      'Regional_Antioquia_Yellow',
      'Regional_Bogota_Alfaparf',
      'Regional_Bogota_Yellow',
      'Regional_Centro_Alfaparf',
      'Regional_Centro_Yellow',
      'Regional_Costa_Alfaparf',
      'Regional_Costa_Yellow',
      'Regional_Valle_Alfaparf',
      'Regional_Valle_Yellow'
    ];

    for (let i = 0; i < regionals.length; i++) {
      await client.query(
        `INSERT INTO regional (id_regional, nombre, activa) OVERRIDING SYSTEM VALUE VALUES ($1, $2, true);`,
        [i + 1, regionals[i]]
      );
    }

    // 3. Assign educators to brands
    console.log('3. Assigning brands to educators in usuario table...');
    await client.query(`UPDATE usuario SET id_marca = 1 WHERE correo ILIKE '%eliana.paez%' OR nombre ILIKE '%ELIANA%';`);
    await client.query(`UPDATE usuario SET id_marca = 2 WHERE correo ILIKE '%fer@alfaparf%' OR nombre ILIKE '%Fernando%';`);
    
    // Carlos Castro (vendedor) -> Regional_Bogota_Alfaparf (id_regional = 3), brand 1
    await client.query(`UPDATE usuario SET id_regional = 3, id_marca = 1 WHERE correo ILIKE '%carlos.castro%';`);
    // Sonia Velez (vendedor) -> Regional_Antioquia_Alfaparf (id_regional = 1), brand 1
    await client.query(`UPDATE usuario SET id_regional = 1, id_marca = 1 WHERE correo ILIKE '%sonia.velez%';`);
    // Fanory Huelgos (vendedor) -> Regional_Bogota_Yellow (id_regional = 4), brand 2
    await client.query(`UPDATE usuario SET id_regional = 4, id_marca = 2 WHERE correo ILIKE '%fanory.huelgos%';`);

    // Link existing clients to Carlos Castro (id_usuario = 2) so they are not orphaned
    await client.query(`UPDATE cliente SET id_vendedor = 2 WHERE id_vendedor IS NULL;`);

    await client.query('COMMIT');
    console.log('SUCCESS: Database updated cleanly.');
    process.exit(0);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('ERROR:', err);
    process.exit(1);
  } finally {
    client.release();
  }
}

run();
