const academicService = require('../services/academicService');

const grupoController = {
  async getGrupos(req, res) {
    try {
      const { id_marca, estado, id_curso } = req.query;
      const grupos = await academicService.getGrupos({ id_marca, estado, id_curso });
      return res.json({ success: true, grupos });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getGrupoById(req, res) {
    try {
      const grupo = await academicService.getGrupoById(req.params.id);
      return res.json({ success: true, grupo });
    } catch (err) {
      return res.status(404).json({ success: false, error: err.message });
    }
  },

  async getCursosDisponibles(req, res) {
    try {
      // If user is vendedor, their marca is enforced
      const id_marca = req.user && req.user.id_marca ? req.user.id_marca : req.query.id_marca;
      const disponibles = await academicService.getCursosDisponibles(id_marca);
      return res.json({ success: true, grupos: disponibles });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getAvance(req, res) {
    try {
      const avance = await academicService.getAvanceGrupo(req.params.id);
      return res.json({ success: true, avance });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getAvanceParticipantes(req, res) {
    try {
      const participantes = await academicService.getAvanceParticipantes(req.params.id);
      return res.json({ success: true, participantes });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async createGrupo(req, res) {
    try {
      const nuevo = await academicService.createGrupo(req.body);
      return res.status(201).json({ success: true, grupo: nuevo });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async updateGrupo(req, res) {
    try {
      const updated = await academicService.updateGrupo(req.params.id, req.body);
      return res.json({ success: true, grupo: updated });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = grupoController;
