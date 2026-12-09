require("dotenv").config();
const { connectDatabase } = require("./src/database/database");
const app = require("./src/app");

connectDatabase()
  .then(() => {
    app.listen(3000, () => {
      console.log("Server is running on port 3000");
    });
  })
  .catch(() => {
    process.exitCode = 1;
  });
