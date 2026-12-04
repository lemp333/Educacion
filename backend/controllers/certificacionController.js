const attendanceCertificationService = require('../services/attendanceCertificationService');

const certificacionController = {
  async getCertificaciones(req, res) {
    try {
      const { search, estado } = req.query;
      const certificados = await attendanceCertificationService.getCertificaciones({ search, estado });
      return res.json({ success: true, certificados });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getCertificadoById(req, res) {
    try {
      const certificado = await attendanceCertificationService.getCertificadoById(req.params.id);
      return res.json({ success: true, certificado });
    } catch (err) {
      return res.status(404).json({ success: false, error: err.message });
    }
  },

  async verifyCertificado(req, res) {
    try {
      const { codigo } = req.params;
      const certificado = await attendanceCertificationService.verifyCertificadoByCodigo(codigo);
      return res.json({ success: true, valido: true, certificado });
    } catch (err) {
      return res.status(404).json({ success: false, valido: false, error: err.message });
    }
  },

  async emitirCertificado(req, res) {
    try {
      const { id_inscripcion } = req.body;
      const certificado = await attendanceCertificationService.emitirCertificado(id_inscripcion);
      return res.status(201).json({ success: true, certificado, message: 'Certificado emitido exitosamente.' });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async anularCertificado(req, res) {
    try {
      const anulado = await attendanceCertificationService.anularCertificado(req.params.id);
      return res.json({ success: true, certificado: anulado, message: 'Certificado anulado.' });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = certificacionController;
