#include <iostream>
#include <vector>
#include <queue>
#include <stack>

using namespace std;

/**
 * BFS Implementation using a queue
 * @param n Number of nodes
 * @param adj Adjacency matrix
 * @param startNode The node to start the traversal from
 */
void performBFS(int n, const vector<vector<int>>& adj, int startNode) {
    vector<bool> visited(n, false);
    queue<int> q;

    visited[startNode] = true;
    q.push(startNode);

    cout << "bfs:" << endl;
    bool first = true;
    while (!q.empty()) {
        int curr = q.front();
        q.pop();

        if (!first) cout << " ";
        cout << curr;
        first = false;

        for (int i = 0; i < n; i++) {
            // If there's an edge and the neighbor hasn't been visited
            if (adj[curr][i] != 0 && !visited[i]) {
                visited[i] = true;
                q.push(i);
            }
        }
    }
    cout << endl;
}

/**
 * DFS Recursive Helper
 */
void dfsRecursive(int curr, int n, const vector<vector<int>>& adj, vector<bool>& visited, bool& first) {
    visited[curr] = true;
    
    if (!first) cout << " ";
    cout << curr;
    first = false;

    for (int i = 0; i < n; i++) {
        if (adj[curr][i] != 0 && !visited[i]) {
            dfsRecursive(i, n, adj, visited, first);
        }
    }
}

/**
 * DFS Implementation
 * @param n Number of nodes
 * @param adj Adjacency matrix
 * @param startNode The node to start the traversal from
 */
void performDFS(int n, const vector<vector<int>>& adj, int startNode) {
    vector<bool> visited(n, false);
    cout << "dfs:" << endl;
    bool first = true;
    dfsRecursive(startNode, n, adj, visited, first);
    cout << endl;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;

    // Read adjacency matrix
    vector<vector<int>> adj(n, vector<int>(n));
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            cin >> adj[i][j];
        }
    }

    int startNode;
    if (!(cin >> startNode)) return 0;

    // Perform BFS
    performBFS(n, adj, startNode);

    // Perform DFS
    performDFS(n, adj, startNode);

    return 0;
}
