#include <iostream>
#include <vector>
#include <algorithm>
#include <string>

using namespace std;

// Structure to represent an edge in the graph
struct Edge {
    int src, dest, weight;
};

// Comparator to sort edges based on their weight (ascending order)
bool compareEdges(const Edge& a, const Edge& b) {
    return a.weight < b.weight;
}

// Disjoint Set (Union-Find) data structure to detect and prevent cycles
struct DisjointSet {
    vector<int> parent, rank;

    DisjointSet(int n) {
        parent.resize(n);
        rank.resize(n, 0);
        // Initially, all elements are in their own subset
        for (int i = 0; i < n; ++i) {
            parent[i] = i;
        }
    }

    // Find the root of the set containing element 'i' (with path compression)
    int find(int i) {
        if (parent[i] == i)
            return i;
        return parent[i] = find(parent[i]);
    }

    // Union of two sets by their ranks
    void unite(int i, int j) {
        int rootI = find(i);
        int rootJ = find(j);

        if (rootI != rootJ) {
            // Attach smaller rank tree under root of high rank tree
            if (rank[rootI] < rank[rootJ]) {
                parent[rootI] = rootJ;
            } else if (rank[rootI] > rank[rootJ]) {
                parent[rootJ] = rootI;
            } else {
                parent[rootJ] = rootI;
                rank[rootI]++;
            }
        }
    }
};

/**
 * Executes Kruskal's Algorithm to find the Minimum Spanning Tree (MST).
 * Extracts edges from the adjacency matrix and applies the algorithm.
 */
void kruskalMST(int n, const vector<vector<int>>& graph) {
    vector<Edge> edges;

    // Convert upper triangle of adjacency matrix to an edge list
    // (We use upper triangle to avoid duplicate edges in the undirected graph)
    for (int i = 0; i < n; ++i) {
        for (int j = i + 1; j < n; ++j) {
            // A valid edge exists when it's not mapped to -1
            if (graph[i][j] != -1) {
                edges.push_back({i, j, graph[i][j]});
            }
        }
    }

    // Step 1: Sort all the edges in non-decreasing order of their weight
    sort(edges.begin(), edges.end(), compareEdges);

    DisjointSet ds(n);
    int total_cost = 0;
    int edges_in_mst = 0;

    cout << "edges:\n";

    // Step 2: Iterate through all sorted edges
    for (const auto& edge : edges) {
        int rootSrc = ds.find(edge.src);
        int rootDest = ds.find(edge.dest);

        // Subtree check: If including this edge does not cause a cycle
        if (rootSrc != rootDest) {
            cout << edge.src << " " << edge.dest << " " << edge.weight << "\n";
            total_cost += edge.weight;
            ds.unite(rootSrc, rootDest);
            edges_in_mst++;

            // Optimization: A spanning tree has exactly (n - 1) edges
            if (edges_in_mst == n - 1) {
                break;
            }
        }
    }

    // Print final strictly formatted cost
    cout << "total_cost: " << total_cost << "\n";
}

int main() {
    // Fast I/O
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n;
    if (!(cin >> n)) return 0;

    // Graph adjacency matrix
    vector<vector<int>> graph(n, vector<int>(n));

    // Input loop
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            string val;
            cin >> val;
            
            // Map "INF" or "-1" to a standardized -1 for unreachable
            if (val == "INF" || val == "inf" || val == "-1") {
                graph[i][j] = -1;
            } else {
                int w = stoi(val);
                // Treat 0 as no edge if it's not the diagonal (self-loop) to avoid unexpected behavior
                if (i != j && w == 0) {
                    graph[i][j] = -1; 
                } else {
                    graph[i][j] = w;
                }
            }
        }
    }

    // Execute Kruskal's
    kruskalMST(n, graph);

    return 0;
}
