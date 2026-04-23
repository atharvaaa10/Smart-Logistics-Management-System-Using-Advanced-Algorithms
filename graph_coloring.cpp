#include <iostream>
#include <vector>

using namespace std;

// Function to check if it's safe to assign 'color' to vertex 'v'
bool isSafe(int v, const vector<vector<int>>& graph, const vector<int>& colorArr, int color) {
    for (int i = 0; i < graph.size(); i++) {
        // If there is an edge between v and i, and they have the same color, return false
        if (graph[v][i] && colorArr[i] == color) {
            return false;
        }
    }
    return true;
}

// Recursive utility function to solve the m-coloring problem
bool graphColoringUtil(const vector<vector<int>>& graph, int m, vector<int>& colorArr, int v) {
    // Base case: If all vertices are assigned a color, return true
    if (v == graph.size()) {
        return true;
    }

    // Consider this vertex v and try different colors
    for (int c = 1; c <= m; c++) {
        // Check if assignment of color c to v is valid
        if (isSafe(v, graph, colorArr, c)) {
            colorArr[v] = c; // Assign the color

            // Recur to assign colors to rest of the vertices
            if (graphColoringUtil(graph, m, colorArr, v + 1)) {
                return true;
            }

            // If assigning color c doesn't lead to a solution, remove it (Backtrack)
            colorArr[v] = 0;
        }
    }

    // If no color can be assigned to this vertex, return false
    return false;
}

// Main function to solve the Graph Coloring problem
void solveGraphColoring() {
    int n;
    // Read the number of nodes
    if (!(cin >> n)) return;

    // Read the adjacency matrix
    vector<vector<int>> graph(n, vector<int>(n));
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            cin >> graph[i][j];
        }
    }

    int m;
    // Read the number of available colors
    cin >> m;

    // Initialize all color values as 0 (unassigned)
    vector<int> colorArr(n, 0);

    // Call the recursive utility function to solve the problem
    if (!graphColoringUtil(graph, m, colorArr, 0)) {
        cout << "-1\n";
    } else {
        // Print the solution strictly formatted
        cout << "colors:\n";
        for (int i = 0; i < n; i++) {
            cout << colorArr[i] << (i == n - 1 ? "" : " ");
        }
        cout << "\n";
    }
}

int main() {
    // Fast I/O
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    solveGraphColoring();

    return 0;
}
