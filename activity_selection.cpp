#include <iostream>
#include <vector>
#include <algorithm>
#include <string>

using namespace std;

/**
 * Structure representing an activity
 */
struct Activity {
    string id;
    int start;
    int end;
};

/**
 * Comparator to sort activities by end time in ascending order
 */
bool compareActivities(const Activity& a, const Activity& b) {
    return a.end < b.end;
}

/**
 * Greedy Activity Selection algorithm
 * @param n Number of activities
 * @param activities List of activities
 */
void selectActivities(int n, vector<Activity>& activities) {
    if (n <= 0) return;

    // Sort activities by end time
    sort(activities.begin(), activities.end(), compareActivities);

    vector<string> selectedIds;
    
    // The first activity is always selected
    selectedIds.push_back(activities[0].id);
    int lastEndTime = activities[0].end;

    // Check remaining activities
    for (int i = 1; i < n; i++) {
        // If this activity starts after or at the same time the last one ended
        if (activities[i].start >= lastEndTime) {
            selectedIds.push_back(activities[i].id);
            lastEndTime = activities[i].end;
        }
    }

    // Output the results in strict format
    cout << "activities:" << endl;
    for (int i = 0; i < selectedIds.size(); i++) {
        cout << selectedIds[i] << (i == selectedIds.size() - 1 ? "" : " ");
    }
    cout << endl;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;

    vector<Activity> activities(n);
    for (int i = 0; i < n; i++) {
        cin >> activities[i].id >> activities[i].start >> activities[i].end;
    }

    selectActivities(n, activities);

    return 0;
}
