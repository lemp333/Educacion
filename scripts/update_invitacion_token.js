const db = require('../backend/config/database');

async function run() {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    console.log('1. Adding token column to invitacion table...');
    await client.query(`
      ALTER TABLE cliente ADD COLUMN IF NOT EXISTS id_vendedor INTEGER REFERENCES usuario(id_usuario) ON DELETE SET NULL;
      ALTER TABLE invitacion ADD COLUMN IF NOT EXISTS token VARCHAR(64);
    `);

    // Populate tokens for any existing invitations
    await client.query(`
      UPDATE invitacion 
      SET token = 'inv-' || id_invitacion || '-' || substring(md5(random()::text) from 1 for 6)
      WHERE token IS NULL;
    `);

    // Make token unique
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_invitacion_token ON invitacion(token);
    `);

    await client.query('COMMIT');
    console.log('SUCCESS: Table invitacion updated with token column.');

    const check = await db.query('SELECT id_invitacion, token, estado FROM invitacion');
    console.log('CURRENT INVITACIONES:', check.rows);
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
