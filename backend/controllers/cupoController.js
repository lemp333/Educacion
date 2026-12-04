const cupoRepository = require('../repositories/cupoRepository');
const usuarioRepository = require('../repositories/usuarioRepository');

const cupoController = {
  async getCuposByGrupo(req, res) {
    try {
      const cupos = await cupoRepository.getCuposByGrupo(req.params.groupId);
      return res.json({ success: true, cupos });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getCupoVendedor(req, res) {
    try {
      const id_vendedor = req.user ? req.user.id_usuario : req.query.id_vendedor;
      const cupo = await cupoRepository.getCupoVendedor(req.params.groupId, id_vendedor);
      return res.json({ success: true, cupo });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getCuposVendedorTodos(req, res) {
    try {
      const id_vendedor = req.user ? req.user.id_usuario : req.params.vendedorId;
      const cupos = await cupoRepository.getCuposVendedorTodos(id_vendedor);
      return res.json({ success: true, cupos });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getVendedoresMismaRegional(req, res) {
    try {
      const id_vendedor = req.user ? req.user.id_usuario : req.params.vendedorId;
      const colegas = await usuarioRepository.findVendedoresMismaRegional(id_vendedor);
      return res.json({ success: true, vendedores: colegas });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async asignarCupos(req, res) {
    try {
      const { id_grupo, id_vendedor, cupos_asignados } = req.body;
      if (!id_grupo || !id_vendedor || cupos_asignados === undefined) {
        return res.status(400).json({ success: false, error: 'Grupo, vendedor y cantidad de cupos son obligatorios.' });
      }
      const nuevo = await cupoRepository.asignarCupos({
        id_grupo: parseInt(id_grupo, 10),
        id_vendedor: parseInt(id_vendedor, 10),
        cupos_asignados: parseInt(cupos_asignados, 10)
      });
      return res.json({ success: true, cupo: nuevo, message: 'Cupos asignados exitosamente.' });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async transferirCupos(req, res) {
    try {
      const id_vendedor_origen = req.user ? req.user.id_usuario : req.body.id_vendedor_origen;
      const { id_grupo, id_vendedor_destino, cantidad, motivo } = req.body;

      if (!id_grupo || !id_vendedor_destino || !cantidad) {
        return res.status(400).json({ success: false, error: 'Grupo, vendedor destino y cantidad son obligatorios.' });
      }

      const transferencia = await cupoRepository.transferirCupos({
        id_grupo: parseInt(id_grupo, 10),
        id_vendedor_origen: parseInt(id_vendedor_origen, 10),
        id_vendedor_destino: parseInt(id_vendedor_destino, 10),
        cantidad: parseInt(cantidad, 10),
        motivo
      });

      return res.json({ success: true, transferencia, message: 'Transferencia de cupos realizada con éxito.' });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async getHistorialTransferencias(req, res) {
    try {
      const { id_grupo, id_vendedor } = req.query;
      const historial = await cupoRepository.getHistorialTransferencias({
        id_grupo: id_grupo ? parseInt(id_grupo, 10) : undefined,
        id_vendedor: id_vendedor ? parseInt(id_vendedor, 10) : undefined
      });
      return res.json({ success: true, historial });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
};

module.exports = cupoController;
