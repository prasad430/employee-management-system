const mysql = require('mysql2/promise');
const env = require('./env');

/**
 * Shared MySQL connection pool.
 * Using promise-based mysql2 with parameterized queries everywhere
 * (protects against SQL injection).
 */
const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true, // return DATE/DATETIME as strings, avoids TZ surprises
});

/** Verify the DB connection at boot so failures are obvious. */
async function assertConnection() {
  const conn = await pool.getConnection();
  try {
    await conn.query('SELECT 1');
    console.log(`✅ MySQL connected -> ${env.db.host}:${env.db.port}/${env.db.database}`);
  } finally {
    conn.release();
  }
}

module.exports = { pool, assertConnection };
