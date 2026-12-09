const { client } = require("../database/database");

const listAppraisalCycles = async (req, res) => {
  const result = await client.query(
    `SELECT id, name, year, period, status, end_date, created_at
     FROM appraisal_cycles
     ORDER BY year DESC, created_at DESC`,
  );

  return res.json({ success: true, data: result.rows });
};

module.exports = { listAppraisalCycles };
