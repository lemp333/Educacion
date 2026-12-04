const enrollmentService = require('../services/enrollmentService');

const clienteController = {
  async getClientes(req, res) {
    try {
      const { search, es_cliente, solicita_contacto, id_vendedor } = req.query;
      const clientes = await enrollmentService.getClientes({ search, es_cliente, solicita_contacto, id_vendedor });
      return res.json({ success: true, clientes });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async getClienteById(req, res) {
    try {
      const cliente = await enrollmentService.getClienteById(req.params.id);
      return res.json({ success: true, cliente });
    } catch (err) {
      return res.status(404).json({ success: false, error: err.message });
    }
  },

  async searchBySap(req, res) {
    try {
      const { sap } = req.params;
      const cliente = await enrollmentService.findClienteBySap(sap);
      if (!cliente) {
        return res.status(404).json({ success: false, error: 'Cliente con código SAP no encontrado.' });
      }
      return res.json({ success: true, cliente });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  },

  async createCliente(req, res) {
    try {
      const nuevo = await enrollmentService.createCliente(req.body);
      return res.status(201).json({ success: true, cliente: nuevo });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  },

  async updateCliente(req, res) {
    try {
      const updated = await enrollmentService.updateCliente(req.params.id, req.body);
      return res.json({ success: true, cliente: updated });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
};

module.exports = clienteController;
