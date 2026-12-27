# Domain Specification (Draft)

**Status:** Proposed baseline for review; not implementation authorization for unresolved choices.

## 1. Purpose and Scope

Model the euro area as one aggregate economy interacting with a rest-of-world sector. One step is one quarter. Parameters and units are illustrative; the application is an explanatory simulation, not a calibrated forecast.

Use a stock-flow-consistent core for quantities, balances, prices, and market calculations, while retaining explicit directional or semi-quantitative drivers such as technology shifts, confidence shocks, policy changes, and supply disruptions. A relationship can be qualitative without pretending its effect is a measured number; where it changes a quantitative variable, expose the illustrative strength and assumptions.

Aggregate households, firms, and institutions rather than simulating individual agents. Represent causal structure visually, but calculate state transitions with named relationships and market/behavior rules rather than generic plus/minus impulses.

## 2. Sectors and Boundaries

### Euro-area households

- **Stocks:** deposits, government-bond holdings, housing, mortgage/consumer debt, and net worth.
- **Flows:** labor and property income, distributed profits, transfers, taxes, consumption, housing purchases/rent, saving, and debt service.
- Consumption depends on disposable income, wealth, credit conditions, and confidence. These are behavioral assumptions, not accounting identities. The first baseline uses autonomous consumption plus a marginal propensity to consume times lagged real disposable income, with partial adjustment; wealth and credit effects are deferred.

### Euro-area non-financial firms

- **Stocks:** productive capital, inventories, deposits, loans, and net worth.
- **Flows:** output and sales, wages, intermediate inputs, taxes, profits, investment, borrowing, dividends, and inventory accumulation.
- Productive capacity depends on capital, labor, productivity/technology, and availability of critical inputs. Capacity does not instantly change when demand changes.

### Commercial banks

- **Stocks:** loans and bond holdings as assets; deposits, reserves, and equity as liabilities/capital.
- **Flows:** loan creation/repayment, interest receipts/payments, deposit creation, reserve settlement, bond purchases/sales, and losses/profits.
- Proposed minimal treatment: loans create matching bank assets and deposits create matching liabilities; credit availability responds to rates, borrower demand, risk, and capital/liquidity constraints. Exact endogenous-credit scope remains for user confirmation.

### Euro-area government

- **Stocks:** outstanding public debt, government deposits/financial assets, and (optionally) public capital.
- **Flows:** taxes, purchases, transfers, interest paid, and net bond issuance.
- Separate primary balance from interest costs. Taxes respond to taxable income/consumption/profits through illustrative tax rules; they do not rise mechanically just because the trade balance improves.

### Eurosystem / central bank

- **Stocks:** asset holdings (including government bonds), reserves, and currency liabilities.
- **Flows/policy variables:** policy rates, reserve remuneration, asset purchases/sales (QE), and liquidity operations.
- QE changes the composition and maturity of private/central-bank balance sheets. It may affect yields, risk premia, credit, and demand; it is not modeled as an automatic one-for-one increase in household spending or inflation.

### Rest of world

- **Stocks:** claims on euro-area sectors and euro-area claims on foreign sectors, with currency denomination tracked where relevant.
- **Flows:** exports, imports, cross-border income/transfers, and financial flows.
- Treat the rest of world as an aggregate counterpart, not a second fully modeled country.

### Housing market

- **Stocks:** housing stock and mortgage debt; housing assets are held by households/firms.
- **Flows:** construction, maintenance/depreciation, transactions, rent, and mortgage credit.
- Rents and house prices can move faster than the physical housing stock. Housing transactions transfer ownership; construction changes the stock.

## 3. Stocks, Flows, and Units

