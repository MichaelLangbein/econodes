import { cloneFinancialAccounts, validateFinancialAccounts, type FinancialAccounts } from './accounts';

const settlementTolerance = 1e-9;

export interface GovernmentBondInterest {
  households: number;
  banks: number;
  centralBank: number;
  restOfWorld: number;
  total: number;
}

export interface GovernmentTransactionFlows {
  taxRevenue: number;
  governmentPurchases: number;
  transfers: number;
  bondIssuance: number;
  consumption: number;
  laborIncome: number;
  nonLaborIncome: number;
  exports: number;
  imports: number;
}

export interface GovernmentSettlement {
  accounts: FinancialAccounts;
  interest: GovernmentBondInterest;
  endingGovernmentDeposits: number;
  bankReserveChange: number;
}

function assertFiniteNonNegative(value: number, name: string) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite, non-negative number`);
  }
}

function euroValue(euroDenominated: number, foreignCurrencyDenominated: number, foreignCurrencyPerEuro: number) {
  return euroDenominated + foreignCurrencyDenominated / foreignCurrencyPerEuro;
}

function addNonNegativeBalance(balance: number, change: number, name: string) {
  const updated = balance + change;
  if (!Number.isFinite(updated) || updated < -settlementTolerance) {
    throw new RangeError(`${name} cannot cover its settlement flow`);
  }
  return Math.max(0, updated);
}

export function calculateGovernmentBondInterest(
  accounts: FinancialAccounts,
  annualEffectiveInterestRate: number,
  foreignCurrencyPerEuro: number,
): GovernmentBondInterest {
  validateFinancialAccounts(accounts, foreignCurrencyPerEuro);
  assertFiniteNonNegative(annualEffectiveInterestRate, 'annualEffectiveInterestRate');

  const quarterlyRate = annualEffectiveInterestRate / 4;
  const interestFor = (position: { euroDenominated: number; foreignCurrencyDenominated: number }) =>
    euroValue(position.euroDenominated, position.foreignCurrencyDenominated, foreignCurrencyPerEuro) * quarterlyRate;
  const households = interestFor(accounts.households.governmentBonds);
  const banks = interestFor(accounts.banks.governmentBonds);
  const centralBank = interestFor(accounts.centralBank.governmentBonds);
  const restOfWorld = interestFor(accounts.restOfWorld.governmentBonds);

  return {
    households,
    banks,
    centralBank,
    restOfWorld,
    total: households + banks + centralBank + restOfWorld,
  };
}

export function settleGovernmentTransactions(
  accounts: FinancialAccounts,
  flows: GovernmentTransactionFlows,
  interest: GovernmentBondInterest,
  foreignCurrencyPerEuro: number,
): GovernmentSettlement {
  validateFinancialAccounts(accounts, foreignCurrencyPerEuro);
  for (const [name, value] of Object.entries(flows)) {
    assertFiniteNonNegative(value, name);
  }
  for (const [name, value] of Object.entries(interest)) {
    assertFiniteNonNegative(value, `interest.${name}`);
  }

  const openingDeposits = accounts.government.deposits;
  const interestTotal = interest.households + interest.banks + interest.centralBank + interest.restOfWorld;
  if (Math.abs(interestTotal - interest.total) > settlementTolerance) {
    throw new RangeError('government bond interest allocations do not sum to total interest');
  }

  const overallDeficit = flows.governmentPurchases + flows.transfers + interestTotal - flows.taxRevenue;
  const expectedIssuance = Math.max(0, overallDeficit - openingDeposits);
  if (Math.abs(flows.bondIssuance - expectedIssuance) > settlementTolerance) {
    throw new RangeError('bond issuance does not match the treasury cash financing rule');
  }
  const endingDeposits = Math.max(0, openingDeposits - overallDeficit);

  const next = cloneFinancialAccounts(accounts);
  next.households.deposits = addNonNegativeBalance(
    next.households.deposits,
    -flows.taxRevenue -
      flows.bondIssuance +
      flows.transfers +
      interest.households +
      flows.laborIncome +
      flows.nonLaborIncome -
      flows.consumption,
    'household deposits',
  );
  next.firms.deposits = addNonNegativeBalance(
    next.firms.deposits,
    flows.governmentPurchases +
      flows.consumption +
      flows.exports -
      flows.imports -
      flows.laborIncome -
      flows.nonLaborIncome,
    'firm deposits',
  );
  next.restOfWorld.euroDeposits = addNonNegativeBalance(
    next.restOfWorld.euroDeposits,
    interest.restOfWorld + flows.imports - flows.exports,
    'rest-of-world euro deposits',
  );

  next.banks.depositsFromHouseholds = addNonNegativeBalance(
    next.banks.depositsFromHouseholds,
    -flows.taxRevenue -
      flows.bondIssuance +
      flows.transfers +
      interest.households +
      flows.laborIncome +
      flows.nonLaborIncome -
      flows.consumption,
    'bank household deposits',
  );
  next.banks.depositsFromFirms = addNonNegativeBalance(
    next.banks.depositsFromFirms,
    flows.governmentPurchases +
      flows.consumption +
      flows.exports -
      flows.imports -
      flows.laborIncome -
      flows.nonLaborIncome,
    'bank firm deposits',
  );
  next.banks.depositsFromRestOfWorld = addNonNegativeBalance(
    next.banks.depositsFromRestOfWorld,
    interest.restOfWorld + flows.imports - flows.exports,
    'bank rest-of-world deposits',
  );
  next.banks.equity += interest.banks;
  next.households.bankEquity += interest.banks;

  const bankReserveChange =
    -flows.taxRevenue -
    flows.bondIssuance +
    flows.governmentPurchases +
    flows.transfers +
    interest.households +
    interest.banks +
    interest.restOfWorld;
  next.banks.reserves = addNonNegativeBalance(next.banks.reserves, bankReserveChange, 'bank reserves');
  next.centralBank.reservesLiability = addNonNegativeBalance(
    next.centralBank.reservesLiability,
    bankReserveChange,
    'central-bank reserve liabilities',
  );

  next.government.deposits = endingDeposits;
  next.centralBank.governmentDepositsLiability = endingDeposits;
  next.government.publicDebt.euroDenominated += flows.bondIssuance;
  next.households.governmentBonds.euroDenominated += flows.bondIssuance;
  next.centralBank.equity += interest.centralBank;
  next.government.centralBankEquity += interest.centralBank;

  validateFinancialAccounts(next, foreignCurrencyPerEuro);
  return { accounts: next, interest, endingGovernmentDeposits: endingDeposits, bankReserveChange };
}
