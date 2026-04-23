// ===== SMART LOGISTICS DASHBOARD — Core =====
document.addEventListener('DOMContentLoaded', () => {
// --- Navigation ---
const navItems = document.querySelectorAll('.nav-item');
const panels = document.querySelectorAll('.module-panel');
const mobileToggle = document.getElementById('mobile-toggle');
const sidebar = document.getElementById('sidebar');
const errorBanner = document.getElementById('error-message');

window.activeModule = 'route';

navItems.forEach(btn => {
    btn.addEventListener('click', () => {
        const mod = btn.dataset.module;
        window.activeModule = mod;
        navItems.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        panels.forEach(p => { p.classList.remove('active'); });
        const target = document.getElementById('panel-' + mod);
        if (target) target.classList.add('active');
        if (sidebar.classList.contains('open')) sidebar.classList.remove('open');
    });
});

if (mobileToggle) mobileToggle.addEventListener('click', () => sidebar.classList.toggle('open'));

// --- Viz mode toggles ---
const vizToggles = document.querySelectorAll('.viz-toggle');
window.vizMode = 'route';
vizToggles.forEach(btn => {
    btn.addEventListener('click', () => {
        window.vizMode = btn.dataset.mode;
        vizToggles.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        window.redrawCanvas();
    });
});

// --- Utilities ---
window.showError = function(msg) {
    errorBanner.textContent = msg;
    errorBanner.classList.remove('hidden');
    setTimeout(() => errorBanner.classList.add('hidden'), 5000);
};

window.parseMatrix = function(str) {
    if (!str.trim()) throw new Error("Matrix is empty.");
    return str.trim().split('\n').map(row => {
        const cols = row.trim().split(/\s+/).map(Number);
        if (cols.some(isNaN)) throw new Error("Invalid number in matrix.");
        return cols;
    });
};

window.parseArray = function(str) {
    if (!str.trim()) return [];
    const arr = str.trim().split(/\s+/).map(Number);
    if (arr.some(isNaN)) throw new Error("Invalid number in array.");
    return arr;
};

window.setLoading = function(btn, loading) {
    const t = btn.querySelector('.btn-text'), l = btn.querySelector('.loader');
    btn.disabled = loading;
    if (loading) { t.classList.add('hidden'); l.classList.remove('hidden'); }
    else { t.classList.remove('hidden'); l.classList.add('hidden'); }
};

window.callApi = async function(endpoint, payload) {
    const res = await fetch(endpoint, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || 'HTTP ' + res.status);
    return data;
};

window.getRouteHtml = function(arr) {
    if (!arr || !arr.length) return '<p class="result-value">No route</p>';
    return '<div class="route-sequence">' + arr.map(n => '<span class="node">' + n + '</span>').join('<span class="arrow">→</span>') + '</div>';
};

// --- Canvas Visualization ---
const canvas = document.getElementById('route-canvas');
const ctx = canvas ? canvas.getContext('2d') : null;
let nodePositions = [];
let animationId = null;

window.graphState = { n:0, matrix:null, route:null, mstEdges:null, colors:null };

window.initNodes = function(n) {
    if (!n || n <= 0) { nodePositions = []; return; }
    if (nodePositions.length === n) return;
    nodePositions = [];
    const pad=60, w=canvas.width-pad*2, h=canvas.height-pad*2, cx=canvas.width/2, cy=canvas.height/2;
    if (n===1) { nodePositions.push({x:cx,y:cy,id:0}); return; }
    if (n===2) { nodePositions.push({x:cx-w/3,y:cy,id:0},{x:cx+w/3,y:cy,id:1}); return; }
    for (let i=0;i<n;i++) {
        let placed=false, att=0;
        while(!placed && att<500) {
            let x=pad+Math.random()*w, y=pad+Math.random()*h, ok=true;
            for (let j=0;j<nodePositions.length;j++) {
                let dx=x-nodePositions[j].x, dy=y-nodePositions[j].y;
                if (Math.sqrt(dx*dx+dy*dy) < (att>200?35:55)) { ok=false; break; }
            }
            if (ok) { nodePositions.push({x,y,id:i}); placed=true; }
            att++;
        }
    }
};

function drawArrow(fromx,fromy,tox,toy,w2,color) {
    let hl=15, a=Math.atan2(toy-fromy,tox-fromx);
    ctx.save(); ctx.strokeStyle=color; ctx.beginPath(); ctx.moveTo(fromx,fromy);
    ctx.lineTo(tox,toy); ctx.lineWidth=w2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tox,toy);
    ctx.lineTo(tox-hl*Math.cos(a-Math.PI/6),toy-hl*Math.sin(a-Math.PI/6));
    ctx.lineTo(tox-hl*Math.cos(a+Math.PI/6),toy-hl*Math.sin(a+Math.PI/6));
    ctx.closePath(); ctx.fillStyle=color; ctx.fill(); ctx.restore();
}

function drawLine(x1,y1,x2,y2,w2,color) {
    ctx.save(); ctx.strokeStyle=color; ctx.lineWidth=w2;
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); ctx.restore();
}

