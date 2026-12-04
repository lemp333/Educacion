const cronogramaRepository = require('../repositories/cronogramaRepository');

const cronogramaController = {
  async getCronogramaEducador(req, res) {
    try {
      const id_educador = req.user && req.user.rol_nombre === 'educador'
        ? req.user.id_usuario
        : (req.params.educadorId || req.query.id_educador || (req.user ? req.user.id_usuario : null));

      if (!id_educador) {
        return res.status(400).json({ success: false, error: 'ID de educador no especificado.' });
      }

      const { fecha_inicio, fecha_fin } = req.query;
      const actividades = await cronogramaRepository.getCronogramaEducador(id_educador, { fecha_inicio, fecha_fin });
      return res.json({ success: true, actividades });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getCronogramaCoordinador(req, res) {
    try {
      // Coordinator can only view educators of their brand
      const id_marca = req.user ? req.user.id_marca : req.query.id_marca;
      if (!id_marca) {
        return res.status(400).json({ success: false, error: 'El usuario coordinador debe estar asociado a una marca.' });
      }

      const cronogramaMarca = await cronogramaRepository.getCronogramaPorMarca(id_marca);
      return res.json({ success: true, educadores: cronogramaMarca });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
};

module.exports = cronogramaController;
