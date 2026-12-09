const express = require("express");
const evaluateController = require("../controllers/evaluate.controller.js");
const {
  authenticate,
  authorizeRoles,
} = require("../middleware/auth.middleware.js");

const router = express.Router();

router.use(authenticate);

router.post(
  "/self-evaluation",
  authorizeRoles("EMPLOYEE"),
  evaluateController.submitSelfEvaluation,
);

router.post(
  "/manager-evaluation",
  authorizeRoles("DEPT_MANAGER"),
  evaluateController.submitManagerEvaluation,
);

module.exports = router;
