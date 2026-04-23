import os
import subprocess
from flask import Flask, request, jsonify, render_template

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html')

# Config
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
is_windows = os.name == 'nt'
EXE_EXT = ".exe" if is_windows else ""

# ==========================================
# Helper: Run C++ Executables
# ==========================================
def run_cpp_executable(exe_name, input_data, timeout=5):
    """
    Subprocess wrapper to safely execute C++ modules.
    Passes data via stdin and captures stdout.
    """
    exe_path = os.path.join(BASE_DIR, f"{exe_name}{EXE_EXT}")
    if not os.path.exists(exe_path):
        raise FileNotFoundError(f"Executable not found: {exe_name}{EXE_EXT}")
        
    try:
        process = subprocess.run(
            [exe_path],
            input=input_data,
            text=True,
            capture_output=True,
            timeout=timeout,
            check=True
        )
        return process.stdout.strip()
    except subprocess.TimeoutExpired:
        raise RuntimeError(f"Execution timed out after {timeout} seconds.")
    except subprocess.CalledProcessError as e:
        raise RuntimeError(f"Execution failed with code {e.returncode}. Stderr: {e.stderr}")

# ==========================================
# Helpers: Output Parsers
# ==========================================
def parse_dijkstra_output(stdout):
    """
    Parses strict format:
    distances: ...
    paths:
    to 0: 0
    to 1: 0 -> 1
    """
    try:
        lines = [line.strip() for line in stdout.strip().split('\n') if line.strip()]
        
        # Parse distances
        dist_str = lines[0].replace("distances:", "").strip().split()
        distances = [-1 if d == "INF" else int(d) for d in dist_str]
        
        # Parse paths
        paths = {}
        for line in lines[2:]:  # skip 'paths:' header
            if line.startswith("to "):
                parts = line.split(":", 1)
                node_str = parts[0].replace("to ", "").strip()
                path_str = parts[1].strip()
                
                if path_str == "unreachable":
                    paths[node_str] = []
                else:
                    paths[node_str] = [int(x.strip()) for x in path_str.split("->")]
                    
        return {"distances": distances, "paths": paths}
    except Exception as e:
        raise ValueError(f"Failed to parse Dijkstra output. Error: {e}")

def parse_tsp_output(stdout):
    """
    Parses format:
    cost: <value>
    route: 0 -> 1 -> ...
    OR
    route: 0 -> 1 -> ...
    cost: <value>
    """
    try:
        lines = [line.strip() for line in stdout.strip().split('\n') if line.strip()]
        cost = -1
        route = []
        for line in lines:
            if line.startswith("cost:"):
                cost = int(line.replace("cost:", "").strip())
            elif line.startswith("route:"):
                route_str = line.replace("route:", "").strip()
                if route_str:
                    route = [int(x.strip()) for x in route_str.split("->")]
        return {"cost": cost, "route": route}
    except Exception as e:
        raise ValueError(f"Failed to parse TSP output. Error: {e}")

def parse_knapsack_output(stdout):
    """
    Parses strict format:
    max_value: <value>
    selected_items: 0 1
    """
    try:
        lines = [line.strip() for line in stdout.strip().split('\n') if line.strip()]
        max_value = 0
        selected_items = []
        for line in lines:
            if line.startswith("max_value:"):
                max_value = int(line.replace("max_value:", "").strip())
            elif line.startswith("selected_items:"):
                items_str = line.replace("selected_items:", "").strip()
                if items_str:
                    selected_items = [int(x.strip()) for x in items_str.split()]
        return {"max_value": max_value, "selected_items": selected_items}
    except Exception as e:
        raise ValueError(f"Failed to parse Knapsack output. Error: {e}")

def parse_floyd_output(stdout):
    """
    Parses format:
    matrix:
    d00 d01 d02 ...
    d10 d11 d12 ...
    ...
    """
    try:
        lines = [line.strip() for line in stdout.strip().split('\n') if line.strip()]
        matrix = []
        parsing_matrix = False
        for line in lines:
            if line.startswith("matrix:"):
                parsing_matrix = True
                continue
            if parsing_matrix:
                row = []
                for val in line.split():
                    if val == "INF":
                        row.append(-1)
                    else:
                        row.append(int(val))
                matrix.append(row)
        return {"matrix": matrix}
    except Exception as e:
        raise ValueError(f"Failed to parse Floyd-Warshall output. Error: {e}")

