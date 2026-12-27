# User Input and Design Decisions

Record decisions here with date, status, and consequences. Open questions are not implementation authorization; ask before committing to a materially different interpretation.

## Confirmed Direction

- The project is an economics simulation intended to display accepted macroeconomic mechanisms.
- The model may be substantially overhauled; retain the general renderer and state-manager structure where practical.
- Users should not add arbitrary nodes or edges; the model is curated because its relationships are sensitive.
- Relationships may include calculations, and markets may be one kind of calculation rather than a separate primitive.
- The simulation should include predefined scenarios, tests, top-level derived indicators, search/focus, and different adjustment speeds.
- The backlog names crowding out, paradox of thrift, QE, central-bank policy, government bonds, FX, trade deficits, multiple kinds of inflation, stagflation, output-gap-sensitive policy, and housing.
- For the earlier government-bond request, the user approved exploring this representation: exchange-rate-driven bond demand; deficit-driven bond supply; bond-market price/yield effects; and deficit-interest payments. Reassess in the domain specification.
- Use a stock-flow macro model, provided it preserves non- or semi-quantitative mechanisms already represented, such as technology increasing goods supply. Keep such drivers as explicit directional relationships or shocks alongside quantitative state and market calculations.
- Model the euro area interacting with a rest-of-world sector.
- Use quarterly simulation steps.
- Use illustrative units and parameters in the first version, without presenting it as a calibrated forecasting model.
- Quote the exchange rate as foreign-currency units per EUR 1. A lower quote means euro depreciation; lower demand for euros should lower the quote and may raise exports.
- Use aggregate sectors rather than individual agents.
- Include minimal endogenous bank lending/deposit creation and balance-sheet constraints.
- Track public debt by holder (domestic/rest of world) and denomination (EUR/foreign currency).
- Use one transparent baseline for contested outcomes. State assumptions and avoid presenting results as universal; alternate regimes are out of scope unless requested.
- The renderer may be substantially redesigned where it better communicates sectors, stocks/flows, equations, units, and timing.
- Retain nodes and edges as the visual representation of dependencies. Stock nodes should also display stock magnitudes; the exact visual design is open and must be discussed with the user when the UI stage begins.

## Open Decisions

No unresolved decisions from the initial domain-specification review.

## User Input Log

### 2026-12-27: Redesign request

- User requested a clean rebuild in iterative planning, execution, and testing stages across sessions.
- User requested persistent Markdown files for plan, current state, todos, and user input.
- Asked to consult `TODO.md` and ask for design decisions where needed.

### 2026-12-27: Initial model decisions

- User approved a stock-flow model if qualitative and semi-quantitative drivers remain represented, explicitly citing technology increasing goods supply.
- Selected euro area plus rest of world, quarterly steps, and illustrative rather than calibrated parameters.
- Selected foreign-currency units per EUR 1 as the FX quote; encode the resulting depreciation/export signs in the new model.

### 2026-12-27: Domain specification review

- Confirmed aggregate sectors, minimal endogenous bank credit/deposit creation, and public debt tracked by holder and currency denomination.
- Selected one transparent baseline for contested outcomes; assumptions should be explicit and baseline conclusions should not be presented as universal.

### 2026-12-27: Audit and architecture planning

- User authorized extensive graph-renderer changes where they improve illustration of the model.
- Proposed architecture and test criteria are documented in `AUDIT_AND_ARCHITECTURE.md`; user review is required before implementation.

### 2026-12-27: Simulation core stage

- User approved moving on from the architecture proposal to the next stage.
- First implementation slice is deliberately isolated from the legacy UI: quarterly production adjustment, inventory stock-flow, and GDP identity.

### 2026-12-28: Household/fiscal and future UI direction

- User asked to continue with household consumption and fiscal-budget flows.
- User prefers keeping nodes and edges for dependencies while showing stock sizes/magnitudes on stock nodes.
- At the UI stage, ask the user for design decisions again before implementing the renderer redesign.

### 2026-12-28: Model source question

- User asked which economic text informs the model. The current prototype has no single source text or equation-level citations; proposed accounting, stock-flow, macro-behavior, and open-economy references are listed in `DOMAIN_SPEC.md` for review.
