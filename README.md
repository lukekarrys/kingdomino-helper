# Kingdomino helper

A phone web app that advises one player during a game of Kingdomino. It runs entirely in the browser: nothing is uploaded.

On your turn: snap the line of dominoes, correct anything it misread, and it shows where to place the domino you hold and which one to pick.

Assumes 3 or 4 players, a 5×5 kingdom, and both bonus variants (castle in the middle +10, full grid +5).

- `index.html`: the app.
- `engine.js`: tiles, photo reading, rules, scoring and the strategy.
- `test/arena.js`: full 4-player games with real turn order; seat 0 plays the agent under test against three opponents (`node test/par.js sim v6 25` runs it on 16 cores). `test/baseline-engine.js` is the first play-test strategy, kept as the yardstick.
- `test/tune.js`: tunes the evaluation weights by self-play.
- `test/sim.js`: older single-player simulation.

## Strategy

Each turn it shortlists moves with a one-domino look-ahead, then plays the rest of the game out many times from the dominoes not yet seen (modelling that the position of your pick decides when you choose next round) and takes the best average final score. The last pick and last placement are searched exactly.

Seat 0 against three copies of the first play-test strategy, 4 players, both bonuses:

| Seat 0 plays | Avg score | Win rate |
|---|---|---|
| most crowns, best immediate score | 33.6 | 1.5% |
| **Easy**: one-domino look-ahead on points only, no bonus planning | 45.7 | 10% |
| first play-test version | 56 | 25% |
| **Medium**: one-domino look-ahead, tuned evaluation | 59.2 | 32% |
| **Hard**: look-ahead simulation and exact endgame | 70.0 | 64% |
