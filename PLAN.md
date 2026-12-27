# Economics Simulation Redesign Plan

## Goal

Build a clearer, testable macroeconomics simulation that teaches accepted economic mechanisms, exposes their assumptions, and supports multi-step scenarios. Preserve the general renderer and state-manager structure where practical; the model and simulation engine may be replaced.

## Planning Principles

- Treat `TODO.md` as the feature backlog and this plan as the delivery sequence.
- Keep the graph useful for explaining relationships, but make the model's calculations and timing explicit rather than encoding all behavior as one-step increments.
- Distinguish stocks, flows, rates, prices, quantities, and derived indicators. State units and quote conventions where they affect interpretation.
- Preserve meaningful qualitative/semi-quantitative drivers, such as technology shifting productive capacity, as explicit model inputs or directional mechanisms alongside calculated quantities.
- Represent markets as equilibrium calculations where appropriate; use direct causal relationships for other mechanisms. Do not force all economics into one abstraction.
- Document assumptions and competing interpretations. Prefer established accounting identities and testable textbook mechanisms over unsupported claims of a single universally accepted model.
- Implement one coherent slice at a time. Add deterministic tests before expanding that slice.

## Stages

### 0. Planning and decisions

- Resolve simulation paradigm, economic scope, period length, and quantitative ambition.
- Resolve FX quote convention and directional semantics.
- Inventory the current model, identify incorrect or ambiguous behavior, and map `TODO.md` phenomena to model requirements.
- **Exit:** user-approved scope and written model assumptions.

### 1. Domain specification

- Define the economy's sectors, key stocks and flows, accounting identities, units, and timing assumptions.
- Specify markets and calculation rules, including policy response, price/wage adjustment, trade, public debt, and housing.
- Define scenario narratives and expected causal paths.
- Review `DOMAIN_SPEC.md` with the user and resolve its open scope choices before architecture design.
- **Exit:** reviewable domain map, equation/relationship list, and testable scenario acceptance criteria.

### 2. Architecture and model contract

- Design the typed model schema and deterministic step/update semantics.
- Define how equilibrium calculations, delayed adjustment, derived indicators, history, and scenario matching compose.
- Decide which renderer/state-manager interfaces remain stable and where adapters are needed.
- Use `AUDIT_AND_ARCHITECTURE.md` as the proposal for architecture and test strategy; confirm it before core implementation.
- **Exit:** model contract and architecture validated against representative scenarios.

### 3. Simulation core

- Implement the smallest runnable model slice with state transitions, timing, calculation ordering, validation, and history.
- Add unit tests for equations, accounting invariants, and step behavior.
- First vertical slice: deterministic quarterly output adjustment, inventory stock update, and GDP production/expenditure reconciliation.
- Completed the first vertical slice and a three-quarter demand-recovery trace; focused tests cover adjustment, inventory bounds, identity reconciliation, and deterministic replay.
- Added sector financial positions, counterpart checks, denomination-aware public debt holdings, and balanced bank-loan creation/repayment.
- **Exit:** deterministic core tests pass and a basic scenario runs end to end.

### Stage 3 Status

The minimal simulation foundation is complete. Continue with Stage 4 feature slices; do not integrate the domain core into the legacy UI until the core contracts stabilize.

### 4. Economic feature slices

- Add features in dependency order: production/output and labor; consumption/investment and fiscal policy; money, inflation, and central-bank policy; public debt and bonds; foreign exchange and trade; housing; then cross-effects such as crowding out, paradox of thrift, QE, and stagflation.
- Start with a production/labor slice: calculate potential output from productive capacity and productivity, then model output/employment adjustment with explicit lags.
- Implemented the initial Cobb-Douglas capacity and gradual employment/output adjustment slice with tests for technology shifts, lags, inventory bounds, and GDP reconciliation.
- Implemented gradual nominal wage adjustment from expected inflation and employment pressure, CPI-deflated real wages, labor income, and disposable income with explicit transfers/tax assumptions.
- Implemented consumption from lagged real disposable income with an MPC and adjustment speed, plus primary/overall budget flows and interest on opening debt.
- Deficits now draw treasury deposits first and issue matching EUR bonds to household holders; surpluses accumulate treasury deposits. The debt/cash stock identity is tested.
- Fiscal and private flows now settle through household/firm/rest-of-world deposits, bank reserves, treasury deposits, and central-bank liabilities. Fixed investment updates capital net of depreciation.
- Next: replace household-only bond issuance with bond-market holder allocation, then add FX-sensitive trade prices and explicit final/intermediate imports.
- For each slice, document assumptions, implement the mechanism, add focused tests, and update the visual model.
- **Exit:** every agreed phenomenon has a defined mechanism and regression coverage.

### 5. Scenarios and verification

- Implement scenario matching against model states and event histories.
- Add named, deterministic scenarios, including the backlog examples and other agreed canonical cases.
- Test expected direction, sequence, timing, and important invariants; avoid asserting outcomes that depend on unstated assumptions.
- **Exit:** scenario suite passes and highlights the relevant history steps.

### 6. User experience and integration

- Add fixed model navigation, node search/focus, selection, step controls, history/scenario views, and a concise global-indicator strip.
- Retain node-edge dependency views while making stock magnitudes visible; ask the user for visual design decisions again when this stage begins.
- Verify the full flow with desktop and mobile layouts and representative scenario runs.
- **Exit:** core learning workflow is usable without editing the model graph.

### 7. Calibration and release readiness

- Decide whether parameters are illustrative or calibrated to a named economy and period.
- Document limitations, units, sources, and how to reproduce the tests/build.
- Run the agreed test, typecheck, and production-build gates.
- **Exit:** the model's scope and limitations are clear and all release checks pass.

## Session Workflow

1. Read `PLAN.md`, `STATE.md`, `DECISIONS.md`, and the relevant section of `TODO.md`.
2. Confirm the active stage and its exit criteria before implementation.
3. Record new user input and decisions in `DECISIONS.md`; do not silently resolve material economic ambiguities.
4. Keep each implementation session scoped to a coherent testable slice.
5. After work, update `STATE.md`, `TODO.md`, and decision records as needed; record checks and any blockers.
