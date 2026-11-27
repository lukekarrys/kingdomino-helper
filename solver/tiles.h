// The 48 Kingdomino dominoes as 33 distinct types. {terrainA, crownsA, terrainB, crownsB, copies}
// terrains: 0 wheat, 1 forest, 2 water, 3 grass, 4 swamp, 5 mine
#pragma once
enum { W, F, A, G, S, M, NT };
struct Type { int ta, ca, tb, cb, mult; };
static const Type TYPES[] = {
    // crown-heavy types first (helps the selection search prune early)
    {W,0,M,3,1}, {S,0,M,2,2}, {M,2,W,0,1}, {M,1,W,0,1}, {W,1,M,0,1},
    {W,0,S,2,1}, {G,0,S,2,1}, {W,0,S,1,1}, {G,0,S,1,1},
    {W,0,G,2,1}, {A,0,G,2,1}, {W,0,G,1,1}, {A,0,G,1,1},
    {A,1,W,0,2}, {A,1,F,0,4}, {F,1,W,0,4}, {F,1,A,0,1}, {F,1,G,0,1},
    {W,1,F,0,1}, {W,1,A,0,1}, {W,1,G,0,1}, {W,1,S,0,1},
    {W,0,W,0,2}, {F,0,F,0,4}, {A,0,A,0,3}, {G,0,G,0,2}, {S,0,S,0,1},
    {W,0,F,0,1}, {W,0,A,0,1}, {W,0,G,0,1}, {W,0,S,0,1}, {F,0,A,0,1}, {F,0,G,0,1},
};
static const int NTYPES = sizeof(TYPES) / sizeof(TYPES[0]);
static const char* TNAME[] = {"wheat", "forest", "water", "grass", "swamp", "mine"};
static const char TCHAR[] = "WFAGSM";
