const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const { Client, Pool } = require("pg");

const databaseConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
};

const client = new Client(databaseConfig);
const pool = new Pool(databaseConfig);

async function connectDatabase() {
  try {
    await client.connect();
    console.log("Database connected");
    return client;
  } catch (error) {
    console.error("Failed to connect to PostgreSQL:", error);
    throw error;
  }
}

module.exports = { client, pool, connectDatabase };
