# Design principles

- Prefer simplicity.
- Prefer fewer dependencies.
- Code readability matters.
- Prefer a functional coding style.

# Planning documents

- [PLAN.md](PLAN.md): staged redesign plan and session workflow.
- [STATE.md](STATE.md): current project baseline, stage, and active tasks.
- [DECISIONS.md](DECISIONS.md): recorded user input and unresolved design choices.
- [DOMAIN_SPEC.md](DOMAIN_SPEC.md): proposed economic domain, accounting rules, and timing.
- [AUDIT_AND_ARCHITECTURE.md](AUDIT_AND_ARCHITECTURE.md): legacy-model audit, proposed architecture, and test criteria.
- Keep this file as the feature backlog; update it as requirements are clarified and work is completed.

# Current state

- This is intended as an economics simulation. As for content, it should display accepted macro-economic theory.
- Allows the user to select a node, change its value, and watch changes to other nodes unfold one step at a time.
- Edges propagate the change in a source node to target nodes, either by incrementing or decrementing the target node... or by doing more complex calculations.
- While the node-edge model displays the current as-is state and interrelations, there is also the history tab on the right, where the development of the model is compared against a list of predefined scenarios.
- A basic model is already prepared

# Todo

1. as a user propagates changes through the model, compare the development with a list of pre-defined scenarios (those will be defined later, but will include things like "greek debt crisis", or "beautiful deleveraging"). If a certain development matches a scenario, highlight the relevant steps in the Log and label them with the scenario name.
2. we no longer allow adding nodes or edges - the model is too complicated and sensitive for that.
3. in addition to the simple increment/decrement edges, also allow for "calculating" edges, like calculating central bank policy from inflation-gap, calculating output-gap from labor-market vs goods-marked optimal labor-quantity. In fact, markets might be just a special case of such calculating edges, right? Decide for yourself if that would make sense.
4. keep a few (derived) global parameters on top of the screen: inflation, government budget, output-gap, and whatever else is appropriate. Those parameters might already be present as nodes.
5. allow for a search function: type in the node name, then center the view on the found node and select it.
6. The following phenomena should be accounted for in the model. decide for yourself if those should be modeled as markets, as chains of nodes or as predefined scenarios, each where appropriate.
   1. any already simulated phenomena, except where they are not correct as per textbook
   2. crowding out
   3. paradox of thrift
   4. quantitative easing
   5. central bank policy
   6. govt-bond market
   7. forex market
   8. trade deficit
   9. inflation
      1. cost push inflation
      2. wage-negotiation inflation
      3. demand pull inflation
   10. stagflation
   11. central bank: reducing interest is particularly beneficial when factories are running below potential, because then new orders will not increase prices, avoiding inflation.
   12. housing market - rent, house prices
7. Write unit tests for all those scenarios (and other well known ones)
8. Also account for:
   1. some changes happen faster than others; for instance, the labor market is usually slow.
9. In implementing this, feel free to completely overhaul the model-file (but keep the general structure of the renderer and state-manager)