const ZONE_COLORS = ['#3b82f6','#10b981','#f59e0b','#f43f5e','#8b5cf6','#06b6d4','#ec4899','#84cc16','#f97316','#14b8a6'];

function drawNodes(highlight, colorMap) {
    if (!ctx) return;
    for (let i=0;i<nodePositions.length;i++) {
        let nd=nodePositions[i], hl=highlight && highlight.includes(nd.id);
        let fillC = '#1e293b', strokeC = '#3b82f6';
        if (colorMap && colorMap[nd.id] !== undefined) {
            fillC = ZONE_COLORS[colorMap[nd.id] % ZONE_COLORS.length];
            strokeC = '#fff';
        } else if (hl) { fillC='#10b981'; strokeC='#fff'; }
        ctx.beginPath(); ctx.arc(nd.x,nd.y,20,0,2*Math.PI);
        ctx.fillStyle=fillC; ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle=strokeC; ctx.stroke();
        ctx.fillStyle=(hl||colorMap)?'#fff':'#f8fafc'; ctx.font='bold 16px Inter';
        ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(nd.id,nd.x,nd.y);
    }
}

function drawBaseEdges(n, matrix) {
    if (!matrix) return;
    ctx.lineWidth=1; ctx.strokeStyle='rgba(255,255,255,0.08)';
    for (let i=0;i<n;i++) for (let j=i+1;j<n;j++) {
        if (matrix[i]&&matrix[i][j]&&nodePositions[i]&&nodePositions[j]) {
            ctx.beginPath(); ctx.moveTo(nodePositions[i].x,nodePositions[i].y);
            ctx.lineTo(nodePositions[j].x,nodePositions[j].y); ctx.stroke();
        }
    }
}

window.redrawCanvas = function() {
    if (!ctx) return;
    const gs = window.graphState;
    if (gs.n <= 0) { ctx.clearRect(0,0,canvas.width,canvas.height); return; }
    if (!nodePositions.length || nodePositions.length !== gs.n) window.initNodes(gs.n);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    drawBaseEdges(gs.n, gs.matrix);

    if (window.vizMode === 'mst' && gs.mstEdges) {
        gs.mstEdges.forEach(e => {
            let p1=nodePositions[e.u], p2=nodePositions[e.v];
            if (p1&&p2) {
                drawLine(p1.x,p1.y,p2.x,p2.y,4,'#f59e0b');
                let mx=(p1.x+p2.x)/2, my=(p1.y+p2.y)/2;
                ctx.fillStyle='#fbbf24'; ctx.font='bold 12px Inter';
                ctx.textAlign='center'; ctx.fillText(e.weight,mx,my-10);
            }
        });
        drawNodes(null, null);
    } else if (window.vizMode === 'coloring' && gs.colors) {
        let cm = {}; gs.colors.forEach((c,i) => cm[i]=c);
        drawNodes(null, cm);
    } else if (window.vizMode === 'route' && gs.route && gs.route.length > 1) {
        for (let i=0;i<gs.route.length-1;i++) {
            let p1=nodePositions[gs.route[i]], p2=nodePositions[gs.route[i+1]];
            if (!p1||!p2) continue;
            let dx=p2.x-p1.x, dy=p2.y-p1.y, len=Math.sqrt(dx*dx+dy*dy);
            if (len<=0) continue;
            drawArrow(p1.x,p1.y,p2.x-(dx/len)*22,p2.y-(dy/len)*22,4,'#10b981');
        }
        drawNodes(gs.route, null);
    } else {
        drawNodes(null, null);
    }
};

