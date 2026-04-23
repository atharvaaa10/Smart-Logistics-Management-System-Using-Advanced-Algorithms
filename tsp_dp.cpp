/*
 * ============================================================
 *  Smart Delivery Route & Load Optimizer
 *  Phase 3: Traveling Salesman Problem (TSP) using Bitmask DP
 * ============================================================
 *
 *  Description:
 *    Solves the Traveling Salesman Problem (TSP) to find the
 *    minimum cost required to visit every city exactly once 
 *    and return to the starting city.
 *
 *  Algorithm Details:
 *    - Uses Dynamic Programming with Bitmasking.
 *    - State: dp[mask][pos] represents the minimum cost to visit
 *      all unvisited cities in the graph from the current 'pos'
 *      given the set of visited cities represented by 'mask'.
 *    - Time Complexity : O(n^2 * 2^n)
 *    - Space Complexity: O(n * 2^n)
 *
 *  Input (stdin):
 *    Line 1       : n (number of cities, n <= 12)
 *    Next n lines : n x n distance matrix 
 *                   (use -1 to indicate no direct edge)
 *
 *  Output (stdout):
 *    cost: <minimum_cost>
 *    route: 0 -> a -> b -> ... -> 0
 *
 *  Compilation:
 *    g++ -std=c++17 -O2 -o tsp tsp.cpp
 *
 *  Usage:
 *    ./tsp < tsp_input.txt
 *
 *  Sample Input:
 *    4
 *    0 10 15 20
 *    10 0 35 25
 *    15 35 0 30
 *    20 25 30 0
 *
 *  Sample Output:
 *    cost: 80
 *    route: 0 -> 1 -> 3 -> 2 -> 0
 * ============================================================
 */

#include <iostream>
#include <vector>
#include <algorithm>
#include <climits>

using namespace std;

// ─────────────────────────────────────────────
//  Constants & Globals
// ─────────────────────────────────────────────
const int INF = 1e9; // Represents practically unreachable distance

int n;
vector<vector<int>> dist;
vector<vector<int>> dp;
vector<vector<int>> parent; // Tracks optimal next city for path reconstruction

// ─────────────────────────────────────────────
//  readInput()
//  Reads the number of cities and the distance
//  matrix. Adapts -1 values to INF.
// ─────────────────────────────────────────────
void readInput() {
    cin >> n;
    dist.assign(n, vector<int>(n));
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            cin >> dist[i][j];
            // Handle unreachable or non-existent edges by setting them to INF.
            // Self-loops (diagonal) will remain 0.
            if (i != j && dist[i][j] == -1) {
                dist[i][j] = INF;
            }
        }
    }
}

// ─────────────────────────────────────────────
//  tsp()
//  Core DP with bitmasking recursively computes 
//  the shortest TSP tour.
//
//  Parameters:
//    mask – bitmask indicating which cities are visited
//    pos  – current city index
// ─────────────────────────────────────────────
int tsp(int mask, int pos) {
    // Base Case: If all cities have been visited
    if (mask == (1 << n) - 1) {
        // Return cost of going from current city back to the start (city 0)
        return dist[pos][0]; 
    }

    // If we have already solved this subproblem, return memoized result
    if (dp[mask][pos] != -1) {
        return dp[mask][pos];
    }

    int ans = INF;
    int optimal_next = -1;

    // Try to visit all cities
    for (int city = 0; city < n; city++) {
        // Check if the ‘city’ is unvisited in the current mask
        if ((mask & (1 << city)) == 0) {
            // Avoid paths that don't exist
            if (dist[pos][city] != INF) {
                int newAns = dist[pos][city] + tsp(mask | (1 << city), city);
                if (newAns < ans) {
                    ans = newAns;
                    optimal_next = city;
                }
            }
        }
    }

    // Save the choice we made for path reconstruction
    parent[mask][pos] = optimal_next;

    // Memoize and return the answer
    return dp[mask][pos] = ans;
}

// ─────────────────────────────────────────────
//  printResults()
//  Reconstructs and prints the best route 
//  along with its computed minimum cost.
// ─────────────────────────────────────────────
void printResults(int min_cost) {
    cout << "cost: " << min_cost << "\n";
    cout << "route: 0";

    if (min_cost >= INF) {
        cout << "\n";
        return;
    }

    int mask = 1; // Start with city 0 visited
    int pos = 0;

    // Walk through the stored parent paths
    while (true) {
        int next_city = parent[mask][pos];
        if (next_city == -1) {
            // No next city means we've visited all
            break;
        }
        cout << " -> " << next_city;
        
        // Update mask and current position
        mask |= (1 << next_city);
        pos = next_city;
    }

    // Always finish at start state 0
    cout << " -> 0\n";
}

// ─────────────────────────────────────────────
//  main()
//  Entry point orchestrator.
// ─────────────────────────────────────────────
int main() {
    // Faster I/O
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    // 1. Read input
    if (!(cin >> ws) || cin.eof()) {
        return 0; // Empty input protection
    }
    
    readInput();

    // Edge case if n=0 or 1
    if (n <= 1) {
        cout << "cost: 0\n";
        cout << "route: 0 -> 0\n";
        return 0;
    }

    // Initialize memoization and path tables with -1
    dp.assign(1 << n, vector<int>(n, -1));
    parent.assign(1 << n, vector<int>(n, -1));

    // 2. Compute minimum TSP cost starting from node 0 (mask = 1)
    int min_cost = tsp(1, 0);

    // 3. Print Output
    printResults(min_cost);

    return 0;
}
