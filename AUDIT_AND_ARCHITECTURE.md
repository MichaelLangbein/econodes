# Legacy Model Audit and Proposed Architecture

**Status:** Planning proposal based on the current `src/model.ts`, `src/state.ts`, `src/render.ts`, and `DOMAIN_SPEC.md`. No runtime behavior is changed by this document.

## 1. Audit Summary

The current graph is useful as a first causal sketch, but it is not yet an internally consistent quantitative macroeconomic model. Its values are unitless, impulses transfer signs rather than amounts, stocks and flows are mixed, and economic aggregates are not reconciled through accounting identities. Several links are sign-consistent only under the old exchange-rate quote. Reusing the graph as the simulation's source of truth would preserve these problems.

The broad design should therefore change from **graph edges execute the economy** to **typed sector accounts and deterministic calculations execute the economy; a curated graph explains those calculations**.

## 2. Findings

### Critical: Values have no units, dimensions, or stock/flow meaning

Every ordinary node has one numeric `value`; increment/decrement edges pass only a sign-sized impulse, regardless of the source's magnitude or units. The same mechanism is used for rates, prices, labor, income, output, and borrowing.

**Impact:** A value of `1` can mean one euro, one worker, one index point, or one percentage point. It is not possible to test dimensional consistency or reconcile a quarter's flows with end-period stocks.

**Direction:** Replace generic scalar values with typed model quantities that identify units, sector, temporal role (stock, flow, rate, price/index), and reporting period. Keep qualitative drivers explicit, but do not silently treat them as numeric euros or units.

### Critical: GDP is not calculated from the national accounts

The goods market writes its equilibrium quantity into the `GDP` node. Household consumption, fixed investment, government purchases, inventories, exports, and imports do not form a reconciled expenditure identity. The graph also has exports feed domestic goods demand, but no imports node.

**Impact:** GDP is a market output label, not a consistent aggregate; the export link can count exports as demand without recording the external transaction or imports.

**Direction:** Calculate GDP and its expenditure components using the agreed accounting boundary and explicitly reconcile inventories and imports.

### High: Labor market conflates employment, wages, and taxes

The labor-market quantity output is assigned to the `Labor` node, which is then used as an input to goods supply and income. Its price output is assigned to `Real wages`, even though the market is configured with `wages` as its currency; no nominal wage, price index, or deflation calculation exists. Taxes directly decrement both `Real wages` and `Income`.

**Impact:** The model cannot distinguish employment/hours from wage rates, or gross wages from disposable income. Taxes do not normally reduce the gross wage-setting price directly in this way.

**Direction:** Separate labor demand, labor force/employment/hours, nominal wages, real wages, labor income, and disposable income. Apply taxes to taxable income using a fiscal rule.

### High: FX quote and causal signs conflict with the accepted convention

The current label uses euros per foreign-currency unit. The agreed convention is foreign-currency units per EUR 1. Under the new convention, a lower quote means euro depreciation. Current edges make higher euro demand lower the quote and make exports move in the same direction as the quote; both must be reconsidered. The graph also lacks a distinct FX supply/financial-flow account and does not convert import/export prices.

**Impact:** Replaying the graph under the agreed quote reverses the interpretation of appreciation, depreciation, demand, and competitiveness.

**Direction:** Label `q` with its units everywhere; calculate FX from euro demand/supply drivers and use the price conversions in `DOMAIN_SPEC.md`. Verify signs with quote-specific tests.

### High: Inflation is treated like a node accumulated from price-level impulses

`Price` feeds `Inflation` through a positive edge. There is no explicit price index history or period-to-period rate calculation. A price level is an index; inflation is a rate of change per period, not an accumulated count of price increases.

**Impact:** An unchanged high price can continue to be confused with inflation, while disinflation and a falling price level cannot be distinguished reliably.

**Direction:** Store a price index over time; derive quarterly inflation from its change. Keep CPI/consumer prices and the GDP deflator distinct if both are needed.

### High: Public deficit, bond supply, and interest costs are not stock-flow consistent