- **Stocks** are measured at a point in time, at quarter end: debt, deposits, loans, reserves, capital, inventories, housing, and bond holdings.
- **Flows** are measured over a quarter: output, income, consumption, taxes, exports/imports, investment, borrowing, and interest payments.
- **Rates** include policy/market interest rates and inflation. Store rates as decimal quarterly or annual rates with an explicit unit; do not mix them with money amounts.
- **Prices** are indices or currency amounts per unit; distinguish nominal values from real volumes.
- **Real quantities** use an explicitly selected base-price convention. Nominal flows equal real quantities times applicable prices where modeled.
- All monetary balance-sheet entries must be in EUR in the consolidated euro-area accounts. Preserve original currency denomination for external liabilities so exchange-rate revaluation is explicit.
- Parameters for behavioral equations and adjustment speeds are illustrative and labeled as such.

## 4. Accounting Identities and Invariants

These are constraints, not optional behavioral relationships.

### Output and expenditure

For consistent real-volume measures:

`GDP = household consumption + fixed investment + government purchases + inventory investment + exports - imports`

Equivalently, define total investment to include inventory investment and use `GDP = C + I + G + X - M`. Do not subtract imports a second time if an expenditure component already excludes imported content. Keep taxes/transfers separate from government purchases: transfers affect private disposable income but are not direct GDP purchases.

Production, expenditure, and income measures of GDP must reconcile within the model's stated treatment of taxes, depreciation, and statistical discrepancy.

### Sector balances and financial stocks

- For every financial instrument, one sector's asset is another sector's liability. Aggregate counterpart positions must reconcile.
- A sector's net lending/borrowing is its income less expenditure and net capital formation under the selected accounting boundary. Across all sectors, net lending sums to zero, including the rest of world.
- National saving less total investment equals the current account under consistent definitions.
- Government bonds held by households, banks, the central bank, and the rest of world sum to the corresponding outstanding government liability.
- Loans are bank assets and borrower liabilities; deposits are holder assets and bank liabilities; reserves are bank assets and central-bank liabilities.

### Public budget and debt

Define the primary balance as `tax revenue - nominal government purchases - transfers`. Define the overall deficit as `nominal government purchases + transfers + interest paid - tax revenue` (positive means borrowing required). In the current single-good slice, nominal government purchases use the CPI index relative to base 100 and an illustrative base price of EUR 1 per real-good unit. Interest is an annual effective rate applied quarterly to opening public debt valued in EUR using the selected FX quote.

The initial financing rule uses treasury deposits before issuing debt: `EUR bond issuance = max(overall deficit - opening treasury deposits, 0)`. Positive budget surpluses accumulate as treasury deposits; debt repayment is not yet modeled. New EUR issuance is provisionally assigned to households and funded by reducing their deposits. Public debt and household bond holdings update together, with the stock identity `change in public debt = overall deficit + change in treasury deposits`, ignoring other stock-flow adjustments.

Fiscal settlement now posts household taxes and bond purchases against household deposits and bank reserves; government purchases credit firm deposits; transfers credit household deposits; and interest is credited by existing bond holder. Government deposits match a central-bank liability. Payments to/from non-central-bank accounts move commercial-bank reserves with the corresponding central-bank reserve liability. Interest on central-bank-held bonds increases central-bank equity and its government counterpart; bank-held bond interest increases bank equity. This replaces the equity plug for treasury cash movements.

Household-only bond placement remains an interim, non-market-clearing rule. Household consumption, fixed investment, exports, and imports are not yet settled through deposits, reserves, and external accounts, so the full sector-wide flow-of-funds closure remains incomplete. Replace the holder rule in the bond-market slice and settle the remaining expenditure/external flows as those features are added.

`public debt at quarter end = public debt at quarter start + overall deficit + change in treasury deposits`

If such adjustments are later modeled, display them explicitly rather than hiding them in the deficit.

### External accounts

Define the **trade balance** as `exports - imports`; a trade deficit is therefore negative trade balance, or equivalently `imports - exports > 0`. The current account adds net primary income and net transfers to the trade balance. The rest-of-world net financial position changes with current-account flows plus separately identified valuation changes.

## 5. FX and Trade Conventions

### Exchange-rate quote

Use `q = foreign-currency units per EUR 1`.

- `q` falling means euro depreciation: one euro buys fewer units of foreign currency.
- `q` rising means euro appreciation.
- Higher demand for euros raises `q`, all else equal; lower demand lowers `q`.
- This replaces the old graph's inconsistent quote/sign combination. Scenario labels and UI text must always include the quote convention.

