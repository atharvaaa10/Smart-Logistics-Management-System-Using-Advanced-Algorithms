/*
 * ============================================================
 *  Smart Delivery Route & Load Optimizer
 *  Phase 4: 0/1 Knapsack (Load Optimization) using DP
 * ============================================================
 *
 *  Description:
 *    Computes the maximum achievable value given a set of 
 *    packages with respective weights and values, constrained
 *    by a maximum vehicle capacity limit.
 *
 *  Algorithm Details:
 *    - Uses a bottom-up Dynamic Programming table.
 *    - State: dp[i][w] represents the maximum value achievable
 *      using the first 'i' items and a maximum capacity 'w'.
 *    - Backtracks the DP table to find the selected items.
 *    - Time Complexity : O(n * capacity)
 *    - Space Complexity: O(n * capacity)
 *
 *  Input (stdin):
 *    Line 1: Integer n (number of packages)
 *    Line 2: n space-separated weights
 *    Line 3: n space-separated values (priority/profit)
 *    Line 4: Integer capacity (max vehicle capacity)
 *
 *  Output (stdout):
 *    max_value: <value>
 *    selected_items: i1 i2 i3 ... (0-indexed list of chosen items)
 *
 *  Compilation:
 *    g++ -std=c++17 -O2 -o knapsack knapsack.cpp
 *
 *  Usage:
 *    ./knapsack < knapsack_input.txt
 *
 *  Sample Input:
 *    4
 *    2 3 4 5
 *    3 4 5 6
 *    5
 *
 *  Sample Output:
 *    max_value: 7
 *    selected_items: 0 1
 * ============================================================
 */

#include <iostream>
#include <vector>
#include <algorithm>

using namespace std;

// ─────────────────────────────────────────────
//  readInput()
//  Reads the number of packages, their weights,
//  values, and the vehicle's total capacity.
// ─────────────────────────────────────────────
void readInput(int &n, vector<int> &weights, vector<int> &values, int &capacity) {
    if (!(cin >> n)) return;
    
    weights.resize(n);
    for (int i = 0; i < n; i++) {
        cin >> weights[i];
    }
    
    values.resize(n);
    for (int i = 0; i < n; i++) {
        cin >> values[i];
    }
    
    cin >> capacity;
}

// ─────────────────────────────────────────────
//  solveKnapsack()
//  Builds the DP table and backtracks to
//  determine optimal packaging choices.
// ─────────────────────────────────────────────
void solveKnapsack(int n, const vector<int> &weights, const vector<int> &values, int capacity) {
    // Edge case if no items
    if (n == 0 || capacity == 0) {
        cout << "max_value: 0\nselected_items:\n";
        return;
    }

    // DP table dimension: (n + 1) x (capacity + 1)
    // dp[i][w] stores maximum value from first 'i' items with weight capacity 'w'.
    vector<vector<int>> dp(n + 1, vector<int>(capacity + 1, 0));

    // 1. Build the DP table bottom-up
    for (int i = 1; i <= n; ++i) {
        for (int w = 0; w <= capacity; ++w) {
            // Can we include the i-th item? (Note: i is 1-indexed here, weights/values 0-indexed)
            if (weights[i - 1] <= w) {
                // dp[i-1][w] = value without taking the current item
                // dp[i-1][w - weights[i-1]] + values[i-1] = value if we do take the current item
                dp[i][w] = max(dp[i - 1][w], dp[i - 1][w - weights[i - 1]] + values[i - 1]);
            } else {
                // If it doesn't fit, just propagate the optimal past state
                dp[i][w] = dp[i - 1][w];
            }
        }
    }

    // The maximum possible value is located at the bottom-right of the table
    int max_val = dp[n][capacity];
    cout << "max_value: " << max_val << "\n";

    // 2. Backtrack to trace which items were actually chosen
    vector<int> selected_items;
    int curr_weight = capacity;
    int temp_val = max_val;

    for (int i = n; i > 0 && temp_val > 0; --i) {
        // If the DP state value changed from the row above to current row, 
        // it means the i-th item was necessarily included to achieve this state.
        if (temp_val != dp[i - 1][curr_weight]) {
            selected_items.push_back(i - 1); // 0-indexed output
            
            // Deduct the value and weight to trace the rest
            temp_val -= values[i - 1];
            curr_weight -= weights[i - 1];
        }
    }

    // Sort the output to make it neat
    sort(selected_items.begin(), selected_items.end());

    // 3. Output the selected packages strictly in the requested format
    cout << "selected_items:";
    for (size_t i = 0; i < selected_items.size(); ++i) {
        cout << " " << selected_items[i];
    }
    cout << "\n";
}

// ─────────────────────────────────────────────
//  main()
// ─────────────────────────────────────────────
int main() {
    // Fast I/O
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    int n, capacity;
    vector<int> weights, values;
    
    readInput(n, weights, values, capacity);
    solveKnapsack(n, weights, values, capacity);
    
    return 0;
}
