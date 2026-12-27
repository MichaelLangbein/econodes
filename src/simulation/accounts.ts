export interface GovernmentBondPositions {
  euroDenominated: number;
  foreignCurrencyDenominated: number;
}

export interface FinancialAccounts {
  households: {
    deposits: number;
    bankLoans: number;
    governmentBonds: GovernmentBondPositions;
    bankEquity: number;
  };
  firms: {
    deposits: number;
    bankLoans: number;
  };
  government: {
    publicDebt: GovernmentBondPositions;
    deposits: number;
    centralBankEquity: number;
  };
  banks: {
    depositsFromHouseholds: number;
    depositsFromFirms: number;
    depositsFromRestOfWorld: number;
    loansToHouseholds: number;
    loansToFirms: number;
    governmentBonds: GovernmentBondPositions;
    reserves: number;
    equity: number;
  };
  centralBank: {
    governmentBonds: GovernmentBondPositions;
    reservesLiability: number;
    governmentDepositsLiability: number;
    equity: number;
  };
  restOfWorld: {
    euroDeposits: number;
    governmentBonds: GovernmentBondPositions;
  };
}

export type FinancialAccountResiduals = Record<
  | 'publicDebtEuro'
  | 'publicDebtForeignCurrency'
  | 'governmentDeposits'
  | 'householdDeposits'
  | 'firmDeposits'
  | 'restOfWorldDeposits'
  | 'householdLoans'
  | 'firmLoans'
  | 'bankReserves'
  | 'bankEquity'
  | 'centralBankEquity'
  | 'bankBalanceSheet'
  | 'centralBankBalanceSheet',
  number
>;

const balanceTolerance = 1e-9;