### Price conversion and competitiveness

- A foreign good priced at `P*` foreign-currency units costs `P*/q` euros before tariffs, margins, and pass-through. A lower `q` therefore raises its euro price.
- A euro-area good priced at `P` euros costs `q*P` in foreign currency. A lower `q` therefore lowers its foreign-currency price if the euro price is sticky.
- Export/import volumes respond with delays and elasticities; the exchange rate does not change trade volumes one-for-one in the same instant. The baseline includes a short-run contract/quantity lag that can produce a J-curve-like response.

### FX market drivers

Model euro demand/supply from trade and financial flows. As a first illustrative rule, demand for euros increases with foreign demand for euro-area exports and foreign purchases of euro assets; supply of euros increases with euro-area imports and euro-area purchases of foreign assets. Relative expected returns/risk can shift financial flows. A market-clearing or bounded adjustment calculation determines `q`; the chosen sign must satisfy the quote convention above.

### Imports, domestic supply, and GDP

- Final imports are foreign production consumed/invested in the euro area. They are subtracted in the GDP identity to remove foreign production; their increase does not mechanically destroy domestic productive capacity.
- Imported intermediate inputs are different: a shortage or higher cost can restrict euro-area firms' production and raise costs. Model this separately through input availability/cost and capacity/price-setting rules.
- Current single-good settlement is intentionally coarser: household consumption is paid to domestic firms, while aggregate imports are paid by firms to the rest of world and exports are paid by the rest of world to firms. It does not yet allocate imported content among household, investment, and government purchases or apply FX-specific import prices.
- A falling euro can raise import prices while improving export competitiveness, but net exports, GDP, and inflation depend on volume responses, contract lags, import content, and demand. No universal immediate sign is assumed for every scenario.
- Higher exports can raise domestic output/income and, with tax-base rules and lags, tax receipts. A smaller trade deficit does not directly create tax revenue by accounting identity.

## 6. Inflation, Capacity, and Policy Relationships

- Keep an output-gap measure: `(real GDP - potential GDP) / potential GDP`, with units/percent shown explicitly.
- Potential output is determined by productive capital, labor availability, productivity/technology, and critical inputs. Technology improvements shift productive capacity/supply; they are represented even when their size is a qualitative or illustrative shock.
- For the first illustrative production slice, use a Cobb-Douglas function: `potential output = productivity * capital^capitalShare * laborForce^(1-capitalShare)`. Current employed capacity uses employment in place of labor force. This is a transparent baseline choice, not a claim that the functional form is uniquely correct.
- Close the capital stock with `ending productive capital = opening capital * (1 - quarterly depreciation rate) + real fixed investment`. Fixed investment is an intra-firm purchase at the aggregate-sector level, so it has no net firm-deposit effect in this slice.
- Desired employment is the labor required for output targeted at the lesser of net demand and potential output, bounded by labor force. Employment partially adjusts toward that target each quarter; actual output capacity is recalculated from current employment, and output separately adjusts toward the lesser of net demand and current capacity.
- Inventory investment is the residual `output - (consumption + fixed investment + government purchases + exports - imports)`, so production and expenditure GDP reconcile. A quarter is rejected if satisfying planned demand would require inventories below zero (apart from floating-point noise within tolerance).
- Separate demand-pull pressure (positive output gap), cost-push pressure (energy/import/intermediate costs and markups), and wage/price-setting pressure (labor tightness, productivity, expectations, and contracts). They may interact; these are model mechanisms, not mutually exclusive labels.
- Define quarterly inflation from the selected price index. Annualized inflation, if displayed, is a derived indicator; identify it as annualized rather than confusing it with quarter-on-quarter inflation.
- The initial wage rule targets nominal wage growth at expected quarterly inflation plus an illustrative employment-pressure term: `expected inflation + pressure coefficient * (employment rate - target employment rate)`. Nominal wages partially adjust toward that target each quarter.
- Treat nominal wage as EUR per employed worker per quarter; labor income is nominal wage times employment. Real wage is nominal wage deflated by the CPI index (base 100). The initial disposable-income calculation is labor income plus non-labor income and transfers, less a flat tax on labor and non-labor income; transfers are untaxed in this simplified slice.
- Until the price feature slice is implemented, CPI and expected inflation are explicit quarter inputs/parameters. Household income taxes feed current-quarter government revenue and budget balances; taxes, purchases, transfers, consumption, wage/non-labor income, trade payments, issuance, and holder interest now post to the modeled deposit/reserve accounts.
- A central-bank baseline rule may respond to lagged inflation relative to target and the output gap, with interest-rate smoothing and a lower bound. Lower rates when there is substantial slack can raise output with less near-term price pressure than when capacity is tight; size and timing remain parameter-dependent.
- Wages, prices, and employment adjust gradually. A supply shock can therefore create stagflation (higher inflation with lower output) without assuming every inflation episode has the same cause.

