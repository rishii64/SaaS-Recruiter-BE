const app = require('./app');
const config = require('./config');
const { sequelize } = require('./models');

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('PostgreSQL connection established successfully.');

    app.listen(config.port, () => {
      console.log(`${config.appName} API server running on http://localhost:${config.port}`);
    });
  } catch (err) {
    console.error('Unable to start server:', err.message);
    process.exit(1);
  }
};

startServer();
