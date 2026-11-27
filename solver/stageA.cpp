// Enumerate every selection of K dominoes whose "ideal" score U (each terrain forms ONE region)
// exceeds X.  U(sel) = sum_T squares_T * crowns_T  is an upper bound on any layout of sel.
#include <bits/stdc++.h>
#include "tiles.h"
using namespace std;
int K, X; long long cnt = 0, nodes = 0; int umax = 0; map<int,long long> hist;
int sel[64];
int topC[64][32][NT], avail[64][NT];
bool dump;
int bound(int i, int r, const int* Asq, const int* Cc) {
    int w[NT], cap[NT], b = 0, order[NT];
    for (int t = 0; t < NT; t++) { w[t] = Cc[t] + topC[i][r][t]; cap[t] = avail[i][t]; b += Asq[t] * w[t]; order[t] = t; }
    sort(order, order + NT, [&](int x, int y) { return w[x] > w[y]; });
    int left = 2 * r;
    for (int k = 0; k < NT && left > 0; k++) { int t = order[k]; int a = min(cap[t], left); b += a * w[t]; left -= a; }
    return b;
}
void dfs(int i, int r, int* Asq, int* Cc) {
    nodes++;
    if (r == 0) {
        int u = 0; for (int t = 0; t < NT; t++) u += Asq[t] * Cc[t];
        if (u > X) { cnt++; hist[u]++; umax = max(umax, u);
            if (dump) { for (int j = 0; j < NTYPES; j++) printf("%d ", j < i ? sel[j] : 0); printf("%d\n", u); } }
        return;
    }
    if (i == NTYPES) return;
    if (bound(i, r, Asq, Cc) <= X) return;
    const Type& ty = TYPES[i];
    for (int c = min(ty.mult, r); c >= 0; c--) {
        sel[i] = c;
        Asq[ty.ta] += c; Asq[ty.tb] += c; Cc[ty.ta] += c * ty.ca; Cc[ty.tb] += c * ty.cb;
        dfs(i + 1, r - c, Asq, Cc);
        Asq[ty.ta] -= c; Asq[ty.tb] -= c; Cc[ty.ta] -= c * ty.ca; Cc[ty.tb] -= c * ty.cb;
    }
    sel[i] = 0;
}
int main(int argc, char** argv) {
    K = atoi(argv[1]); X = atoi(argv[2]); dump = argc > 3;
    for (int i = 0; i <= NTYPES; i++) {
        vector<int> cr[NT]; for (int t = 0; t < NT; t++) avail[i][t] = 0;
        for (int j = i; j < NTYPES; j++) for (int m = 0; m < TYPES[j].mult; m++) {
            avail[i][TYPES[j].ta]++; avail[i][TYPES[j].tb]++;
            if (TYPES[j].ca) cr[TYPES[j].ta].push_back(TYPES[j].ca);
            if (TYPES[j].cb) cr[TYPES[j].tb].push_back(TYPES[j].cb);
        }
        for (int t = 0; t < NT; t++) { sort(cr[t].rbegin(), cr[t].rend()); int s = 0;
            for (int r = 0; r <= K; r++) { topC[i][r][t] = s; if (r < (int)cr[t].size()) s += cr[t][r]; } }
    }
    int Asq[NT] = {0}, Cc[NT] = {0};
    dfs(0, K, Asq, Cc);
    fprintf(stderr, "K=%d X=%d selections with U>X: %lld  (nodes %lld)  Umax=%d\n", K, X, cnt, nodes, umax);
    long long cum = 0; for (auto it = hist.rbegin(); it != hist.rend(); ++it) { cum += it->second; fprintf(stderr, "  U=%d: %lld (cum %lld)\n", it->first, it->second, cum); if (cum > 2000000) break; }
}
