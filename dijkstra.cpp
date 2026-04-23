/*
 * ============================================================
 *  Smart Delivery Route & Load Optimizer
 *  Phase 2: Dijkstra's Shortest Path Algorithm
 * ============================================================
 *
 *  Description:
 *    Computes the shortest distance from a given source node
 *    to every other node in a weighted, directed graph that
 *    is represented as an adjacency matrix.
 *
 *  Algorithm Details:
 *    - Uses a min-heap (std::priority_queue) to always expand
 *      the closest unvisited node first.
 *    - Maintains a parent array so that the actual shortest
 *      path (sequence of nodes) can be reconstructed.
 *    - Time Complexity : O(V^2 log V) with adjacency matrix
 *    - Space Complexity: O(V^2) for the matrix storage
 *
 *  Input (stdin):
 *    Line 1       : n  (number of nodes, 0-indexed)
 *    Next n lines : n x n distance matrix
 *                   (use 0 for self-loops, -1 for no edge)
 *    Last line    : source node index (0-based)
 *
 *  Output (stdout):
 *    distances: d0 d1 d2 ... d(n-1)
 *    paths:
 *    to 0: 0
 *    to 1: 0 -> 2 -> 1
 *    ...
 *
 *  Compilation:
 *    g++ -std=c++17 -O2 -o dijkstra dijkstra.cpp
 *
 *  Usage:
 *    ./dijkstra < sample_input.txt
 * ============================================================
 */

#include <iostream>
#include <vector>
#include <queue>
#include <climits>
#include <algorithm>

using namespace std;

// ─────────────────────────────────────────────
//  Constants
// ─────────────────────────────────────────────
const long long INF = LLONG_MAX;  // Represents unreachable distance

// ─────────────────────────────────────────────
//  Type alias for the min-heap entries
//    first  = tentative distance
//    second = node index
// ─────────────────────────────────────────────
typedef pair<long long, int> pli;

// ─────────────────────────────────────────────
//  readInput()
//  Reads the number of nodes, distance matrix,
//  and source node from standard input.
// ─────────────────────────────────────────────
void readInput(int &n, vector<vector<long long>> &matrix, int &source) {
    // Read node count
    cin >> n;

    // Resize and populate the adjacency matrix
    matrix.assign(n, vector<long long>(n));
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            cin >> matrix[i][j];
        }
    }

    // Read the source node
    cin >> source;
}

// ─────────────────────────────────────────────
//  dijkstra()
//  Core algorithm implementation.
//
//  Parameters:
//    n         – number of nodes
//    matrix    – adjacency matrix (n x n)
//                -1 means no direct edge
//    source    – starting node index
//    dist      – (output) shortest distances
//    parent    – (output) parent of each node
//                on its shortest path tree
// ─────────────────────────────────────────────
void dijkstra(int n,
              const vector<vector<long long>> &matrix,
              int source,
              vector<long long> &dist,
              vector<int> &parent) {

    // Initialise distances to infinity
    dist.assign(n, INF);
    // Parent of each node; -1 means "no parent yet"
    parent.assign(n, -1);
    // Track visited / finalised nodes
    vector<bool> visited(n, false);

    // Distance from source to itself is always 0
    dist[source] = 0;

    // Min-heap: smallest distance element is served first
    // std::greater makes the priority_queue a min-heap
    priority_queue<pli, vector<pli>, greater<pli>> pq;
    pq.push({0, source});

    while (!pq.empty()) {
        // Extract the node with the smallest tentative distance
        long long d = pq.top().first;
        int u       = pq.top().second;
        pq.pop();

        // Skip if this node was already finalised
        if (visited[u]) continue;
        visited[u] = true;

        // Relax all neighbours of u
        for (int v = 0; v < n; v++) {
            // Skip self-loops and non-existent edges (-1)
            if (v == u)              continue;
            if (matrix[u][v] == -1)  continue;

            long long edgeWeight = matrix[u][v];

            // Standard relaxation step
            if (!visited[v] && dist[u] + edgeWeight < dist[v]) {
                dist[v] = dist[u] + edgeWeight;
                parent[v] = u;
                pq.push({dist[v], v});
            }
        }
    }
}

// ─────────────────────────────────────────────
//  reconstructPath()
//  Traces the parent array backwards from
//  a target node to the source, then reverses
//  the result to get source → … → target.
// ─────────────────────────────────────────────
vector<int> reconstructPath(int target,
                            const vector<int> &parent) {
    vector<int> path;

    // Walk from target back to source via parent links
    for (int node = target; node != -1; node = parent[node]) {
        path.push_back(node);
    }

    // Reverse so the path reads source → ... → target
    reverse(path.begin(), path.end());
    return path;
}

// ─────────────────────────────────────────────
//  printResults()
//  Outputs distances and paths in the
//  required format.
// ─────────────────────────────────────────────
void printResults(int n,
                  int source,
                  const vector<long long> &dist,
                  const vector<int> &parent) {

    // ---- Print distances line ----
    cout << "distances:";
    for (int i = 0; i < n; i++) {
        if (dist[i] == INF)
            cout << " INF";
        else
            cout << " " << dist[i];
    }
    cout << endl;

    // ---- Print paths ----
    cout << "paths:" << endl;
    for (int i = 0; i < n; i++) {
        cout << "to " << i << ": ";

        if (dist[i] == INF) {
            // Node is unreachable
            cout << "unreachable" << endl;
            continue;
        }

        // Reconstruct and print the path
        vector<int> path = reconstructPath(i, parent);
        for (size_t j = 0; j < path.size(); j++) {
            if (j > 0) cout << " -> ";
            cout << path[j];
        }
        cout << endl;
    }
}

// ─────────────────────────────────────────────
//  main()
//  Entry point – orchestrates read, compute,
//  and output.
// ─────────────────────────────────────────────
int main() {
    int n, source;
    vector<vector<long long>> matrix;

    // Step 1: Read input
    readInput(n, matrix, source);

    // Step 2: Run Dijkstra's algorithm
    vector<long long> dist;
    vector<int> parent;
    dijkstra(n, matrix, source, dist, parent);

    // Step 3: Print results
    printResults(n, source, dist, parent);

    return 0;
}