def parse_mst_output(stdout):
    """
    Parses format:
    edges:
    u v weight
    u v weight
    ...
    total_cost: <value>
    """
    try:
        lines = [line.strip() for line in stdout.strip().split('\n') if line.strip()]
        edges = []
        total_cost = 0
        parsing_edges = False
        for line in lines:
            if line.startswith("edges:"):
                parsing_edges = True
                continue
            if line.startswith("total_cost:"):
                total_cost = int(line.replace("total_cost:", "").strip())
                parsing_edges = False
                continue
            if parsing_edges:
                parts = line.split()
                if len(parts) == 3:
                    edges.append({
                        "u": int(parts[0]),
                        "v": int(parts[1]),
                        "weight": int(parts[2])
                    })
        return {"edges": edges, "total_cost": total_cost}
    except Exception as e:
        raise ValueError(f"Failed to parse MST output. Error: {e}")

def parse_job_scheduling_output(stdout):
    """
    Parses format:
    jobs:
    job_id1 job_id2 ...
    total_profit: <value>
    """
    try:
        lines = [line.strip() for line in stdout.strip().split('\n') if line.strip()]
        selected_jobs = []
        total_profit = 0
        
        for i, line in enumerate(lines):
            if line.startswith("jobs:"):
                if i + 1 < len(lines) and not lines[i+1].startswith("total_profit:"):
                    selected_jobs = lines[i+1].split()
            elif line.startswith("total_profit:"):
                total_profit = int(line.replace("total_profit:", "").strip())
                
        return {"selected_jobs": selected_jobs, "total_profit": total_profit}
    except Exception as e:
        raise ValueError(f"Failed to parse Job Scheduling output. Error: {e}")

def parse_graph_coloring_output(stdout):
    """
    Parses format:
    colors:
    c0 c1 c2 ... cn
    OR
    -1
    """
    try:
        out = stdout.strip()
        if out == "-1" or "-1" in out.split('\n'):
            return {"error": "No valid coloring possible"}
            
        lines = [line.strip() for line in out.split('\n') if line.strip()]
        colors = []
        for i, line in enumerate(lines):
            if line.startswith("colors:"):
                if i + 1 < len(lines):
                    colors = [int(x) for x in lines[i+1].split()]
        return {"colors": colors}
    except Exception as e:
        raise ValueError(f"Failed to parse Graph Coloring output. Error: {e}")

def parse_traversal_output(stdout):
    """
    Parses format:
    bfs:
    n0 n1 n2 ...
    dfs:
    n0 n1 n2 ...
    """
    try:
        lines = [line.strip() for line in stdout.strip().split('\n') if line.strip()]
        result = {"bfs": [], "dfs": []}
        current_key = None
        for line in lines:
            if line.startswith("bfs:"):
                current_key = "bfs"
            elif line.startswith("dfs:"):
                current_key = "dfs"
            elif current_key:
                # This handles cases where nodes are on the line after the header
                result[current_key].extend([int(x) for x in line.split()])
        return result
    except Exception as e:
        raise ValueError(f"Failed to parse Traversal output. Error: {e}")

def parse_activity_output(stdout):
    """
    Parses format:
    activities:
    id1 id2 id3 ...
    """
    try:
        lines = [line.strip() for line in stdout.strip().split('\n') if line.strip()]
        selected_activities = []
        for i, line in enumerate(lines):
            if line.startswith("activities:"):
                if i + 1 < len(lines):
                    selected_activities = line.split() if not line.endswith(":") else lines[i+1].split()
                    # If it was lines[i+1].split(), we are good. 
                    # If it was line.split(), we need to remove 'activities:'
                    if "activities:" in selected_activities:
                        selected_activities.remove("activities:")
        return {"selected_activities": selected_activities}
    except Exception as e:
        raise ValueError(f"Failed to parse Activity Selection output. Error: {e}")

