const app = require('./app');
const env = require('./config/env');
const { assertConnection } = require('./config/db');

async function start() {
  try {
    await assertConnection();
    app.listen(env.port, () => {
      console.log(`🚀 EMS API running at http://localhost:${env.port}`);
      console.log(`📚 API docs at    http://localhost:${env.port}/api/docs`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err.message);
    process.exit(1);
  }
}

start();

// Fail fast on unexpected errors.
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});
