/*
 * ============================================================
 *  Smart Delivery Route & Load Optimizer
 *  Phase 5: Greedy Route Approximation (Nearest Neighbor)
 * ============================================================
 *
 *  Description:
 *    Provides a fast, greedy approximation to the Traveling 
 *    Salesman Problem (TSP) using the Nearest Neighbor heuristic. 
 *    At each step, the algorithm permanently visits the closest 
 *    unvisited node until all are visited, and then returns to 
 *    the origin.
 *
 *  Algorithm Details:
 *    - Start at Node 0.
 *    - Select the geographically nearest unvisited node.
 *    - Move there and mark as visited. Repeat n-1 times.
 *    - Add cost of returning from final node back to Node 0.
 *    - Time Complexity : O(n^2) - Substantially faster than exact DP 
 *    - Space Complexity: O(n^2) for adjacency matrix, O(n) auxiliary
 *
 *  Input (stdin):
 *    Line 1: Integer n (number of locations)
 *    Next n lines: n x n distance matrix 
 *                  (use -1 to indicate no direct edge)
 *
 *  Output (stdout):
 *    route: 0 -> a -> b -> ... -> 0
 *    cost: <total_cost>
 *
 *  Compilation:
 *    g++ -std=c++17 -O2 -o greedy_tsp greedy_tsp.cpp
 *
 *  Usage:
 *    ./greedy_tsp < greedy_tsp_input.txt
 *
 *  Sample Input:
 *    4
 *    0 10 15 20
 *    10 0 35 25
 *    15 35 0 30
 *    20 25 30 0
 *
 *  Sample Output:
 *    route: 0 -> 1 -> 3 -> 2 -> 0
 *    cost: 80
 * ============================================================
 */

#include <iostream>
#include <vector>
#include <climits>

using namespace std;

// Represents practically unreachable distance
const int INF = 1e9; 

// ─────────────────────────────────────────────
//  readInput()
//  Reads the number of locations and populates
//  the distance matrix.
// ─────────────────────────────────────────────
void readInput(int &n, vector<vector<int>> &dist) {
    if (!(cin >> n)) return;
    
    dist.assign(n, vector<int>(n));
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            cin >> dist[i][j];
            // Normalize non-existent edges given as -1
            if (i != j && dist[i][j] == -1) {
                dist[i][j] = INF;
            }
        }
    }
}

// ─────────────────────────────────────────────
//  solveGreedyTSP()
//  Core algorithm constructing the Nearest
//  Neighbor tour step-by-step.
// ─────────────────────────────────────────────
void solveGreedyTSP(int n, const vector<vector<int>> &dist) {
    if (n <= 1) {
        cout << "route: 0 -> 0\n";
        cout << "cost: 0\n";
        return;
    }

    vector<bool> visited(n, false);
    vector<int> route;
    
    int current_node = 0;
    visited[current_node] = true;
    route.push_back(current_node);
    
    long long total_cost = 0;

    // Pick n-1 edges to visit the remaining n-1 nodes
    for (int step = 1; step < n; step++) {
        int nearest_node = -1;
        int min_dist = INF;
        
        // Scan all neighbours to find the strictly closest unvisited one
        for (int v = 0; v < n; v++) {
            if (!visited[v] && dist[current_node][v] < min_dist) {
                min_dist = dist[current_node][v];
                nearest_node = v;
            }
        }
        
        // If we get trapped with no out-bound edge to unvisited nodes
        if (nearest_node == -1) {
            cout << "route: \ncost: -1\n";
            return;
        }
        
        // Move to the nearest node
        visited[nearest_node] = true;
        route.push_back(nearest_node);
        total_cost += min_dist;
        
        // Shift current position
        current_node = nearest_node;
    }
    
    // Complete the tour by forcefully returning to node 0
    if (dist[current_node][0] >= INF) {
        cout << "route: \ncost: -1\n";
        return;
    }
    
    total_cost += dist[current_node][0];
    route.push_back(0); // Return state to origin
    
    // ─────────────────────────────────────────────
    //  Output Phase
    // ─────────────────────────────────────────────
    cout << "route: ";
    for (size_t i = 0; i < route.size(); i++) {
        if (i > 0) cout << " -> ";
        cout << route[i];
    }
    cout << "\n";
    
    cout << "cost: " << total_cost << "\n";
}

// ─────────────────────────────────────────────
//  main()
// ─────────────────────────────────────────────
int main() {
    // Fast I/O
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n;
    vector<vector<int>> dist;
    
    readInput(n, dist);
    if (n > 0) {
        solveGreedyTSP(n, dist);
    }
    
    return 0;
}
