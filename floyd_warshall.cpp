#include <iostream>
#include <vector>
#include <limits>
#include <string>

using namespace std;

// Define a constant for infinity. 
// Using half of max integer to prevent integer overflow when adding two INF values.
const int INF = numeric_limits<int>::max() / 2;

/**
 * Executes the Floyd-Warshall algorithm to find all-pairs shortest paths.
 * Updates the given distance matrix in-place.
 * 
 * @param dist A 2D vector representing the distance matrix.
 *             Unreachable nodes should have a distance of INF.
 */
void floydWarshall(vector<vector<int>>& dist) {
    int n = dist.size();

    // Triple nested loop for Floyd-Warshall algorithm
    // k is the intermediate node
    for (int k = 0; k < n; ++k) {
        // i is the source node
        for (int i = 0; i < n; ++i) {
            // j is the destination node
            for (int j = 0; j < n; ++j) {
                // If path through k is shorter, update dist[i][j]
                if (dist[i][k] != INF && dist[k][j] != INF && dist[i][k] + dist[k][j] < dist[i][j]) {
                    dist[i][j] = dist[i][k] + dist[k][j];
                }
            }
        }
    }
}

int main() {
    // Fast I/O
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n;
    if (!(cin >> n)) return 0; // Read number of nodes

    vector<vector<int>> dist(n, vector<int>(n));

    // Read the distance matrix
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            string val;
            cin >> val;
            // Interpret "INF", "inf", or "-1" as unreachable (INF)
            if (val == "INF" || val == "inf" || val == "-1") {
                dist[i][j] = INF;
            } else {
                dist[i][j] = stoi(val);
            }
        }
    }

    // Run the algorithm to update matrix in-place
    floydWarshall(dist);

    // Output the resulting shortest distance matrix strictly formatted
    cout << "matrix:\n";
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            if (dist[i][j] >= INF) {
                cout << "INF";
            } else {
                cout << dist[i][j];
            }
            if (j < n - 1) cout << " ";
        }
        cout << "\n";
    }

    return 0;
}
