const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { client } = require("../database/database");

const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res
      .status(400)
      .json({ success: false, message: "Email and password are required." });
  }
  const result = await client.query(
    `SELECT id, email, password_hash, role
     FROM users WHERE LOWER(email) = LOWER($1)`,
    [email],
  );
  const user = result.rows[0];

  if (
    !user ||
    !(await bcrypt.compare(password, user.password_hash))
  ) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid email or password." });
  }

  const token = jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" },
  );

  res.json({
    success: true,
    data: {
      token,
      user: {
        id: user.id,
        employeeId: user.id,
        email: user.email,
        role: user.role,
      },
    },
  });
};

module.exports = { login };
