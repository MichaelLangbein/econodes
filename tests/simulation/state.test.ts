import { describe, expect, it } from 'vitest';

import { demandRecoveryScenario, runScenario } from '../../src/simulation/scenarios';
import { createEmptyFinancialAccounts } from '../../src/simulation/accounts';
import {
  createInitialEconomy,
  stepEconomy,
  type HouseholdIncomeInputs,
  type SimulationParameters,
  type QuarterDemand,
} from '../../src/simulation/state';

const demand: QuarterDemand = {
  fixedInvestment: 2,
  governmentPurchases: 1,
  exports: 9,
  imports: 2,
};

function initialEconomy(inventories = 0, previousOutput = 0, employment = 100, previousConsumption = 10) {
  return createInitialEconomy({
    inventories,
    previousOutput,
    previousConsumption,
    productiveCapital: 100,
    laborForce: 100,
    employment,
    financialAccounts: accountsWithLiquidity(),
  });
}

function accountsWithLiquidity(
  householdDeposits = 1000,
  governmentDeposits = 0,
  firmDeposits = 20000,
  restOfWorldDeposits = 20000,
) {
  const accounts = createEmptyFinancialAccounts();
  accounts.households.deposits = householdDeposits;
  accounts.banks.depositsFromHouseholds = householdDeposits;
  accounts.firms.deposits = firmDeposits;
  accounts.banks.depositsFromFirms = firmDeposits;
  accounts.restOfWorld.euroDeposits = restOfWorldDeposits;
  accounts.banks.depositsFromRestOfWorld = restOfWorldDeposits;
  accounts.banks.reserves = householdDeposits + firmDeposits + restOfWorldDeposits;
  accounts.centralBank.reservesLiability = accounts.banks.reserves;
  accounts.government.deposits = governmentDeposits;
  accounts.centralBank.governmentDepositsLiability = governmentDeposits;
  accounts.centralBank.equity = -(accounts.banks.reserves + governmentDeposits);
  accounts.government.centralBankEquity = accounts.centralBank.equity;
  return accounts;
}

function simulationParameters(
  outputAdjustmentSpeed: number,
  employmentAdjustmentSpeed = 0,
  wageOverrides: Partial<SimulationParameters['wages']> = {},
  householdOverrides: Partial<SimulationParameters['households']> = {},
): SimulationParameters {
  return {
    production: {
      productivity: 1,
      capitalShare: 0.5,
      capitalDepreciationRate: 0,
      employmentAdjustmentSpeed,
      outputAdjustmentSpeed,
    },
    wages: {
      adjustmentSpeed: 0.5,
      expectedInflation: 0,
      employmentPressure: 0,
      targetEmploymentRate: 0.9,
      ...wageOverrides,
    },
    households: {
      autonomousConsumption: 10,
      marginalPropensityToConsume: 0,
      consumptionAdjustmentSpeed: 1,
      ...householdOverrides,
    },
    incomeTaxRate: 0.2,
    annualEffectiveInterestRate: 0,
  };
}

function householdIncome(overrides: Partial<HouseholdIncomeInputs> = {}): HouseholdIncomeInputs {
  return { consumerPriceIndex: 100, nonLaborIncome: 0, transfers: 0, ...overrides };
}

function simulateQuarter(
  state: ReturnType<typeof initialEconomy>,
  demandInputs: QuarterDemand,
  parameters: SimulationParameters,
  incomeInputs = householdIncome(),
) {
  return stepEconomy(state, { demand: demandInputs, householdIncome: incomeInputs }, parameters);
}

