const attendanceCertificationService = require('../services/attendanceCertificationService');

const asistenciaController = {
  async getAsistenciasBySesion(req, res) {
    try {
      const asistencias = await attendanceCertificationService.getAsistenciasPorSesion(req.params.sesionId);
      return res.json({ success: true, asistencias });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getAsistenciaByQr(req, res) {
    try {
      const asistencia = await attendanceCertificationService.getAsistenciaByQr(req.params.qrToken);
      return res.json({ success: true, asistencia });
    } catch (err) {
      return res.status(404).json({ success: false, error: err.message });
    }
  },

  async registrarQr(req, res) {
    try {
      const { qr_token, id_sesion } = req.body;
      const id_educador = req.user ? req.user.id_usuario : req.body.id_educador;
      const resultado = await attendanceCertificationService.registrarAsistenciaQr(
        qr_token,
        id_educador,
        id_sesion
      );
      return res.json({
        success: true,
        resultado,
        message: resultado.message || 'Asistencia registrada correctamente por código QR.'
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async registrarManual(req, res) {
    try {
      const { id_asistencia, justificacion } = req.body;
      const id_educador = req.user ? req.user.id_usuario : req.body.id_educador;
      const resultado = await attendanceCertificationService.registrarAsistenciaManual(id_asistencia, id_educador, justificacion);
      return res.json({ success: true, resultado, message: 'Asistencia registrada manualmente con justificación.' });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = asistenciaController;
