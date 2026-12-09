const { pool } = require("../database/database");

const listPendingIncrement = async (req, res) => {
  const result = await pool.query(
    `SELECT co.*, a.id AS appraisal_id, u.id AS employee_id,
            u.first_name, u.last_name, u.employee_code,
            u.salary AS current_salary, me.overall_rating, me.potential_rating
     FROM compensation_outcomes co
     JOIN appraisals a ON a.id = co.appraisal_id
     JOIN users u ON u.id = a.employee_id
     LEFT JOIN manager_evaluations me ON me.appraisal_id = a.id
     WHERE co.hr_approval_status = 'PENDING_HR_APPROVAL'
     ORDER BY co.created_at`,
  );

  return res.json({ success: true, data: result.rows });
};

const finalizeIncrement = async (req, res) => {
  const { appraisalId, decision, remarks } = req.body || {};
  if (!appraisalId) {
    return res.status(400).json({
      success: false,
      message: "appraisalId is required.",
    });
  }

  if (!["APPROVED", "REJECTED"].includes(decision)) {
    return res.status(400).json({
      success: false,
      message: "decision must be APPROVED or REJECTED.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      `SELECT co.*, a.employee_id
     FROM compensation_outcomes co
     JOIN appraisals a ON a.id = co.appraisal_id
     WHERE co.appraisal_id = $1`,
      [appraisalId],
    );
    const outcome = result.rows[0];

    if (!outcome || outcome.hr_approval_status !== "PENDING_HR_APPROVAL") {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Pending compensation record not found.",
      });
    }

    if (decision === "APPROVED") {
      await client.query(
        `UPDATE users
       SET salary = $1,
           designation = COALESCE($2, designation),
           updated_at = NOW()
       WHERE id = $3`,
        [
          outcome.revised_base_salary,
          outcome.proposed_designation,
          outcome.employee_id,
        ],
      );
      await client.query(
        `UPDATE compensation_outcomes
       SET hr_approval_status = 'APPROVED',
           approved_by = $1,
           approved_at = NOW(),
           remarks = COALESCE($2, remarks),
           updated_at = NOW()
       WHERE appraisal_id = $3`,
        [req.user.id, remarks || null, appraisalId],
      );
      await client.query(
        `UPDATE appraisals
       SET stage = 'COMPLETED', updated_at = NOW()
       WHERE id = $1`,
        [appraisalId],
      );
    } else {
      await client.query(
        `UPDATE compensation_outcomes
       SET hr_approval_status = 'REJECTED',
           approved_by = $1,
           approved_at = NOW(),
           remarks = COALESCE($2, remarks),
           updated_at = NOW()
       WHERE appraisal_id = $3`,
        [req.user.id, remarks || "Rejected by HR", appraisalId],
      );
    }

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: `Compensation ${decision.toLowerCase()} successfully.`,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

module.exports = { listPendingIncrement, finalizeIncrement };
