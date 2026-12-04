const db = require('../config/database');

const asistenciaRepository = {
  async findBySesion(id_sesion) {
    const res = await db.query(
      `SELECT a.*,
              p.nombre AS participante_nombre, p.cedula, p.telefono, p.correo,
              c.nombre_propietario AS cliente_nombre,
              u.nombre AS educador_nombre
       FROM asistencia a
       JOIN inscripcion ins ON ins.id_inscripcion = a.id_inscripcion
       JOIN participante p ON p.id_participante = ins.id_participante
       JOIN cliente c ON c.id_cliente = p.id_cliente
       LEFT JOIN usuario u ON u.id_usuario = a.id_educador
       WHERE a.id_sesion = $1
       ORDER BY p.nombre ASC`,
      [id_sesion]
    );
    return res.rows;
  },

  async findByQrToken(qr_token) {
    const res = await db.query(
      `SELECT a.*,
              s.fecha, s.hora_inicio, s.hora_fin, s.lugar, s.estado AS sesion_estado,
              mo.numero AS modulo_numero, mo.nombre AS modulo_nombre,
              g.codigo_grupo, g.modalidad,
              cur.nombre AS curso_nombre,
              p.nombre AS participante_nombre, p.cedula,
              c.nombre_propietario AS cliente_nombre
       FROM asistencia a
       JOIN sesion s ON s.id_sesion = a.id_sesion
       JOIN modulo mo ON mo.id_modulo = s.id_modulo
       JOIN grupo g ON g.id_grupo = a.id_grupo
       JOIN curso cur ON cur.id_curso = s.id_curso
       JOIN inscripcion ins ON ins.id_inscripcion = a.id_inscripcion
       JOIN participante p ON p.id_participante = ins.id_participante
       JOIN cliente c ON c.id_cliente = p.id_cliente
       WHERE a.qr_token = $1`,
      [qr_token]
    );
    return res.rows[0] || null;
  },

  async registrarPorQr(qr_token, id_educador, id_sesion) {
    const pass = await db.query(
      'SELECT id_sesion FROM asistencia WHERE qr_token = $1',
      [qr_token]
    );
    if (!pass.rows[0]) throw new Error('Pase de asistencia no encontrado.');
    if (String(pass.rows[0].id_sesion) !== String(id_sesion)) {
      throw new Error('Este pase corresponde a otra sesión.');
    }

    // Calls PostgreSQL function registrar_asistencia_qr(p_qr uuid, p_id_educador integer)
    const res = await db.query(
      `SELECT * FROM registrar_asistencia_qr($1, $2)`,
      [qr_token, id_educador]
    );
    return res.rows[0];
  },

  async registrarPorInvitacion(token, id_sesion, id_educador) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      const educator = await client.query(
        `SELECT 1
         FROM usuario
         WHERE id_usuario = $1 AND id_rol = 3 AND activo`,
        [id_educador]
      );
      if (!educator.rowCount) {
        throw new Error('Usuario no autorizado para registrar asistencia.');
      }

      const invitationResult = await client.query(
        `SELECT inv.id_invitacion, inv.estado AS estado_invitacion,
                inv.fecha_vencimiento, inv.id_grupo,
                s.estado AS estado_sesion, s.fecha
         FROM invitacion inv
         JOIN sesion s ON s.id_sesion = $2 AND s.id_grupo = inv.id_grupo
         WHERE inv.token = $1
         FOR UPDATE OF inv, s`,
        [token, id_sesion]
      );
      const invitation = invitationResult.rows[0];
      if (!invitation) {
        throw new Error('La invitación no existe o no corresponde a la sesión seleccionada.');
      }
      if (invitation.estado_invitacion === 'cancelada' || invitation.estado_invitacion === 'vencida') {
        throw new Error('La invitación está vencida o cancelada.');
      }
      if (invitation.fecha_vencimiento && new Date(invitation.fecha_vencimiento) < new Date()) {
        throw new Error('La invitación está vencida.');
      }
      if (invitation.estado_sesion === 'cancelada') {
        throw new Error('La sesión fue cancelada.');
      }
      const today = await client.query(
        `SELECT $1::date = (now() AT TIME ZONE 'America/Bogota')::date AS is_today`,
        [invitation.fecha]
      );
      if (!today.rows[0].is_today) {
        throw new Error('La invitación solo registra asistencia para la sesión programada para hoy.');
      }

      const attendanceCounts = await client.query(
        `SELECT count(*)::int AS total,
                count(a.id_asistencia)::int AS attendance_count,
                count(*) FILTER (WHERE a.estado = 'presente')::int AS present,
                count(*) FILTER (WHERE a.estado = 'pendiente')::int AS pending,
                count(*) FILTER (WHERE a.estado = 'ausente')::int AS absent
         FROM inscripcion i
         LEFT JOIN asistencia a
           ON a.id_inscripcion = i.id_inscripcion
          AND a.id_sesion = $2
         WHERE i.id_invitacion = $1 AND i.estado = 'confirmada'`,
        [invitation.id_invitacion, id_sesion]
      );
      const counts = attendanceCounts.rows[0];
      if (!counts.total) {
        throw new Error('Esta invitación aún no tiene participantes inscritos.');
      }
      if (counts.attendance_count !== counts.total) {
        throw new Error('No se encontraron todos los registros de asistencia para esta sesión.');
      }
      if (counts.absent) {
        throw new Error('La sesión ya fue cerrada y no se puede registrar asistencia con este QR.');
      }

      const update = await client.query(
        `UPDATE asistencia a
         SET estado = 'presente',
             metodo = 'qr',
             id_educador = $3,
             fecha_escaneo = now()
         FROM inscripcion i
         WHERE a.id_inscripcion = i.id_inscripcion
           AND a.id_sesion = $2
           AND i.id_invitacion = $1
           AND i.estado = 'confirmada'
           AND a.estado = 'pendiente'
         RETURNING a.id_asistencia`,
        [invitation.id_invitacion, id_sesion, id_educador]
      );

      await client.query('COMMIT');
      const registeredCount = update.rowCount;
      return {
        tipo: 'invitacion',
        participantes: counts.total,
        registradas: registeredCount,
        ya_registradas: counts.present,
        message: registeredCount
          ? `Asistencia registrada para ${registeredCount} participante(s) en esta sesión.`
          : `La asistencia de los ${counts.total} participante(s) ya estaba registrada para esta sesión.`
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  async registrarManual(id_asistencia, id_educador, justificacion) {
    // Calls PostgreSQL function registrar_asistencia_manual(p_id_asistencia, p_id_educador, p_justificacion)
    await db.query(
      `SELECT registrar_asistencia_manual($1, $2, $3)`,
      [id_asistencia, id_educador, justificacion]
    );
    // Return updated record
    const res = await db.query(
      `SELECT a.*, p.nombre AS participante_nombre, u.nombre AS educador_nombre
       FROM asistencia a
       JOIN inscripcion ins ON ins.id_inscripcion = a.id_inscripcion
       JOIN participante p ON p.id_participante = ins.id_participante
       LEFT JOIN usuario u ON u.id_usuario = a.id_educador
       WHERE a.id_asistencia = $1`,
      [id_asistencia]
    );
    return res.rows[0];
  }
};

module.exports = asistenciaRepository;
