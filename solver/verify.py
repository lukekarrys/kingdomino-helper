#!/usr/bin/env python3
"""Independent checker (shares no code with the C++ search).  For each board file it checks:
  * the dominoes used really exist in the box (no tile used more often than it exists),
  * every domino obeys the connection rule (touches the castle, or matches terrain with a
    domino placed before it) -- i.e. the board can actually be built,
  * then scores it by the rulebook: for each connected region, squares x crowns.
Board format: 5 chars per cell: terrain letter (W wheat, F forest, A water, G grass, S swamp,
M mine), crowns, '=' if joined to the cell on the right, 'v' if joined to the cell below."""
import sys
from collections import Counter
from tiles import TYPES
L = "WFAGSM"
BOX = Counter()
for a, ca, b, cb, m in TYPES:
    BOX[frozenset([(a, ca, 0), (b, cb, 1)]) if (a, ca) == (b, cb) else frozenset([(a, ca), (b, cb)])] += m

def check(path):
    rows = [l.rstrip("\n") for l in open(path) if l.strip()]
    n = len(rows); cell = {}; castle = None; joins = []
    for r, line in enumerate(rows):
        line = line.ljust(5 * n)
        for c in range(n):
            s = line[5 * c:5 * c + 5]
            if "[C]" in s: castle = (r, c); continue
            cell[(r, c)] = (L.index(s[1]), int(s[2]))
            if s[3] == "=": joins.append(((r, c), (r, c + 1)))
            if s[4] == "v": joins.append(((r, c), (r + 1, c)))
    assert castle and len(cell) == 2 * len(joins) and len({x for j in joins for x in j}) == len(cell), "bad tiling"
    used = Counter()
    for p, q in joins:
        a, b = cell[p], cell[q]
        used[frozenset([(*a, 0), (*b, 1)]) if a == b else frozenset([a, b])] += 1
    for k, v in used.items(): assert v <= BOX[k], f"tile {set(k)} used {v}x but box has {BOX[k]}"
    dom = {}
    for i, (p, q) in enumerate(joins): dom[p] = dom[q] = i
    nb = lambda p: [(p[0] + d, p[1] + e) for d, e in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    placed = set(); order = []; grew = True
    while grew:
        grew = False
        for i, pq in enumerate(joins):
            if i in placed: continue
            if any(x == castle or (x in cell and dom[x] in placed and cell[x][0] == cell[p][0]) for p in pq for x in nb(p)):
                placed.add(i); order.append(i); grew = True
    assert len(placed) == len(joins), "some domino can never be legally placed"
    seen = set(); total = 0; parts = []
    for p in cell:
        if p in seen: continue
        stack = [p]; seen.add(p); size = crowns = 0
        while stack:
            x = stack.pop(); size += 1; crowns += cell[x][1]
            for y in nb(x):
                if y in cell and y not in seen and cell[y][0] == cell[p][0]: seen.add(y); stack.append(y)
        total += size * crowns
        if crowns: parts.append(f"{['wheat','forest','water','grass','swamp','mine'][cell[p][0]]} {size}x{crowns}={size*crowns}")
    centred = castle == (n // 2, n // 2); full = len(cell) == n * n - 1
    print(f"{path}: {n}x{n}, {len(joins)} dominoes, all tiles exist, buildable: yes")
    print(f"   {' + '.join(parts)}  =>  SCORE {total}"
          f"   (castle centred: {'yes +10' if centred else 'no'}, full grid: {'yes +5' if full else 'no'}"
          f" -> {total + 10 * centred + 5 * full} with both bonus variants)")

for p in sys.argv[1:]: check(p)
