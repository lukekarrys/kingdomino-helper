# The 48 Kingdomino dominoes, transcribed from the photo (matches the rule sheet's
# "Distribution of the 96 terrain squares"). (terrainA, crownsA, terrainB, crownsB, copies)
W, F, A, G, S, M = range(6)  # wheat, forest, water(A=aqua), grass, swamp, mine
NAMES = ["wheat", "forest", "water", "grass", "swamp", "mine"]
TYPES = [
    (W,0,W,0,2), (F,0,F,0,4), (A,0,A,0,3), (G,0,G,0,2), (S,0,S,0,1),
    (W,0,F,0,1), (W,0,A,0,1), (W,0,G,0,1), (W,0,S,0,1), (F,0,A,0,1), (F,0,G,0,1),
    (W,1,F,0,1), (W,1,A,0,1), (W,1,G,0,1), (W,1,S,0,1), (W,1,M,0,1),
    (F,1,W,0,4), (F,1,A,0,1), (F,1,G,0,1),
    (A,1,W,0,2), (A,1,F,0,4),
    (W,0,G,1,1), (A,0,G,1,1), (W,0,S,1,1), (G,0,S,1,1), (M,1,W,0,1),
    (W,0,G,2,1), (A,0,G,2,1), (W,0,S,2,1), (G,0,S,2,1), (M,2,W,0,1), (S,0,M,2,2), (W,0,M,3,1),
]
assert sum(t[4] for t in TYPES) == 48
# check against printed distribution
from collections import Counter
c = Counter()
for a,ca,b,cb,m in TYPES:
    c[(a,ca)] += m; c[(b,cb)] += m
assert c == Counter({(W,0):21,(W,1):5,(G,0):10,(G,1):2,(G,2):2,(A,0):12,(A,1):6,(F,0):16,(F,1):6,
                     (S,0):6,(S,1):2,(S,2):2,(M,0):1,(M,1):1,(M,2):3,(M,3):1}), c
