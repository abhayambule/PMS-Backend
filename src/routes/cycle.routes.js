const express = require("express");
const cycleController = require("../controllers/cycle.controller");
const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(authenticate);
router.get("/", cycleController.listAppraisalCycles);

module.exports = router;
