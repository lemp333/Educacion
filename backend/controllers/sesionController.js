const academicService = require('../services/academicService');

const sesionController = {
  async getSesionesByGrupo(req, res) {
    try {
      const sesiones = await academicService.getSesionesPorGrupo(req.params.groupId);
      return res.json({ success: true, sesiones });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getSesionById(req, res) {
    try {
      const sesion = await academicService.getSesionById(req.params.id);
      return res.json({ success: true, sesion });
    } catch (err) {
      return res.status(404).json({ success: false, error: err.message });
    }
  },

  async getSesionesEducador(req, res) {
    try {
      const id_educador = req.user ? req.user.id_usuario : req.query.id_educador;
      const { fecha, estado } = req.query;
      const sesiones = await academicService.getSesionesEducador(id_educador, { fecha, estado });
      return res.json({ success: true, sesiones });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async createSesion(req, res) {
    try {
      const nueva = await academicService.scheduleSession(req.body);
      return res.status(201).json({ success: true, sesion: nueva });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async updateSesion(req, res) {
    try {
      const updated = await academicService.updateSession(req.params.id, req.body);
      return res.json({ success: true, sesion: updated });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async cerrarSesion(req, res) {
    try {
      const ausentes = await academicService.closeSession(req.params.id);
      return res.json({ success: true, message: `Sesión cerrada con éxito. ${ausentes} participantes marcados como ausentes.`, ausentes });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = sesionController;