# ==========================================
# REST API Endpoints
# ==========================================

@app.route('/shortest-path', methods=['POST'])
def shortest_path():
    try:
        data = request.get_json()
        if not all(k in data for k in ("n", "matrix", "source")):
            return jsonify({"error": "Missing required fields: n, matrix, source"}), 400
            
        n = data['n']
        source = data['source']
        matrix = data['matrix']
        
        # Build stdin
        input_lines = [str(n)]
        for row in matrix:
            input_lines.append(" ".join(map(str, row)))
        input_lines.append(str(source))
        input_data = "\n".join(input_lines) + "\n"
        
        # Execute & Parse
        stdout = run_cpp_executable("dijkstra", input_data)
        result = parse_dijkstra_output(stdout)
        
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/optimize-route', methods=['POST'])
def optimize_route():
    try:
        data = request.get_json()
        if not all(k in data for k in ("n", "matrix")):
            return jsonify({"error": "Missing required fields: n, matrix"}), 400
            
        n = data['n']
        matrix = data['matrix']
        use_exact_dp = data.get('use_exact_dp', False)
        
        # Build stdin
        input_lines = [str(n)]
        for row in matrix:
            input_lines.append(" ".join(map(str, row)))
        input_data = "\n".join(input_lines) + "\n"
        
        # Depending on payload, use DP exactly, or Greedy
        exe_name = "tsp_dp" if use_exact_dp else "greedy_tsp"
        stdout = run_cpp_executable(exe_name, input_data)
        result = parse_tsp_output(stdout)
        
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/optimize-load', methods=['POST'])
def optimize_load():
    try:
        data = request.get_json()
        if not all(k in data for k in ("n", "weights", "values", "capacity")):
            return jsonify({"error": "Missing required fields: n, weights, values, capacity"}), 400
            
        n = data['n']
        weights = data['weights']
        values = data['values']
        capacity = data['capacity']
        
        # Build stdin
        input_lines = [
            str(n),
            " ".join(map(str, weights)),
            " ".join(map(str, values)),
            str(capacity)
        ]
        input_data = "\n".join(input_lines) + "\n"
        
        stdout = run_cpp_executable("knapsack", input_data)
        result = parse_knapsack_output(stdout)
        
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/full-optimization', methods=['POST'])
def full_optimization():
    try:
        data = request.get_json()
        if 'routing' not in data or 'load' not in data:
            return jsonify({"error": "Missing required objects: 'routing', 'load'"}), 400
            
        # 1. Routing phase
        r_data = data['routing']
        r_n = r_data['n']
        r_matrix = r_data['matrix']
        use_exact_dp = r_data.get('use_exact_dp', False)
        
        r_lines = [str(r_n)]
        for row in r_matrix:
            r_lines.append(" ".join(map(str, row)))
        r_input = "\n".join(r_lines) + "\n"
        
        exe_name = "tsp_dp" if use_exact_dp else "greedy_tsp"
        r_stdout = run_cpp_executable(exe_name, r_input)
        route_result = parse_tsp_output(r_stdout)
        
        # 2. Load phase
        l_data = data['load']
        l_n = l_data['n']
        l_weights = l_data['weights']
        l_values = l_data['values']
        l_capacity = l_data['capacity']
        
        l_lines = [
            str(l_n),
            " ".join(map(str, l_weights)),
            " ".join(map(str, l_values)),
            str(l_capacity)
        ]
        l_input = "\n".join(l_lines) + "\n"
        
        l_stdout = run_cpp_executable("knapsack", l_input)
        load_result = parse_knapsack_output(l_stdout)
        
        # 3. Combine
        return jsonify({
            "route_optimization": route_result,
            "load_optimization": load_result
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/floyd-warshall', methods=['POST'])
def floyd_warshall():
    try:
        data = request.get_json()
        if not all(k in data for k in ("n", "matrix")):
            return jsonify({"error": "Missing required fields: n, matrix"}), 400
            
        n = data['n']
        matrix = data['matrix']
        
        # Build stdin
        input_lines = [str(n)]
        for row in matrix:
            input_lines.append(" ".join(map(str, row)))
        input_data = "\n".join(input_lines) + "\n"
        
        # Execute & Parse
        stdout = run_cpp_executable("floyd_warshall", input_data)
        result = parse_floyd_output(stdout)
        
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/mst', methods=['POST'])
def mst():
    try:
        data = request.get_json()
        if not all(k in data for k in ("n", "matrix")):
            return jsonify({"error": "Missing required fields: n, matrix"}), 400
            
        n = data['n']
        matrix = data['matrix']
        
        # Build stdin
        input_lines = [str(n)]
        for row in matrix:
            input_lines.append(" ".join(map(str, row)))
        input_data = "\n".join(input_lines) + "\n"
        
        # Execute & Parse
        stdout = run_cpp_executable("mst", input_data)
        result = parse_mst_output(stdout)
        
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/job-scheduling', methods=['POST'])
def job_scheduling():
    try:
        data = request.get_json()
        if 'jobs' not in data:
            return jsonify({"error": "Missing required field: jobs"}), 400
            
        jobs = data['jobs']
        n = len(jobs)
        
        # Build stdin
        input_lines = [str(n)]
        for job in jobs:
            if not all(k in job for k in ("id", "deadline", "profit")):
                return jsonify({"error": "Each job must contain id, deadline, profit"}), 400
            input_lines.append(f"{job['id']} {job['deadline']} {job['profit']}")
            
        input_data = "\n".join(input_lines) + "\n"
        
        # Execute & Parse
        stdout = run_cpp_executable("job_scheduling", input_data)
        result = parse_job_scheduling_output(stdout)
        
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/graph-coloring', methods=['POST'])
def graph_coloring():
    try:
        data = request.get_json()
        if not all(k in data for k in ("n", "matrix", "colors")):
            return jsonify({"error": "Missing required fields: n, matrix, colors"}), 400
            
        n = data['n']
        matrix = data['matrix']
        colors = data['colors']
        
        # Build stdin
        input_lines = [str(n)]
        for row in matrix:
            input_lines.append(" ".join(map(str, row)))
        input_lines.append(str(colors))
        input_data = "\n".join(input_lines) + "\n"
        
        # Execute & Parse
        stdout = run_cpp_executable("graph_coloring", input_data)
        result = parse_graph_coloring_output(stdout)
        
        if "error" in result:
            return jsonify(result), 400
            
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/graph-traversal', methods=['POST'])
def graph_traversal():
    try:
        data = request.get_json()
        if not all(k in data for k in ("n", "matrix", "start")):
            return jsonify({"error": "Missing required fields: n, matrix, start"}), 400
            
        n = data['n']
        matrix = data['matrix']
        start = data['start']
        
        # Build stdin
        input_lines = [str(n)]
        for row in matrix:
            input_lines.append(" ".join(map(str, row)))
        input_lines.append(str(start))
        input_data = "\n".join(input_lines) + "\n"
        
        # Execute & Parse
        stdout = run_cpp_executable("bfs_dfs", input_data)
        result = parse_traversal_output(stdout)
        
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/activity-selection', methods=['POST'])
def activity_selection():
    try:
        data = request.get_json()
        if 'activities' not in data:
            return jsonify({"error": "Missing required field: activities"}), 400
            
        activities = data['activities']
        n = len(activities)
        
        # Build stdin
        input_lines = [str(n)]
        for act in activities:
            if not all(k in act for k in ("id", "start", "end")):
                return jsonify({"error": "Each activity must contain id, start, end"}), 400
            input_lines.append(f"{act['id']} {act['start']} {act['end']}")
            
        input_data = "\n".join(input_lines) + "\n"
        
        # Execute & Parse
        stdout = run_cpp_executable("activity_selection", input_data)
        result = parse_activity_output(stdout)
        
        return jsonify(result)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    # Usage: python app.py
    app.run(host='0.0.0.0', port=5000, debug=True)
