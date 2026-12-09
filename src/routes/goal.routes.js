const express = require("express");
const goalController = require("../controllers/goal.controller.js");

const {
  authenticate,
  authorizeRoles,
} = require("../middleware/auth.middleware.js");

const router = express.Router();

router.use(authenticate);
router.get("/", goalController.listGoals);
router.post("/", authorizeRoles("EMPLOYEE"), goalController.createGoal);
router.patch(
  "/review",
  authorizeRoles("DEPT_MANAGER", "HR_MANAGER"),
  goalController.reviewGoal,
);
module.exports = router;
