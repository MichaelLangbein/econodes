import {
  cloneFinancialAccounts,
  createEmptyFinancialAccounts,
  validateFinancialAccounts,
  type FinancialAccountResiduals,
  type FinancialAccounts,
} from './accounts';
import { calculateGovernmentBondInterest, settleGovernmentTransactions } from './fiscal';

const accountingTolerance = 1e-9;

export interface EconomyState {
  quarter: number;
  foreignCurrencyPerEuro: number;
  stocks: {
    inventories: number;
    productiveCapital: number;
    laborForce: number;
  };
  labor: {
    employment: number;
    nominalWage: number;
  };
  prices: {
    consumerPriceIndex: number;
  };
  financialAccounts: FinancialAccounts;
  lagged: {
    output: number;
    consumption: number;
    disposableIncome: number;
  };
}

export interface EconomyInitialConditions {
  inventories?: number;
  previousOutput?: number;
  previousConsumption?: number;
  previousDisposableIncome?: number;
  productiveCapital?: number;
  laborForce?: number;
  employment?: number;
  nominalWage?: number;
  consumerPriceIndex?: number;
  financialAccounts?: FinancialAccounts;
  foreignCurrencyPerEuro?: number;
}

export interface QuarterDemand {
  fixedInvestment: number;
  governmentPurchases: number;
  exports: number;
  imports: number;
}

export interface ProductionParameters {
  productivity: number;
  capitalShare: number;
  capitalDepreciationRate: number;
  employmentAdjustmentSpeed: number;
  outputAdjustmentSpeed: number;
}

export interface WageParameters {
  adjustmentSpeed: number;
  expectedInflation: number;
  employmentPressure: number;
  targetEmploymentRate: number;
}

export interface HouseholdParameters {
  autonomousConsumption: number;
  marginalPropensityToConsume: number;
  consumptionAdjustmentSpeed: number;
}

export interface SimulationParameters {
  production: ProductionParameters;
  wages: WageParameters;
  households: HouseholdParameters;
  incomeTaxRate: number;
  annualEffectiveInterestRate: number;
}

export interface HouseholdIncomeInputs {
  consumerPriceIndex: number;
  nonLaborIncome: number;
  transfers: number;
}

export interface QuarterlyInputs {
  demand: QuarterDemand;
  householdIncome: HouseholdIncomeInputs;
}

export interface QuarterResult extends QuarterDemand {
  quarter: number;
  desiredConsumption: number;
  consumption: number;
  consumerPriceIndex: number;
  productivity: number;
  capitalShare: number;
  potentialOutput: number;
  actualOutputCapacity: number;
  capitalDepreciation: number;
  endingProductiveCapital: number;
  plannedNetDemand: number;
  desiredEmployment: number;
  employment: number;
  employmentRate: number;
  wageGrowth: number;
  nominalWage: number;
  realWage: number;
  laborIncome: number;
  nonLaborIncome: number;
  transfers: number;
  incomeTaxes: number;
  disposableIncome: number;
  nominalGovernmentPurchases: number;
  taxRevenue: number;
  primaryBalance: number;
  interestExpense: number;
  overallDeficit: number;
  openingGovernmentDeposits: number;
  endingGovernmentDeposits: number;
  openingPublicDebtEuros: number;
  endingPublicDebtEuros: number;
  bondIssuance: number;
  debtStockResidual: number;
  output: number;
  inventoryInvestment: number;
  endingInventories: number;
  productionGdp: number;
  expenditureGdp: number;
  accountingResidual: number;
  financialAccountResiduals: FinancialAccountResiduals;
}

export interface EconomyStep {
  state: EconomyState;
  result: QuarterResult;
}

