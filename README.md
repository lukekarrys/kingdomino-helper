# Kingdomino helper

A phone web app that advises one player during a game of Kingdomino. It runs entirely in the browser: nothing is uploaded.

On your turn: snap the line of dominoes, correct anything it misread, and it shows where to place the domino you hold and which one to pick.

Assumes 3 or 4 players, a 5×5 kingdom, and both bonus variants (castle in the middle +10, full grid +5).

- `index.html`: the app.
- `engine.js`: tiles, photo reading, rules, scoring and the strategy.
- `test/sim.js`: plays simulated games to measure the strategy (`node test/sim.js`).
- `solver/`: the proof that 128 is the best possible 5×5 score (`cd solver && ./run.sh`).