function assertFiniteNonNegative(value: number, name: string) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite, non-negative number`);
  }
}

function bondValueInEuros(positions: GovernmentBondPositions, foreignCurrencyPerEuro: number) {
  return positions.euroDenominated + positions.foreignCurrencyDenominated / foreignCurrencyPerEuro;
}

export function createEmptyFinancialAccounts(): FinancialAccounts {
  const emptyBonds = (): GovernmentBondPositions => ({ euroDenominated: 0, foreignCurrencyDenominated: 0 });

  return {
    households: { deposits: 0, bankLoans: 0, governmentBonds: emptyBonds(), bankEquity: 0 },
    firms: { deposits: 0, bankLoans: 0 },
    government: { publicDebt: emptyBonds(), deposits: 0, centralBankEquity: 0 },
    banks: {
      depositsFromHouseholds: 0,
      depositsFromFirms: 0,
      depositsFromRestOfWorld: 0,
      loansToHouseholds: 0,
      loansToFirms: 0,
      governmentBonds: emptyBonds(),
      reserves: 0,
      equity: 0,
    },
    centralBank: { governmentBonds: emptyBonds(), reservesLiability: 0, governmentDepositsLiability: 0, equity: 0 },
    restOfWorld: { euroDeposits: 0, governmentBonds: emptyBonds() },
  };
}

export function cloneFinancialAccounts(accounts: FinancialAccounts): FinancialAccounts {
  return {
    households: { ...accounts.households, governmentBonds: { ...accounts.households.governmentBonds } },
    firms: { ...accounts.firms },
    government: { ...accounts.government, publicDebt: { ...accounts.government.publicDebt } },
    banks: { ...accounts.banks, governmentBonds: { ...accounts.banks.governmentBonds } },
    centralBank: { ...accounts.centralBank, governmentBonds: { ...accounts.centralBank.governmentBonds } },
    restOfWorld: {
      ...accounts.restOfWorld,
      governmentBonds: { ...accounts.restOfWorld.governmentBonds },
    },
  };
}

export function validateFinancialAccounts(
  accounts: FinancialAccounts,
  foreignCurrencyPerEuro: number,
): FinancialAccountResiduals {
  if (!Number.isFinite(foreignCurrencyPerEuro) || foreignCurrencyPerEuro <= 0) {
    throw new RangeError('foreignCurrencyPerEuro must be a finite positive number');
  }

  const scalarBalances: Array<[string, number]> = [
    ['households.deposits', accounts.households.deposits],
    ['households.bankLoans', accounts.households.bankLoans],
    ['households.bankEquity', accounts.households.bankEquity],
    ['firms.deposits', accounts.firms.deposits],
    ['firms.bankLoans', accounts.firms.bankLoans],
    ['restOfWorld.euroDeposits', accounts.restOfWorld.euroDeposits],
    ['government.deposits', accounts.government.deposits],
    ['banks.depositsFromHouseholds', accounts.banks.depositsFromHouseholds],
    ['banks.depositsFromFirms', accounts.banks.depositsFromFirms],
    ['banks.depositsFromRestOfWorld', accounts.banks.depositsFromRestOfWorld],
    ['banks.loansToHouseholds', accounts.banks.loansToHouseholds],
    ['banks.loansToFirms', accounts.banks.loansToFirms],
    ['banks.reserves', accounts.banks.reserves],
    ['banks.equity', accounts.banks.equity],
    ['centralBank.reservesLiability', accounts.centralBank.reservesLiability],
    ['centralBank.governmentDepositsLiability', accounts.centralBank.governmentDepositsLiability],
  ];
  for (const [name, value] of scalarBalances) {
    assertFiniteNonNegative(value, name);
  }
  if (!Number.isFinite(accounts.government.centralBankEquity) || !Number.isFinite(accounts.centralBank.equity)) {
    throw new RangeError('central bank equity balances must be finite');
  }

  const bondPositions: Array<[string, GovernmentBondPositions]> = [
    ['households.governmentBonds', accounts.households.governmentBonds],
    ['government.publicDebt', accounts.government.publicDebt],
    ['banks.governmentBonds', accounts.banks.governmentBonds],
    ['centralBank.governmentBonds', accounts.centralBank.governmentBonds],
    ['restOfWorld.governmentBonds', accounts.restOfWorld.governmentBonds],
  ];
  for (const [name, positions] of bondPositions) {
    assertFiniteNonNegative(positions.euroDenominated, `${name}.euroDenominated`);
    assertFiniteNonNegative(positions.foreignCurrencyDenominated, `${name}.foreignCurrencyDenominated`);
  }

  const holders = [
    accounts.households.governmentBonds,
    accounts.banks.governmentBonds,
    accounts.centralBank.governmentBonds,
    accounts.restOfWorld.governmentBonds,
  ];
  const bankAssets =
    accounts.banks.loansToHouseholds +
    accounts.banks.loansToFirms +
    bondValueInEuros(accounts.banks.governmentBonds, foreignCurrencyPerEuro) +
    accounts.banks.reserves;
  const bankLiabilities =
    accounts.banks.depositsFromHouseholds +
    accounts.banks.depositsFromFirms +
    accounts.banks.depositsFromRestOfWorld +
    accounts.banks.equity;
  const centralBankAssets = bondValueInEuros(accounts.centralBank.governmentBonds, foreignCurrencyPerEuro);
  const centralBankLiabilities =
    accounts.centralBank.reservesLiability +
    accounts.centralBank.governmentDepositsLiability +
    accounts.centralBank.equity;

  const residuals: FinancialAccountResiduals = {
    publicDebtEuro:
      accounts.government.publicDebt.euroDenominated -
      holders.reduce((total, position) => total + position.euroDenominated, 0),
    publicDebtForeignCurrency:
      accounts.government.publicDebt.foreignCurrencyDenominated -
      holders.reduce((total, position) => total + position.foreignCurrencyDenominated, 0),
    governmentDeposits: accounts.government.deposits - accounts.centralBank.governmentDepositsLiability,
    householdDeposits: accounts.households.deposits - accounts.banks.depositsFromHouseholds,
    firmDeposits: accounts.firms.deposits - accounts.banks.depositsFromFirms,
    restOfWorldDeposits: accounts.restOfWorld.euroDeposits - accounts.banks.depositsFromRestOfWorld,
    householdLoans: accounts.banks.loansToHouseholds - accounts.households.bankLoans,
    firmLoans: accounts.banks.loansToFirms - accounts.firms.bankLoans,
    bankReserves: accounts.banks.reserves - accounts.centralBank.reservesLiability,
    bankEquity: accounts.households.bankEquity - accounts.banks.equity,
    centralBankEquity: accounts.government.centralBankEquity - accounts.centralBank.equity,
    bankBalanceSheet: bankAssets - bankLiabilities,
    centralBankBalanceSheet: centralBankAssets - centralBankLiabilities,
  };

  for (const [name, residual] of Object.entries(residuals)) {
    if (!Number.isFinite(residual) || Math.abs(residual) > balanceTolerance) {
      throw new RangeError(`${name} does not balance: ${residual}`);
    }
  }
  return residuals;
}

export function createBankLoan(
  accounts: FinancialAccounts,
  borrower: 'households' | 'firms',
  amount: number,
  maximumLoansPerEquity: number,
  foreignCurrencyPerEuro: number,
): FinancialAccounts {
  validateFinancialAccounts(accounts, foreignCurrencyPerEuro);
  assertFiniteNonNegative(amount, 'loan amount');
  if (!Number.isFinite(maximumLoansPerEquity) || maximumLoansPerEquity <= 0) {
    throw new RangeError('maximumLoansPerEquity must be a finite positive number');
  }

  const totalLoans = accounts.banks.loansToHouseholds + accounts.banks.loansToFirms;
  if (totalLoans + amount > accounts.banks.equity * maximumLoansPerEquity + balanceTolerance) {
    throw new RangeError('bank loan-to-equity limit exceeded');
  }

  const next = cloneFinancialAccounts(accounts);
  if (borrower === 'households') {
    next.households.bankLoans += amount;
    next.households.deposits += amount;
    next.banks.loansToHouseholds += amount;
    next.banks.depositsFromHouseholds += amount;
  } else {
    next.firms.bankLoans += amount;
    next.firms.deposits += amount;
    next.banks.loansToFirms += amount;
    next.banks.depositsFromFirms += amount;
  }

  validateFinancialAccounts(next, foreignCurrencyPerEuro);
  return next;
}

export function repayBankLoan(
  accounts: FinancialAccounts,
  borrower: 'households' | 'firms',
  amount: number,
  foreignCurrencyPerEuro: number,
): FinancialAccounts {
  validateFinancialAccounts(accounts, foreignCurrencyPerEuro);
  assertFiniteNonNegative(amount, 'repayment amount');

  const borrowerAccounts = accounts[borrower];
  if (amount > borrowerAccounts.bankLoans || amount > borrowerAccounts.deposits) {
    throw new RangeError('repayment exceeds the borrower loan balance or deposits');
  }

  const next = cloneFinancialAccounts(accounts);
  if (borrower === 'households') {
    next.households.bankLoans -= amount;
    next.households.deposits -= amount;
    next.banks.loansToHouseholds -= amount;
    next.banks.depositsFromHouseholds -= amount;
  } else {
    next.firms.bankLoans -= amount;
    next.firms.deposits -= amount;
    next.banks.loansToFirms -= amount;
    next.banks.depositsFromFirms -= amount;
  }

  validateFinancialAccounts(next, foreignCurrencyPerEuro);
  return next;
}