function assertFiniteNonNegative(value: number, name: string) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite, non-negative number`);
  }
}

export function createInitialEconomy(initial: EconomyInitialConditions = {}): EconomyState {
  const inventories = initial.inventories ?? 0;
  const previousOutput = initial.previousOutput ?? 0;
  const previousConsumption = initial.previousConsumption ?? 0;
  const previousDisposableIncome = initial.previousDisposableIncome ?? 0;
  const productiveCapital = initial.productiveCapital ?? 0;
  const laborForce = initial.laborForce ?? 0;
  const employment = initial.employment ?? 0;
  const nominalWage = initial.nominalWage ?? 1;
  const consumerPriceIndex = initial.consumerPriceIndex ?? 100;
  const financialAccounts = initial.financialAccounts ?? createEmptyFinancialAccounts();
  const foreignCurrencyPerEuro = initial.foreignCurrencyPerEuro ?? 1;

  assertFiniteNonNegative(inventories, 'inventories');
  assertFiniteNonNegative(previousOutput, 'previousOutput');
  assertFiniteNonNegative(previousConsumption, 'previousConsumption');
  assertFiniteNonNegative(previousDisposableIncome, 'previousDisposableIncome');
  assertFiniteNonNegative(productiveCapital, 'productiveCapital');
  assertFiniteNonNegative(laborForce, 'laborForce');
  assertFiniteNonNegative(employment, 'employment');
  assertFiniteNonNegative(nominalWage, 'nominalWage');
  if (!Number.isFinite(consumerPriceIndex) || consumerPriceIndex <= 0) {
    throw new RangeError('consumerPriceIndex must be a finite positive number');
  }
  if (employment > laborForce) {
    throw new RangeError('employment cannot exceed the labor force');
  }
  validateFinancialAccounts(financialAccounts, foreignCurrencyPerEuro);

  return {
    quarter: 0,
    foreignCurrencyPerEuro,
    stocks: { inventories, productiveCapital, laborForce },
    labor: { employment, nominalWage },
    prices: { consumerPriceIndex },
    financialAccounts: cloneFinancialAccounts(financialAccounts),
    lagged: {
      output: previousOutput,
      consumption: previousConsumption,
      disposableIncome: previousDisposableIncome,
    },
  };
}

export function stepEconomy(
  previous: EconomyState,
  inputs: QuarterlyInputs,
  parameters: SimulationParameters,
): EconomyStep {
  const { demand, householdIncome } = inputs;
  const productionParameters = parameters.production;
  const wageParameters = parameters.wages;
  if (!Number.isSafeInteger(previous.quarter) || previous.quarter < 0) {
    throw new RangeError('quarter must be a non-negative safe integer');
  }
  validateFinancialAccounts(previous.financialAccounts, previous.foreignCurrencyPerEuro);
  assertFiniteNonNegative(previous.stocks.inventories, 'inventories');
  assertFiniteNonNegative(previous.stocks.productiveCapital, 'productiveCapital');
  assertFiniteNonNegative(previous.stocks.laborForce, 'laborForce');
  assertFiniteNonNegative(previous.labor.employment, 'employment');
  if (previous.labor.employment > previous.stocks.laborForce) {
    throw new RangeError('employment cannot exceed the labor force');
  }
  assertFiniteNonNegative(previous.lagged.output, 'previousOutput');
  assertFiniteNonNegative(previous.lagged.consumption, 'previousConsumption');
  assertFiniteNonNegative(previous.lagged.disposableIncome, 'previousDisposableIncome');
  assertFiniteNonNegative(previous.labor.nominalWage, 'nominalWage');
  if (!Number.isFinite(previous.prices.consumerPriceIndex) || previous.prices.consumerPriceIndex <= 0) {
    throw new RangeError('consumerPriceIndex must be a finite positive number');
  }
  assertFiniteNonNegative(productionParameters.productivity, 'productivity');
  if (
    !Number.isFinite(productionParameters.capitalShare) ||
    productionParameters.capitalShare <= 0 ||
    productionParameters.capitalShare >= 1
  ) {
    throw new RangeError('capitalShare must be between 0 and 1');
  }
  if (
    !Number.isFinite(productionParameters.capitalDepreciationRate) ||
    productionParameters.capitalDepreciationRate < 0 ||
    productionParameters.capitalDepreciationRate > 1
  ) {
    throw new RangeError('capitalDepreciationRate must be between 0 and 1');
  }
  for (const [name, speed] of [
    ['employmentAdjustmentSpeed', productionParameters.employmentAdjustmentSpeed],
    ['outputAdjustmentSpeed', productionParameters.outputAdjustmentSpeed],
    ['wageAdjustmentSpeed', wageParameters.adjustmentSpeed],
  ] as const) {
    if (!Number.isFinite(speed) || speed < 0 || speed > 1) {
      throw new RangeError(`${name} must be between 0 and 1`);
    }
  }
  if (!Number.isFinite(wageParameters.expectedInflation)) {
    throw new RangeError('expectedInflation must be finite');
  }
  assertFiniteNonNegative(wageParameters.employmentPressure, 'employmentPressure');
  if (
    !Number.isFinite(wageParameters.targetEmploymentRate) ||
    wageParameters.targetEmploymentRate < 0 ||
    wageParameters.targetEmploymentRate > 1
  ) {
    throw new RangeError('targetEmploymentRate must be between 0 and 1');
  }
  assertFiniteNonNegative(parameters.households.autonomousConsumption, 'autonomousConsumption');
  if (
    !Number.isFinite(parameters.households.marginalPropensityToConsume) ||
    parameters.households.marginalPropensityToConsume < 0 ||
    parameters.households.marginalPropensityToConsume > 1
  ) {
    throw new RangeError('marginalPropensityToConsume must be between 0 and 1');
  }
  if (
    !Number.isFinite(parameters.households.consumptionAdjustmentSpeed) ||
    parameters.households.consumptionAdjustmentSpeed < 0 ||
    parameters.households.consumptionAdjustmentSpeed > 1
  ) {
    throw new RangeError('consumptionAdjustmentSpeed must be between 0 and 1');
  }
  if (!Number.isFinite(parameters.incomeTaxRate) || parameters.incomeTaxRate < 0 || parameters.incomeTaxRate > 1) {
    throw new RangeError('incomeTaxRate must be between 0 and 1');
  }
  assertFiniteNonNegative(parameters.annualEffectiveInterestRate, 'annualEffectiveInterestRate');
  if (!Number.isFinite(householdIncome.consumerPriceIndex) || householdIncome.consumerPriceIndex <= 0) {
    throw new RangeError('consumerPriceIndex must be a finite positive number');
  }
  assertFiniteNonNegative(householdIncome.nonLaborIncome, 'nonLaborIncome');
  assertFiniteNonNegative(householdIncome.transfers, 'transfers');

  for (const [name, value] of Object.entries(demand)) {
    assertFiniteNonNegative(value, name);
  }

  const consumerPriceLevel = householdIncome.consumerPriceIndex / 100;
  const desiredConsumption =
    parameters.households.autonomousConsumption +
    parameters.households.marginalPropensityToConsume * (previous.lagged.disposableIncome / consumerPriceLevel);
  const consumption =
    previous.lagged.consumption +
    parameters.households.consumptionAdjustmentSpeed * (desiredConsumption - previous.lagged.consumption);
  assertFiniteNonNegative(desiredConsumption, 'desiredConsumption');
  assertFiniteNonNegative(consumption, 'consumption');

  const plannedNetDemand =
    consumption + demand.fixedInvestment + demand.governmentPurchases + demand.exports - demand.imports;
  if (!Number.isFinite(plannedNetDemand)) {
    throw new RangeError('net demand must be finite');
  }
  if (plannedNetDemand < 0) {
    throw new RangeError('net demand cannot be negative in the single-good model');
  }

  const capitalProductivity =
    productionParameters.productivity * Math.pow(previous.stocks.productiveCapital, productionParameters.capitalShare);
  const potentialOutput =
    capitalProductivity * Math.pow(previous.stocks.laborForce, 1 - productionParameters.capitalShare);
  assertFiniteNonNegative(potentialOutput, 'potentialOutput');

  const desiredOutput = Math.min(plannedNetDemand, potentialOutput);
  const desiredEmployment =
    capitalProductivity === 0
      ? 0
      : Math.min(
          previous.stocks.laborForce,
          Math.pow(desiredOutput / capitalProductivity, 1 / (1 - productionParameters.capitalShare)),
        );
  const employment =
    previous.labor.employment +
    productionParameters.employmentAdjustmentSpeed * (desiredEmployment - previous.labor.employment);
  const actualOutputCapacity =
    productionParameters.productivity *
    Math.pow(previous.stocks.productiveCapital, productionParameters.capitalShare) *
    Math.pow(employment, 1 - productionParameters.capitalShare);
  assertFiniteNonNegative(actualOutputCapacity, 'actualOutputCapacity');

  const employmentRate = previous.stocks.laborForce > 0 ? employment / previous.stocks.laborForce : 0;
  const targetWageGrowth =
    wageParameters.expectedInflation +
    wageParameters.employmentPressure * (employmentRate - wageParameters.targetEmploymentRate);
  if (!Number.isFinite(targetWageGrowth)) {
    throw new RangeError('targetWageGrowth must be finite');
  }
  const targetNominalWage = previous.labor.nominalWage * Math.max(0, 1 + targetWageGrowth);
  const nominalWage =
    previous.labor.nominalWage + wageParameters.adjustmentSpeed * (targetNominalWage - previous.labor.nominalWage);
  assertFiniteNonNegative(nominalWage, 'nominalWage');
  const wageGrowth = previous.labor.nominalWage > 0 ? nominalWage / previous.labor.nominalWage - 1 : 0;
  const realWage = (nominalWage * 100) / householdIncome.consumerPriceIndex;
  const laborIncome = nominalWage * employment;
  const taxableIncome = laborIncome + householdIncome.nonLaborIncome;
  const incomeTaxes = taxableIncome * parameters.incomeTaxRate;
  const disposableIncome = taxableIncome + householdIncome.transfers - incomeTaxes;
  for (const [name, value] of [
    ['realWage', realWage],
    ['laborIncome', laborIncome],
    ['incomeTaxes', incomeTaxes],
    ['disposableIncome', disposableIncome],
  ] as const) {
    assertFiniteNonNegative(value, name);
  }
  const nominalGovernmentPurchases = demand.governmentPurchases * consumerPriceLevel;
  const taxRevenue = incomeTaxes;
  const openingPublicDebtEuros =
    previous.financialAccounts.government.publicDebt.euroDenominated +
    previous.financialAccounts.government.publicDebt.foreignCurrencyDenominated / previous.foreignCurrencyPerEuro;
  const interestByHolder = calculateGovernmentBondInterest(
    previous.financialAccounts,
    parameters.annualEffectiveInterestRate,
    previous.foreignCurrencyPerEuro,
  );
  const interestExpense = interestByHolder.total;
  const primaryBalance = taxRevenue - nominalGovernmentPurchases - householdIncome.transfers;
  const overallDeficit = nominalGovernmentPurchases + householdIncome.transfers + interestExpense - taxRevenue;
  for (const [name, value] of [
    ['nominalGovernmentPurchases', nominalGovernmentPurchases],
    ['interestExpense', interestExpense],
    ['primaryBalance', primaryBalance],
    ['overallDeficit', overallDeficit],
  ] as const) {
    if (!Number.isFinite(value)) {
      throw new RangeError(`${name} must be finite`);
    }
  }

  const openingGovernmentDeposits = previous.financialAccounts.government.deposits;
  const bondIssuance = Math.max(0, overallDeficit - openingGovernmentDeposits);
  const settlement = settleGovernmentTransactions(
    previous.financialAccounts,
    {
      taxRevenue,
      governmentPurchases: nominalGovernmentPurchases,
      transfers: householdIncome.transfers,
      bondIssuance,
      consumption: consumption * consumerPriceLevel,
      laborIncome,
      nonLaborIncome: householdIncome.nonLaborIncome,
      exports: demand.exports * consumerPriceLevel,
      imports: demand.imports * consumerPriceLevel,
    },
    interestByHolder,
    previous.foreignCurrencyPerEuro,
  );
  const nextFinancialAccounts = settlement.accounts;
  const endingGovernmentDeposits = settlement.endingGovernmentDeposits;
  const governmentDepositChange = endingGovernmentDeposits - openingGovernmentDeposits;
  const financialAccountResiduals = validateFinancialAccounts(nextFinancialAccounts, previous.foreignCurrencyPerEuro);
  const endingPublicDebtEuros =
    nextFinancialAccounts.government.publicDebt.euroDenominated +
    nextFinancialAccounts.government.publicDebt.foreignCurrencyDenominated / previous.foreignCurrencyPerEuro;
  const debtStockResidual = endingPublicDebtEuros - openingPublicDebtEuros - (overallDeficit + governmentDepositChange);
  if (!Number.isFinite(debtStockResidual) || Math.abs(debtStockResidual) > accountingTolerance) {
    throw new RangeError(`public debt stock-flow identity does not balance: ${debtStockResidual}`);
  }

  const targetOutput = Math.min(plannedNetDemand, actualOutputCapacity);
  const unconstrainedOutput =
    previous.lagged.output + productionParameters.outputAdjustmentSpeed * (targetOutput - previous.lagged.output);
  const output = Math.max(0, Math.min(actualOutputCapacity, unconstrainedOutput));
  let inventoryInvestment = output - plannedNetDemand;
  let endingInventories = previous.stocks.inventories + inventoryInvestment;
  if (!Number.isFinite(endingInventories)) {
    throw new RangeError('ending inventories must be finite');
  }
  if (endingInventories < -accountingTolerance) {
    throw new RangeError('planned demand exceeds production and available inventories');
  }
  if (endingInventories < 0) {
    inventoryInvestment = -previous.stocks.inventories;
    endingInventories = 0;
  }

  const productionGdp = output;
  const expenditureGdp =
    consumption +
    demand.fixedInvestment +
    demand.governmentPurchases +
    inventoryInvestment +
    demand.exports -
    demand.imports;
  const accountingResidual = productionGdp - expenditureGdp;
  const capitalDepreciation = previous.stocks.productiveCapital * productionParameters.capitalDepreciationRate;
  const endingProductiveCapital = previous.stocks.productiveCapital - capitalDepreciation + demand.fixedInvestment;
  assertFiniteNonNegative(endingProductiveCapital, 'endingProductiveCapital');
  const quarter = previous.quarter + 1;

  return {
    state: {
      quarter,
      foreignCurrencyPerEuro: previous.foreignCurrencyPerEuro,
      stocks: {
        inventories: endingInventories,
        productiveCapital: endingProductiveCapital,
        laborForce: previous.stocks.laborForce,
      },
      labor: { employment, nominalWage },
      prices: { consumerPriceIndex: householdIncome.consumerPriceIndex },
      financialAccounts: nextFinancialAccounts,
      lagged: { output, consumption, disposableIncome },
    },
    result: {
      ...demand,
      quarter,
      desiredConsumption,
      consumption,
      consumerPriceIndex: householdIncome.consumerPriceIndex,
      productivity: productionParameters.productivity,
      capitalShare: productionParameters.capitalShare,
      potentialOutput,
      actualOutputCapacity,
      capitalDepreciation,
      endingProductiveCapital,
      plannedNetDemand,
      desiredEmployment,
      employment,
      employmentRate,
      wageGrowth,
      nominalWage,
      realWage,
      laborIncome,
      nonLaborIncome: householdIncome.nonLaborIncome,
      transfers: householdIncome.transfers,
      incomeTaxes,
      disposableIncome,
      nominalGovernmentPurchases,
      taxRevenue,
      primaryBalance,
      interestExpense,
      overallDeficit,
      openingGovernmentDeposits,
      endingGovernmentDeposits,
      openingPublicDebtEuros,
      endingPublicDebtEuros,
      bondIssuance,
      debtStockResidual,
      output,
      inventoryInvestment,
      endingInventories,
      productionGdp,
      expenditureGdp,
      accountingResidual,
      financialAccountResiduals,
    },
  };
}
