require("dotenv").config();

const bcrypt = require("bcryptjs");
const { client, connectDatabase } = require("../src/database/database");

const employees = [
  {
    code: "EMP-001",
    firstName: "Aarav",
    lastName: "Shah",
    email: "aarav.employee@gmail.com",
    role: "EMPLOYEE",
    designation: "Software Engineer",
    salary: 600000,
  },
  {
    code: "EMP-002",
    firstName: "Neha",
    lastName: "Patil",
    email: "neha.manager@gmail.com",
    role: "DEPT_MANAGER",
    designation: "Engineering Manager",
    salary: 1000000,
  },
  {
    code: "EMP-003",
    firstName: "Riya",
    lastName: "Deshmukh",
    email: "riya.hr@gmail.com",
    role: "HR_MANAGER",
    designation: "HR Manager",
    salary: 900000,
  },
];

async function seedDemoData() {
  const demoPassword = process.env.DEMO_USER_PASSWORD;

  if (!demoPassword) {
    throw new Error("Add DEMO_USER_PASSWORD in .env file.");
  }

  let connected = false;
  let transactionStarted = false;

  try {
    await connectDatabase();
    connected = true;

    const passwordHash = await bcrypt.hash(demoPassword, 12);
    await client.query("BEGIN");
    transactionStarted = true;

    const userIds = {};

    for (const employee of employees) {
      const userResult = await client.query(
        `INSERT INTO users (
          employee_code, first_name, last_name, designation, salary, currency,
          email, password_hash, role
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING id`,
        [
          employee.code,
          employee.firstName,
          employee.lastName,
          employee.designation,
          employee.salary,
          "INR",
          employee.email,
          passwordHash,
          employee.role,
        ],
      );
      userIds[employee.code] = userResult.rows[0].id;
    }

    await client.query(
      `UPDATE users
       SET manager_employee_id = $1
       WHERE employee_code = 'EMP-001'`,
      [userIds["EMP-002"]],
    );

    const cycleResult = await client.query(
      `INSERT INTO appraisal_cycles (
        name, year, period, status, end_date
      )
      VALUES ($1, $2, $3, $4, CURRENT_DATE + 90)
      RETURNING id`,
      ["FY 2026-27 Annual Appraisal", 2026, "ANNUAL", "ACTIVE"],
    );
    const cycleId = cycleResult.rows[0].id;

    await client.query(
      `INSERT INTO appraisals (cycle_id, employee_id, manager_id, stage)
       VALUES ($1, $2, $3, $4)
       `,
      [cycleId, userIds["EMP-001"], userIds["EMP-002"], "GOAL_SETTING"],
    );

    await client.query("COMMIT");
    transactionStarted = false;

    console.log("Demo data created.");
    for (const employee of employees) {
      console.log(`${employee.email} | ${employee.role}`);
    }
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Database rollback failed:", rollbackError.message);
      }
    }

    console.error("Demo data seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (connected) {
      await client.end();
    }
  }
}

seedDemoData().catch((error) => {
  console.error("Demo data seeding failed:", error.message);
  process.exitCode = 1;
});
