# Project State

## Current Stage

**Stage 4: Economic feature slices (initial production/household/fiscal slice complete)**

The simulation core now updates capital, inventories, household income/consumption, trade deposits, fiscal flows, public debt, and holder-specific bond interest. Taxes, purchases, transfers, bond subscriptions, and interest settle through deposits/reserves with no treasury-equity plug. The single-good import allocation and household-only issuance rules are temporary. The core is not connected to the legacy UI/model.

## Baseline

- The application is a TypeScript/Vite browser app using D3 for rendering and layout.
- Main areas are `src/model.ts` (prepared graph and market equilibrium), `src/state.ts` (events, impulses, history, scenarios), `src/render.ts` (SVG renderer and controls), and `src/main.ts` (UI event wiring).
- The existing application still runs the legacy directed graph with increment/decrement edges plus linear supply/demand market calculations.
- A separate `src/simulation/` core provides an immutable quarterly transition with illustrative Cobb-Douglas capacity, capital depreciation/investment, lagged employment/output/consumption, inventory/GDP reconciliation, wages/income, fiscal and external deposit settlement, reserves, debt issuance/holder interest, central-bank entries, and paired bank-loan operations.
- The current UI includes manual node increments, stepwise impulse propagation, history/logging, and scenario matching scaffolding. Node/edge creation controls are hidden in the HTML, but graph-editing code remains.
- `TODO.md` is the feature backlog. Its requirements include fixed model structure, calculated relationships, global indicators, search, named phenomenon/scenario coverage, unit tests, and different adjustment speeds.
- `package.json` now has `test` (`vitest run`) and `build` (`tsc && vite build`); tests are under `tests/` and included in the TypeScript check.
- `npm test` passes 19 simulation-core tests. `npm run build` passes.
- Installing Vitest reported 9 dependency audit findings (1 moderate, 5 high, 3 critical); no audit remediation was attempted.

## Current Tasks

- [x] Get initial decisions on simulation architecture, economy scope, time step, calibration level, and FX quote convention.
- [x] Record that qualitative/semi-quantitative drivers must remain part of the stock-flow model.
- [x] Draft the quarterly euro-area/rest-of-world sector map and boundaries.
- [x] Draft stocks, flows, units, and accounting identities, including government and foreign debt.
- [x] Define the FX quote, balance-of-payments, and trade sign conventions.
- [x] Propose adjustment speeds and within-quarter calculation order.
- [x] Map backlog phenomena to candidate model mechanisms and acceptance invariants.
- [x] Get user decisions on aggregation, bank-credit scope, debt detail, and scenario stance.
- [x] Audit the current model for theory errors and stock/flow issues.
- [x] Propose the simulation, renderer, and scenario architecture.
- [x] Define unit, invariant, scenario, UI, and release test criteria.
- [x] Get user approval to move forward with the proposed architecture.
- [x] Add Vitest and test/typecheck integration.
- [x] Implement the first pure quarterly output/inventory transition with GDP reconciliation.
- [x] Test output adjustment, capacity, inventory changes, invalid inputs, and non-mutation.
- [x] Add a deterministic multi-quarter demand-recovery scenario and period trace.
- [x] Verify scenario determinism, non-negative inventory, and GDP reconciliation each quarter.
- [x] Add sector balance-sheet state and stock-flow counterpart validation.
- [x] Add balanced bank loan creation/repayment with a loan-to-equity constraint.
- [x] Review the initial core contract before adding feature modules.
- [x] Calculate potential output from capital, labor force, and productivity; add employment and output adjustment lags.
- [x] Add wage setting, nominal/real wages, and labor-income/disposable-income calculations.
- [x] Add consumption from lagged real disposable income and compute primary/overall fiscal balances.
- [x] Connect deficits to treasury cash use and matching EUR debt/household bond issuance.
- [x] Settle fiscal taxes, purchases, transfers, bond subscriptions, and holder interest through deposits/reserves.
- [x] Settle household consumption/income and aggregate export/import deposits; update capital from investment net of depreciation.
- [ ] Replace household-only issuance with market-based bond-holder allocation.
- [ ] Add FX-based import/export pricing and split final/intermediate import content.
- [ ] Later connect the validated domain core to the redesigned renderer/state-manager.
- [ ] At the renderer stage, ask the user for specific visual choices; stock values must be visible on the node-edge dependency view.

## Session Notes

- Initial planning documents created from the existing `TODO.md` and app structure.
- User selected a quarterly euro-area model with a rest-of-world sector, illustrative parameters, and a stock-flow core that preserves qualitative/semi-quantitative causal drivers.
- FX quote selected as foreign-currency units per EUR 1; the existing FX relationship signs must not be carried forward without correction.
- Drafted `DOMAIN_SPEC.md` with sectors, stocks/flows, accounting identities, FX/trade conventions, adjustment speeds, quarterly calculation order, backlog mapping, and proposed invariants. Core scope choices are recorded in `DECISIONS.md`.
- User confirmed aggregate sectors, minimal endogenous bank credit, debt tracking by holder and denomination, and one transparent baseline for contested phenomena.
- Completed the legacy model audit and proposed a decoupled, deterministic quarterly simulation architecture plus Vitest/invariant/scenario/UI acceptance gates in `AUDIT_AND_ARCHITECTURE.md`.
- User authorized broader graph-renderer redesign where it improves illustration; this is recorded in `DECISIONS.md`.
- User approved moving on to the next stage. Implemented the production/inventory transition, sector financial-account validation, balanced bank credit operations, and deterministic demand-recovery scenario; `npm test` (12 tests) and `npm run build` pass. The legacy app remains unchanged and wired as before.
- Stage 4 production/labor slice adds an illustrative Cobb-Douglas capacity function, separate employment/output adjustment speeds, wage adjustment, and labor/disposable-income calculations.
- The household/fiscal slice adds lagged-real-income consumption, tax revenue, primary/overall budget balances, and interest on opening debt. Deficits draw treasury cash and issue matching EUR debt held by households; surpluses accumulate treasury cash. `npm test` passes 17 tests and `npm run build` passes.
- Treasury deposits and fiscal/private/trade transactions now settle through account postings. The one-good import payer mapping and household-only bond allocation remain simplified; market-based bond holders and FX-relative prices are next.
- User asked which economic text informs the model. No single text currently informs the prototype; a proposed source hierarchy is recorded in `DOMAIN_SPEC.md`.
- User wants the future renderer to retain dependency nodes and edges while showing stock magnitudes. Ask for visual design decisions again at the UI stage.
- `npm install --save-dev vitest@^3.2.4` reported 9 dependency audit findings (1 moderate, 5 high, 3 critical); no audit remediation was attempted.
- Prior user-approved feature direction: represent the government-bond mechanism with bond demand/supply, a bond market, price/yield effects, and deficit-interest payments. Validate this mechanism against the redesigned domain model before carrying it forward unchanged.

## Update Rule

Update this file at the end of each work session: current stage, completed tasks, next actions, checks run, and blockers.