## 7. Debt, Bonds, and Inflation

- Track public debt as a nominal stock and identify its holder (domestic or rest of world) separately from its denomination (EUR or foreign currency). Foreign ownership does not itself make euro-denominated debt foreign-currency debt.
- Higher bond demand tends to raise bond prices and lower yields; increased issuance/supply tends to put downward pressure on prices and upward pressure on yields, all else equal. Market outcomes depend on both sides and central-bank purchases.
- Interest expense is a flow based on debt outstanding and applicable effective interest rates, with refinancing lags; it is not simply current-quarter deficit multiplied by the current bond yield.
- Inflation reduces the real value of outstanding fixed nominal EUR debt. It does not reduce its nominal face value. For foreign-currency-denominated debt, euro depreciation raises the EUR value of the liability and may offset or exceed the inflation benefit.
- QE operates through asset holdings/reserves and financial conditions; it may affect bond yields and credit but should not be represented as a direct accounting reduction in government debt.

## 8. Adjustment Speeds and Quarterly Timing

Use a distinct adjustment parameter per mechanism. Initial ranges below are illustrative planning values, not empirical estimates or permanent constants.

| Mechanism                                           | Proposed response speed                                  | Notes                                                                                                           |
| --------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| FX and traded bond prices/yields                    | Fast; may update within the quarter                      | Clear/adjust financial prices using available lagged information; avoid unbounded jumps.                        |
| Consumption, export/import volumes, and firm output | Partial response over 1-4 quarters                       | Expectations, contracts, inventories, and credit cause delays.                                                  |
| Goods prices and imported-cost pass-through         | Partial response over 1-4 quarters                       | Separate cost shocks from demand pressure; pass-through is not necessarily complete.                            |
| Employment, wages, and labor-market matching        | Slow; roughly 2-8 quarters                               | Avoid making labor supply/employment jump fully in one step.                                                    |
| Policy rate                                         | Can change each quarter, responding to lagged indicators | Include smoothing and policy/decision lags.                                                                     |
| Capital and housing stock                           | Slow; several quarters to multiple years                 | Investment/construction flows change capacity/stock gradually.                                                  |
| Technology/productivity trend                       | Slow baseline, with explicit discrete shocks allowed     | A technology shock can shift potential output immediately in the model while adoption/realization may phase in. |

Proposed non-circular quarterly order:

1. Read start-of-quarter stocks, lagged prices, expectations, and policy settings.
2. Apply exogenous shocks and compute policy/financial conditions from lagged information.
3. Update FX and bond prices using current financial drivers and lagged trade/issuance information.
4. Compute planned consumption, investment, government purchases, exports, and imports using prices, rates, income, and lags.
5. Let production/output and inventories adjust subject to capacity and input constraints; reconcile the expenditure identity.
6. Update wages, goods prices, rents, taxes, interest flows, and transfers according to their adjustment rules.
7. Close the quarter: update debt, deposits, loans, reserves, capital, housing, inventories, and external positions; enforce accounting invariants.
8. Derive indicators, scenario matches, and user-facing history from the completed state.

