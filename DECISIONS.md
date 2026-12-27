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

## Open Decisions

### Theory and Scenario Boundaries

Should scenarios show one specified textbook mechanism under stated assumptions, or compare multiple schools/policy responses when outcomes are contested? Recommended: keep a transparent baseline and label alternative assumptions rather than claiming one universal prediction.

## User Input Log

### 2026-12-27: Redesign request

- User requested a clean rebuild in iterative planning, execution, and testing stages across sessions.
- User requested persistent Markdown files for plan, current state, todos, and user input.
- Asked to consult `TODO.md` and ask for design decisions where needed.

### 2026-12-27: Initial model decisions

- User approved a stock-flow model if qualitative and semi-quantitative drivers remain represented, explicitly citing technology increasing goods supply.
- Selected euro area plus rest of world, quarterly steps, and illustrative rather than calibrated parameters.
- Selected foreign-currency units per EUR 1 as the FX quote; encode the resulting depreciation/export signs in the new model.