window.animateRoute = function(route, matrix, skip) {
    if (!ctx || !route || route.length < 2) return;
    window.graphState.route = route;
    if (animationId) cancelAnimationFrame(animationId);
    if (skip) { window.redrawCanvas(); return; }
    let step=0, prog=0;
    function frame() {
        ctx.clearRect(0,0,canvas.width,canvas.height);
        drawBaseEdges(window.graphState.n, matrix);
        for (let i=0;i<step;i++) {
            let p1=nodePositions[route[i]], p2=nodePositions[route[i+1]];
            if (!p1||!p2) continue;
            let dx=p2.x-p1.x, dy=p2.y-p1.y, len=Math.sqrt(dx*dx+dy*dy);
            if (len>0) drawArrow(p1.x,p1.y,p2.x-(dx/len)*22,p2.y-(dy/len)*22,4,'#10b981');
        }
        if (step < route.length-1) {
            let p1=nodePositions[route[step]], p2=nodePositions[route[step+1]];
            if (p1&&p2) {
                let dx=p2.x-p1.x, dy=p2.y-p1.y, len=Math.sqrt(dx*dx+dy*dy);
                if (len>0) {
                    let ex=p1.x+dx*prog, ey=p1.y+dy*prog;
                    if (prog>=0.9) { ex=p2.x-(dx/len)*22; ey=p2.y-(dy/len)*22; }
                    drawArrow(p1.x,p1.y,ex,ey,4,'#3b82f6');
                }
            }
            prog+=0.05;
            if (prog>=1) { prog=0; step++; }
            drawNodes(route.slice(0,step+1),null);
            animationId = requestAnimationFrame(frame);
        } else { drawNodes(route,null); }
    }
    frame();
};

