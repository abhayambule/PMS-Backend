const express = require("express");

const incrementController = require("../controllers/increment.controller.js");

const {
  authenticate,
  authorizeRoles,
} = require("../middleware/auth.middleware.js");

const router = express.Router();

router.use(authenticate);

router.get(
  "/pending",
  authorizeRoles("HR_MANAGER", "DEPT_MANAGER"),
  incrementController.listPendingIncrement,
);

router.patch(
  "/finalize",
  authorizeRoles("HR_MANAGER", "DEPT_MANAGER"),
  incrementController.finalizeIncrement,
);

module.exports = router;
