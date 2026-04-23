#include <iostream>
#include <vector>
#include <limits>
#include <string>

using namespace std;

// Infinity constant to denote unreachability
const int INF = numeric_limits<int>::max();

/**
 * Finds the vertex with the minimum key value among the vertices
 * not yet included in the Minimum Spanning Tree (MST).
 * 
 * @param n Number of vertices
 * @param key Array holding the minimum edge weights to connect each vertex
 * @param mstSet Boolean array indicating whether a vertex is in the MST
 * @return Index of the minimum key vertex
 */
int minKey(int n, const vector<int>& key, const vector<bool>& mstSet) {
    int min_val = INF;
    int min_index = -1;

    for (int v = 0; v < n; v++) {
        if (!mstSet[v] && key[v] < min_val) {
            min_val = key[v];
            min_index = v;
        }
    }
    return min_index;
}

/**
 * Executes Prim's Algorithm to find the Minimum Spanning Tree (MST)
 * of a graph represented as an adjacency matrix.
 * 
 * @param graph The adjacency matrix representing the undirected graph
 */
void primMST(const vector<vector<int>>& graph) {
    int n = graph.size();

    // parent array keeps track of the constructed MST
    vector<int> parent(n);
    
    // key values to pick minimum weight edge in the cut
    vector<int> key(n, INF);
    
    // mstSet keeps track of the vertices currently included in MST
    vector<bool> mstSet(n, false);

    // Initialize the root node (start with node 0)
    key[0] = 0;
    parent[0] = -1; 

    for (int count = 0; count < n - 1; count++) {
        // Pick the minimum key vertex from the set of vertices not yet processed
        int u = minKey(n, key, mstSet);
        
        // If graph is disconnected
        if (u == -1) break; 

        // Add the picked vertex to the MST set
        mstSet[u] = true;

        // Update the key array and parent array of adjacent vertices of the picked vertex
        for (int v = 0; v < n; v++) {
            // graph[u][v] != -1 means an edge exists.
            // mstSet[v] is false for vertices not yet included in MST.
            // Update the key only if current edge weight is smaller than key[v].
            if (graph[u][v] != -1 && !mstSet[v] && graph[u][v] < key[v]) {
                parent[v] = u;
                key[v] = graph[u][v];
            }
        }
    }

    // Output strictly formatted MST edges and total cost
    cout << "edges:\n";
    int total_cost = 0;
    for (int i = 1; i < n; i++) {
        // Only print valid tree edges (avoid unreachable/disconnected nodes)
        if (parent[i] != -1 && graph[parent[i]][i] != -1) {
            cout << parent[i] << " " << i << " " << graph[parent[i]][i] << "\n";
            total_cost += graph[parent[i]][i];
        }
    }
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

    // Read the adjacency matrix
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

    // Execute the algorithm and print stdout
    primMST(graph);

    return 0;
}
