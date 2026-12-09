CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_code VARCHAR(40) NOT NULL UNIQUE,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  designation VARCHAR(120) NOT NULL,
  manager_employee_id UUID REFERENCES users(id),
  salary NUMERIC(14, 2) NOT NULL CHECK (salary >= 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  email VARCHAR(180) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(30) NOT NULL CHECK (role IN (
    'EMPLOYEE', 'DEPT_MANAGER', 'HR_MANAGER'
  )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appraisal_cycles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(160) NOT NULL,
  year INTEGER NOT NULL,
  period VARCHAR(20) NOT NULL CHECK (period IN ('ANNUAL', 'HALF_YEARLY')),
  status VARCHAR(20) NOT NULL DEFAULT 'UPCOMING'
    CHECK (status IN ('UPCOMING', 'ACTIVE', 'CLOSED')),
  end_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT appraisal_cycles_name_key UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS appraisals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id UUID NOT NULL REFERENCES appraisal_cycles(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES users(id),
  manager_id UUID NOT NULL REFERENCES users(id),
  stage VARCHAR(40) NOT NULL DEFAULT 'GOAL_SETTING' CHECK (stage IN (
    'GOAL_SETTING', 'SELF_ASSESSMENT', 'MANAGER_EVALUATION',
    'CALIBRATION_RESTRUCTURING', 'COMPLETED'
  )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (cycle_id, employee_id)
);

CREATE TABLE IF NOT EXISTS performance_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id UUID NOT NULL REFERENCES appraisal_cycles(id) ON DELETE CASCADE,
  appraisal_id UUID REFERENCES appraisals(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES users(id),
  title VARCHAR(180) NOT NULL,
  description TEXT,
  weightage NUMERIC(5, 2) NOT NULL CHECK (weightage > 0 AND weightage <= 100),
  target_metric TEXT,
  due_date DATE,
  status VARCHAR(30) NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (status IN (
    'PENDING_APPROVAL', 'APPROVED', 'REJECTED'
  )),
  manager_notes TEXT,
  reviewed_by UUID REFERENCES users(id),
  self_rating NUMERIC(2, 1) CHECK (self_rating BETWEEN 1 AND 5),
  self_comments TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS self_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appraisal_id UUID UNIQUE NOT NULL REFERENCES appraisals(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES users(id),
  overall_rating NUMERIC(2, 1) NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
  summary TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS manager_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appraisal_id UUID UNIQUE NOT NULL REFERENCES appraisals(id) ON DELETE CASCADE,
  manager_id UUID NOT NULL REFERENCES users(id),
  overall_rating NUMERIC(2, 1) NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
  potential_rating VARCHAR(10) NOT NULL CHECK (potential_rating IN ('HIGH', 'MEDIUM', 'LOW')),
  summary TEXT,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS compensation_outcomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appraisal_id UUID UNIQUE NOT NULL REFERENCES appraisals(id) ON DELETE CASCADE,
  recommended_increment_percent NUMERIC(5, 2) NOT NULL,
  revised_base_salary NUMERIC(14, 2) NOT NULL,
  promotion_recommended BOOLEAN NOT NULL DEFAULT FALSE,
  proposed_designation VARCHAR(120),
  target_bonus_percent NUMERIC(5, 2) NOT NULL DEFAULT 20,
  bonus_multiplier NUMERIC(5, 2) NOT NULL DEFAULT 1,
  revised_bonus_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  executive_allowance NUMERIC(14, 2) NOT NULL DEFAULT 10000,
  total_revised_ctc NUMERIC(14, 2) NOT NULL,
  effective_date DATE NOT NULL,
  hr_approval_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_HR_APPROVAL'
    CHECK (hr_approval_status IN (
      'PENDING_HR_APPROVAL', 'APPROVED', 'REJECTED'
    )),
  remarks TEXT,
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_appraisals_employee ON appraisals(employee_id, cycle_id);
CREATE INDEX IF NOT EXISTS idx_appraisals_manager ON appraisals(manager_id, stage);
CREATE INDEX IF NOT EXISTS idx_goals_employee ON performance_goals(employee_id, cycle_id);
CREATE INDEX IF NOT EXISTS idx_compensation_status
  ON compensation_outcomes(hr_approval_status);
