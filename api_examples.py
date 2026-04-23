"""
==========================================
SAMPLE CURL COMMANDS FOR TESTING
==========================================

1. Shortest Path (Dijkstra)
curl -X POST http://127.0.0.1:5000/shortest-path \
-H "Content-Type: application/json" \
-d '{"n": 5, "matrix": [[0, 10, -1, 30, 100], [-1, 0, 50, -1, -1], [-1, -1, 0, -1, 10], [-1, -1, 20, 0, 60], [-1, -1, -1, -1, 0]], "source": 0}'

2. Optimize Route (TSP Greedy)
curl -X POST http://127.0.0.1:5000/optimize-route \
-H "Content-Type: application/json" \
-d '{"n": 4, "matrix": [[0, 10, 15, 20], [10, 0, 35, 25], [15, 35, 0, 30], [20, 25, 30, 0]], "use_exact_dp": false}'

3. Optimize Load (Knapsack)
curl -X POST http://127.0.0.1:5000/optimize-load \
-H "Content-Type: application/json" \
-d '{"n": 4, "weights": [2, 3, 4, 5], "values": [3, 4, 5, 6], "capacity": 5}'

4. Full Optimization (Route + Load combined)
curl -X POST http://127.0.0.1:5000/full-optimization \
-H "Content-Type: application/json" \
-d '{"routing": {"n": 4, "matrix": [[0, 10, 15, 20], [10, 0, 35, 25], [15, 35, 0, 30], [20, 25, 30, 0]], "use_exact_dp": true}, "load": {"n": 4, "weights": [2, 3, 4, 5], "values": [3, 4, 5, 6], "capacity": 5}}'

"""
