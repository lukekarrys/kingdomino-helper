// Simulated annealing to FIND a good layout of a fixed domino selection on an N x N grid
// (used for 7x7, where exhaustive search is too slow).  Reads one selection line on stdin.
#include <bits/stdc++.h>
#include "tiles.h"
using namespace std;
int N, NC, terr[64], crn[64], dom[64], hole;
struct D { int c1, c2, ta, ca, tb, cb; }; vector<D> ds;
mt19937 rng;
void paint(int i) { D& d = ds[i]; terr[d.c1] = d.ta; crn[d.c1] = d.ca; terr[d.c2] = d.tb; crn[d.c2] = d.cb; dom[d.c1] = dom[d.c2] = i; }
int nbr(int c, int k) { int r = c / N, q = c % N;
    switch (k) { case 0: return r > 0 ? c - N : -1; case 1: return r < N - 1 ? c + N : -1; case 2: return q > 0 ? c - 1 : -1; default: return q < N - 1 ? c + 1 : -1; } }
int score() { bool seen[64] = {0}; int stk[64], tot = 0;
    for (int s = 0; s < NC; s++) { if (seen[s] || s == hole) continue; int sp = 0, sz = 0, cr = 0, t = terr[s]; stk[sp++] = s; seen[s] = 1;
        while (sp) { int c = stk[--sp]; sz++; cr += crn[c]; for (int k = 0; k < 4; k++) { int n = nbr(c, k); if (n >= 0 && n != hole && !seen[n] && terr[n] == t) { seen[n] = 1; stk[sp++] = n; } } }
        tot += sz * cr; }
    return tot; }
bool legal() { vector<char> ok(ds.size(), 0); bool ch = true;
    while (ch) { ch = false; for (int c = 0; c < NC; c++) { if (c == hole || ok[dom[c]]) continue;
        for (int k = 0; k < 4; k++) { int n = nbr(c, k); if (n < 0) continue;
            if (n == hole || (dom[n] != dom[c] && ok[dom[n]] && terr[n] == terr[c])) { ok[dom[c]] = 1; ch = true; break; } } } }
    for (char o : ok) if (!o) return false; return true; }
void flip(D& d) { swap(d.ta, d.tb); swap(d.ca, d.cb); }
int main(int argc, char** argv) {
    N = atoi(argv[1]); NC = N * N; int target = atoi(argv[2]); rng.seed(atoi(argv[3])); long long iters = atoll(argv[4]);
    vector<array<int,4>> content; for (int i = 0; i < NTYPES; i++) { int c; cin >> c; while (c--) content.push_back({TYPES[i].ta, TYPES[i].ca, TYPES[i].tb, TYPES[i].cb}); }
    shuffle(content.begin(), content.end(), rng);
    bool center = argc > 5; hole = 0; int k = 0;
    if (center) {   // castle fixed in the middle: pinwheel of four (h x h+1) blocks around it
        hole = NC / 2; int h = N / 2;
        for (int r = 0; r < h; r++) for (int q = 0; q < h + 1; q += 2) ds.push_back({r * N + q, r * N + q + 1});
        for (int r = h + 1; r < N; r++) for (int q = h; q < N; q += 2) ds.push_back({r * N + q, r * N + q + 1});
        for (int q = h + 1; q < N; q++) for (int r = 0; r < h + 1; r += 2) ds.push_back({r * N + q, (r + 1) * N + q});
        for (int q = 0; q < h; q++) for (int r = h; r < N; r += 2) ds.push_back({r * N + q, (r + 1) * N + q});
    } else {
    for (int r = 1; r < N; r += 2) { ds.push_back({r * N, (r + 1) * N}); }
    for (int r = 0; r < N; r++) for (int q = 1; q < N; q += 2) ds.push_back({r * N + q, r * N + q + 1});
    }
    for (auto& d : ds) { d.ta = content[k][0]; d.ca = content[k][1]; d.tb = content[k][2]; d.cb = content[k][3]; k++; }
    for (size_t i = 0; i < ds.size(); i++) paint(i);
    int cur = score(), best = cur; double T0 = 6.0;
    for (long long it = 0; it < iters; it++) {
        double T = T0 * (1.0 - (double)(it % 4000000) / 4000000) + 0.05;
        int mv = rng() % 10; vector<D> save; vector<int> idx; int oldHole = hole;
        auto touch = [&](int i) { idx.push_back(i); save.push_back(ds[i]); };
        if (mv < 5) { int a = rng() % ds.size(), b = rng() % ds.size(); if (a == b) continue; touch(a); touch(b);
            swap(ds[a].ta, ds[b].ta); swap(ds[a].ca, ds[b].ca); swap(ds[a].tb, ds[b].tb); swap(ds[a].cb, ds[b].cb);
            if (rng() & 1) flip(ds[a]); if (rng() & 1) flip(ds[b]); }
        else if (mv < 6) { int a = rng() % ds.size(); touch(a); flip(ds[a]); }
        else if (mv < 9) { int c = rng() % NC; if (c % N == N - 1 || c / N == N - 1) continue; int a = c, b = c + 1, e = c + N, f = c + N + 1;
            if (a == hole || b == hole || e == hole || f == hole) continue;
            if (dom[a] == dom[b] && dom[e] == dom[f]) { touch(dom[a]); touch(dom[e]); ds[dom[a]].c1 = a; ds[dom[a]].c2 = e; ds[dom[e]].c1 = b; ds[dom[e]].c2 = f; }
            else if (dom[a] == dom[e] && dom[b] == dom[f]) { touch(dom[a]); touch(dom[b]); ds[dom[a]].c1 = a; ds[dom[a]].c2 = b; ds[dom[b]].c1 = e; ds[dom[b]].c2 = f; }
            else continue;
            if (rng() & 1) flip(ds[idx[0]]); if (rng() & 1) flip(ds[idx[1]]); }
        else { if (center) continue; int kdir = rng() % 4; int n1 = nbr(hole, kdir); if (n1 < 0) continue; int n2 = nbr(n1, kdir); if (n2 < 0 || dom[n1] != dom[n2]) continue;
            int i = dom[n1]; touch(i); ds[i].c1 = hole; ds[i].c2 = n1; if (rng() & 1) flip(ds[i]); hole = n2; }
        for (int i : idx) paint(i);
        int ns = score();
        if (ns >= cur || exp((ns - cur) / T) > (rng() % 1000000) / 1e6) { cur = ns;
            if (cur > best || (cur == best && cur >= target)) { if (cur >= target && !legal()) continue; best = cur;
                if (best >= target) { printf("score %d\n", best);
                    for (int r = 0; r < N; r++) { for (int q = 0; q < N; q++) { int c = r * N + q;
                        if (c == hole) printf(" [C] "); else printf(" %c%d%c%c", TCHAR[terr[c]], crn[c], (q < N - 1 && c + 1 != hole && dom[c] == dom[c + 1]) ? '=' : ' ', (r < N - 1 && c + N != hole && dom[c] == dom[c + N]) ? 'v' : ' '); } printf("\n"); }
                    return 0; } } }
        else { hole = oldHole; for (size_t j = 0; j < idx.size(); j++) ds[idx[j]] = save[j]; for (int i : idx) paint(i); }
    }
    printf("best %d (target %d not reached)\n", best, target); return 1;
}
