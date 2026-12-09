const calculateCompensation = (currentSalary, rating, options = {}) => {
  const salary = Number(currentSalary);
  const managerRating = Number(rating);

  if (!Number.isFinite(salary) || salary < 0) {
    const error = new Error(
      "Current salary must be a valid non-negative number.",
    );
    error.status = 400;
    throw error;
  }
  if (
    !Number.isFinite(managerRating) ||
    managerRating < 1 ||
    managerRating > 5
  ) {
    const error = new Error("Manager rating must be between 1 and 5.");
    error.status = 400;
    throw error;
  }

  let incrementPercent;
  let promotionRecommended = false;
  let bonusMultiplier;

  if (managerRating >= 4.5) {
    incrementPercent = 14.5;
    promotionRecommended = true;
    bonusMultiplier = 1.35;
  } else if (managerRating >= 3.8) {
    incrementPercent = 10.5;
    bonusMultiplier = 1.15;
  } else if (managerRating >= 2.8) {
    incrementPercent = 6.5;
    bonusMultiplier = 1.0;
  } else if (managerRating >= 2.0) {
    incrementPercent = 2.0;
    bonusMultiplier = 0.5;
  } else {
    incrementPercent = 0;
    bonusMultiplier = 0;
  }

  const targetBonusPercent = Number(options.targetBonusPercent ?? 20);
  const executiveAllowance = Number(options.executiveAllowance ?? 10000);
  const revisedBaseSalary = Math.round(
    salary * (1 + incrementPercent / 100),
  );
  const revisedBonusAmount = Math.round(
    revisedBaseSalary * (targetBonusPercent / 100) * bonusMultiplier,
  );
  const totalRevisedCTC =
    revisedBaseSalary + revisedBonusAmount + executiveAllowance;

  return {
    recommendedIncrementPercent: incrementPercent,
    revisedBaseSalary,
    promotionRecommended,
    targetBonusPercent,
    bonusMultiplier,
    revisedBonusAmount,
    executiveAllowance,
    totalRevisedCTC,
  };
};

module.exports = { calculateCompensation };
