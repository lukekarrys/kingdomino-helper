# Best possible Kingdomino board

`./run.sh` reproduces everything in about a minute (needs g++ and python3).

- `tiles.h` / `tiles.py`: the 48 dominoes, checked against the rule sheet's distribution of 96 squares.
- `stageA.cpp`: the ceiling. For any hand of dominoes, pretend every terrain forms one region:
  score <= sum over terrains of (squares x crowns). Enumerates all hands that could beat a threshold.
- `stageB.cpp`: exhaustive layout search for a hand on an N x N grid, with the connection rule.
- `anneal.cpp`: finds a 7x7 layout (too big for exhaustive search; the ceiling proves it optimal).
- `verify.py`: independent checker for the boards in `boards/` (tiles exist, buildable, score).
- `render.js`: draws `boards.html`.
