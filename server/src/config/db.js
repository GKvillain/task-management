const { Pool } = require("pg");

const pool = new Pool({
  host: "127.0.0.1",
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

module.exports = pool;
