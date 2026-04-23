import urllib.request
import json
import sys

def test_api(endpoint, payload):
    url = f"http://127.0.0.1:5000/{endpoint}"
    data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as response:
            result = json.loads(response.read().decode())
            print(f"SUCCESS {endpoint}: {result}")
    except Exception as e:
        print(f"FAILED {endpoint}: {e}")

if __name__ == '__main__':
    # Test Dijkstra
    test_api("shortest-path", {
        "n": 5, 
        "matrix": [[0, 10, -1, 30, 100], [-1, 0, 50, -1, -1], [-1, -1, 0, -1, 10], [-1, -1, 20, 0, 60], [-1, -1, -1, -1, 0]], 
        "source": 0
    })
    
    # Test TSP DP
    test_api("optimize-route", {
        "n": 4, 
        "matrix": [[0, 10, 15, 20], [10, 0, 35, 25], [15, 35, 0, 30], [20, 25, 30, 0]], 
        "use_exact_dp": True
    })

    # Test Knapsack
    test_api("optimize-load", {
        "n": 4, 
        "weights": [2, 3, 4, 5], 
        "values": [3, 4, 5, 6], 
        "capacity": 5
    })

    # Test Full
    test_api("full-optimization", {
        "routing": {
            "n": 4, 
            "matrix": [[0, 10, 15, 20], [10, 0, 35, 25], [15, 35, 0, 30], [20, 25, 30, 0]], 
            "use_exact_dp": True
        }, 
        "load": {
            "n": 4, 
            "weights": [2, 3, 4, 5], 
            "values": [3, 4, 5, 6], 
            "capacity": 5
        }
    })
