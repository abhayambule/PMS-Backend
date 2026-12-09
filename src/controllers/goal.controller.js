const { client } = require("../database/database");

const listGoals = async (req, res) => {
  const { cycleId, employeeId } = req.query;
  const values = [];
  const filters = [];

  if (req.user.role === "EMPLOYEE") {
    values.push(req.user.id);
    filters.push(`g.employee_id = $${values.length}`);
  } else if (employeeId) {
    values.push(employeeId);
    filters.push(`g.employee_id = $${values.length}`);
  }

  if (cycleId) {
    values.push(cycleId);
    filters.push(`g.cycle_id = $${values.length}`);
  }

  const whereClause = filters.length ? `WHERE ${filters.join(" AND ")}` : "";
  const result = await client.query(
    `SELECT g.*, e.first_name, e.last_name
     FROM performance_goals g
     JOIN users e ON e.id = g.employee_id
     ${whereClause}
     ORDER BY g.created_at DESC`,
    values,
  );

  res.json({ success: true, data: result.rows });
};

const createGoal = async (req, res) => {
  const {
    cycleId,
    title,
    description,
    weightage,
    targetMetric,
    dueDate,
  } = req.body || {};

  if (!cycleId || !title || weightage === undefined) {
    return res.status(400).json({
      success: false,
      message: "cycleId, title and weightage are required.",
    });
  }

  const numericWeightage = Number(weightage);
  if (
    !Number.isFinite(numericWeightage) ||
    numericWeightage <= 0 ||
    numericWeightage > 100
  ) {
    return res.status(400).json({
      success: false,
      message: "Weightage must be greater than 0 and no more than 100.",
    });
  }

  const result = await client.query(
    `INSERT INTO performance_goals
      (cycle_id, appraisal_id, employee_id, title, description, weightage,
       target_metric, due_date, status)
     SELECT c.id, a.id, $1, $2, $3, $4, $5, $6, 'PENDING_APPROVAL'
     FROM appraisal_cycles c
     JOIN appraisals a ON a.cycle_id = c.id AND a.employee_id = $1
     WHERE c.id = $7 AND c.status = 'ACTIVE' AND a.stage = 'GOAL_SETTING'
     RETURNING *`,
    [
      req.user.id,
      title,
      description || null,
      numericWeightage,
      targetMetric || null,
      dueDate || null,
      cycleId,
    ],
  );

  if (!result.rowCount) {
    return res
      .status(400)
      .json({ success: false, message: "Active appraisal cycle not found." });
  }

  return res.status(201).json({ success: true, data: result.rows[0] });
};

const reviewGoal = async (req, res) => {
  const { goalId, status, managerNotes } = req.body || {};
  if (!goalId) {
    return res.status(400).json({
      success: false,
      message: "goalId is required.",
    });
  }

  if (!["APPROVED", "REJECTED"].includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Status must be APPROVED or REJECTED.",
    });
  }

  const result = await client.query(
    `UPDATE performance_goals g
     SET status = $1, manager_notes = $2, reviewed_by = $3, updated_at = NOW()
     FROM users e
     WHERE g.id = $4
       AND e.id = g.employee_id
       AND e.manager_employee_id = $5
       AND g.status = 'PENDING_APPROVAL'
     RETURNING g.*`,
    [
      status,
      managerNotes || null,
      req.user.id,
      goalId,
      req.user.id,
    ],
  );

  if (!result.rowCount) {
    return res.status(404).json({
      success: false,
      message: "Goal not found, not pending, or not assigned to your team.",
    });
  }

  if (status === "APPROVED") {
    await client.query(
      `UPDATE appraisals a SET stage = 'SELF_ASSESSMENT', updated_at = NOW()
       WHERE a.id = (SELECT appraisal_id FROM performance_goals WHERE id = $1)
         AND a.stage = 'GOAL_SETTING'
         AND EXISTS (
           SELECT 1 FROM performance_goals g WHERE g.appraisal_id = a.id
         )
         AND NOT EXISTS (
           SELECT 1 FROM performance_goals g
           WHERE g.appraisal_id = a.id AND g.status <> 'APPROVED'
         )`,
      [goalId],
    );
  }

  return res.json({ success: true, data: result.rows[0] });
};

module.exports = { listGoals, createGoal, reviewGoal };
