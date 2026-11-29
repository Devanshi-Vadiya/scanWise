const app = require('../src/app');
const { connectDatabase } = require('../src/config/db');

module.exports = async (req, res) => {
  try {
    await connectDatabase();
    return app(req, res);
  } catch (err) {
    console.error('Serverless startup error:', err.message);
    return res
      .status(503)
      .json({ error: 'Database service temporarily unavailable.' });
  }
};