The order is a starting convention. If a feature requires simultaneous clearing, specify a deterministic solver and convergence/failure behavior instead of introducing implicit cycles.

## 9. Backlog Phenomena Mapped to the Domain

- **Crowding out:** deficit/issuance may raise real borrowing costs and reduce private investment, conditional on the single baseline's monetary response, slack, credit conditions, and bond demand. State those assumptions; do not add an alternate policy regime to the initial model.
- **Paradox of thrift:** higher desired household saving reduces consumption; with sticky prices/output adjustment, income may fall so aggregate realized saving need not rise as intended.
- **QE:** central-bank asset purchase/reserve creation, portfolio-balance/yield channel, and possible credit/demand response. The response is conditional, not guaranteed.
- **Central-bank policy:** explicit target, lagged inflation/output-gap rule, smoothing, and lower bound; keep policy assumptions inspectable.
- **Government bonds:** issuance, holders, market price/yield, refinancing, and interest cost on outstanding debt.
- **FX and trade:** quote convention, import/export prices and volumes, current account, external positions, financial flows, and valuation effects.
- **Inflation:** demand, cost, and wage/expectations channels; show contribution or causal history where feasible.
- **Stagflation:** supply shock lowers capacity/output while raising costs/prices.
- **Rate cuts with slack:** under the single baseline rule, test otherwise comparable starting states with different output gaps; test relative outcomes rather than claim no inflation.
- **Housing:** housing stock/construction, rents, prices, mortgage credit, and household cash-flow/wealth channels.

## 10. Proposed Acceptance Invariants and Scenario Checks

- Every financial asset/liability counterpart and public-debt holder position reconciles.
- The expenditure GDP identity and sector-balance identity hold after every completed quarter within declared numeric tolerance.
- A technology/productivity improvement raises potential productive capacity, all else equal.
- Under the selected FX quote, lower euro demand lowers `q`; lower `q` makes imported goods more expensive in euros and euro-area exports cheaper in foreign currency, holding local prices fixed.
- Higher inflation reduces the real value of fixed nominal EUR debt while leaving its nominal face value unchanged; depreciation raises the EUR value of foreign-currency debt.
- A positive output gap raises demand-side inflation pressure relative to an otherwise identical negative-gap case; no claim is made that total inflation must rise if other channels offset it.
- Labor, wage, housing-stock, and capital responses respect their configured lags.
- Scenarios test directions, timing, and accounting under the single selected baseline and state its parameter assumptions. Do not present a baseline result as universal when the mechanism is assumption-sensitive.

## 11. Confirmed Scope Decisions

- Use aggregate sectors rather than individual agents.
- Include minimal endogenous bank lending/deposit creation and balance-sheet constraints.
- Track public debt by holder (domestic/rest of world) and currency denomination (EUR/foreign currency).
- Use a single transparent baseline for contested outcomes. Make assumptions visible and avoid implying that the baseline result is universal; alternative regimes are outside the initial scope unless requested later.

## 12. Source Basis (Proposed)

The current prototype is not drawn from one named economics text, and its illustrative equations have not yet been mapped to citations. Use the following as a source hierarchy for the next model stages:

- **Accounting definitions:** European System of Accounts (ESA 2010) for euro-area sector and national-account conventions, cross-checked against the UN System of National Accounts.
- **Stock-flow consistency:** Wynne Godley and Marc Lavoie, _Monetary Economics: An Integrated Approach to Credit, Money, Income, Production and Wealth_ (2007), for sector balance sheets, financial counterpart positions, and flow-of-funds discipline.
- **Behavioral macro baseline:** a standard macro text such as Olivier Blanchard, _Macroeconomics_, for conventional output, consumption, labor, inflation, and policy mechanisms.
- **Open-economy mechanisms:** Krugman, Obstfeld, and Melitz, _International Economics: Theory and Policy_, for exchange-rate quotes, currency markets, and trade channels.

These references are proposed anchors, not claims that every current formula comes from those works. Record equation-level assumptions and citations when each feature is specified.