The existing `Government deficit` responds to spending and taxes but excludes transfers, interest, and timing. Bond supply is a shift node, not issuance that reconciles to outstanding debt. `Interest on government deficit` responds directly to the current deficit and current bond-rate node, not to debt outstanding, coupon/refinancing structure, or an effective interest rate. Public debt, holder allocation, currency denomination, and stock-flow adjustments are absent.

**Impact:** Interest expense is mislabeled as a cost on the deficit rather than a flow on debt; inflation and FX cannot affect real or foreign-currency debt consistently.

**Direction:** Track debt as a stock, deficit and issuance as flows, and interest as a flow on the debt stock with refinancing lags. Reconcile holder and currency-denomination balances. Treat QE as an asset swap/purchase with corresponding balance-sheet entries.

### High: Loanable-funds and international borrowing links are ambiguous

Exports increase both `Foreign borrowing` and `Foreign lending out`; these then enter domestic loanable-funds demand/supply as separate positive terms. The names and signs do not define whether the quantities describe euro-area residents borrowing from or lending to the rest of world. There is no current-account identity to constrain them.

**Impact:** A trade surplus/deficit can be mistaken for a borrowing flow, and financial flows can be double-counted or assigned to the wrong sector.

**Direction:** Replace these nodes with signed sector net-lending/borrowing and external asset/liability flows that reconcile to the current account and rest-of-world counterpart.

### High: Money-market equilibrium stands in for monetary policy and banking

The money market maps an arbitrary supply shift into a nominal interest-rate output, while separate `Central bank interest` propagates into that shift. It has no explicit policy rule, bank balance sheet, loan/deposit creation, reserves, or link from policy rate to borrowing conditions beyond sign edges.

**Impact:** The model conflates a central-bank instrument, monetary quantity, market-clearing price, and broad credit. It risks implying a mechanical money-multiplier mechanism.

**Direction:** Represent the policy rate as a rule/instrument; model banks with loan/deposit/reserve/equity accounts and explicit credit constraints. Keep QE's balance-sheet operation distinct from its behavioral yield/credit channels.

### High: Current market blocks have undefined economic units and incomplete state transitions

Market nodes use linear curves, clip intercepts and price at zero, and expose price and quantity outputs, but slopes/inputs have no units. The market node's own value is set to `price * quantity`, with no defined role. Outputs update only when the impulse engine notices an input connection or at initialization.

**Impact:** It is difficult to know whether results are prices, volumes, nominal turnover, or arbitrary indices; simultaneous changes and boundary behavior are hidden.

**Direction:** Treat markets as named calculation components with explicit inputs/outputs/units, constraints, and a declared clearing or partial-adjustment rule. Do not require a generic market node or graph edge to execute a market.

### High: Cycles and timing are controlled by manual impulse clicks

FX, exports, goods demand, markets, prices, and policy form feedback cycles. The current engine propagates one impulse generation per click with no period clock, convergence solver, explicit lag, or cycle guard. Continuous market outputs are reduced to the sign of their change when passed downstream.

**Impact:** One economic period is not well-defined; feedback timing depends on user clicks and the same loop may be applied repeatedly without a documented stopping condition.

**Direction:** Use a deterministic quarterly step with explicit lagged state and calculation order. For any simultaneous market clearing, specify a bounded deterministic solver, tolerance, and failure outcome.

### Medium: Scenario matching recognizes graph shape, not an economic development

The current scenario matcher searches for labels and directed edges in current or historical graph snapshots. The bundled scenario is only an illustrative three-node topology.

**Impact:** It can identify a static pattern, but not whether a scenario's event sequence, direction, timing, or accounting conditions actually occurred.

**Direction:** Define scenarios using starting conditions, shocks, expected state/event predicates, time windows, and tolerances. Test scenario detection against simulation history.

### Medium: Renderer and authoring model obscure economic meaning

The renderer displays generic values and force-layout edges. Units, sector ownership, stock/flow class, time lag, equation/market role, and assumption provenance are not encoded in the graph metadata. Hidden create controls coexist with graph-editing code and forms.

**Impact:** The picture can suggest that every arrow is the same kind of causal law, even where the model contains an accounting identity, market-clearing calculation, delayed behavioral response, or qualitative assumption.

