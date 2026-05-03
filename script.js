const gridContainer = document.getElementById('grid-container');
const startBtn = document.getElementById('start-btn');
const clearPathBtn = document.getElementById('clear-path-btn');
const clearBoardBtn = document.getElementById('clear-board-btn');
const mazeBtn = document.getElementById('maze-btn');

const algoSelect = document.getElementById('algo-select');
const brushSelect = document.getElementById('brush-select');
const speedSelect = document.getElementById('speed-select');

const statExplored = document.getElementById('stat-explored');
const statLength = document.getElementById('stat-length');
const algoTitle = document.getElementById('algo-title');
const algoPros = document.getElementById('algo-pros');
const algoCons = document.getElementById('algo-cons');

const ROWS = 20;
const COLS = 45;

let startNode = { r: 10, c: 10 };
let endNode = { r: 10, c: 35 };

let isMousePressed = false;
let isDraggingStart = false;
let isDraggingEnd = false;

let gridStructure = [];
let nodesExploredCount = 0;

const algorithmsData = {
    'astar': {
        title: "A* (A-Star) Search",
        pros: "The industry standard for pathfinding. Uses a 'heuristic' (smart guess) to sprint toward the target. Guarantees the shortest path while exploring far fewer nodes than Dijkstra.",
        cons: "Slightly more computationally heavy per node than BFS."
    },
    'dijkstra': {
        title: "Dijkstra's Algorithm",
        pros: "The grandfather of routing algorithms. It guarantees the absolute shortest path and perfectly accounts for high-cost terrain (like mud or traffic).",
        cons: "Blind. Without a heuristic, it expands equally in all directions, wasting massive amounts of time checking paths going the wrong way."
    },
    'greedy': {
        title: "Greedy Best-First Search",
        pros: "Incredibly fast. It strictly looks at the heuristic (distance to target) and ignores the cost of the path taken so far.",
        cons: "Does NOT guarantee the shortest path. If it gets stuck behind a wall, it will take terrible, long, winding routes just to get around it."
    },
    'bfs': {
        title: "Breadth-First Search (BFS)",
        pros: "Simple and guarantees the shortest path on a blank grid.",
        cons: "Ignores terrain weights entirely (plows straight through mud). Extremely slow as it explores equally in all directions."
    },
    'dfs': {
        title: "Depth-First Search (DFS)",
        pros: "Uses very little memory.",
        cons: "Completely blind. Does NOT guarantee the shortest path. Often creates bizarre, zigzagging routes."
    }
};

algoSelect.addEventListener('change', (e) => {
    const data = algorithmsData[e.target.value];
    algoTitle.innerText = data.title;
    algoPros.innerText = data.pros;
    algoCons.innerText = data.cons;
});

function createGrid() {
    // THIS IS THE CRITICAL RESPONSIVE UPDATE (1fr instead of 26px)
    gridContainer.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
    gridContainer.innerHTML = '';
    gridStructure = [];

    for (let r = 0; r < ROWS; r++) {
        let rowArray = [];
        for (let c = 0; c < COLS; c++) {
            const node = document.createElement('div');
            node.id = `node-${r}-${c}`;
            node.classList.add('node');
            
            if (r === startNode.r && c === startNode.c) node.classList.add('node-start');
            if (r === endNode.r && c === endNode.c) node.classList.add('node-end');

            node.addEventListener('mousedown', () => handleMouseDown(r, c, node));
            node.addEventListener('mouseenter', () => handleMouseEnter(r, c, node));
            node.addEventListener('mouseup', handleMouseUp);

            gridContainer.appendChild(node);
            
            rowArray.push({
                r, c, isWall: false, weight: 1, isVisited: false, 
                previousNode: null, distance: Infinity, heuristic: 0 
            });
        }
        gridStructure.push(rowArray);
    }
}

function handleMouseDown(r, c, nodeElement) {
    isMousePressed = true;
    if (r === startNode.r && c === startNode.c) isDraggingStart = true;
    else if (r === endNode.r && c === endNode.c) isDraggingEnd = true;
    else drawTerrain(r, c, nodeElement);
}

