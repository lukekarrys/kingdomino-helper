#!/bin/sh
# Reproduces every claim.  Needs g++ and python3.  Takes about a minute.
set -e
g++ -O2 -o stageA stageA.cpp && g++ -O2 -o stageB stageB.cpp && g++ -O2 -o anneal anneal.cpp
echo "== 1. Ceiling for 5x5: best 'ideal' score of any 12 dominoes (expect Umax=128, nothing above)"
./stageA 12 127 2>&1 | head -2
./stageA 12 128 2>&1 | head -1
echo "== 2. Exhaustive layout search, 5x5: finds a real, legal board scoring 128"
./stageA 12 125 dump 2>/dev/null | sort -k34,34nr > sel5.txt
./stageB 5 125 < sel5.txt | tail -6
echo "== 3. Same, castle forced into the centre + full grid: exhausts all 7 hands that could beat 125 (expect 126)"
./stageB 5 125 center full < sel5.txt | tail -6
echo "== 4. Ceiling for 7x7 (24 dominoes): expect Umax=272"
./stageA 24 271 2>&1 | head -2
echo "== 5. Independent check of the saved boards"
python3 verify.py boards/*.txt
