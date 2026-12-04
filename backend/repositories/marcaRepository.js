const db = require('../config/database');

const marcaRepository = {
  async findAll({ onlyActive = false } = {}) {
    let sql = 'SELECT * FROM marca';
    const params = [];
    if (onlyActive) {
      sql += ' WHERE activa = true';
    }
    sql += ' ORDER BY nombre ASC';
    const res = await db.query(sql, params);
    return res.rows;
  },

  async findById(id) {
    const res = await db.query('SELECT * FROM marca WHERE id_marca = $1', [id]);
    return res.rows[0] || null;
  },

  async create({ nombre, activa = true }) {
    const res = await db.query(
      `INSERT INTO marca (nombre, activa) VALUES ($1, $2)
       RETURNING *`,
      [nombre, activa]
    );
    return res.rows[0];
  },

  async update(id, { nombre, activa }) {
    const res = await db.query(
      `UPDATE marca 
       SET nombre = COALESCE($1, nombre),
           activa = COALESCE($2, activa)
       WHERE id_marca = $3
       RETURNING *`,
      [nombre, activa, id]
    );
    return res.rows[0];
  }
};

module.exports = marcaRepository;