**Direction:** Redesign the visualization around sectors/accounts and typed relationships. Make equations, units, timing, and assumptions inspectable; remove arbitrary authoring controls from the user workflow.

## 3. Proposed Architecture

### Design rule

The simulation is the source of truth; the rendered graph is an explanatory view of the simulation specification and current state. A renderer change may reorganize the view without changing economic calculations.

### Domain contract

Use typed metadata for model variables and relationships:

- Variable: stable key, label, sector, unit, temporal role, currency/price basis, display format, and stock/flow or derived status.
- State: quarter index, end-period stocks, period flows, rates/prices, lagged observations/expectations, and exogenous assumptions.
- Relationship/calculation: stable key, inputs/outputs, units, role (identity, behavior, market clearing, policy rule, exogenous driver), timing/lag, assumptions, and explanation text.
- Scenario: initial conditions, shocks, baseline parameter set, expected predicates/events, time windows, and tolerances.

Keep internal keys stable and separate from user-facing labels so labels may change without breaking history or scenario tests.

### Suggested module boundaries

```text
src/
  domain/
    variables.ts       # variable metadata, units, sectors, stock/flow roles
    parameters.ts      # illustrative baseline and named parameters
    relationships.ts   # explainable relationship/equation metadata
    scenarios.ts       # curated scenario definitions
  simulation/
    state.ts           # typed quarter state and initialization
    step.ts            # atomic deterministic quarter orchestration
    accounting.ts      # identities, reconciliation, invariant checks
    production.ts      # capacity, output, inventories, labor
    household.ts       # income, taxes/transfers, consumption, saving
    fiscal.ts          # budget, issuance, debt stock, effective interest
    banking.ts         # loans, deposits, reserves, bank constraints
    monetary.ts        # policy rule, QE operations, financial conditions
    trade-fx.ts        # quote, FX flows, prices, exports/imports, external accounts
    prices.ts          # wages, CPI/deflator, inflation channels
    housing.ts         # stock, construction, rents, prices, mortgages
    indicators.ts      # output gap, inflation, fiscal/external indicators
  app/
    state-manager.ts   # user actions, immutable history, undo, selected view
    scenarios.ts       # evaluate scenario predicates against completed periods
  view/
    renderer.ts        # visual mapping of metadata and time-series state
    layout.ts          # stable sector layout and graph navigation
```

These are proposed ownership boundaries, not a requirement to create every file immediately. Start with one vertical slice and split files only when the code merits it.

### Simulation step

- `initializeEconomy(parameters)` returns a valid initial state satisfying all stock/balance identities.
- `stepEconomy(previousState, shocks, parameters)` is deterministic and returns a new state plus a typed trace of calculations/events. It does not mutate the previous state.
- The orchestrator follows the quarter order in `DOMAIN_SPEC.md`; pure calculation modules receive explicit inputs and return explicit outputs.
- Keep beginning stocks, in-period flows, and ending stocks distinct. Commit a quarter only after validation succeeds; expose an understandable validation failure rather than partially mutating state.
- Use lagged inputs deliberately. If a simultaneous solution is needed, make the solver and its numerical tolerance explicit and testable.
- Derived indicators are calculated from state; they are not independent mutable stock variables.

### Renderer and interaction

The user has authorized broader renderer changes where they better illustrate the model, while retaining the familiar node-and-edge representation of dependencies. Proposed direction:

- Replace the unconstrained force layout with a stable, grouped node-edge view: sector regions, visible balance-sheet stocks and period flows, and markets/calculations as explicit components.
- Stock nodes must communicate stock magnitudes, not appear as unlabeled circles alone. Show exact values and units, with a visual size or other redundant magnitude encoding; keep flows/rates visually distinct. Choose the exact visual treatment with the user when the UI stage begins.
- Distinguish accounting links, behavioral effects, market-clearing inputs/outputs, policy rules, and qualitative shocks using different line/shape encodings and a legend.
- Show current value with units and stock/flow/rate role. Display lag and key assumption/equation in a detail panel on selection.
- Keep a time-step/history view and derived-indicator strip (inflation, output gap, budget balance/debt, external balance, policy rate).
- Provide search-to-focus, scenario progress, and clear current-period controls; remove arbitrary node/edge creation from the learning UI.
- Preserve D3 only where it remains a good fit. Use accessible DOM labels and controls; do not make color the only way to distinguish relationship types.