function handleMouseEnter(r, c, nodeElement) {
    if (!isMousePressed) return;
    if (isDraggingStart && !gridStructure[r][c].isWall && (r !== endNode.r || c !== endNode.c)) {
        document.getElementById(`node-${startNode.r}-${startNode.c}`).classList.remove('node-start');
        startNode = { r, c };
        nodeElement.classList.add('node-start');
    } else if (isDraggingEnd && !gridStructure[r][c].isWall && (r !== startNode.r || c !== startNode.c)) {
        document.getElementById(`node-${endNode.r}-${endNode.c}`).classList.remove('node-end');
        endNode = { r, c };
        nodeElement.classList.add('node-end');
    } else {
        drawTerrain(r, c, nodeElement);
    }
}

function handleMouseUp() {
    isMousePressed = false;
    isDraggingStart = false;
    isDraggingEnd = false;
}
document.addEventListener('mouseup', handleMouseUp);

function drawTerrain(r, c, nodeElement) {
    if ((r === startNode.r && c === startNode.c) || (r === endNode.r && c === endNode.c)) return;
    const brush = brushSelect.value;
    let nodeData = gridStructure[r][c];

    if (brush === 'wall') {
        nodeData.isWall = true; nodeData.weight = 1; nodeElement.className = 'node node-wall'; 
    } else if (brush === 'weight') {
        nodeData.isWall = false; nodeData.weight = 5; nodeElement.className = 'node node-weight';
    }
}

function generateRandomMaze() {
    clearBoard();
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if ((r === startNode.r && c === startNode.c) || (r === endNode.r && c === endNode.c)) continue;
            if (Math.random() < 0.25) { 
                gridStructure[r][c].isWall = true;
                document.getElementById(`node-${r}-${c}`).classList.add('node-wall');
            }
        }
    }
}

function clearPath() {
    nodesExploredCount = 0;
    statExplored.innerText = "0";
    statLength.innerText = "0";

    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            let node = gridStructure[r][c];
            node.isVisited = false;
            node.previousNode = null;
            node.distance = Infinity;
            node.heuristic = 0;
            document.getElementById(`node-${r}-${c}`).classList.remove('node-visited', 'node-path');
        }
    }
}

function clearBoard() { createGrid(); clearPath(); }

async function startAlgorithm() {
    try {
        clearPath();
        toggleButtons(true);
        const choice = algoSelect.value;
        if (choice === 'bfs') await runBFS();
        else if (choice === 'dfs') await runDFS();
        else await runSmartAlgorithms(choice); 
    } catch (error) {
        console.error("Engine Error: ", error);
        alert("The algorithm encountered an error. Check the console.");
        toggleButtons(false);
    }
}

async function runSmartAlgorithms(algoType) {
    let unvisited = [];
    let start = gridStructure[startNode.r][startNode.c];
    start.distance = 0;
    unvisited.push(start);
    const dr = [-1, 0, 1, 0], dc = [0, 1, 0, -1];

    while (unvisited.length > 0) {
        unvisited.sort((a, b) => {
            let costA = algoType === 'dijkstra' ? a.distance : (algoType === 'greedy' ? a.heuristic : a.distance + a.heuristic);
            let costB = algoType === 'dijkstra' ? b.distance : (algoType === 'greedy' ? b.heuristic : b.distance + b.heuristic);
            return costA - costB;
        });

        let current = unvisited.shift();
        if (current.isWall || (algoType !== 'greedy' && current.distance === Infinity)) break; 
        
        if (!current.isVisited) {
            current.isVisited = true;
            animateNode(current.r, current.c);
            if (current.r === endNode.r && current.c === endNode.c) return drawPath(current);
            await sleep(parseInt(speedSelect.value));

            for (let i = 0; i < 4; i++) {
                let nr = current.r + dr[i], nc = current.c + dc[i];
                if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                    let neighbor = gridStructure[nr][nc];
                    if (!neighbor.isVisited && !neighbor.isWall) {
                        let newDist = current.distance + neighbor.weight; 
                        if (newDist < neighbor.distance || algoType === 'greedy') {
                            if (algoType === 'greedy' && unvisited.includes(neighbor)) continue;
                            neighbor.distance = newDist;
                            neighbor.previousNode = current;
                            neighbor.heuristic = Math.abs(nr - endNode.r) + Math.abs(nc - endNode.c);
                            if (!unvisited.includes(neighbor)) unvisited.push(neighbor);
                        }
                    }
                }
            }
        }
    }
    finishSearch(false);
}

