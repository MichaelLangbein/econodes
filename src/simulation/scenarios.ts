import {
  createInitialEconomy,
  stepEconomy,
  type EconomyState,
  type SimulationParameters,
  type QuarterlyInputs,
  type QuarterResult,
} from './state';
import { createEmptyFinancialAccounts, type FinancialAccounts } from './accounts';

export interface SimulationScenario {
  id: string;
  name: string;
  initial: {
    inventories: number;
    previousOutput: number;
    previousConsumption: number;
    productiveCapital: number;
    laborForce: number;
    employment: number;
    financialAccounts?: FinancialAccounts;
  };
  parameters: SimulationParameters;
  quarters: QuarterlyInputs[];
}

export interface ScenarioTrace {
  state: EconomyState;
  periods: QuarterResult[];
}

export function runScenario(scenario: SimulationScenario): ScenarioTrace {
  let state = createInitialEconomy(scenario.initial);
  const periods: QuarterResult[] = [];

  for (const inputs of scenario.quarters) {
    const step = stepEconomy(state, inputs, scenario.parameters);
    state = step.state;
    periods.push(step.result);
  }

  return { state, periods };
}

export const demandRecoveryScenario: SimulationScenario = {
  id: 'demand-recovery-inventory-buffer',
  name: 'Demand recovery with an inventory buffer',
  initial: {
    inventories: 6,
    previousOutput: 6,
    previousConsumption: 6,
    productiveCapital: 100,
    laborForce: 100,
    employment: 100,
    financialAccounts: (() => {
      const accounts = createEmptyFinancialAccounts();
      accounts.households.deposits = 1000;
      accounts.banks.depositsFromHouseholds = 1000;
      accounts.firms.deposits = 20000;
      accounts.banks.depositsFromFirms = 20000;
      accounts.restOfWorld.euroDeposits = 20000;
      accounts.banks.depositsFromRestOfWorld = 20000;
      accounts.banks.reserves = 41000;
      accounts.centralBank.reservesLiability = 41000;
      accounts.centralBank.equity = -41000;
      accounts.government.centralBankEquity = -41000;
      return accounts;
    })(),
  },
  parameters: {
    production: {
      productivity: 1,
      capitalShare: 0.5,
      capitalDepreciationRate: 0,
      employmentAdjustmentSpeed: 0.5,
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
    annualEffectiveInterestRate: 0,
  },
  quarters: [
    {
      demand: { fixedInvestment: 2, governmentPurchases: 2, exports: 4, imports: 2 },
      householdIncome: { consumerPriceIndex: 100, nonLaborIncome: 0, transfers: 0 },
    },
    {
      demand: { fixedInvestment: 2, governmentPurchases: 2, exports: 4, imports: 2 },
      householdIncome: { consumerPriceIndex: 100, nonLaborIncome: 0, transfers: 0 },
    },
    {
      demand: { fixedInvestment: 2, governmentPurchases: 2, exports: 4, imports: 2 },
      householdIncome: { consumerPriceIndex: 100, nonLaborIncome: 0, transfers: 0 },
    },
  ],
};
