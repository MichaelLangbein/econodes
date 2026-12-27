import { describe, expect, it } from 'vitest';

import {
  createBankLoan,
  repayBankLoan,
  validateFinancialAccounts,
  type FinancialAccounts,
} from '../../src/simulation/accounts';
import { createInitialEconomy, stepEconomy } from '../../src/simulation/state';

function balancedAccounts(): FinancialAccounts {
  return {
    households: {
      deposits: 30,
      bankLoans: 10,
      governmentBonds: { euroDenominated: 2, foreignCurrencyDenominated: 4 },
      bankEquity: 3,
    },
    firms: { deposits: 200, bankLoans: 20 },
    government: {
      publicDebt: { euroDenominated: 18, foreignCurrencyDenominated: 6 },
      deposits: 0,
      centralBankEquity: -197,
    },
    banks: {
      depositsFromHouseholds: 30,
      depositsFromFirms: 200,
      depositsFromRestOfWorld: 10,
      loansToHouseholds: 10,
      loansToFirms: 20,
      governmentBonds: { euroDenominated: 3, foreignCurrencyDenominated: 0 },
      reserves: 210,
      equity: 3,
    },
    centralBank: {
      governmentBonds: { euroDenominated: 13, foreignCurrencyDenominated: 0 },
      reservesLiability: 210,
      governmentDepositsLiability: 0,
      equity: -197,
    },
    restOfWorld: {
      euroDeposits: 10,
      governmentBonds: { euroDenominated: 0, foreignCurrencyDenominated: 2 },
    },
  };
}

describe('financial account validation', () => {
  it('reconciles public debt by denomination and every modeled counterpart', () => {
    const residuals = validateFinancialAccounts(balancedAccounts(), 2);

    for (const residual of Object.values(residuals)) {
      expect(residual).toBeCloseTo(0);
    }
  });

  it('rejects an unmatched deposit liability', () => {
    const accounts = balancedAccounts();
    accounts.banks.depositsFromFirms += 1;

    expect(() => validateFinancialAccounts(accounts, 2)).toThrow('firmDeposits does not balance');
  });

  it('rejects treasury deposits without the matching central-bank liability', () => {
    const accounts = balancedAccounts();
    accounts.government.deposits = 5;

    expect(() => validateFinancialAccounts(accounts, 2)).toThrow('governmentDeposits does not balance');
  });

  it('creates and repays a firm loan with matching deposit and bank entries', () => {
    const original = balancedAccounts();
    const afterLoan = createBankLoan(original, 'firms', 2, 11, 2);
    const afterRepayment = repayBankLoan(afterLoan, 'firms', 1, 2);

    expect(afterLoan.firms.bankLoans).toBe(22);
    expect(afterLoan.firms.deposits).toBe(202);
    expect(afterLoan.banks.loansToFirms).toBe(22);
    expect(afterLoan.banks.depositsFromFirms).toBe(202);
    expect(afterRepayment.firms.bankLoans).toBe(21);
    expect(afterRepayment.firms.deposits).toBe(201);
    expect(
      Object.values(validateFinancialAccounts(afterRepayment, 2)).every((residual) => Math.abs(residual) < 1e-9),
    ).toBe(true);
    expect(original.firms.bankLoans).toBe(20);
    expect(original.firms.deposits).toBe(200);
  });

  it('enforces a bank loan-to-equity limit without mutating accounts', () => {
    const accounts = balancedAccounts();
    const before = structuredClone(accounts);

    expect(() => createBankLoan(accounts, 'firms', 1, 10, 2)).toThrow('bank loan-to-equity limit exceeded');
    expect(accounts).toEqual(before);
  });

  it('carries balanced accounts through a quarterly transition', () => {
    const financialAccounts = balancedAccounts();
    const initial = createInitialEconomy({
      inventories: 6,
      previousOutput: 6,
      previousConsumption: 6,
      productiveCapital: 100,
      laborForce: 100,
      employment: 100,
      financialAccounts,
      foreignCurrencyPerEuro: 2,
    });
    const step = stepEconomy(
      initial,
      {
        demand: { fixedInvestment: 2, governmentPurchases: 2, exports: 4, imports: 2 },
        householdIncome: { consumerPriceIndex: 100, nonLaborIncome: 0, transfers: 0 },
      },
      {
        production: {
          productivity: 1,
          capitalShare: 0.5,
          capitalDepreciationRate: 0,
          employmentAdjustmentSpeed: 0,
          outputAdjustmentSpeed: 0.5,
        },
        wages: {
          adjustmentSpeed: 0.5,
          expectedInflation: 0,
          employmentPressure: 0,
          targetEmploymentRate: 0.9,
        },
        households: {
          autonomousConsumption: 6,
          marginalPropensityToConsume: 0,
          consumptionAdjustmentSpeed: 1,
        },
        incomeTaxRate: 0.2,
        annualEffectiveInterestRate: 0.04,
      },
    );

    expect(step.state.financialAccounts.government.deposits).toBeCloseTo(17.79);
    expect(step.state.financialAccounts.centralBank.governmentDepositsLiability).toBeCloseTo(17.79);
    expect(step.state.financialAccounts.centralBank.equity).toBeCloseTo(-196.87);
    expect(step.state.financialAccounts.government.centralBankEquity).toBeCloseTo(-196.87);
    expect(step.state.financialAccounts.households.deposits).toBeCloseTo(104.04);
    expect(step.state.financialAccounts.firms.deposits).toBe(110);
    expect(step.state.financialAccounts.restOfWorld.euroDeposits).toBeCloseTo(8.01);
    expect(step.state.financialAccounts.banks.reserves).toBeCloseTo(192.08);
    expect(step.state.financialAccounts.centralBank.reservesLiability).toBeCloseTo(192.08);
    expect(step.state.financialAccounts.banks.equity).toBeCloseTo(3.03);
    expect(step.state.financialAccounts.households.bankEquity).toBeCloseTo(3.03);
    expect(step.state.foreignCurrencyPerEuro).toBe(2);
    expect(Object.values(step.result.financialAccountResiduals).every((residual) => Math.abs(residual) < 1e-9)).toBe(
      true,
    );
    expect(step.result.interestExpense).toBeCloseTo(0.21);
    expect(step.result.primaryBalance).toBe(18);
    expect(step.result.overallDeficit).toBeCloseTo(-17.79);
    expect(step.state.financialAccounts.government.deposits).toBeCloseTo(17.79);
    expect(step.state.financialAccounts.centralBank.governmentDepositsLiability).toBeCloseTo(17.79);
    expect(step.result.openingPublicDebtEuros).toBe(21);
    expect(step.result.endingPublicDebtEuros).toBe(21);
    expect(step.result.bondIssuance).toBe(0);
    expect(step.result.debtStockResidual).toBeCloseTo(0);
  });
});