// --- Sample Data ---
const SAMPLES = [
    { 
      name: "Metropolitan Hub",
      routing:{n:5,matrix:"0 12 8 25 15\n12 0 18 10 22\n8 18 0 30 14\n25 10 30 0 18\n15 22 14 18 0"},
      load:{n:6,weights:"5 10 3 8 2 4",values:"20 40 10 25 5 15",dest:"1 2 3 4 1 2",capacity:15},
      jobs:[{id:"M1",deadline:2,profit:100},{id:"M2",deadline:1,profit:50},{id:"M3",deadline:2,profit:200},{id:"M4",deadline:1,profit:75}],
      activities:[{id:"Slot-A",start:1,end:3},{id:"Slot-B",start:2,end:5},{id:"Slot-C",start:4,end:6},{id:"Slot-D",start:7,end:10},{id:"Slot-E",start:6,end:8}]
    },
    { 
      name: "Rural Supply Chain",
      routing:{n:6,matrix:"0 45 60 80 120 150\n45 0 30 50 90 110\n60 30 0 40 70 90\n80 50 40 0 45 65\n120 90 70 45 0 25\n150 110 90 65 25 0"},
      load:{n:4,weights:"10 20 15 25",values:"100 250 180 300",dest:"2 5 1 4",capacity:40},
      jobs:[{id:"R1",deadline:3,profit:500},{id:"R2",deadline:5,profit:800},{id:"R3",deadline:2,profit:400}],
      activities:[{id:"Day-1",start:8,end:12},{id:"Day-2",start:13,end:17},{id:"Day-3",start:10,end:14},{id:"Day-4",start:15,end:19}]
    },
    { 
      name: "Industrial Port",
      routing:{n:4,matrix:"0 10 2 15\n10 0 12 5\n2 12 0 10\n15 5 10 0"},
      load:{n:8,weights:"2 2 3 5 1 4 6 3",values:"10 15 20 30 5 25 40 18",dest:"2 3 0 1 2 3 0 1",capacity:12},
      jobs:[{id:"P1",deadline:1,profit:1000},{id:"P2",deadline:1,profit:1200},{id:"P3",deadline:2,profit:1500},{id:"P4",deadline:2,profit:900},{id:"P5",deadline:1,profit:800}],
      activities:[{id:"Shift-1",start:0,end:4},{id:"Shift-2",start:4,end:8},{id:"Shift-3",start:8,end:12},{id:"Shift-4",start:2,end:6},{id:"Shift-5",start:6,end:10},{id:"Shift-6",start:10,end:14}]
    },
    { 
      name: "E-commerce Express",
      routing:{n:7,matrix:"0 5 8 12 15 10 20\n5 0 4 10 12 8 15\n8 4 0 6 10 5 12\n12 10 6 0 5 8 10\n15 12 10 5 0 4 8\n10 8 5 8 4 0 6\n20 15 12 10 8 6 0"},
      load:{n:10,weights:"1 1 2 1 3 2 1 2 1 4",values:"5 8 12 6 20 15 7 10 5 25",dest:"1 2 3 4 5 6 0 1 2 3",capacity:10},
      jobs:[{id:"E1",deadline:1,profit:50},{id:"E2",deadline:1,profit:60},{id:"E3",deadline:2,profit:70},{id:"E4",deadline:2,profit:80},{id:"E5",deadline:3,profit:90},{id:"E6",deadline:3,profit:100}],
      activities:[{id:"Del-1",start:9,end:10},{id:"Del-2",start:10,end:11},{id:"Del-3",start:11,end:12},{id:"Del-4",start:9,end:11},{id:"Del-5",start:10,end:12},{id:"Del-6",start:12,end:13},{id:"Del-7",start:13,end:14}]
    },
    { 
      name: "Suburban Distribution",
      routing:{n:5,matrix:"0 15 20 10 25\n15 0 12 18 10\n20 12 0 15 30\n10 18 15 0 20\n25 10 30 20 0"},
      load:{n:5,weights:"4 6 8 5 10",values:"10 20 30 15 40",dest:"3 4 1 2 0",capacity:20},
      jobs:[{id:"S1",deadline:2,profit:150},{id:"S2",deadline:1,profit:100},{id:"S3",deadline:3,profit:200},{id:"S4",deadline:2,profit:180}],
      activities:[{id:"Sub-1",start:1,end:4},{id:"Sub-2",start:3,end:6},{id:"Sub-3",start:5,end:8},{id:"Sub-4",start:7,end:10},{id:"Sub-5",start:2,end:5}]
    }
];

document.getElementById('btn-load-sample').addEventListener('click', () => {
    const s = SAMPLES[Math.floor(Math.random()*SAMPLES.length)];
    console.log(`Loading Scenario: ${s.name}`);
    document.getElementById('route-n').value = s.routing.n;
    document.getElementById('route-matrix').value = s.routing.matrix;
    document.getElementById('load-n').value = s.load.n;
    document.getElementById('load-weights').value = s.load.weights;
    document.getElementById('load-values').value = s.load.values;
    document.getElementById('load-dest').value = s.load.dest;
    document.getElementById('load-capacity').value = s.load.capacity;
    document.getElementById('mst-n').value = s.routing.n;
    document.getElementById('mst-matrix').value = s.routing.matrix;
    document.getElementById('color-n').value = s.routing.n;
    document.getElementById('floyd-n').value = s.routing.n;
    document.getElementById('floyd-matrix').value = s.routing.matrix;
    // Build adjacency for coloring
    let m = parseMatrix(s.routing.matrix);
    let adj = m.map(r => r.map(v => v > 0 ? 1 : 0));
    document.getElementById('color-matrix').value = adj.map(r=>r.join(' ')).join('\n');
    document.getElementById('color-count').value = 3;
    document.getElementById('use-exact-dp').checked = true;
    // Load jobs
    if (window.loadJobSample) window.loadJobSample(s.jobs);
    // Load activities
    if (window.loadActivitySample) window.loadActivitySample(s.activities);
    // Draw graph
    nodePositions = [];
    window.graphState = {n:s.routing.n, matrix:m, route:null, mstEdges:null, colors:null};
    window.initNodes(s.routing.n);
    window.redrawCanvas();
});

}); // end DOMContentLoaded
