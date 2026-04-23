#include <iostream>
#include <vector>
#include <algorithm>
#include <string>

using namespace std;

// Structure to represent a Job
struct Job {
    string id;
    int deadline;
    int profit;
};

// Comparator function to sort jobs in descending order of profit
bool compareJobs(const Job& a, const Job& b) {
    return a.profit > b.profit;
}

void scheduleJobs() {
    int n;
    // Read the number of jobs
    if (!(cin >> n)) {
        return;
    }

    vector<Job> jobs(n);

    // Read job details
    for (int i = 0; i < n; ++i) {
        cin >> jobs[i].id >> jobs[i].deadline >> jobs[i].profit;
    }

    // Sort jobs based on profit in descending order
    sort(jobs.begin(), jobs.end(), compareJobs);

    // Array to keep track of free time slots
    // The maximum possible slots we need is bounded by the number of jobs 'n'
    // because we cannot schedule more than 'n' jobs.
    vector<bool> slot(n + 1, false);

    // Array to store the result sequence of jobs
    vector<string> resultSequence(n + 1, "");

    int totalProfit = 0;

    // Iterate through all given jobs
    for (int i = 0; i < n; ++i) {
        // Find a free slot for this job 
        // We cap the deadline at 'n' because we can't schedule more than 'n' jobs anyway
        int maxSlot = min(n, jobs[i].deadline);
        for (int j = maxSlot; j > 0; --j) {
            // Free slot found
            if (!slot[j]) {
                resultSequence[j] = jobs[i].id; // Add this job to result
                slot[j] = true;                 // Mark this slot as occupied
                totalProfit += jobs[i].profit;  // Add the profit
                break;
            }
        }
    }

    // Output the result in strict format
    cout << "jobs:" << endl;
    bool first = true;
    for (int i = 1; i <= n; ++i) {
        if (slot[i]) {
            if (!first) {
                cout << " ";
            }
            cout << resultSequence[i];
            first = false;
        }
    }
    cout << endl;
    cout << "total_profit: " << totalProfit << endl;
}

int main() {
    // Fast I/O
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);

    scheduleJobs();

    return 0;
}