async function runBFS() {
    let queue = [gridStructure[startNode.r][startNode.c]];
    gridStructure[startNode.r][startNode.c].isVisited = true;
    const dr = [-1, 0, 1, 0], dc = [0, 1, 0, -1];

    while (queue.length > 0) {
        let current = queue.shift();
        if (current.r === endNode.r && current.c === endNode.c) return drawPath(current);

        for (let i = 0; i < 4; i++) {
            let nr = current.r + dr[i], nc = current.c + dc[i];
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                let neighbor = gridStructure[nr][nc];
                if (!neighbor.isWall && !neighbor.isVisited) {
                    neighbor.isVisited = true;
                    neighbor.previousNode = current;
                    queue.push(neighbor);
                    animateNode(nr, nc);
                    await sleep(parseInt(speedSelect.value));
                }
            }
        }
    }
    finishSearch(false);
}

async function runDFS() {
    let stack = [gridStructure[startNode.r][startNode.c]];
    const dr = [-1, 0, 1, 0], dc = [0, 1, 0, -1];
    while (stack.length > 0) {
        let current = stack.pop(); 
        if (current.r === endNode.r && current.c === endNode.c) return drawPath(current);
        if (!current.isVisited) {
            current.isVisited = true;
            animateNode(current.r, current.c);
            await sleep(parseInt(speedSelect.value));
            for (let i = 0; i < 4; i++) {
                let nr = current.r + dr[i], nc = current.c + dc[i];
                if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                    let neighbor = gridStructure[nr][nc];
                    if (!neighbor.isWall && !neighbor.isVisited) {
                        neighbor.previousNode = current;
                        stack.push(neighbor);
                    }
                }
            }
        }
    }
    finishSearch(false);
}

function animateNode(r, c) {
    nodesExploredCount++;
    statExplored.innerText = nodesExploredCount;
    if ((r === startNode.r && c === startNode.c) || (r === endNode.r && c === endNode.c)) return;
    document.getElementById(`node-${r}-${c}`).classList.add('node-visited');
}

function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

async function drawPath(finalNode) {
    let current = finalNode.previousNode;
    let path = [];
    while (current.previousNode !== null) {
        path.unshift(current);
        current = current.previousNode;
    }
    statLength.innerText = path.length + 1;
    for (let node of path) {
        document.getElementById(`node-${node.r}-${node.c}`).classList.add('node-path');
        await sleep(20);
    }
    finishSearch(true);
}

function finishSearch(success) {
    if (!success) alert("No path found! Target is blocked.");
    toggleButtons(false);
}

function toggleButtons(disabled) {
    startBtn.disabled = disabled;
    clearPathBtn.disabled = disabled;
    clearBoardBtn.disabled = disabled;
    mazeBtn.disabled = disabled;
    algoSelect.disabled = disabled;
    brushSelect.disabled = disabled;
}

// Initialize grid on load
createGrid();

// Link the buttons to the functions
startBtn.addEventListener('click', startAlgorithm);
clearPathBtn.addEventListener('click', clearPath);
clearBoardBtn.addEventListener('click', clearBoard);
mazeBtn.addEventListener('click', generateRandomMaze);

// Add this right below your existing Event Listeners at the bottom of the file

const themeSelect = document.getElementById('theme-select');

// Theme Switcher Logic
themeSelect.addEventListener('change', (e) => {
    // Remove all existing theme classes
    document.body.classList.remove('theme-dark', 'theme-light', 'theme-neon', 'theme-terminal');
    // Add the newly selected theme class
    document.body.classList.add(e.target.value);
});