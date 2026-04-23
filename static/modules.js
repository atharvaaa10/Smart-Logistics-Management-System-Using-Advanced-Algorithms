// ===== SMART LOGISTICS DASHBOARD — Module Handlers =====
document.addEventListener('DOMContentLoaded', () => {

// === MODULE A: Route Optimization ===
const btnRoute = document.getElementById('btn-optimize-route');
const btnCompare = document.getElementById('btn-compare-algos');
const resRoute = document.getElementById('result-route');

function getRoutePayload() {
    const n = parseInt(document.getElementById('route-n').value);
    if (!n || n < 2) throw new Error("Need at least 2 locations.");
    const matrix = parseMatrix(document.getElementById('route-matrix').value);
    if (matrix.length !== n || matrix.some(r => r.length !== n)) throw new Error(`Matrix must be ${n}x${n}.`);
    return { n, matrix, use_exact_dp: document.getElementById('use-exact-dp').checked };
}

function renderRouteResult(data, title, sub) {
    const c = data.cost !== undefined ? data.cost : "N/A";
    return `<div class="result-card route-result"><div class="result-title" style="color:var(--primary)">🛣️ ${title}</div>
    ${sub ? `<p style="color:var(--text-secondary);margin:-10px 0 16px;font-size:0.85rem">${sub}</p>` : ''}
    <div class="result-grid"><div class="result-item"><div class="result-label">Total Cost</div>
    <div class="result-value" style="color:var(--primary);font-size:1.4rem">${c}</div></div>
    <div class="result-item" style="grid-column:1/-1"><div class="result-label">Route</div>${getRouteHtml(data.route)}</div></div></div>`;
}

btnRoute.addEventListener('click', async () => {
    try {
        const p = getRoutePayload();
        setLoading(btnRoute, true); resRoute.innerHTML = '';
        window.graphState.n = p.n; window.graphState.matrix = p.matrix; window.graphState.route = null;
        window.initNodes(p.n); window.redrawCanvas();
        const r = await callApi('/optimize-route', p);
        resRoute.innerHTML = renderRouteResult(r, 'Route Optimization Result');
        window.graphState.route = r.route; window.vizMode = 'route';
        document.querySelectorAll('.viz-toggle').forEach(b => b.classList.toggle('active', b.dataset.mode==='route'));
        window.animateRoute(r.route, p.matrix);
    } catch(e) { showError(e.message); } finally { setLoading(btnRoute, false); }
});

btnCompare.addEventListener('click', async () => {
    try {
        const p = getRoutePayload();
        setLoading(btnCompare, true); resRoute.innerHTML = '';
        window.graphState.n = p.n; window.graphState.matrix = p.matrix;
        window.initNodes(p.n); window.redrawCanvas();
        // Naive
        let naive = {route:[],cost:0};
        for (let i=0;i<p.n;i++) { naive.route.push(i); if(i<p.n-1) naive.cost+=p.matrix[i][i+1]; }
        naive.cost += p.matrix[p.n-1][0]; naive.route.push(0);
        let t0=performance.now();
        const gr = await callApi('/optimize-route', {...p, use_exact_dp:false});
        let gt=performance.now()-t0;
        let t1=performance.now();
        const dp = await callApi('/optimize-route', {...p, use_exact_dp:true});
        let dt=performance.now()-t1;
        const isSub = gr.cost > dp.cost;
        let html = `<div class="result-card route-result" style="border-left:4px solid var(--accent)">
        <div class="result-title" style="color:var(--accent)">📊 Performance Analysis</div>
        <table class="analysis-table"><thead><tr><th>Algorithm</th><th>Time</th><th>Cost</th><th>Optimal?</th></tr></thead>
        <tbody><tr><td>Greedy (Nearest Neighbor)</td><td>${gt.toFixed(1)}ms</td>
        <td style="color:${isSub?'var(--error)':'var(--secondary)'};font-weight:700">${gr.cost}</td>
        <td style="color:${isSub?'var(--error)':'var(--secondary)'}">${isSub?'No':'Yes'}</td></tr>
        <tr><td>Dynamic Programming (Exact)</td><td>${dt.toFixed(1)}ms</td>
        <td style="color:var(--secondary);font-weight:700">${dp.cost}</td>
        <td style="color:var(--secondary)">Yes</td></tr></tbody></table>
        <div class="analysis-grid"><div class="complexity-box"><h4>Complexities</h4><ul>
        <li><strong>Greedy:</strong> <code>O(n²)</code> — fast heuristic</li>
        <li><strong>DP TSP:</strong> <code>O(n²·2ⁿ)</code> — exact optimal</li></ul></div>
        <div class="insight-box"><h4>Key Insights</h4><ul style="list-style:none;padding:0">
        <li style="margin-bottom:8px">🚀 Greedy is faster but may miss the optimal route</li>
        <li style="margin-bottom:8px">🎯 DP guarantees optimality but scales exponentially</li>
        <li>⚖️ Real logistics use heuristics for speed, exact for small clusters</li></ul></div></div></div>`;
        html += renderRouteResult(naive, 'BEFORE: Naive Route', 'Sequential input order');
        html += renderRouteResult(gr, 'Greedy Nearest Neighbor');
        html += renderRouteResult(dp, 'AFTER: Optimal TSP (DP)');
        resRoute.innerHTML = html;
        window.graphState.route = dp.route; window.vizMode = 'route';
        window.animateRoute(dp.route, p.matrix);
    } catch(e) { showError(e.message); } finally { setLoading(btnCompare, false); }
});

// === MODULE B: Load Optimization ===
const btnLoad = document.getElementById('btn-optimize-load');
const btnFull = document.getElementById('btn-full-optimization');
const resLoad = document.getElementById('result-load');

function getLoadPayload() {
    const n = parseInt(document.getElementById('load-n').value);
    if (!n || n < 1) throw new Error("Need at least 1 package.");
    const weights = parseArray(document.getElementById('load-weights').value);
    const values = parseArray(document.getElementById('load-values').value);
    const capacity = parseInt(document.getElementById('load-capacity').value);
    if (weights.length !== n) throw new Error(`Expected ${n} weights.`);
    if (values.length !== n) throw new Error(`Expected ${n} values.`);
    if (!capacity || capacity < 1) throw new Error("Valid capacity required.");
    return { n, weights, values, capacity };
}

function renderLoadResult(data, title) {
    title = title || 'Load Optimization Result';
    const w = parseArray(document.getElementById('load-weights').value) || [];
    const v = parseArray(document.getElementById('load-values').value) || [];
    const d = parseArray(document.getElementById('load-dest').value) || [];
    let itemsHtml = '<p class="result-value">None selected</p>';
    if (data.selected_items && data.selected_items.length) {
        itemsHtml = '<div>' + data.selected_items.map(idx => {
            let t = `Pkg ${idx}`;
            if (w[idx]!==undefined) t += ` (W:${w[idx]}`;
            if (v[idx]!==undefined) t += `, V:${v[idx]}`;
            if (d[idx]!==undefined) t += `, Dest:${d[idx]})`;
            else t += ')';
            return `<span class="tag" style="background:rgba(16,185,129,0.15);border:1px solid rgba(16,185,129,0.3)">${t}</span>`;
        }).join('') + '</div>';
    }
    return `<div class="result-card"><div class="result-title" style="color:var(--secondary)">📦 ${title}</div>
    <div class="result-grid"><div class="result-item"><div class="result-label">Max Value</div>
    <div class="result-value" style="color:var(--secondary);font-size:1.4rem">${data.max_value||0}</div></div>
    <div class="result-item" style="grid-column:1/-1"><div class="result-label">Selected Packages</div>${itemsHtml}</div></div></div>`;
}

btnLoad.addEventListener('click', async () => {
    try {
        const p = getLoadPayload();
        setLoading(btnLoad, true); resLoad.innerHTML = '';
        const r = await callApi('/optimize-load', p);
        resLoad.innerHTML = renderLoadResult(r);
    } catch(e) { showError(e.message); } finally { setLoading(btnLoad, false); }
});

btnFull.addEventListener('click', async () => {
    try {
        const rp = getRoutePayload(), lp = getLoadPayload();
        setLoading(btnFull, true); resLoad.innerHTML = '';
        window.graphState.n = rp.n; window.graphState.matrix = rp.matrix;
        window.initNodes(rp.n); window.redrawCanvas();
        const r = await callApi('/full-optimization', {routing:rp, load:lp});
        resLoad.innerHTML = renderRouteResult(r.route_optimization, 'Full: Routing') + renderLoadResult(r.load_optimization, 'Full: Load');
        window.graphState.route = r.route_optimization.route;
        window.animateRoute(r.route_optimization.route, rp.matrix);
    } catch(e) { showError(e.message); } finally { setLoading(btnFull, false); }
});

// === MODULE C: MST ===
const btnMST = document.getElementById('btn-run-mst');
const resMST = document.getElementById('result-mst');

btnMST.addEventListener('click', async () => {
    try {
        const n = parseInt(document.getElementById('mst-n').value);
        if (!n || n < 2) throw new Error("Need at least 2 nodes.");
        const matrix = parseMatrix(document.getElementById('mst-matrix').value);
        setLoading(btnMST, true); resMST.innerHTML = '';
        const r = await callApi('/mst', {n, matrix});
        window.graphState = {n, matrix, route:null, mstEdges:r.edges, colors:null};
        window.initNodes(n); window.vizMode = 'mst';
        document.querySelectorAll('.viz-toggle').forEach(b => b.classList.toggle('active', b.dataset.mode==='mst'));
        window.redrawCanvas();
        let edgeHtml = r.edges.map(e => `<li><span class="node" style="font-size:0.8rem">${e.u}</span>
        <span class="arrow">⟷</span><span class="node" style="font-size:0.8rem">${e.v}</span>
        <span class="edge-weight">${e.weight}</span></li>`).join('');
        resMST.innerHTML = `<div class="result-card mst-result"><div class="result-title" style="color:var(--amber)">🌐 Minimum Spanning Tree</div>
        <div class="result-grid"><div class="result-item"><div class="result-label">Total Cost</div>
        <div class="result-value" style="color:var(--amber);font-size:1.4rem">${r.total_cost}</div></div>
        <div class="result-item"><div class="result-label">Edges Used</div>
        <div class="result-value" style="color:var(--amber);font-size:1.4rem">${r.edges.length}</div></div></div>
        <ul class="edge-list" style="margin-top:16px">${edgeHtml}</ul></div>`;
    } catch(e) { showError(e.message); } finally { setLoading(btnMST, false); }
});

// === MODULE D: Job Scheduling ===
const btnJobs = document.getElementById('btn-run-jobs');
const resJobs = document.getElementById('result-jobs');
const jobsList = document.getElementById('jobs-input-list');
const btnAddJob = document.getElementById('btn-add-job');
let jobCount = 0;

function addJobRow(id, dl, pr) {
    jobCount++;
    const div = document.createElement('div');
    div.className = 'job-row';
    div.innerHTML = `<div class="form-group"><label>Job ID</label><input type="text" class="job-id-input" value="${id||'J'+jobCount}" placeholder="J1"></div>
    <div class="form-group"><label>Deadline</label><input type="number" class="job-dl-input" value="${dl||''}" placeholder="2" min="1"></div>
    <div class="form-group"><label>Profit</label><input type="number" class="job-pr-input" value="${pr||''}" placeholder="100" min="1"></div>
    <button class="btn-remove" type="button">✕</button>`;
    div.querySelector('.btn-remove').addEventListener('click', () => div.remove());
    jobsList.appendChild(div);
}

btnAddJob.addEventListener('click', () => addJobRow());
// Start with 3 empty rows
addJobRow(); addJobRow(); addJobRow();

window.loadJobSample = function(jobs) {
    jobsList.innerHTML = ''; jobCount = 0;
    jobs.forEach(j => addJobRow(j.id, j.deadline, j.profit));
};

btnJobs.addEventListener('click', async () => {
    try {
        const rows = jobsList.querySelectorAll('.job-row');
        if (!rows.length) throw new Error("Add at least one job.");
        const jobs = [];
        rows.forEach(r => {
            const id = r.querySelector('.job-id-input').value.trim();
            const dl = parseInt(r.querySelector('.job-dl-input').value);
            const pr = parseInt(r.querySelector('.job-pr-input').value);
            if (!id || !dl || !pr) throw new Error("All job fields required.");
            jobs.push({id, deadline:dl, profit:pr});
        });
        setLoading(btnJobs, true); resJobs.innerHTML = '';
        const r = await callApi('/job-scheduling', {jobs});
        let timeline = r.selected_jobs.map(jid => {
            const orig = jobs.find(j => j.id === jid);
            return `<li><span class="job-id">${jid}</span>${orig ? ` — Deadline: ${orig.deadline}, Profit: ${orig.profit}` : ''}</li>`;
        }).join('');
        resJobs.innerHTML = `<div class="result-card job-result"><div class="result-title" style="color:var(--rose)">⏱️ Scheduled Deliveries</div>
        <div class="result-grid"><div class="result-item"><div class="result-label">Total Profit</div>
        <div class="result-value" style="color:var(--rose);font-size:1.4rem">${r.total_profit}</div></div>
        <div class="result-item"><div class="result-label">Jobs Scheduled</div>
        <div class="result-value" style="color:var(--rose);font-size:1.4rem">${r.selected_jobs.length}</div></div></div>
        <ol class="job-timeline" style="margin-top:16px">${timeline}</ol></div>`;
    } catch(e) { showError(e.message); } finally { setLoading(btnJobs, false); }
});

// === MODULE E: Graph Coloring ===
const btnColor = document.getElementById('btn-run-coloring');
const resColor = document.getElementById('result-coloring');
const ZONE_COLORS = ['#3b82f6','#10b981','#f59e0b','#f43f5e','#8b5cf6','#06b6d4','#ec4899','#84cc16','#f97316','#14b8a6'];

btnColor.addEventListener('click', async () => {
    try {
        const n = parseInt(document.getElementById('color-n').value);
        if (!n || n < 2) throw new Error("Need at least 2 zones.");
        
        const distMatrix = parseMatrix(document.getElementById('color-matrix').value);
        if (distMatrix.length !== n) throw new Error(`Matrix rows must be ${n}.`);
        
        const threshold = parseInt(document.getElementById('color-threshold').value) || 20;
        
        // 1. Convert Distance to Adjacency
        const adjMatrix = distMatrix.map((row, i) => 
            row.map((val, j) => (i !== j && val > 0 && val <= threshold) ? 1 : 0)
        );
        
        setLoading(btnColor, true); resColor.innerHTML = '';
        
        // 2. Auto-set initial colors
        let colors = Math.min(4, n);
        let success = false;
        let resultData = null;
        let attempts = 0;
        const maxAttempts = 3;

        while (!success && attempts < maxAttempts) {
            try {
                resultData = await callApi('/graph-coloring', {n, matrix: adjMatrix, colors});
                if (resultData.error) throw new Error(resultData.error);
                success = true;
            } catch (e) {
                attempts++;
                if (attempts < maxAttempts) {
                    colors = Math.min(n, colors + 2); // Increase colors and retry
                    console.log(`Retrying coloring with ${colors} colors...`);
                } else {
                    throw e;
                }
            }
        }

        // 3. Update Graph State & Viz
        window.graphState = {n, matrix: adjMatrix, route:null, mstEdges:null, colors:resultData.colors};
        window.initNodes(n); window.vizMode = 'coloring';
        document.querySelectorAll('.viz-toggle').forEach(b => b.classList.toggle('active', b.dataset.mode==='coloring'));
        window.redrawCanvas();
        
        // 4. Render Results
        let grid = resultData.colors.map((c,i) => `<div class="color-node" style="background:${ZONE_COLORS[c%ZONE_COLORS.length]}">${i}</div>`).join('');
        resColor.innerHTML = `<div class="result-card color-result">
            <div class="result-title" style="color:var(--violet)">🎨 Zone Assignments</div>
            <p style="color:var(--text-secondary); margin-bottom:15px; font-size:0.85rem">
                <strong>Legend:</strong> Each color represents a distinct delivery zone. Adjacent zones (distance ≤ ${threshold}) are assigned different colors to avoid courier conflict.
            </p>
            <div class="result-grid">
                <div class="result-item"><div class="result-label">Colors Used</div>
                <div class="result-value" style="color:var(--violet);font-size:1.4rem">${new Set(resultData.colors).size}</div></div>
                <div class="result-item"><div class="result-label">Total Zones</div>
                <div class="result-value" style="color:var(--violet);font-size:1.4rem">${resultData.colors.length}</div></div>
            </div>
            <div class="color-grid" style="margin-top:16px">${grid}</div>
        </div>`;
    } catch(e) { 
        showError(e.message === "No valid coloring possible" ? "Graph too dense for current colors. Try increasing threshold or node count." : e.message); 
    } finally { setLoading(btnColor, false); }
});

// === MODULE F: Floyd-Warshall ===
const btnFloyd = document.getElementById('btn-run-floyd');
const resFloyd = document.getElementById('result-floyd');

btnFloyd.addEventListener('click', async () => {
    try {
        const n = parseInt(document.getElementById('floyd-n').value);
        if (!n || n < 2) throw new Error("Need at least 2 nodes.");
        const matrix = parseMatrix(document.getElementById('floyd-matrix').value);
        setLoading(btnFloyd, true); resFloyd.innerHTML = '';
        const r = await callApi('/floyd-warshall', {n, matrix});
        let thead = '<tr><th></th>' + Array.from({length:n},(_,i)=>`<th>${i}</th>`).join('') + '</tr>';
        let tbody = r.matrix.map((row,i) => '<tr><th>'+i+'</th>' +
            row.map((v,j) => {
                if (i===j) return `<td class="diag">${v}</td>`;
                if (v===-1) return '<td class="inf">∞</td>';
                return `<td>${v}</td>`;
            }).join('') + '</tr>').join('');
        resFloyd.innerHTML = `<div class="result-card floyd-result"><div class="result-title" style="color:var(--cyan)">🧭 All-Pairs Shortest Paths</div>
        <div style="overflow-x:auto"><table class="floyd-table"><thead>${thead}</thead><tbody>${tbody}</tbody></table></div></div>`;
    } catch(e) { showError(e.message); } finally { setLoading(btnFloyd, false); }
});

// === MODULE G: Activity Selection ===
const btnActivity = document.getElementById('btn-run-activity');
const resActivity = document.getElementById('result-activity');
const activityList = document.getElementById('activity-input-list');
const btnAddActivity = document.getElementById('btn-add-activity');
let activityCount = 0;

function addActivityRow(id, st, en) {
    activityCount++;
    const div = document.createElement('div');
    div.className = 'job-row activity-row'; // reuse job-row styling
    div.innerHTML = `<div class="form-group"><label>ID</label><input type="text" class="act-id-input" value="${id||'A'+activityCount}" placeholder="A1"></div>
    <div class="form-group"><label>Start</label><input type="number" class="act-st-input" value="${st!==undefined?st:''}" placeholder="1" min="0"></div>
    <div class="form-group"><label>End</label><input type="number" class="act-en-input" value="${en!==undefined?en:''}" placeholder="3" min="1"></div>
    <button class="btn-remove" type="button">✕</button>`;
    div.querySelector('.btn-remove').addEventListener('click', () => div.remove());
    activityList.appendChild(div);
}

btnAddActivity.addEventListener('click', () => addActivityRow());
// Start with 3 empty rows
addActivityRow(); addActivityRow(); addActivityRow();

window.loadActivitySample = function(acts) {
    activityList.innerHTML = ''; activityCount = 0;
    acts.forEach(a => addActivityRow(a.id, a.start, a.end));
};

btnActivity.addEventListener('click', async () => {
    try {
        const rows = activityList.querySelectorAll('.activity-row');
        if (!rows.length) throw new Error("Add at least one activity.");
        const activities = [];
        rows.forEach(r => {
            const id = r.querySelector('.act-id-input').value.trim();
            const start = parseInt(r.querySelector('.act-st-input').value);
            const end = parseInt(r.querySelector('.act-en-input').value);
            if (!id || isNaN(start) || isNaN(end)) throw new Error("All activity fields required.");
            if (start >= end) throw new Error("End time must be after start time.");
            activities.push({id, start, end});
        });

        setLoading(btnActivity, true); resActivity.innerHTML = '';
        const r = await callApi('/activity-selection', {activities});
        
        // Render Timeline Visualization
        const maxT = Math.max(...activities.map(a => a.end), 10);
        const selected = new Set(r.selected_activities);
        
        let timelineRows = activities.map(a => {
            const isSel = selected.has(a.id);
            const left = (a.start / maxT) * 100;
            const width = ((a.end - a.start) / maxT) * 100;
            return `<div class="timeline-row">
                <div class="timeline-label">${a.id}</div>
                <div class="timeline-track">
                    <div class="timeline-bar ${isSel ? 'selected' : 'rejected'}" 
                         style="left:${left}%; width:${width}%">
                        ${a.start}-${a.end}
                    </div>
                </div>
            </div>`;
        }).join('');

        resActivity.innerHTML = `<div class="result-card activity-result">
            <div class="result-title" style="color:var(--indigo)">📅 Optimized Schedule</div>
            <div class="result-grid">
                <div class="result-item"><div class="result-label">Selected Count</div>
                <div class="result-value" style="color:var(--indigo);font-size:1.4rem">${r.selected_activities.length}</div></div>
                <div class="result-item"><div class="result-label">Efficiency</div>
                <div class="result-value" style="color:var(--indigo);font-size:1.4rem">${Math.round((r.selected_activities.length/activities.length)*100)}%</div></div>
            </div>
            <div class="timeline-viz" style="margin-top:20px">${timelineRows}</div>
            <div class="legend" style="margin-top:12px; display:flex; gap:15px; font-size:0.8rem">
                <span style="display:flex; align-items:center; gap:5px"><span style="width:12px;height:12px;background:var(--secondary);border-radius:2px"></span> Selected</span>
                <span style="display:flex; align-items:center; gap:5px"><span style="width:12px;height:12px;background:rgba(255,255,255,0.1);border-radius:2px"></span> Not Scheduled</span>
            </div>
        </div>`;
    } catch(e) { showError(e.message); } finally { setLoading(btnActivity, false); }
});

}); // end DOMContentLoaded