## 4. Test Strategy and Acceptance Criteria

### Proposed tooling

Use Vitest for deterministic domain/simulation unit tests because the project already uses Vite and has no test runner. Add UI/browser-level coverage only when the new view interaction contract is implemented. Keep model calculations testable without DOM or D3.

### Unit and invariant tests

- **Initialization:** all required variables exist with correct units/roles; initial debt, deposits, loans, bond holdings, reserves, and counterpart positions reconcile.
- **Market calculations:** known fixtures produce expected price/quantity; demand and supply shifts move equilibrium in the stated direction; floor/ceiling and zero-slope cases are explicit; invalid parameters fail predictably.
- **Accounting:** after each step, GDP components reconcile; modeled asset/liability counterparts reconcile; taxes, purchases, transfers, consumption, income, trade payments, bond subscriptions, and holder interest settle through deposits/reserves; fixed investment changes capital stock; public debt changes by the overall deficit plus treasury-deposit changes and explicit adjustments; sector net lending sums to zero as remaining flows are integrated; no flow is silently counted twice.
- **FX/trade:** under foreign-currency-per-euro quote, lower euro demand lowers `q`; `q` down raises euro import cost and lowers foreign-currency export cost holding local prices fixed; volume responses obey configured lags; final-import changes do not directly change productive capacity.
- **Debt/inflation:** inflation changes real debt value but not nominal face value; FX revaluation applies only to foreign-currency liabilities; interest expense uses debt stock/effective rate/refinancing schedule, not just the current deficit.
- **Banking/QE:** new lending creates matching loan assets and deposits; repayments remove both; QE creates matching central-bank asset/liability and bank reserve entries; no automatic one-for-one GDP or CPI jump is asserted.
- **Policy/prices:** policy response uses the specified lag/smoothing/floor; output-gap, cost-push, and wage/expectations channels have separate tests; technology shifts potential output; a defined supply shock can produce lower output with higher inflation under baseline parameters.
- **Adjustment speeds:** response after one, several, and many quarters matches configured partial-adjustment limits; fast variables respond before slow labor/capital/housing stocks.
- **Pure transition:** stepping the same state/shocks/parameters twice returns equivalent results; the input state is unchanged; invalid state fails atomically.

### Scenario tests

Every agreed phenomenon gets one deterministic baseline scenario with:

- named initial conditions and shock;
- expected direction and sequence of key variables;
- an allowed quarter window for delayed effects;
- accounting checks at every quarter;
- explicit assumptions and a test that irrelevant/unconnected shocks do not falsely match.

Initial scenario coverage: technology/productivity increase; demand shock and output gap; cost-push shock; wage-price adjustment; rate cut under slack; crowding out under baseline policy; paradox of thrift; QE; euro depreciation/trade adjustment; external borrowing/debt valuation; public-debt interest/refinancing; stagflation; and housing-supply/credit shock. A single baseline is used; tests must not describe its contested results as universal.

### Renderer and application tests

- Metadata-to-view mapping displays correct units, sector, temporal role, relationship class, and lag.
- Search finds by label and focuses/selects the correct stable key.
- A selected calculation shows its inputs, outputs, equation/assumptions, and recent history.
- Advancing one quarter displays one completed transition; undo/history restores a consistent prior state.
- Scenario progress/highlights derive from actual period traces, not static graph topology alone.
- The sector map remains navigable at desktop and mobile widths; controls and labels do not overlap; relationship types are distinguishable without color alone.
- Stock-node values and size encodings match the underlying state and remain understandable without relying on size/color alone.
- No user-facing workflow can create arbitrary model variables or relationships.

### Quality gates

- `npm test`: all unit, invariant, and scenario tests pass.
- `npm run build`: TypeScript and production bundle pass.
- Browser integration checks cover the model map, search, period stepping, and scenario history before release.
- Every newly introduced behavioral parameter has unit/role documentation and at least one test that exercises its effect.
