const db = require('../config/database');

const envioRepository = {
  async findAll({ tipo, canal, estado } = {}) {
    let sql = `
      SELECT e.*, u.nombre AS usuario_nombre
      FROM envio e
      LEFT JOIN usuario u ON u.id_usuario = e.id_usuario
      WHERE 1=1
    `;
    const params = [];
    if (tipo) {
      params.push(tipo);
      sql += ` AND e.tipo = $${params.length}`;
    }
    if (canal) {
      params.push(canal);
      sql += ` AND e.canal = $${params.length}`;
    }
    if (estado) {
      params.push(estado);
      sql += ` AND e.estado = $${params.length}`;
    }
    sql += ` ORDER BY e.fecha DESC`;
    const res = await db.query(sql, params);
    return res.rows;
  },

  async create({
    tipo,
    canal,
    id_invitacion = null,
    id_asistencia = null,
    id_certificacion = null,
    destinatario = null,
    estado = 'enviado',
    id_usuario = null
  }) {
    // Constraint check: canal 'descarga' means destinatario MUST be NULL
    const dest = canal === 'descarga' ? null : destinatario;
    const res = await db.query(
      `INSERT INTO envio (tipo, canal, id_invitacion, id_asistencia, id_certificacion, destinatario, estado, id_usuario)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [tipo, canal, id_invitacion, id_asistencia, id_certificacion, dest, estado, id_usuario]
    );
    return res.rows[0];
  }
};

module.exports = envioRepository;
