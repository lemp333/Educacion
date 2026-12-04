const lineaProductoRepository = require('../repositories/lineaProductoRepository');
const catalogoRepository = require('../repositories/catalogoRepository');

const lineaProductoController = {
  async getLineas(req, res) {
    try {
      const { id_marca } = req.query;
      const lineas = await lineaProductoRepository.findByMarca(id_marca);
      return res.json({ success: true, lineas });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getCatalogosVisita(req, res) {
    try {
      const actividades = await catalogoRepository.getActividadesVisita();
      const acciones = await catalogoRepository.getAccionesTecnicas();
      return res.json({ success: true, actividades, acciones });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
};

module.exports = lineaProductoController;
