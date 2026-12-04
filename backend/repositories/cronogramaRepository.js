const db = require('../config/database');

const cronogramaRepository = {
  async getCronogramaEducador(id_educador, { fecha_inicio, fecha_fin } = {}) {
    // 1. Sessions from sesion table (Cursos, Talleres, Demostrativos)
    let sesionSql = `
      SELECT s.id_sesion AS id_actividad,
             'sesion' AS tipo_registro,
             c.tipo_actividad,
             c.nombre AS titulo_actividad,
             c.genera_certificacion,
             m.id_marca,
             m.nombre AS marca_nombre,
             g.id_grupo,
             g.codigo_grupo,
             g.modalidad,
             mo.numero AS modulo_numero,
             mo.nombre AS modulo_nombre,
             s.fecha,
             s.hora_inicio,
             s.hora_fin,
             s.lugar,
             s.direccion,
             s.estado,
             u.id_usuario AS id_educador,
             u.nombre AS educador_nombre,
             EXISTS (SELECT 1 FROM informe_diario id WHERE id.id_sesion = s.id_sesion) AS tiene_informe_diario
      FROM sesion s
      JOIN curso c ON c.id_curso = s.id_curso
      JOIN marca m ON m.id_marca = c.id_marca
      JOIN grupo g ON g.id_grupo = s.id_grupo
      LEFT JOIN modulo mo ON mo.id_modulo = s.id_modulo
      JOIN usuario u ON u.id_usuario = s.id_educador
      WHERE s.id_educador = $1 AND s.estado <> 'cancelada'
    `;
    const params = [id_educador];
    if (fecha_inicio) {
      params.push(fecha_inicio);
      sesionSql += ` AND s.fecha >= $${params.length}`;
    }
    if (fecha_fin) {
      params.push(fecha_fin);
      sesionSql += ` AND s.fecha <= $${params.length}`;
    }

    const sesionesRes = await db.query(sesionSql, params);

    // 2. Approved Technical Visits
    let visitaSql = `
      SELECT sv.id_solicitud AS id_actividad,
             'visita_tecnica' AS tipo_registro,
             'visita_tecnica' AS tipo_actividad,
             sv.actividad AS titulo_actividad,
             false AS genera_certificacion,
             m.id_marca,
             m.nombre AS marca_nombre,
             NULL::int AS id_grupo,
             'VISITA-' || sv.id_solicitud AS codigo_grupo,
             'presencial' AS modalidad,
             NULL::int AS modulo_numero,
             sv.accion_tecnica AS modulo_nombre,
             sv.fecha_visita AS fecha,
             sv.hora_inicio,
             sv.hora_fin,
             cl.nombre_propietario AS lugar,
             sv.direccion_cliente AS direccion,
             sv.estado,
             u.id_usuario AS id_educador,
             u.nombre AS educador_nombre,
             cl.id_cliente,
             cl.nombre_propietario AS cliente_nombre,
             cl.telefono AS cliente_telefono,
             cl.codigo_sap,
             uc.nombre AS comercial_solicitante,
             EXISTS (SELECT 1 FROM informe_diario id WHERE id.id_solicitud_visita = sv.id_solicitud) AS tiene_informe_diario
      FROM solicitud_visita_tecnica sv
      JOIN marca m ON m.id_marca = sv.id_marca
      JOIN cliente cl ON cl.id_cliente = sv.id_cliente
      JOIN usuario u ON u.id_usuario = sv.id_educador
      JOIN usuario uc ON uc.id_usuario = sv.id_comercial
      WHERE sv.id_educador = $1 AND sv.estado = 'aprobada'
    `;
    const visitaParams = [id_educador];
    if (fecha_inicio) {
      visitaParams.push(fecha_inicio);
      visitaSql += ` AND sv.fecha_visita >= $${visitaParams.length}`;
    }
    if (fecha_fin) {
      visitaParams.push(fecha_fin);
      visitaSql += ` AND sv.fecha_visita <= $${visitaParams.length}`;
    }

    const visitasRes = await db.query(visitaSql, visitaParams);

    // Combine and sort by fecha, hora_inicio
    const all = [...sesionesRes.rows, ...visitasRes.rows].sort((a, b) => {
      const dateA = new Date(a.fecha).toISOString().slice(0, 10);
      const dateB = new Date(b.fecha).toISOString().slice(0, 10);
      if (dateA !== dateB) return dateA.localeCompare(dateB);
      return a.hora_inicio.localeCompare(b.hora_inicio);
    });

    return all;
  },

  async getCronogramaPorMarca(id_marca) {
    // Used by Coordinator: read-only access to all educators belonging to their same brand
    const educadoresRes = await db.query(
      `SELECT u.id_usuario, u.nombre, u.correo, u.id_regional, reg.nombre AS regional_nombre, m.nombre AS marca_nombre
       FROM usuario u
       LEFT JOIN regional reg ON reg.id_regional = u.id_regional
       LEFT JOIN marca m ON m.id_marca = u.id_marca
       WHERE u.id_rol = 3 AND u.activo = true AND (u.id_marca IS NULL OR u.id_marca = $1)
       ORDER BY u.nombre ASC`,
      [id_marca]
    );

    const result = [];
    for (const edu of educadoresRes.rows) {
      const actividades = await this.getCronogramaEducador(edu.id_usuario);
      result.push({
        educador: edu,
        total_actividades: actividades.length,
        actividades
      });
    }

    return result;
  }
};

module.exports = cronogramaRepository;
