const bcrypt = require('bcryptjs');
const db = require('./database');

async function seedInitialData() {
  try {
    // Check if marca exists
    const marcaRes = await db.query('SELECT count(*) FROM marca');
    let idMarca1 = null;
    if (parseInt(marcaRes.rows[0].count, 10) === 0) {
      const m1 = await db.query("INSERT INTO marca (nombre, activa) VALUES ('Alfaparf Milano', true) RETURNING id_marca");
      await db.query("INSERT INTO marca (nombre, activa) VALUES ('Yellow Professional', true)");
      await db.query("INSERT INTO marca (nombre, activa) VALUES ('Il Salone Milano', true)");
      await db.query("INSERT INTO marca (nombre, activa) VALUES ('Alta Moda', true)");
      idMarca1 = m1.rows[0].id_marca;
      console.log('Marcas iniciales creadas exitosamente.');
    } else {
      const m = await db.query("SELECT id_marca FROM marca LIMIT 1");
      idMarca1 = m.rows[0].id_marca;
    }

    // Check if usuarios exist
    const userRes = await db.query('SELECT count(*) FROM usuario');
    if (parseInt(userRes.rows[0].count, 10) === 0) {
      const hashAdmin = await bcrypt.hash('admin123', 10);
      const hashVendedor = await bcrypt.hash('vendedor123', 10);
      const hashEducador = await bcrypt.hash('educador123', 10);

      // Admin (id_rol = 1, id_marca MUST be NULL due to ck_usuario_marca)
      await db.query(
        `INSERT INTO usuario (id_rol, id_marca, nombre, correo, password_hash, activo)
         VALUES ($1, NULL, $2, $3, $4, true)`,
        [1, 'Administrador Sabama', 'admin@sabama.com', hashAdmin]
      );

      // Vendedor (id_rol = 2, id_marca MUST be NOT NULL due to ck_usuario_marca)
      await db.query(
        `INSERT INTO usuario (id_rol, id_marca, nombre, correo, password_hash, activo)
         VALUES ($1, $2, $3, $4, $5, true)`,
        [2, idMarca1, 'Carlos Vendedor', 'vendedor@sabama.com', hashVendedor]
      );

      // Educador (id_rol = 3, id_marca MUST be NULL due to ck_usuario_marca)
      await db.query(
        `INSERT INTO usuario (id_rol, id_marca, nombre, correo, password_hash, activo)
         VALUES ($1, NULL, $2, $3, $4, true)`,
        [3, 'Diana Educadora', 'educador@sabama.com', hashEducador]
      );

      console.log('Usuarios base creados: admin@sabama.com, vendedor@sabama.com, educador@sabama.com');
    }
  } catch (err) {
    console.error('Error al inicializar seed data:', err.message);
  }
}

module.exports = { seedInitialData };

if (require.main === module) {
  seedInitialData().then(() => {
    console.log('Seed terminado.');
    process.exit(0);
  });
}
