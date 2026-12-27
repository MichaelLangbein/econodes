# Project State

## Current Stage

**Stage 1: Domain specification**

No redesign implementation has started. The key initial choices are recorded in `DECISIONS.md`. Next, specify the quarterly euro-area/rest-of-world sectors, stocks and flows, accounting identities, adjustment delays, and scenario assumptions before changing the simulation architecture.

## Baseline

- The application is a TypeScript/Vite browser app using D3 for rendering and layout.
- Main areas are `src/model.ts` (prepared graph and market equilibrium), `src/state.ts` (events, impulses, history, scenarios), `src/render.ts` (SVG renderer and controls), and `src/main.ts` (UI event wiring).
- The current model is a directed graph with increment/decrement edges plus a linear supply/demand equilibrium calculation for market nodes.
- The current UI includes manual node increments, stepwise impulse propagation, history/logging, and scenario matching scaffolding. Node/edge creation controls are hidden in the HTML, but graph-editing code remains.
- `TODO.md` is the feature backlog. Its requirements include fixed model structure, calculated relationships, global indicators, search, named phenomenon/scenario coverage, unit tests, and different adjustment speeds.
- `package.json` has `build` (`tsc && vite build`) but no test script or test framework.
- The production build has passed in prior work. Vite warned that the local Node.js 20.15.1 is below its stated minimum of 20.19+ or 22.12+.

## Current Tasks

- [x] Get initial decisions on simulation architecture, economy scope, time step, calibration level, and FX quote convention.
- [x] Record that qualitative/semi-quantitative drivers must remain part of the stock-flow model.
- [ ] Specify the quarterly euro-area/rest-of-world sector map and boundaries.
- [ ] Define stocks, flows, units, and accounting identities, including government and foreign debt.
- [ ] Define the FX quote, balance-of-payments, and trade sign conventions.
- [ ] Specify adjustment speeds and when each mechanism updates within a quarter.
- [ ] Define theory/scenario boundaries for contested outcomes.
- [ ] Review the current model for theory errors and distinguish stocks from flows.
- [ ] Create the domain map, assumptions, and scenario acceptance criteria.
- [ ] Select a test approach before implementing the replacement core.

## Session Notes

- Initial planning documents created from the existing `TODO.md` and app structure.
- User selected a quarterly euro-area model with a rest-of-world sector, illustrative parameters, and a stock-flow core that preserves qualitative/semi-quantitative causal drivers.
- FX quote selected as foreign-currency units per EUR 1; the existing FX relationship signs must not be carried forward without correction.
- Prior user-approved feature direction: represent the government-bond mechanism with bond demand/supply, a bond market, price/yield effects, and deficit-interest payments. Validate this mechanism against the redesigned domain model before carrying it forward unchanged.

## Update Rule

Update this file at the end of each work session: current stage, completed tasks, next actions, checks run, and blockers.
