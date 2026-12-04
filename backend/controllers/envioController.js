const attendanceCertificationService = require('../services/attendanceCertificationService');

const envioController = {
  async getEnvios(req, res) {
    try {
      const { tipo, canal, estado } = req.query;
      const envios = await attendanceCertificationService.getEnvios({ tipo, canal, estado });
      return res.json({ success: true, envios });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async registrarEnvio(req, res) {
    try {
      const id_usuario = req.user ? req.user.id_usuario : req.body.id_usuario;
      const nuevo = await attendanceCertificationService.registrarEnvio({ ...req.body, id_usuario });
      return res.status(201).json({ success: true, envio: nuevo });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = envioController;
