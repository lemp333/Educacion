const enrollmentService = require('../services/enrollmentService');

const participanteController = {
  async getParticipantes(req, res) {
    try {
      const { id_cliente, search } = req.query;
      const participantes = await enrollmentService.getParticipantes({ id_cliente, search });
      return res.json({ success: true, participantes });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getParticipanteById(req, res) {
    try {
      const part = await enrollmentService.getParticipanteById(req.params.id);
      return res.json({ success: true, participante: part });
    } catch (err) {
      return res.status(404).json({ success: false, error: err.message });
    }
  },

  async searchByCedula(req, res) {
    try {
      const { cedula } = req.params;
      const part = await enrollmentService.findParticipanteByCedula(cedula);
      if (!part) {
        return res.status(404).json({ success: false, error: 'Participante no encontrado con esa cédula.' });
      }
      return res.json({ success: true, participante: part });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async createParticipante(req, res) {
    try {
      const nuevo = await enrollmentService.createParticipante(req.body);
      return res.status(201).json({ success: true, participante: nuevo });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async updateParticipante(req, res) {
    try {
      const updated = await enrollmentService.updateParticipante(req.params.id, req.body);
      return res.json({ success: true, participante: updated });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = participanteController;