describe('stepEconomy', () => {
  it('partially adjusts output and draws down inventories to reconcile GDP', () => {
    const initial = initialEconomy(10, 10);
    const step = simulateQuarter(initial, demand, simulationParameters(0.5));

    expect(step.result.output).toBe(15);
    expect(step.result.plannedNetDemand).toBe(20);
    expect(step.result.inventoryInvestment).toBe(-5);
    expect(step.state.stocks.inventories).toBe(5);
    expect(step.result.productionGdp).toBe(step.result.expenditureGdp);
    expect(step.result.accountingResidual).toBe(0);
    expect(step.state.quarter).toBe(1);
  });

  it('caps output at potential and accumulates unsold production as inventories', () => {
    const initial = initialEconomy(0, 5, 100, 0);
    const lowDemand = { ...demand, exports: 0 };
    const step = simulateQuarter(initial, lowDemand, simulationParameters(0.5, 0, {}, { autonomousConsumption: 2 }));

    expect(step.result.output).toBe(4);
    expect(step.result.inventoryInvestment).toBe(1);
    expect(step.state.stocks.inventories).toBe(1);
  });

  it('rejects a quarter that would require negative inventories without mutating its input', () => {
    const initial = initialEconomy(1, 10);
    const before = structuredClone(initial);

    expect(() => simulateQuarter(initial, demand, simulationParameters(0))).toThrow(
      'planned demand exceeds production and available inventories',
    );
    expect(initial).toEqual(before);
  });

  it('rejects invalid adjustment speeds and negative flows', () => {
    const initial = initialEconomy();

    expect(() => simulateQuarter(initial, demand, simulationParameters(1.1))).toThrow(
      'outputAdjustmentSpeed must be between 0 and 1',
    );
    expect(() => simulateQuarter(initial, { ...demand, imports: -1 }, simulationParameters(1))).toThrow(
      'imports must be a finite, non-negative number',
    );
  });

  it('raises potential output when productivity improves', () => {
    const initial = initialEconomy(0, 0);
    const technologyDemand = { ...demand, fixedInvestment: 10, exports: 4 };
    const usualTechnology = simulateQuarter(
      initial,
      technologyDemand,
      simulationParameters(1, 1, {}, { autonomousConsumption: 40 }),
    );
    const improvedTechnology = simulateQuarter(initial, technologyDemand, {
      ...simulationParameters(1, 1, {}, { autonomousConsumption: 40 }),
      production: { ...simulationParameters(1, 1).production, productivity: 2 },
    });

    expect(usualTechnology.result.potentialOutput).toBe(100);
    expect(improvedTechnology.result.potentialOutput).toBe(200);
  });

  it('updates productive capital with investment net of depreciation', () => {
    const initial = initialEconomy(10, 10);
    const parameters = simulationParameters(1);
    parameters.production.capitalDepreciationRate = 0.1;
    const step = simulateQuarter(initial, { ...demand, fixedInvestment: 2.5 }, parameters);

    expect(step.result.capitalDepreciation).toBe(10);
    expect(step.result.endingProductiveCapital).toBe(92.5);
    expect(step.state.stocks.productiveCapital).toBe(92.5);
  });

  it('lets employment adjust gradually toward the labor needed for demand', () => {
    const initial = initialEconomy(25, 0, 0);
    const firstQuarter = simulateQuarter(initial, demand, simulationParameters(1, 0.5));
    const secondQuarter = simulateQuarter(firstQuarter.state, demand, simulationParameters(1, 0.5));

    expect(firstQuarter.result.desiredEmployment).toBe(4);
    expect(firstQuarter.result.employment).toBe(2);
    expect(firstQuarter.result.output).toBeLessThan(firstQuarter.result.plannedNetDemand);
    expect(secondQuarter.result.employment).toBeGreaterThan(firstQuarter.result.employment);
    expect(secondQuarter.result.output).toBeGreaterThan(firstQuarter.result.output);
  });

  it('calculates nominal and real wages, labor income, taxes, and disposable income', () => {
    const initial = createInitialEconomy({
      productiveCapital: 100,
      laborForce: 100,
      employment: 100,
      previousOutput: 20,
      nominalWage: 100,
      financialAccounts: accountsWithLiquidity(5000),
    });
    const step = simulateQuarter(
      initial,
      demand,
      simulationParameters(1, 0, {
        adjustmentSpeed: 1,
        expectedInflation: 0.01,
        employmentPressure: 0.2,
        targetEmploymentRate: 0.9,
      }),
      householdIncome({ consumerPriceIndex: 200, nonLaborIncome: 200, transfers: 50 }),
    );

    expect(step.result.employmentRate).toBe(1);
    expect(step.result.nominalWage).toBe(103);
    expect(step.result.realWage).toBe(51.5);
    expect(step.result.laborIncome).toBe(10300);
    expect(step.result.incomeTaxes).toBe(2100);
    expect(step.result.disposableIncome).toBe(8450);
    expect(step.state.labor.nominalWage).toBe(103);
    expect(step.state.prices.consumerPriceIndex).toBe(200);
  });

  it('partially adjusts nominal wages toward expected inflation and labor pressure', () => {
    const initial = createInitialEconomy({
      productiveCapital: 100,
      laborForce: 100,
      employment: 100,
      previousOutput: 20,
      nominalWage: 100,
      financialAccounts: accountsWithLiquidity(5000),
    });
    const step = simulateQuarter(
      initial,
      demand,
      simulationParameters(1, 0, {
        adjustmentSpeed: 0.5,
        expectedInflation: 0.01,
        employmentPressure: 0.2,
        targetEmploymentRate: 0.9,
      }),
    );

    expect(step.result.nominalWage).toBe(101.5);
    expect(step.result.wageGrowth).toBeCloseTo(0.015);
  });

  it('adjusts consumption gradually to lagged real disposable income', () => {
    const initial = createInitialEconomy({
      previousOutput: 28,
      previousConsumption: 20,
      previousDisposableIncome: 100,
      productiveCapital: 100,
      laborForce: 100,
      employment: 100,
      financialAccounts: accountsWithLiquidity(),
    });
    const otherDemand = { fixedInvestment: 2, governmentPurchases: 1, exports: 2, imports: 2 };
    const parameters = simulationParameters(
      1,
      0,
      {},
      {
        autonomousConsumption: 5,
        marginalPropensityToConsume: 0.5,
        consumptionAdjustmentSpeed: 0.5,
      },
    );
    const atBasePrices = simulateQuarter(
      initial,
      otherDemand,
      parameters,
      householdIncome({ consumerPriceIndex: 100 }),
    );
    const afterPriceDoubling = simulateQuarter(
      initial,
      otherDemand,
      parameters,
      householdIncome({ consumerPriceIndex: 200 }),
    );

    expect(atBasePrices.result.desiredConsumption).toBe(55);
    expect(atBasePrices.result.consumption).toBe(37.5);
    expect(afterPriceDoubling.result.desiredConsumption).toBe(30);
    expect(afterPriceDoubling.result.consumption).toBe(25);
  });

  it('uses treasury deposits before issuing matching household-held EUR bonds', () => {
    const initial = createInitialEconomy({
      previousOutput: 20,
      previousConsumption: 10,
      productiveCapital: 100,
      laborForce: 100,
      employment: 100,
      nominalWage: 1,
      financialAccounts: accountsWithLiquidity(1000, 2),
    });
    const parameters = { ...simulationParameters(1), incomeTaxRate: 0.001 };
    const firstQuarter = simulateQuarter(initial, demand, parameters);
    const secondQuarter = simulateQuarter(firstQuarter.state, demand, parameters);
    const thirdQuarter = simulateQuarter(secondQuarter.state, demand, parameters);

    expect(firstQuarter.result.overallDeficit).toBeCloseTo(0.9);
    expect(firstQuarter.result.bondIssuance).toBe(0);
    expect(firstQuarter.state.financialAccounts.government.deposits).toBeCloseTo(1.1);
    expect(secondQuarter.result.bondIssuance).toBe(0);
    expect(secondQuarter.state.financialAccounts.government.deposits).toBeCloseTo(0.2);
    expect(thirdQuarter.result.bondIssuance).toBeCloseTo(0.7);
    expect(thirdQuarter.state.financialAccounts.government.deposits).toBe(0);
    expect(thirdQuarter.state.financialAccounts.centralBank.governmentDepositsLiability).toBe(0);
    expect(thirdQuarter.state.financialAccounts.government.publicDebt.euroDenominated).toBeCloseTo(0.7);
    expect(thirdQuarter.state.financialAccounts.households.governmentBonds.euroDenominated).toBeCloseTo(0.7);
    expect(thirdQuarter.result.debtStockResidual).toBeCloseTo(0);
    expect(Object.values(thirdQuarter.result.financialAccountResiduals).every((residual) => residual === 0)).toBe(true);
  });

  it('rejects a quarter when firms cannot fund payroll and distributions', () => {
    const initial = createInitialEconomy({
      productiveCapital: 100,
      laborForce: 100,
      employment: 100,
      previousOutput: 20,
      previousConsumption: 10,
      financialAccounts: createEmptyFinancialAccounts(),
    });

    expect(() => simulateQuarter(initial, demand, simulationParameters(1))).toThrow(
      'firm deposits cannot cover its settlement flow',
    );
  });
});

describe('runScenario', () => {
  it('records a deterministic multi-quarter demand recovery with inventory reconciliation', () => {
    const firstRun = runScenario(demandRecoveryScenario);
    const secondRun = runScenario(demandRecoveryScenario);

    expect(firstRun).toEqual(secondRun);
    expect(firstRun.periods.map((period) => period.output)).toEqual([9, 10.5, 11.25]);
    expect(firstRun.periods.map((period) => period.endingInventories)).toEqual([3, 1.5, 0.75]);
    for (const period of firstRun.periods) {
      expect(period.productionGdp).toBeCloseTo(period.expenditureGdp);
      expect(period.endingInventories).toBeGreaterThanOrEqual(0);
    }
    expect(firstRun.state.quarter).toBe(3);
  });
});
