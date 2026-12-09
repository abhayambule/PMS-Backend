const express = require("express");
var cors = require("cors");
const authRoutes = require("./routes/auth.routes");
const goalRoutes = require("./routes/goal.routes");
const evaluatesRoutes = require("./routes/evaluate.routes");
const incrementRoutes = require("./routes/increment.routes.js");
const cycleRoutes = require("./routes/cycle.routes");
const { notFound, errorHandler } = require("./middleware/errors.middleware");

const app = express();
app.use(express.json());
app.use(cors());

app.use("/api/auth", authRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/evaluates", evaluatesRoutes);
app.use("/api/increment", incrementRoutes);
app.use("/api/appraisal-cycles", cycleRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
