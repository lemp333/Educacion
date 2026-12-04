const db = require('../config/database');

const reporteController = {
  async getDashboard(req, res) {
    try {
      const cursosCount = await db.query("SELECT count(*) FROM curso WHERE estado = 'activo'");
      const gruposCount = await db.query("SELECT count(*) FROM grupo WHERE estado = 'abierto'");
      const inscritosCount = await db.query("SELECT count(*) FROM inscripcion WHERE estado = 'confirmada'");
      const certificadosCount = await db.query("SELECT count(*) FROM certificacion WHERE estado = 'vigente'");
      const clientesCount = await db.query("SELECT count(*) FROM cliente");
      const participantesCount = await db.query("SELECT count(*) FROM participante");

      // Asistencias presentes vs total escaneadas
      const asistenciaRes = await db.query(
        `SELECT count(*) FILTER (WHERE estado = 'presente') AS presentes,
                count(*) FILTER (WHERE estado = 'ausente') AS ausentes,
                count(*) FILTER (WHERE estado = 'pendiente') AS pendientes,
                count(*) AS total
         FROM asistencia`
      );

      // Resumen grupos activos
      const gruposRes = await db.query("SELECT * FROM v_ocupacion_grupo ORDER BY fecha_inicio DESC LIMIT 5");

      return res.json({
        success: true,
        stats: {
          total_cursos: parseInt(cursosCount.rows[0].count, 10),
          grupos_abiertos: parseInt(gruposCount.rows[0].count, 10),
          total_inscritos: parseInt(inscritosCount.rows[0].count, 10),
          total_certificados: parseInt(certificadosCount.rows[0].count, 10),
          total_clientes: parseInt(clientesCount.rows[0].count, 10),
          total_participantes: parseInt(participantesCount.rows[0].count, 10),
          asistencias: asistenciaRes.rows[0]
        },
        grupos_recientes: gruposRes.rows
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getAvanceGeneral(req, res) {
    try {
      const grupos = await db.query("SELECT * FROM v_avance_grupo ORDER BY codigo_grupo ASC");
      return res.json({ success: true, grupos: grupos.rows });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
};

module.exports = reporteController;
