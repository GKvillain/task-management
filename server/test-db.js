import "dotenv/config";
import pg from "pg";

const { Client } = pg;

const client = new Client({
  connectionString: process.env.DIRECT_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

try {
  await client.connect();

  const result = await client.query("SELECT NOW() AS current_time");

  console.log("PostgreSQL TCP connection successful");
  console.log(result.rows);
} catch (error) {
  console.error("PostgreSQL TCP connection failed:");
  console.error(error);
} finally {
  await client.end();
}
