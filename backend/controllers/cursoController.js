const academicService = require('../services/academicService');

const cursoController = {
  async getCursos(req, res) {
    try {
      const { id_marca, estado } = req.query;
      const cursos = await academicService.getCursos({ id_marca, estado });
      return res.json({ success: true, cursos });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getCursoById(req, res) {
    try {
      const curso = await academicService.getCursoById(req.params.id);
      return res.json({ success: true, curso });
    } catch (err) {
      return res.status(404).json({ success: false, error: err.message });
    }
  },

  async createCurso(req, res) {
    try {
      const nuevo = await academicService.createCurso(req.body);
      return res.status(201).json({ success: true, curso: nuevo });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async updateCurso(req, res) {
    try {
      const updated = await academicService.updateCurso(req.params.id, req.body);
      return res.json({ success: true, curso: updated });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async addModulo(req, res) {
    try {
      const modulo = await academicService.addModulo(req.params.id, req.body);
      return res.status(201).json({ success: true, modulo });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = cursoController;
