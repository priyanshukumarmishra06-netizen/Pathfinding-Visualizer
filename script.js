// ========================================
// PATHFINDING VISUALIZER — COMPLETE LOGIC
// ========================================

// ===== CONSTANTS =====
const ROWS = 20;
const COLS = 40;
const START = { row: 10, col: 10 };
const END = { row: 10, col: 30 };

// ===== STATE =====
let grid = [];
let isMouseDown = false;
let isDrawingWall = false;
let isRunning = false;

// ===== DOM REFS =====
const gridEl = document.getElementById('grid');
const algoSelect = document.getElementById('algoSelect');
const speedSelect = document.getElementById('speedSelect');
const visualizeBtn = document.getElementById('visualizeBtn');
const mazeBtn = document.getElementById('mazeBtn');
const clearBtn = document.getElementById('clearBtn');

// ========================================
// CELL CLASS
// ========================================
class Cell {
    constructor(row, col) {
        this.row = row;
        this.col = col;
        this.isStart = row === START.row && col === START.col;
        this.isEnd = row === END.row && col === END.col;
        this.isWall = false;
        this.isVisited = false;
        this.isPath = false;
        this.distance = Infinity;
        this.heuristic = 0;
        this.previous = null;
        this.weight = 1;
    }

    reset() {
        this.isVisited = false;
        this.isPath = false;
        this.distance = Infinity;
        this.heuristic = 0;
        this.previous = null;
    }

    getElement() {
        return document.querySelector(`[data-row="${this.row}"][data-col="${this.col}"]`);
    }

    updateDOM() {
        const el = this.getElement();
        if (!el) return;
        el.className = 'cell';
        if (this.isStart) el.classList.add('start');
        if (this.isEnd) el.classList.add('end');
        if (this.isWall) el.classList.add('wall');
        if (this.isVisited) el.classList.add('visited');
        if (this.isPath) el.classList.add('path');
    }
}

// ========================================
// GRID BUILDING
// ========================================
function buildGrid() {
    grid = [];
    for (let r = 0; r < ROWS; r++) {
        const row = [];
        for (let c = 0; c < COLS; c++) {
            row.push(new Cell(r, c));
        }
        grid.push(row);
    }
    renderGrid();
}

function renderGrid() {
    gridEl.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
    gridEl.innerHTML = '';
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const cell = grid[r][c];
            const div = document.createElement('div');
            div.className = 'cell';
            div.dataset.row = r;
            div.dataset.col = c;
            if (cell.isStart) div.classList.add('start');
            if (cell.isEnd) div.classList.add('end');
            if (cell.isWall) div.classList.add('wall');
            gridEl.appendChild(div);
        }
    }
}

// ========================================
// MOUSE EVENTS (Wall Drawing)
// ========================================
function getCellFromEvent(e) {
    const target = e.target.closest('.cell');
    if (!target) return null;
    const row = parseInt(target.dataset.row);
    const col = parseInt(target.dataset.col);
    if (isNaN(row) || isNaN(col)) return null;
    return grid[row][col];
}

gridEl.addEventListener('mousedown', (e) => {
    if (isRunning) return;
    const cell = getCellFromEvent(e);
    if (!cell) return;
    if (cell.isStart || cell.isEnd) return;
    isMouseDown = true;
    isDrawingWall = !cell.isWall;
    cell.isWall = isDrawingWall;
    cell.updateDOM();
});

gridEl.addEventListener('mouseenter', (e) => {
    if (!isMouseDown || isRunning) return;
    const cell = getCellFromEvent(e);
    if (!cell) return;
    if (cell.isStart || cell.isEnd) return;
    cell.isWall = isDrawingWall;
    cell.updateDOM();
});

document.addEventListener('mouseup', () => {
    isMouseDown = false;
});

// ========================================
// RESET VISUALS
// ========================================
function resetVisuals() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const cell = grid[r][c];
            if (!cell.isStart && !cell.isEnd) {
                cell.isVisited = false;
                cell.isPath = false;
            }
            cell.distance = Infinity;
            cell.heuristic = 0;
            cell.previous = null;
            cell.updateDOM();
        }
    }
}

