// For each domino selection read from stdin (output of `stageA K X dump`), exhaustively search every
// way of laying (any subset of) those dominoes into an N x N grid and report the best legal score.
// Search: fill cells in reading order; each cell is either left empty (castle/hole) or is the first
// cell of a domino going right or down.  Prune with an admissible bound:
//   closed regions (no undecided neighbour) score as-is; for each terrain all still-open squares and
//   crowns plus those of all unused dominoes are assumed to merge into ONE region, limited by free cells.
#include <bits/stdc++.h>
#include "tiles.h"
using namespace std;
int N, NC;
int terr[64], crn[64], dom[64];      // -2 undecided, -1 empty
int remCnt[64], remSq[NT], remCr[NT];
int best, bestTerr[64], bestCrn[64], bestDom[64], bestCastle;
long long nodes;
bool requireCenter = false;          // only accept castle in the centre (Middle Kingdom)
bool requireFull = false;            // only accept a full grid (Harmony)

int evalBound(int freeCells, bool final_) {
    static int stk[64]; bool seen[64] = {0};
    int total = 0, oSq[NT] = {0}, oCr[NT] = {0};
    for (int s = 0; s < NC; s++) {
        if (seen[s] || terr[s] < 0) continue;
        int t = terr[s], sp = 0, sz = 0, cr = 0; bool open = false;
        stk[sp++] = s; seen[s] = true;
        while (sp) {
            int c = stk[--sp]; sz++; cr += crn[c];
            int r = c / N, q = c % N;
            int nb[4] = { r > 0 ? c - N : -1, r < N - 1 ? c + N : -1, q > 0 ? c - 1 : -1, q < N - 1 ? c + 1 : -1 };
            for (int k = 0; k < 4; k++) { int n = nb[k]; if (n < 0) continue;
                if (terr[n] == -2) open = true;
                else if (terr[n] == t && !seen[n]) { seen[n] = true; stk[sp++] = n; } }
        }
        if (open) { oSq[t] += sz; oCr[t] += cr; } else total += sz * cr;
    }
    if (final_) return total;
    int w[NT], ord[NT];
    for (int t = 0; t < NT; t++) { w[t] = oCr[t] + remCr[t]; total += oSq[t] * w[t]; ord[t] = t; }
    sort(ord, ord + NT, [&](int a, int b) { return w[a] > w[b]; });
    int left = freeCells;
    for (int k = 0; k < NT && left > 0; k++) { int t = ord[k]; int a = min(remSq[t], left); total += a * w[t]; left -= a; }
    return total;
}
// Connection rule: every domino must be reachable from the castle, where a domino is "placed" if it
// touches the castle or shares a same-terrain edge with an already placed domino.
bool legalWithCastle(int castle) {
    bool ok[64] = {0}; bool changed = true; int nd = 0;
    for (int c = 0; c < NC; c++) nd = max(nd, dom[c] + 1);
    auto adj = [&](int c, int k) { int r = c / N, q = c % N;
        switch (k) { case 0: return r > 0 ? c - N : -1; case 1: return r < N - 1 ? c + N : -1; case 2: return q > 0 ? c - 1 : -1; default: return q < N - 1 ? c + 1 : -1; } };
    while (changed) { changed = false;
        for (int c = 0; c < NC; c++) { if (dom[c] < 0 || ok[dom[c]]) continue;
            for (int k = 0; k < 4; k++) { int n = adj(c, k); if (n < 0) continue;
                if (n == castle || (dom[n] >= 0 && dom[n] != dom[c] && ok[dom[n]] && terr[n] == terr[c])) { ok[dom[c]] = true; changed = true; break; } } } }
    for (int c = 0; c < NC; c++) if (dom[c] >= 0 && !ok[dom[c]]) return false;
    return true;
}
int findCastle() {
    if (requireCenter) { int c = NC / 2; return (terr[c] == -1 && legalWithCastle(c)) ? c : -1; }
    for (int c = 0; c < NC; c++) if (terr[c] == -1 && legalWithCastle(c)) return c;
    return -1;
}
void dfs(int cell, int freeCells, int nd, int empties) {
    nodes++;
    while (cell < NC && terr[cell] != -2) cell++;
    if (cell == NC) {
        int sc = evalBound(0, true);
        if (sc > best) { int cs = findCastle(); if (cs >= 0) { best = sc; bestCastle = cs;
            memcpy(bestTerr, terr, sizeof terr); memcpy(bestCrn, crn, sizeof crn); memcpy(bestDom, dom, sizeof dom); } }
        return;
    }
    if (evalBound(freeCells, false) <= best) return;
    for (int dir = 0; dir < 2; dir++) {
        int other = dir == 0 ? ((cell % N < N - 1) ? cell + 1 : -1) : (cell / N < N - 1 ? cell + N : -1);
        if (other < 0 || terr[other] != -2) continue;
        for (int i = 0; i < NTYPES; i++) { if (!remCnt[i]) continue; const Type& ty = TYPES[i];
            bool sym = ty.ta == ty.tb && ty.ca == ty.cb;
            for (int o = 0; o < (sym ? 1 : 2); o++) {
                int c1 = o ? other : cell, c2 = o ? cell : other;
                terr[c1] = ty.ta; crn[c1] = ty.ca; terr[c2] = ty.tb; crn[c2] = ty.cb; dom[c1] = dom[c2] = nd;
                remCnt[i]--; remSq[ty.ta]--; remSq[ty.tb]--; remCr[ty.ta] -= ty.ca; remCr[ty.tb] -= ty.cb;
                dfs(cell + 1, freeCells - 2, nd + 1, empties);
                remCnt[i]++; remSq[ty.ta]++; remSq[ty.tb]++; remCr[ty.ta] += ty.ca; remCr[ty.tb] += ty.cb;
                terr[c1] = terr[c2] = -2; crn[c1] = crn[c2] = 0; dom[c1] = dom[c2] = -1;
            } }
    }
    if (!(requireFull && empties >= 1) && !(requireFull && requireCenter)) {
        terr[cell] = -1; dfs(cell + 1, freeCells - 1, nd, empties + 1); terr[cell] = -2;   // leave empty
    }
}
void printBest() {
    for (int r = 0; r < N; r++) { for (int q = 0; q < N; q++) { int c = r * N + q;
            if (c == bestCastle) printf(" [C] "); else if (bestTerr[c] < 0) printf("  .  ");
            else printf(" %c%d%c%c", TCHAR[bestTerr[c]], bestCrn[c],
                        (q < N - 1 && bestDom[c] == bestDom[c + 1]) ? '=' : ' ', (r < N - 1 && bestDom[c] == bestDom[c + N]) ? 'v' : ' '); }
        printf("\n"); }
}
int main(int argc, char** argv) {
    N = atoi(argv[1]); NC = N * N; int floor_ = atoi(argv[2]);   // only scores > floor_ are searched for
    for (int i = 3; i < argc; i++) { if (!strcmp(argv[i], "center")) requireCenter = true; if (!strcmp(argv[i], "full")) requireFull = true; }
    best = floor_; string line; int idx = 0; long long tot = 0;
    while (getline(cin, line)) {
        istringstream is(line); int u;
        memset(remSq, 0, sizeof remSq); memset(remCr, 0, sizeof remCr);
        for (int i = 0; i < NTYPES; i++) { is >> remCnt[i]; const Type& ty = TYPES[i];
            remSq[ty.ta] += remCnt[i]; remSq[ty.tb] += remCnt[i]; remCr[ty.ta] += remCnt[i] * ty.ca; remCr[ty.tb] += remCnt[i] * ty.cb; }
        is >> u;
        if (u <= best) { idx++; continue; }
        for (int c = 0; c < NC; c++) { terr[c] = -2; crn[c] = 0; dom[c] = -1; }
        int before = best; nodes = 0;
        if (requireCenter) { terr[NC / 2] = -1; dfs(0, NC - 1, 0, requireFull ? 1 : 0); }   // castle fixed in the centre
        else dfs(0, NC, 0, 0);
        tot += nodes;
        printf("selection %d: ideal U=%d  -> %s (nodes %lld) best so far %d\n", idx, u, best > before ? "IMPROVED" : "nothing better", nodes, best);
        if (best > before) printBest();
        fflush(stdout); idx++;
    }
    printf("FINAL best=%d (searched for > %d), total nodes %lld\n", best, floor_, tot);
    if (best > floor_) printBest();
}
