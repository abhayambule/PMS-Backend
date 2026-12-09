require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const { client, connectDatabase } = require("../src/database/database");

async function initializeDatabase() {
  let connected = false;

  try {
    await connectDatabase();
    connected = true;

    const schemaPath = path.join(
      __dirname,
      "..",
      "src",
      "database",
      "schema.sql",
    );
    const schema = fs.readFileSync(schemaPath, "utf8");

    await client.query(schema);
    console.log("Database schema created successfully.");
  } catch (error) {
    console.error("Database initialization failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (connected) {
      await client.end();
    }
  }
}

initializeDatabase().catch((error) => {
  console.error("Database initialization failed:", error.message);
  process.exitCode = 1;
});