function clearBoard() {
    if (isRunning) return;
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const cell = grid[r][c];
            if (!cell.isStart && !cell.isEnd) {
                cell.isWall = false;
                cell.isVisited = false;
                cell.isPath = false;
            }
            cell.distance = Infinity;
            cell.heuristic = 0;
            cell.previous = null;
            cell.updateDOM();
        }
    }
}

// ========================================
// MAZE GENERATION (Random Walls)
// ========================================
function generateMaze() {
    if (isRunning) return;
    clearBoard();
    const wallCount = Math.floor(ROWS * COLS * 0.3);
    let placed = 0;
    while (placed < wallCount) {
        const r = Math.floor(Math.random() * ROWS);
        const c = Math.floor(Math.random() * COLS);
        const cell = grid[r][c];
        if (!cell.isStart && !cell.isEnd) {
            cell.isWall = true;
            cell.updateDOM();
            placed++;
        }
    }
}

// ========================================
// NEIGHBORS
// ========================================
function getNeighbors(cell) {
    const { row, col } = cell;
    const dirs = [[-1,0], [1,0], [0,-1], [0,1]];
    const result = [];
    for (const [dr, dc] of dirs) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
            result.push(grid[nr][nc]);
        }
    }
    return result;
}

function getNeighborsWithDiagonal(cell) {
    const { row, col } = cell;
    const dirs = [[-1,0], [1,0], [0,-1], [0,1], [-1,-1], [-1,1], [1,-1], [1,1]];
    const result = [];
    for (const [dr, dc] of dirs) {
        const nr = row + dr;
        const nc = col + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
            result.push(grid[nr][nc]);
        }
    }
    return result;
}

// ========================================
// HEURISTIC (Manhattan)
// ========================================
function heuristic(cell) {
    return Math.abs(cell.row - END.row) + Math.abs(cell.col - END.col);
}

// ========================================
// ALGORITHMS
// ========================================
function getAlgo(algo) {
    const map = {
        bfs: bfs,
        dfs: dfs,
        dijkstra: dijkstra,
        astar: astar,
    };
    return map[algo] || bfs;
}

// ---- BFS ----
function* bfs() {
    const start = grid[START.row][START.col];
    const end = grid[END.row][END.col];
    const queue = [start];
    const visited = new Set();
    visited.add(start);
    start.distance = 0;
    let idx = 0;

    while (idx < queue.length) {
        const curr = queue[idx++];
        yield curr;

        if (curr === end) break;

        for (const neighbor of getNeighbors(curr)) {
            if (visited.has(neighbor) || neighbor.isWall) continue;
            visited.add(neighbor);
            neighbor.previous = curr;
            neighbor.distance = curr.distance + 1;
            queue.push(neighbor);
        }
    }
}

// ---- DFS ----
function* dfs() {
    const start = grid[START.row][START.col];
    const end = grid[END.row][END.col];
    const stack = [start];
    const visited = new Set();
    visited.add(start);
    start.distance = 0;

    while (stack.length > 0) {
        const curr = stack.pop();
        yield curr;

        if (curr === end) break;

        for (const neighbor of getNeighbors(curr)) {
            if (visited.has(neighbor) || neighbor.isWall) continue;
            visited.add(neighbor);
            neighbor.previous = curr;
            neighbor.distance = curr.distance + 1;
            stack.push(neighbor);
        }
    }
}

// ---- Dijkstra ----
function* dijkstra() {
    const start = grid[START.row][START.col];
    const end = grid[END.row][END.col];
    const pq = new MinHeap();
    const visited = new Set();

    start.distance = 0;
    pq.push(start);

    while (!pq.isEmpty()) {
        const curr = pq.pop();
        if (visited.has(curr)) continue;
        visited.add(curr);
        yield curr;

        if (curr === end) break;

        for (const neighbor of getNeighbors(curr)) {
            if (visited.has(neighbor) || neighbor.isWall) continue;
            const alt = curr.distance + neighbor.weight;
            if (alt < neighbor.distance) {
                neighbor.distance = alt;
                neighbor.previous = curr;
                pq.push(neighbor);
            }
        }
    }
}

