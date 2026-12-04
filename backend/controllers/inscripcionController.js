const enrollmentService = require('../services/enrollmentService');

const inscripcionController = {
  async getInscripciones(req, res) {
    try {
      const { id_grupo, id_participante, estado } = req.query;
      const id_vendedor = req.user && req.user.rol_nombre === 'vendedor' ? req.user.id_usuario : req.query.id_vendedor;
      const inscripciones = await enrollmentService.getInscripciones({ id_grupo, id_participante, id_vendedor, estado });
      return res.json({ success: true, inscripciones });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getInscripcionById(req, res) {
    try {
      const inscripcion = await enrollmentService.getInscripcionById(req.params.id);
      return res.json({ success: true, inscripcion });
    } catch (err) {
      return res.status(404).json({ success: false, error: err.message });
    }
  },

  async createInscripcion(req, res) {
    try {
      const id_vendedor = req.user ? req.user.id_usuario : req.body.id_vendedor;
      const nueva = await enrollmentService.enrollParticipant({ ...req.body, id_vendedor });
      return res.status(201).json({ success: true, inscripcion: nueva });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async cancelarInscripcion(req, res) {
    try {
      const cancelada = await enrollmentService.cancelEnrollment(req.params.id);
      return res.json({ success: true, inscripcion: cancelada });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = inscripcionController;
