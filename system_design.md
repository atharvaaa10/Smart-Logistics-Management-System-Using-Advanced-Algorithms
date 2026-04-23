# Phase 1: Problem Design and Input/Output Specification

## Project: Smart Delivery Route & Load Optimizer

### 1. City as a Graph Representation
- **Nodes**: Represent the delivery locations. Node `0` is designated as the Distribution Center (or Depot) where the delivery vehicle starts and ends its shift. Nodes `1` through `n-1` represent various customer drop-off points across the city.
- **Edges**: Represent the available roads or paths between locations. The edge weights correspond to the distance, time, or travel cost between two nodes. This forms a fully connected graph (represented by a distance matrix) assuming any location can reach any other location directly or via a computed shortest path.

### 2. Input Format
The system takes the following parameters as input:
- **`n`** *(Integer)*: Total number of locations in the graph, including the depot.
- **`distance_matrix`** *(2D Array, `n x n`)*: A square matrix where `matrix[i][j]` maps the distance from node `i` to node `j`. The diagonal elements `matrix[i][i]` are always `0`.
- **`vehicle_capacity`** *(Integer or Float)*: The maximum physical weight or volume the delivery vehicle can carry in a single trip.
- **`packages`** *(List of Objects)*: A list representing all pending packages, where each package defines:
  - `id` *(String)*: Unique identifier for the package.
  - `weight` *(Integer or Float)*: The capacity footprint of this package.
  - `value` *(Integer or Float)*: The economic profit, delivery priority score, or shipping fee of the package.
  - `destination` *(Integer)*: The target node (`1` to `n-1`) where this package must be dropped off.

### 3. Output Format
The system handles the optimization and returns a structured plan:
- **`selected_packages`** *(List of Strings)*: The IDs of the packages chosen to maximize value without exceeding the vehicle's capacity.
- **`optimized_route`** *(List of Integers)*: The optimal sequence of nodes the vehicle must visit, starting and ending at node `0` (e.g., `[0, 2, 4, 1, 0]`).
- **`total_distance`** *(Integer or Float)*: The sum of travel distances computed across the `optimized_route`.
- **`total_value`** *(Integer or Float)*: The grand total of the `value` property for all `selected_packages`.

### 4. Sample Inputs and Outputs

#### Sample 1: Simple Capacity & Routing Constraint
**Input:**
```json
{
  "n": 4,
  "distance_matrix": [
    [0, 10, 15, 20],
    [10, 0, 35, 25],
    [15, 35, 0, 30],
    [20, 25, 30, 0]
  ],
  "vehicle_capacity": 50,
  "packages": [
    {"id": "P1", "weight": 30, "value": 100, "destination": 1},
    {"id": "P2", "weight": 40, "value": 150, "destination": 2},
    {"id": "P3", "weight": 20, "value": 80, "destination": 3}
  ]
}
```
**Output:**
```json
{
  "selected_packages": ["P1", "P3"],
  "optimized_route": [0, 1, 3, 0],
  "total_distance": 55, 
  "total_value": 180
}
```
*(**Why?** Package P2 (weight 40) is valuable but leaves no room for others. Combining P1 (30) and P3 (20) gives exactly the vehicle capacity (50) and yields a higher total value (180). Thus, the truck only needs to visit nodes 1 and 3. The shortest TSP route is 0 → 1 → 3 → 0, yielding a distance of 10 + 25 + 20 = 55.)*

#### Sample 2: Multiple Packages to the Same Node
**Input:**
```json
{
  "n": 3,
  "distance_matrix": [
    [0, 10, 20],
    [10, 0, 15],
    [20, 15, 0]
  ],
  "vehicle_capacity": 20,
  "packages": [
    {"id": "A", "weight": 15, "value": 100, "destination": 1},
    {"id": "B", "weight": 10, "value": 60, "destination": 2},
    {"id": "C", "weight": 8, "value": 50, "destination": 2}
  ]
}
```
**Output:**
```json
{
  "selected_packages": ["B", "C"],
  "optimized_route": [0, 2, 0],
  "total_distance": 40,
  "total_value": 110
}
```
*(**Why?** Under the capacity of 20, we can either take Package A (val: 100) or Packages B & C (val: 110). B & C are chosen, meaning the vehicle only needs to visit node 2. Route is 0 → 2 → 0 with distance 20 + 20 = 40.)*

### 5. Explanation
**What problem is being solved?**
Logistics and last-mile delivery services constantly combat two main operational constraints: delivery vehicles have limited physical space (or weight limits), and operating vehicles costs time and fuel based on distance. The problem being solved involves finding the most profitable or highest-priority set of packages to load into a single vehicle, and subsequently plotting the shortest possible route to drop off exactly those selected shipments.

**How Routing and Load Optimization work together:**
This system merges two classic algorithmic problems to form a joint optimization pipeline:
1. **Load Optimization (0/1 Knapsack Problem):** It evaluates all pending packages and selects the ultimate combination that maximizes the total value/profit constraint strictly capped by the vehicle capacity limit.
2. **Route Optimization (Traveling Salesperson Problem / TSP):** Once the highest-value cargo is finalized, the algorithm pulls a unique set of all required destination nodes. It calculates the optimal path, ensuring the vehicle leaves the depot (Node 0), drops off all cargo at necessary nodes precisely once in the most distance-efficient sequence, and seamlessly returns to the depot. 

By coupling these strategies, the program achieves maximum profitability per delivery shift rather than blindly optimizing distance for randomly selected packages.
