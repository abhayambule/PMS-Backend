const { pool } = require("../database/database");
const { calculateCompensation } = require("../utils/compensation");

const submitSelfEvaluation = async (req, res) => {
  const {
    appraisalId,
    overallRating,
    summary,
    goalRatings = [],
  } = req.body || {};
  const rating = Number(overallRating);

  if (!appraisalId || !Number.isFinite(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({
      success: false,
      message: "Valid appraisalId and overallRating are required.",
    });
  }

  if (!Array.isArray(goalRatings)) {
    return res.status(400).json({
      success: false,
      message: "goalRatings must be an array.",
    });
  }

  const appraisalResult = await pool.query(
    `SELECT *
     FROM appraisals
     WHERE id = $1 AND employee_id = $2`,
    [appraisalId, req.user.id],
  );
  const appraisal = appraisalResult.rows[0];

  if (!appraisal || appraisal.stage !== "SELF_ASSESSMENT") {
    return res.status(400).json({
      success: false,
      message: "Appraisal not found or invalid stage.",
    });
  }

  for (const item of goalRatings) {
    const goalRating = Number(item && item.rating);

    if (!Number.isFinite(goalRating) || goalRating < 1 || goalRating > 5) {
      return res.status(400).json({
        success: false,
        message: "Each goal rating must be between 1 and 5.",
      });
    }

    const result = await pool.query(
      `UPDATE performance_goals
       SET self_rating = $1, self_comments = $2, updated_at = NOW()
       WHERE id = $3 AND appraisal_id = $4
         AND employee_id = $5 AND status = 'APPROVED'`,
      [
        goalRating,
        item.comments || null,
        item.goalId,
        appraisalId,
        req.user.id,
      ],
    );

    if (!result.rowCount) {
      return res.status(400).json({
        success: false,
        message: "Invalid or unapproved goal.",
      });
    }
  }

  await pool.query(
    `INSERT INTO self_assessments
     (appraisal_id, employee_id, overall_rating, summary, submitted_at)
     VALUES ($1, $2, $3, $4, NOW())
     `,
    [appraisalId, req.user.id, rating, summary || null],
  );

  await pool.query(
    `UPDATE appraisals
     SET stage = 'MANAGER_EVALUATION', updated_at = NOW()
     WHERE id = $1`,
    [appraisalId],
  );

  return res.json({
    success: true,
    message: "Self-assessment submitted.",
    data: {
      appraisalId,
      nextStage: "MANAGER_EVALUATION",
    },
  });
};

const submitManagerEvaluation = async (req, res) => {
  const { appraisalId, overallRating, potentialRating, summary } =
    req.body || {};
  const numericOverallRating = Number(overallRating);

  if (!appraisalId) {
    return res.status(400).json({
      success: false,
      message: "appraisalId is required.",
    });
  }

  if (
    !Number.isFinite(numericOverallRating) ||
    numericOverallRating < 1 ||
    numericOverallRating > 5
  ) {
    return res.status(400).json({
      success: false,
      message: "overallRating must be between 1 and 5.",
    });
  }
  if (!["HIGH", "MEDIUM", "LOW"].includes(potentialRating)) {
    return res.status(400).json({
      success: false,
      message: "potentialRating must be HIGH, MEDIUM or LOW.",
    });
  }

  const appraisalResult = await pool.query(
    `SELECT a.*, e.salary, e.designation
     FROM appraisals a
     JOIN users e ON e.id = a.employee_id
     WHERE a.id = $1 AND a.manager_id = $2`,
    [appraisalId, req.user.id],
  );
  const appraisal = appraisalResult.rows[0];

  if (!appraisal || appraisal.stage !== "MANAGER_EVALUATION") {
    return res.status(400).json({
      success: false,
      message: "Appraisal not found or invalid stage.",
    });
  }

  const compensation = calculateCompensation(
    appraisal.salary,
    numericOverallRating,
  );

  await pool.query(
    `INSERT INTO manager_evaluations (
       appraisal_id, manager_id, overall_rating, potential_rating,
       summary, evaluated_at
     )
     VALUES ($1, $2, $3, $4, $5, NOW())
     `,
    [
      appraisalId,
      req.user.id,
      numericOverallRating,
      potentialRating,
      summary || null,
    ],
  );

  const proposedDesignation = compensation.promotionRecommended
    ? `Lead / Principal ${appraisal.designation}`
    : appraisal.designation;
  const remarks =
    `Manager proposed ${compensation.recommendedIncrementPercent}% increment ` +
    `based on rating ${numericOverallRating}/5.`;

  await pool.query(
    `INSERT INTO compensation_outcomes (
       appraisal_id, recommended_increment_percent, revised_base_salary,
       promotion_recommended, proposed_designation, target_bonus_percent,
       bonus_multiplier, revised_bonus_amount, executive_allowance,
       total_revised_ctc, effective_date, hr_approval_status, remarks
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
             CURRENT_DATE, 'PENDING_HR_APPROVAL', $11)
     `,
    [
      appraisalId,
      compensation.recommendedIncrementPercent,
      compensation.revisedBaseSalary,
      compensation.promotionRecommended,
      proposedDesignation,
      compensation.targetBonusPercent,
      compensation.bonusMultiplier,
      compensation.revisedBonusAmount,
      compensation.executiveAllowance,
      compensation.totalRevisedCTC,
      remarks,
    ],
  );

  await pool.query(
    `UPDATE appraisals
     SET stage = 'CALIBRATION_RESTRUCTURING', updated_at = NOW()
     WHERE id = $1`,
    [appraisalId],
  );

  return res.json({
    success: true,
    message: "Manager evaluation submitted successfully.",
    data: compensation,
  });
};

module.exports = { submitSelfEvaluation, submitManagerEvaluation };
