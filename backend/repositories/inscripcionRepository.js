const db = require('../config/database');

const inscripcionRepository = {
  async findAll({ id_grupo, id_participante, id_vendedor, estado } = {}) {
    let sql = `
      SELECT ins.*,
             p.nombre AS participante_nombre, p.cedula, p.correo AS participante_correo, p.telefono AS participante_telefono,
             c.id_cliente, c.nombre_propietario AS cliente_nombre, c.codigo_sap,
             g.codigo_grupo, g.modalidad, g.fecha_inicio, g.fecha_fin,
             cur.nombre AS curso_nombre,
             u.nombre AS vendedor_nombre
      FROM inscripcion ins
      JOIN participante p ON p.id_participante = ins.id_participante
      JOIN cliente c ON c.id_cliente = p.id_cliente
      JOIN grupo g ON g.id_grupo = ins.id_grupo
      JOIN curso cur ON cur.id_curso = g.id_curso
      JOIN usuario u ON u.id_usuario = ins.id_vendedor
      WHERE 1=1
    `;
    const params = [];
    if (id_grupo) {
      params.push(id_grupo);
      sql += ` AND ins.id_grupo = $${params.length}`;
    }
    if (id_participante) {
      params.push(id_participante);
      sql += ` AND ins.id_participante = $${params.length}`;
    }
    if (id_vendedor) {
      params.push(id_vendedor);
      sql += ` AND ins.id_vendedor = $${params.length}`;
    }
    if (estado) {
      params.push(estado);
      sql += ` AND ins.estado = $${params.length}`;
    }
    sql += ` ORDER BY ins.fecha_registro DESC`;
    const res = await db.query(sql, params);
    return res.rows;
  },

  async findById(id) {
    const res = await db.query(
      `SELECT ins.*,
              p.nombre AS participante_nombre, p.cedula, p.correo AS participante_correo, p.telefono AS participante_telefono,
              p.eps, p.ciudad, p.direccion, p.barrio,
              c.id_cliente, c.nombre_propietario AS cliente_nombre, c.codigo_sap,
              g.codigo_grupo, g.modalidad, g.fecha_inicio, g.fecha_fin,
              cur.nombre AS curso_nombre,
              u.nombre AS vendedor_nombre
       FROM inscripcion ins
       JOIN participante p ON p.id_participante = ins.id_participante
       JOIN cliente c ON c.id_cliente = p.id_cliente
       JOIN grupo g ON g.id_grupo = ins.id_grupo
       JOIN curso cur ON cur.id_curso = g.id_curso
       JOIN usuario u ON u.id_usuario = ins.id_vendedor
       WHERE ins.id_inscripcion = $1`,
      [id]
    );
    if (!res.rows[0]) return null;
    const inscripcion = res.rows[0];

    // Load QR tokens & attendance
    const asisRes = await db.query(
      `SELECT a.*, s.fecha, s.hora_inicio, s.hora_fin, s.lugar,
              mo.numero AS modulo_numero, mo.nombre AS modulo_nombre
       FROM asistencia a
       JOIN sesion s ON s.id_sesion = a.id_sesion
       JOIN modulo mo ON mo.id_modulo = s.id_modulo
       WHERE a.id_inscripcion = $1
       ORDER BY s.fecha ASC, s.hora_inicio ASC`,
      [id]
    );
    inscripcion.asistencias = asisRes.rows;

    return inscripcion;
  },

  async create({ id_invitacion = null, id_grupo, id_participante, id_vendedor }) {
    // Note: Database triggers trg_inscripcion_validar and trg_inscripcion_post
    // will validate and generate asistencia + qr_token automatically.
    const res = await db.query(
      `INSERT INTO inscripcion (id_invitacion, id_grupo, id_participante, id_vendedor, estado)
       VALUES ($1, $2, $3, $4, 'confirmada')
       RETURNING *`,
      [id_invitacion, id_grupo, id_participante, id_vendedor]
    );
    return this.findById(res.rows[0].id_inscripcion);
  },

  async cancelar(id) {
    const res = await db.query(
      `UPDATE inscripcion SET estado = 'cancelada', updated_at = now()
       WHERE id_inscripcion = $1
       RETURNING *`,
      [id]
    );
    return res.rows[0];
  }
};

module.exports = inscripcionRepository;
