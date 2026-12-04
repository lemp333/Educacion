const regionalRepository = require('../repositories/regionalRepository');

const regionalController = {
  async getRegionales(req, res) {
    try {
      const regionales = await regionalRepository.findAll();
      return res.json({ success: true, regionales });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
};

module.exports = regionalController;