// ---- A* ----
function* astar() {
    const start = grid[START.row][START.col];
    const end = grid[END.row][END.col];
    const pq = new MinHeap();
    const visited = new Set();

    start.distance = 0;
    start.heuristic = heuristic(start);
    pq.push(start);

    while (!pq.isEmpty()) {
        const curr = pq.pop();
        if (visited.has(curr)) continue;
        visited.add(curr);
        yield curr;

        if (curr === end) break;

        for (const neighbor of getNeighbors(curr)) {
            if (visited.has(neighbor) || neighbor.isWall) continue;
            const alt = curr.distance + neighbor.weight;
            if (alt < neighbor.distance) {
                neighbor.distance = alt;
                neighbor.heuristic = heuristic(neighbor);
                neighbor.previous = curr;
                pq.push(neighbor);
            }
        }
    }
}

// ========================================
// MIN HEAP
// ========================================
class MinHeap {
    constructor() {
        this.heap = [];
    }

    push(cell) {
        this.heap.push(cell);
        this._bubbleUp(this.heap.length - 1);
    }

    pop() {
        if (this.heap.length === 0) return null;
        const top = this.heap[0];
        const last = this.heap.pop();
        if (this.heap.length > 0) {
            this.heap[0] = last;
            this._sinkDown(0);
        }
        return top;
    }

    isEmpty() {
        return this.heap.length === 0;
    }

    _bubbleUp(idx) {
        while (idx > 0) {
            const parent = Math.floor((idx - 1) / 2);
            if (this._compare(idx, parent) >= 0) break;
            [this.heap[idx], this.heap[parent]] = [this.heap[parent], this.heap[idx]];
            idx = parent;
        }
    }

    _sinkDown(idx) {
        while (true) {
            let smallest = idx;
            const left = 2 * idx + 1;
            const right = 2 * idx + 2;
            if (left < this.heap.length && this._compare(left, smallest) < 0) smallest = left;
            if (right < this.heap.length && this._compare(right, smallest) < 0) smallest = right;
            if (smallest === idx) break;
            [this.heap[idx], this.heap[smallest]] = [this.heap[smallest], this.heap[idx]];
            idx = smallest;
        }
    }

    _compare(i, j) {
        const a = this.heap[i];
        const b = this.heap[j];
        const f = (cell) => cell.distance + cell.heuristic;
        const va = f(a), vb = f(b);
        if (va !== vb) return va - vb;
        return a.distance - b.distance;
    }
}

// ========================================
// VISUALIZATION
// ========================================
async function visualize() {
    if (isRunning) return;
    resetVisuals();

    const algo = algoSelect.value;
    const speed = speedSelect.value;
    const generator = getAlgo(algo)();

    const delays = { slow: 60, medium: 25, fast: 5 };
    const delay = delays[speed] || 25;

    isRunning = true;
    visualizeBtn.textContent = '⏳ Running...';
    visualizeBtn.disabled = true;

    let visitedNodes = 0;
    let pathFound = false;
    let endNode = null;

    // Run algorithm
    for (const cell of generator) {
        if (cell !== grid[START.row][START.col] && cell !== grid[END.row][END.col]) {
            cell.isVisited = true;
            cell.updateDOM();
            visitedNodes++;
            await sleep(delay);
        }
        if (cell.row === END.row && cell.col === END.col) {
            endNode = cell;
            pathFound = true;
            break;
        }
    }

    // Reconstruct path
    if (pathFound && endNode) {
        let curr = endNode;
        while (curr && curr !== grid[START.row][START.col]) {
            if (curr !== grid[END.row][END.col]) {
                curr.isPath = true;
                curr.updateDOM();
            }
            curr = curr.previous;
            await sleep(delay * 0.5);
        }
    }

    isRunning = false;
    visualizeBtn.textContent = '▶ Visualize';
    visualizeBtn.disabled = false;

    console.log(`✅ ${algo.toUpperCase()} — Visited: ${visitedNodes}, Path Found: ${pathFound}`);
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ========================================
// EVENT BINDING
// ========================================
visualizeBtn.addEventListener('click', visualize);
mazeBtn.addEventListener('click', generateMaze);
clearBtn.addEventListener('click', clearBoard);

// ========================================
// INIT
// ========================================
buildGrid();