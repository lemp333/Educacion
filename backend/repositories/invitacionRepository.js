const db = require('../config/database');

const invitacionRepository = {
  async findAll({ id_vendedor, id_grupo, id_cliente, estado } = {}) {
    let sql = `
      SELECT inv.*,
             c.nombre_propietario AS cliente_nombre, c.codigo_sap, c.telefono AS cliente_telefono,
             g.codigo_grupo, g.modalidad, g.fecha_inicio, g.fecha_fin,
             cur.nombre AS curso_nombre,
             u.nombre AS vendedor_nombre,
             (SELECT count(*) FROM inscripcion ins WHERE ins.id_invitacion = inv.id_invitacion AND ins.estado = 'confirmada')::int AS cupos_utilizados
      FROM invitacion inv
      JOIN cliente c ON c.id_cliente = inv.id_cliente
      JOIN grupo g ON g.id_grupo = inv.id_grupo
      JOIN curso cur ON cur.id_curso = g.id_curso
      JOIN usuario u ON u.id_usuario = inv.id_vendedor
      WHERE 1=1
    `;
    const params = [];
    if (id_vendedor) {
      params.push(id_vendedor);
      sql += ` AND inv.id_vendedor = $${params.length}`;
    }
    if (id_grupo) {
      params.push(id_grupo);
      sql += ` AND inv.id_grupo = $${params.length}`;
    }
    if (id_cliente) {
      params.push(id_cliente);
      sql += ` AND inv.id_cliente = $${params.length}`;
    }
    if (estado) {
      params.push(estado);
      sql += ` AND inv.estado = $${params.length}`;
    }
    sql += ` ORDER BY inv.fecha_envio DESC`;
    const res = await db.query(sql, params);
    return res.rows;
  },

  async findById(id) {
    const res = await db.query(
      `SELECT inv.*,
              c.nombre_propietario AS cliente_nombre, c.codigo_sap, c.telefono AS cliente_telefono,
              g.codigo_grupo, g.modalidad, g.fecha_inicio, g.fecha_fin, g.cupo,
              cur.id_curso, cur.nombre AS curso_nombre,
              u.nombre AS vendedor_nombre,
              (SELECT count(*) FROM inscripcion ins WHERE ins.id_invitacion = inv.id_invitacion AND ins.estado = 'confirmada')::int AS cupos_utilizados
       FROM invitacion inv
       JOIN cliente c ON c.id_cliente = inv.id_cliente
       JOIN grupo g ON g.id_grupo = inv.id_grupo
       JOIN curso cur ON cur.id_curso = g.id_curso
       JOIN usuario u ON u.id_usuario = inv.id_vendedor
       WHERE inv.id_invitacion = $1`,
      [id]
    );
    if (!res.rows[0]) return null;
    const inv = res.rows[0];

    // Load registered participants under this invitation
    const insRes = await db.query(
      `SELECT ins.*, p.nombre AS participante_nombre, p.cedula, p.correo, p.telefono
       FROM inscripcion ins
       JOIN participante p ON p.id_participante = ins.id_participante
       WHERE ins.id_invitacion = $1 AND ins.estado = 'confirmada'`,
      [id]
    );
    inv.inscripciones = insRes.rows;

    return inv;
  },

  async create({ id_cliente, id_grupo, id_vendedor, cupos_asignados = 1, fecha_vencimiento = null, token = null }) {
    // Generate token if not provided
    const finalToken = token || ('inv-' + Date.now() + '-' + Math.random().toString(36).substring(2, 8));
    const res = await db.query(
      `INSERT INTO invitacion (id_cliente, id_grupo, id_vendedor, cupos_asignados, fecha_vencimiento, estado, token)
       VALUES ($1, $2, $3, $4, $5, 'enviada', $6)
       RETURNING *`,
      [id_cliente, id_grupo, id_vendedor, cupos_asignados, fecha_vencimiento, finalToken]
    );
    return res.rows[0];
  },

  async findByToken(token) {
    const res = await db.query(
      `SELECT inv.*,
              c.nombre_propietario AS cliente_nombre, c.codigo_sap, c.telefono AS cliente_telefono,
              g.codigo_grupo, g.modalidad, g.fecha_inicio, g.fecha_fin, g.cupo,
              cur.id_curso, cur.nombre AS curso_nombre,
              m.id_marca, m.nombre AS marca_nombre,
              u.nombre AS vendedor_nombre,
              (SELECT count(*) FROM inscripcion ins WHERE ins.id_invitacion = inv.id_invitacion AND ins.estado = 'confirmada')::int AS cupos_utilizados
       FROM invitacion inv
       JOIN cliente c ON c.id_cliente = inv.id_cliente
       JOIN grupo g ON g.id_grupo = inv.id_grupo
       JOIN curso cur ON cur.id_curso = g.id_curso
       LEFT JOIN marca m ON m.id_marca = cur.id_marca
       JOIN usuario u ON u.id_usuario = inv.id_vendedor
       WHERE inv.token = $1`,
      [token]
    );
    if (!res.rows[0]) return null;
    const inv = res.rows[0];

    // Load sessions for the group
    const sesRes = await db.query(
      `SELECT s.*, mod.nombre AS modulo_nombre, mod.numero AS modulo_numero
       FROM sesion s
       JOIN modulo mod ON mod.id_modulo = s.id_modulo AND mod.id_curso = s.id_curso
       WHERE s.id_grupo = $1
       ORDER BY s.fecha, s.hora_inicio`,
      [inv.id_grupo]
    );
    inv.sesiones = sesRes.rows;

    // Load confirmed inscriptions under this invitation (with their attendance QR passes)
    const insRes = await db.query(
      `SELECT ins.*, p.nombre AS participante_nombre, p.cedula, p.correo, p.telefono
       FROM inscripcion ins
       JOIN participante p ON p.id_participante = ins.id_participante
       WHERE ins.id_invitacion = $1 AND ins.estado = 'confirmada'
       ORDER BY ins.fecha_registro DESC`,
      [inv.id_invitacion]
    );

    for (const ins of insRes.rows) {
      const asisRes = await db.query(
        `SELECT a.*, s.fecha, s.hora_inicio, s.hora_fin, s.lugar,
                mo.numero AS modulo_numero, mo.nombre AS modulo_nombre
         FROM asistencia a
         JOIN sesion s ON s.id_sesion = a.id_sesion
         JOIN modulo mo ON mo.id_modulo = s.id_modulo AND mo.id_curso = s.id_curso
         WHERE a.id_inscripcion = $1
         ORDER BY s.fecha ASC, s.hora_inicio ASC`,
        [ins.id_inscripcion]
      );
      ins.asistencias = asisRes.rows;
    }

    inv.inscripciones = insRes.rows;

    return inv;
  },

  async updateEstado(id, estado) {
    const res = await db.query(
      `UPDATE invitacion SET estado = $1 WHERE id_invitacion = $2 RETURNING *`,
      [estado, id]
    );
    return res.rows[0];
  },

  async vencerInvitaciones() {
    const res = await db.query('SELECT vencer_invitaciones() AS vencidas');
    return res.rows[0].vencidas;
  }
};

module.exports = invitacionRepository;
