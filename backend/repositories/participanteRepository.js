const db = require('../config/database');

const participanteRepository = {
  async findAll({ id_cliente, search } = {}) {
    let sql = `
      SELECT p.*, c.nombre_propietario AS cliente_nombre, c.codigo_sap,
             ce.id_contacto, ce.nombre AS contacto_nombre, ce.parentesco AS contacto_parentesco, ce.telefono AS contacto_telefono
      FROM participante p
      JOIN cliente c ON c.id_cliente = p.id_cliente
      LEFT JOIN contacto_emergencia ce ON ce.id_participante = p.id_participante
      WHERE 1=1
    `;
    const params = [];
    if (id_cliente) {
      params.push(id_cliente);
      sql += ` AND p.id_cliente = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      sql += ` AND (p.nombre ILIKE $${params.length} OR p.cedula ILIKE $${params.length} OR p.correo ILIKE $${params.length})`;
    }
    sql += ` ORDER BY p.nombre ASC`;
    const res = await db.query(sql, params);
    return res.rows;
  },

  async findById(id) {
    const res = await db.query(
      `SELECT p.*, c.nombre_propietario AS cliente_nombre, c.codigo_sap,
              ce.id_contacto, ce.nombre AS contacto_nombre, ce.parentesco AS contacto_parentesco, ce.telefono AS contacto_telefono
       FROM participante p
       JOIN cliente c ON c.id_cliente = p.id_cliente
       LEFT JOIN contacto_emergencia ce ON ce.id_participante = p.id_participante
       WHERE p.id_participante = $1`,
      [id]
    );
    return res.rows[0] || null;
  },

  async findByCedula(cedula) {
    if (!cedula) return null;
    const cleanCedula = cedula.replace(/\D/g, '');
    const res = await db.query(
      `SELECT p.*, c.nombre_propietario AS cliente_nombre, c.codigo_sap,
              ce.id_contacto, ce.nombre AS contacto_nombre, ce.parentesco AS contacto_parentesco, ce.telefono AS contacto_telefono
       FROM participante p
       JOIN cliente c ON c.id_cliente = p.id_cliente
       LEFT JOIN contacto_emergencia ce ON ce.id_participante = p.id_participante
       WHERE p.cedula = $1`,
      [cleanCedula]
    );
    return res.rows[0] || null;
  },

  async create({
    id_cliente,
    nombre,
    cedula,
    correo,
    telefono,
    ciudad,
    direccion,
    barrio,
    eps,
    contacto_emergencia
  }) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const cleanCedula = String(cedula).replace(/\D/g, '');
      const partRes = await client.query(
        `INSERT INTO participante (id_cliente, nombre, cedula, correo, telefono, ciudad, direccion, barrio, eps)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [id_cliente, nombre, cleanCedula, correo, telefono, ciudad || null, direccion || null, barrio || null, eps || null]
      );
      const nuevoParticipante = partRes.rows[0];

      if (contacto_emergencia && contacto_emergencia.nombre && contacto_emergencia.telefono) {
        const ceRes = await client.query(
          `INSERT INTO contacto_emergencia (id_participante, nombre, parentesco, telefono)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [nuevoParticipante.id_participante, contacto_emergencia.nombre, contacto_emergencia.parentesco || 'Familiar', contacto_emergencia.telefono]
        );
        nuevoParticipante.contacto_emergencia = ceRes.rows[0];
      }

      await client.query('COMMIT');
      return nuevoParticipante;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async update(id, {
    nombre,
    correo,
    telefono,
    ciudad,
    direccion,
    barrio,
    eps,
    contacto_emergencia
  }) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `UPDATE participante
         SET nombre = COALESCE($1, nombre),
             correo = COALESCE($2, correo),
             telefono = COALESCE($3, telefono),
             ciudad = COALESCE($4, ciudad),
             direccion = COALESCE($5, direccion),
             barrio = COALESCE($6, barrio),
             eps = COALESCE($7, eps),
             updated_at = now()
         WHERE id_participante = $8
         RETURNING *`,
        [nombre, correo, telefono, ciudad, direccion, barrio, eps, id]
      );
      const participante = res.rows[0];

      if (contacto_emergencia && contacto_emergencia.nombre && contacto_emergencia.telefono) {
        // Upsert contacto
        const existing = await client.query('SELECT id_contacto FROM contacto_emergencia WHERE id_participante = $1', [id]);
        if (existing.rows.length > 0) {
          await client.query(
            `UPDATE contacto_emergencia
             SET nombre = $1, parentesco = $2, telefono = $3
             WHERE id_participante = $4`,
            [contacto_emergencia.nombre, contacto_emergencia.parentesco || 'Familiar', contacto_emergencia.telefono, id]
          );
        } else {
          await client.query(
            `INSERT INTO contacto_emergencia (id_participante, nombre, parentesco, telefono)
             VALUES ($1, $2, $3, $4)`,
            [id, contacto_emergencia.nombre, contacto_emergencia.parentesco || 'Familiar', contacto_emergencia.telefono]
          );
        }
      }

      await client.query('COMMIT');
      return participante;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
};

module.exports = participanteRepository;
