const db = require('../config/database');

const usuarioRepository = {
  async findByEmail(email) {
    const res = await db.query(
      `SELECT u.*, r.nombre AS rol_nombre, m.nombre AS marca_nombre, reg.nombre AS regional_nombre
       FROM usuario u
       JOIN rol r ON r.id_rol = u.id_rol
       LEFT JOIN marca m ON m.id_marca = u.id_marca
       LEFT JOIN regional reg ON reg.id_regional = u.id_regional
       WHERE lower(u.correo) = lower($1)`,
      [email]
    );
    return res.rows[0] || null;
  },

  async findById(id) {
    const res = await db.query(
      `SELECT u.id_usuario, u.id_rol, u.id_marca, u.id_regional, u.nombre, u.correo, u.activo, u.created_at, u.updated_at,
              r.nombre AS rol_nombre, m.nombre AS marca_nombre, reg.nombre AS regional_nombre
       FROM usuario u
       JOIN rol r ON r.id_rol = u.id_rol
       LEFT JOIN marca m ON m.id_marca = u.id_marca
       LEFT JOIN regional reg ON reg.id_regional = u.id_regional
       WHERE u.id_usuario = $1`,
      [id]
    );
    return res.rows[0] || null;
  },

  async findAll({ role, active, marcaId, regionalId } = {}) {
    let sql = `
      SELECT u.id_usuario, u.id_rol, u.id_marca, u.id_regional, u.nombre, u.correo, u.activo, u.created_at, u.updated_at,
             r.nombre AS rol_nombre, m.nombre AS marca_nombre, reg.nombre AS regional_nombre
      FROM usuario u
      JOIN rol r ON r.id_rol = u.id_rol
      LEFT JOIN marca m ON m.id_marca = u.id_marca
      LEFT JOIN regional reg ON reg.id_regional = u.id_regional
      WHERE 1=1
    `;
    const params = [];
    if (role) {
      params.push(role);
      sql += ` AND r.nombre = $${params.length}`;
    }
    if (active !== undefined && active !== null) {
      params.push(active === true || active === 'true');
      sql += ` AND u.activo = $${params.length}`;
    }
    if (marcaId) {
      params.push(marcaId);
      sql += ` AND u.id_marca = $${params.length}`;
    }
    if (regionalId) {
      params.push(regionalId);
      sql += ` AND u.id_regional = $${params.length}`;
    }
    sql += ` ORDER BY u.nombre ASC`;
    const res = await db.query(sql, params);
    return res.rows;
  },

  async findVendedoresMismaRegional(id_vendedor) {
    // Finds active vendors in the same regional, excluding the sender
    const current = await this.findById(id_vendedor);
    if (!current || !current.id_regional) return [];

    const res = await db.query(
      `SELECT u.id_usuario, u.nombre, u.correo, u.id_regional, reg.nombre AS regional_nombre, m.nombre AS marca_nombre
       FROM usuario u
       JOIN rol r ON r.id_rol = u.id_rol
       LEFT JOIN regional reg ON reg.id_regional = u.id_regional
       LEFT JOIN marca m ON m.id_marca = u.id_marca
       WHERE u.id_rol = 2 AND u.activo = true AND u.id_regional = $1 AND u.id_usuario <> $2
       ORDER BY u.nombre ASC`,
      [current.id_regional, id_vendedor]
    );
    return res.rows;
  },

  async create({ id_rol, id_marca, id_regional, nombre, correo, password_hash, activo = true }) {
    // Constraint ck_usuario_marca:
    // Roles 2 (vendedor) y 4 (coordinador) DEBEN tener marca; Administrador (1) NO debe tener marca. Educador (3) puede tener marca opcional.
    let marcaFinal = id_marca;
    if (parseInt(id_rol, 10) === 1) {
      marcaFinal = null;
    }
    const res = await db.query(
      `INSERT INTO usuario (id_rol, id_marca, id_regional, nombre, correo, password_hash, activo)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id_usuario, id_rol, id_marca, id_regional, nombre, correo, activo, created_at`,
      [id_rol, marcaFinal, id_regional || null, nombre, correo, password_hash, activo]
    );
    return res.rows[0];
  },

  async update(id, { id_rol, id_marca, id_regional, nombre, correo, password_hash, activo }) {
    const current = await this.findById(id);
    if (!current) return null;

    const rolFinal = id_rol !== undefined ? id_rol : current.id_rol;
    let marcaFinal = id_marca !== undefined ? id_marca : current.id_marca;
    if (parseInt(rolFinal, 10) === 1) {
      marcaFinal = null;
    }
    const regionalFinal = id_regional !== undefined ? id_regional : current.id_regional;
    const nombreFinal = nombre || current.nombre;
    const correoFinal = correo || current.correo;
    const activoFinal = activo !== undefined ? activo : current.activo;

    if (password_hash) {
      const res = await db.query(
        `UPDATE usuario 
         SET id_rol = $1, id_marca = $2, id_regional = $3, nombre = $4, correo = $5, password_hash = $6, activo = $7, updated_at = now()
         WHERE id_usuario = $8
         RETURNING id_usuario, id_rol, id_marca, id_regional, nombre, correo, activo, updated_at`,
        [rolFinal, marcaFinal, regionalFinal, nombreFinal, correoFinal, password_hash, activoFinal, id]
      );
      return res.rows[0];
    } else {
      const res = await db.query(
        `UPDATE usuario 
         SET id_rol = $1, id_marca = $2, id_regional = $3, nombre = $4, correo = $5, activo = $6, updated_at = now()
         WHERE id_usuario = $7
         RETURNING id_usuario, id_rol, id_marca, id_regional, nombre, correo, activo, updated_at`,
        [rolFinal, marcaFinal, regionalFinal, nombreFinal, correoFinal, activoFinal, id]
      );
      return res.rows[0];
    }
  },

  async toggleActive(id, activo) {
    const res = await db.query(
      `UPDATE usuario SET activo = $1, updated_at = now() WHERE id_usuario = $2
       RETURNING id_usuario, id_rol, id_marca, id_regional, nombre, correo, activo`,
      [activo, id]
    );
    return res.rows[0];
  }
};

module.exports = usuarioRepository;
