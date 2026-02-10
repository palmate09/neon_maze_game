'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import './game.css';

// ============================================================================
// Game Configuration
// ============================================================================
const CONFIG = {
    gridSize: 10,
    difficulty: {
        easy: { wallDensity: 0.10, name: 'Easy' },
        medium: { wallDensity: 0.15, name: 'Medium' },
        hard: { wallDensity: 0.20, name: 'Hard' },
    },
};

// ============================================================================
// Utility Functions
// ============================================================================
function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function countReachableCells(maze, startRow, startCol, size) {
    const visited = new Set();
    const queue = [{ row: startRow, col: startCol }];
    visited.add(`${startRow},${startCol}`);
    const directions = [
        { row: -1, col: 0 }, { row: 1, col: 0 },
        { row: 0, col: -1 }, { row: 0, col: 1 },
    ];
    while (queue.length > 0) {
        const current = queue.shift();
        for (const dir of directions) {
            const newRow = current.row + dir.row;
            const newCol = current.col + dir.col;
            const key = `${newRow},${newCol}`;
            if (newRow >= 0 && newRow < size && newCol >= 0 && newCol < size &&
                !visited.has(key) && maze[newRow][newCol].type !== 'wall') {
                visited.add(key);
                queue.push({ row: newRow, col: newCol });
            }
        }
    }
    return visited.size;
}

function validateMaze(maze, size) {
    let playableCount = 0;
    for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
            if (maze[row][col].type !== 'wall') playableCount++;
        }
    }
    if (playableCount < (size * size) * 0.4) return false;
    const reachable = countReachableCells(maze, 0, 0, size);
    return reachable === playableCount;
}

function generateMaze(gridSize, difficulty) {
    const size = gridSize;
    const wallDensity = CONFIG.difficulty[difficulty].wallDensity;
    const maze = [];
    for (let row = 0; row < size; row++) {
        maze[row] = [];
        for (let col = 0; col < size; col++) {
            maze[row][col] = { type: 'empty', visited: false };
        }
    }
    const totalCells = size * size;
    const wallCount = Math.floor(totalCells * wallDensity);
    const wallPositions = [];
    const reservedPositions = new Set(['0,0']);
    while (wallPositions.length < wallCount) {
        const row = randomInt(0, size - 1);
        const col = randomInt(0, size - 1);
        const key = `${row},${col}`;
        if (!reservedPositions.has(key)) {
            reservedPositions.add(key);
            wallPositions.push({ row, col });
        }
    }
    wallPositions.forEach(pos => { maze[pos.row][pos.col].type = 'wall'; });
    if (!validateMaze(maze, size)) return generateMaze(gridSize, difficulty);
    return maze;
}

function pickTarget(maze, visitedCells, playerRow, playerCol, size) {
    const targetRow = size - 1;
    const targetCol = size - 1;
    if (maze[targetRow][targetCol].type !== 'wall' &&
        !visitedCells.has(`${targetRow},${targetCol}`) &&
        !(targetRow === playerRow && targetCol === playerCol)) {
        return { row: targetRow, col: targetCol };
    }
    for (let row = size - 1; row >= 0; row--) {
        for (let col = size - 1; col >= 0; col--) {
            const cellKey = `${row},${col}`;
            if (maze[row][col].type !== 'wall' && !visitedCells.has(cellKey) &&
                !(row === playerRow && col === playerCol)) {
                return { row, col };
            }
        }
    }
    return { row: targetRow, col: targetCol };
}

function countPlayableCells(maze, size) {
    let count = 0;
    for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
            if (maze[row][col].type !== 'wall') count++;
        }
    }
    return count;
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

// ============================================================================
// Game Component
// ============================================================================
export default function PlayPage() {
    const [player, setPlayer] = useState(null);
    const [gridSize, setGridSize] = useState(10);
    const [difficulty, setDifficulty] = useState('medium');
    const [maze, setMaze] = useState([]);
    const [playerPos, setPlayerPos] = useState({ row: 0, col: 0 });
    const [target, setTarget] = useState({ row: 0, col: 0 });
    const [visitedCells, setVisitedCells] = useState(new Set(['0,0']));
    const [moveCount, setMoveCount] = useState(0);
    const [totalPlayable, setTotalPlayable] = useState(0);
    const [gameWon, setGameWon] = useState(false);
    const [timer, setTimer] = useState(0);
    const [timerRunning, setTimerRunning] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [scoreResult, setScoreResult] = useState(null);

    const timerRef = useRef(null);
    const gameInitialized = useRef(false);

    // Check if player is registered
    useEffect(() => {
        const stored = localStorage.getItem('player');
        if (stored) {
            setPlayer(JSON.parse(stored));
        }
    }, []);

    // Initialize game
    const initGame = useCallback((newGridSize, newDifficulty) => {
        const gs = newGridSize || gridSize;
        const diff = newDifficulty || difficulty;
        const newMaze = generateMaze(gs, diff);
        const playable = countPlayableCells(newMaze, gs);
        const initialVisited = new Set(['0,0']);
        newMaze[0][0].visited = true;
        const newTarget = pickTarget(newMaze, initialVisited, 0, 0, gs);

        setMaze(newMaze);
        setPlayerPos({ row: 0, col: 0 });
        setTarget(newTarget);
        setVisitedCells(initialVisited);
        setMoveCount(0);
        setTotalPlayable(playable);
        setGameWon(false);
        setTimer(0);
        setTimerRunning(false);
        setShowModal(false);
        setScoreResult(null);

        if (timerRef.current) clearInterval(timerRef.current);
    }, [gridSize, difficulty]);

    useEffect(() => {
        if (!gameInitialized.current) {
            initGame(10, 'medium');
            gameInitialized.current = true;
        }
    }, [initGame]);

    // Timer
    useEffect(() => {
        if (timerRunning && !gameWon) {
            timerRef.current = setInterval(() => {
                setTimer(prev => prev + 1);
            }, 1000);
        }
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, [timerRunning, gameWon]);

    // Save score when game is won
    async function saveScore(moves, timeSeconds) {
        if (!player) return;
        try {
            const res = await fetch('/api/scores', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    playerId: player.id,
                    gridSize,
                    difficulty,
                    moves,
                    timeSeconds,
                    coveragePercent: 100,
                }),
            });
            const data = await res.json();
            if (res.ok) {
                setScoreResult(data);
            }
        } catch (error) {
            console.error('Failed to save score:', error);
        }
    }

    // Move player
    function movePlayer(direction) {
        if (gameWon || maze.length === 0) return;

        let newRow = playerPos.row;
        let newCol = playerPos.col;

        switch (direction) {
            case 'up': newRow--; break;
            case 'down': newRow++; break;
            case 'left': newCol--; break;
            case 'right': newCol++; break;
            default: return;
        }

        if (newRow < 0 || newRow >= gridSize || newCol < 0 || newCol >= gridSize) return;
        if (maze[newRow][newCol].type === 'wall') return;

        if (!timerRunning) setTimerRunning(true);

        const newVisited = new Set(visitedCells);
        newVisited.add(`${newRow},${newCol}`);

        const newMaze = maze.map(row => row.map(cell => ({ ...cell })));
        newMaze[newRow][newCol].visited = true;

        const newMoveCount = moveCount + 1;
        let newTarget = target;

        if (newRow === target.row && newCol === target.col) {
            newTarget = pickTarget(newMaze, newVisited, newRow, newCol, gridSize);
        }

        setMaze(newMaze);
        setPlayerPos({ row: newRow, col: newCol });
        setVisitedCells(newVisited);
        setMoveCount(newMoveCount);
        setTarget(newTarget);

        if (newVisited.size >= totalPlayable) {
            setGameWon(true);
            setTimerRunning(false);
            setShowModal(true);
            if (timerRef.current) clearInterval(timerRef.current);
            saveScore(newMoveCount, timer);
        }
    }

    // Keyboard handler
    useEffect(() => {
        function handleKeyDown(e) {
            const keyMap = {
                'ArrowUp': 'up', 'ArrowDown': 'down',
                'ArrowLeft': 'left', 'ArrowRight': 'right',
                'w': 'up', 's': 'down', 'a': 'left', 'd': 'right',
            };
            const direction = keyMap[e.key];
            if (direction) {
                e.preventDefault();
                movePlayer(direction);
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    });

    function getCellClass(row, col) {
        if (maze.length === 0) return 'cell';
        const cellData = maze[row]?.[col];
        if (!cellData) return 'cell';
        if (cellData.type === 'wall') return 'cell wall';
        if (row === playerPos.row && col === playerPos.col) return 'cell start';
        if (row === target.row && col === target.col) return 'cell target';
        if (visitedCells.has(`${row},${col}`)) return 'cell visited';
        return 'cell remaining';
    }

    const coveragePercent = totalPlayable > 0 ? Math.round((visitedCells.size / totalPlayable) * 100) : 0;

    if (!player) {
        return (
            <div className="page-wrapper">
                <div className="no-player-card card">
                    <div className="empty-state">
                        <div className="empty-state-icon">🔒</div>
                        <h2 className="empty-state-title">Registration Required</h2>
                        <p className="empty-state-text">
                            Please register before playing the game.
                        </p>
                        <a href="/" className="btn btn-primary btn-lg" style={{ marginTop: '20px' }}>
                            📝 Register Now
                        </a>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="page-wrapper">
            <div className="game-page">
                {/* Game Header */}
                <header className="game-header-bar animate-fade-in-up">
                    <div className="game-header-left">
                        <h1 className="game-page-title">Neon Maze Challenge</h1>
                        <span className="player-badge">
                            👤 {player.name}
                        </span>
                    </div>
                    <div className="game-stats-bar">
                        <div className="stat-chip">
                            <span className="stat-label">Moves</span>
                            <span className="stat-value stat-moves">{moveCount}</span>
                        </div>
                        <div className="stat-chip">
                            <span className="stat-label">Time</span>
                            <span className="stat-value stat-time">{formatTime(timer)}</span>
                        </div>
                        <div className="stat-chip">
                            <span className="stat-label">Covered</span>
                            <span className="stat-value stat-covered">{visitedCells.size} / {totalPlayable}</span>
                        </div>
                        <div className="stat-chip">
                            <span className="stat-label">Progress</span>
                            <span className="stat-value stat-progress">{coveragePercent}%</span>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <div className="game-main-content animate-fade-in-up animate-delay-1">
                    {/* Game Settings Bar */}
                    <div className="game-settings-bar">
                        <div className="setting-item">
                            <label className="setting-label">Grid Size</label>
                            <select
                                className="form-select setting-select"
                                value={gridSize}
                                onChange={(e) => {
                                    const newSize = parseInt(e.target.value);
                                    setGridSize(newSize);
                                    initGame(newSize, difficulty);
                                }}
                            >
                                <option value={5}>5×5</option>
                                <option value={8}>8×8</option>
                                <option value={10}>10×10</option>
                                <option value={12}>12×12</option>
                                <option value={15}>15×15</option>
                            </select>
                        </div>
                        <div className="setting-item">
                            <label className="setting-label">Difficulty</label>
                            <select
                                className="form-select setting-select"
                                value={difficulty}
                                onChange={(e) => {
                                    const newDiff = e.target.value;
                                    setDifficulty(newDiff);
                                    initGame(gridSize, newDiff);
                                }}
                            >
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                            </select>
                        </div>
                        <div className="setting-actions">
                            <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                    const newMaze = generateMaze(gridSize, difficulty);
                                    const playable = countPlayableCells(newMaze, gridSize);
                                    const iv = new Set(['0,0']);
                                    newMaze[0][0].visited = true;
                                    const nt = pickTarget(newMaze, iv, 0, 0, gridSize);
                                    setMaze(newMaze);
                                    setPlayerPos({ row: 0, col: 0 });
                                    setTarget(nt);
                                    setVisitedCells(iv);
                                    setMoveCount(0);
                                    setTotalPlayable(playable);
                                    setGameWon(false);
                                    setTimer(0);
                                    setTimerRunning(false);
                                    setShowModal(false);
                                    setScoreResult(null);
                                    if (timerRef.current) clearInterval(timerRef.current);
                                }}
                            >
                                🔄 New Maze
                            </button>
                            <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => initGame(gridSize, difficulty)}
                            >
                                ↩️ Restart
                            </button>
                        </div>
                    </div>

                    {/* Game Grid */}
                    <div className="game-grid-area">
                        <div className="maze-container-wrap">
                            <div
                                className="maze-grid-next"
                                style={{
                                    gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
                                    gridTemplateRows: `repeat(${gridSize}, 1fr)`,
                                }}
                            >
                                {maze.length > 0 && Array.from({ length: gridSize }).map((_, row) =>
                                    Array.from({ length: gridSize }).map((_, col) => (
                                        <div
                                            key={`${row}-${col}`}
                                            className={getCellClass(row, col)}
                                            data-row={row}
                                            data-col={col}
                                        >
                                            {row === target.row && col === target.col && maze[row][col].type !== 'wall' && '🎯'}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Mobile Controls */}
                        <div className="mobile-controls">
                            <div className="controls-section-game">
                                <h3 className="controls-title">Controls</h3>
                                <div className="arrow-controls-game">
                                    <button className="arrow-btn-game" onClick={() => movePlayer('up')}>↑</button>
                                    <div className="horizontal-controls-game">
                                        <button className="arrow-btn-game" onClick={() => movePlayer('left')}>←</button>
                                        <button className="arrow-btn-game" onClick={() => movePlayer('right')}>→</button>
                                    </div>
                                    <button className="arrow-btn-game" onClick={() => movePlayer('down')}>↓</button>
                                </div>
                            </div>

                            <div className="legend-section-game">
                                <h3 className="controls-title">Legend</h3>
                                <div className="legend-items-game">
                                    <div className="legend-item-game">
                                        <div className="legend-swatch swatch-current"></div>
                                        <span>Current (Cyan)</span>
                                    </div>
                                    <div className="legend-item-game">
                                        <div className="legend-swatch swatch-visited"></div>
                                        <span>Covered (Gold)</span>
                                    </div>
                                    <div className="legend-item-game">
                                        <div className="legend-swatch swatch-remaining"></div>
                                        <span>Remaining</span>
                                    </div>
                                    <div className="legend-item-game">
                                        <div className="legend-swatch swatch-target"></div>
                                        <span>Target 🎯</span>
                                    </div>
                                    <div className="legend-item-game">
                                        <div className="legend-swatch swatch-wall"></div>
                                        <span>Wall</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="game-progress-container">
                        <div className="game-progress-bar">
                            <div
                                className="game-progress-fill"
                                style={{ width: `${coveragePercent}%` }}
                            ></div>
                        </div>
                        <span className="game-progress-text">{coveragePercent}% Complete</span>
                    </div>
                </div>
            </div>

            {/* Win Modal */}
            {showModal && (
                <div className="game-modal-overlay" onClick={(e) => {
                    if (e.target === e.currentTarget) setShowModal(false);
                }}>
                    <div className="game-modal">
                        <div className="modal-celebration">🎉</div>
                        <h2 className="game-modal-title">Congratulations!</h2>
                        <p className="game-modal-message">You completed the maze!</p>
                        <div className="game-modal-stats">
                            <div className="modal-stat">
                                <span className="modal-stat-label">Total Moves</span>
                                <span className="modal-stat-value">{moveCount}</span>
                            </div>
                            <div className="modal-stat">
                                <span className="modal-stat-label">Time</span>
                                <span className="modal-stat-value">{formatTime(timer)}</span>
                            </div>
                            <div className="modal-stat">
                                <span className="modal-stat-label">Coverage</span>
                                <span className="modal-stat-value">100%</span>
                            </div>
                            {scoreResult && (
                                <div className="modal-stat highlight">
                                    <span className="modal-stat-label">Score</span>
                                    <span className="modal-stat-value">{scoreResult.score}</span>
                                </div>
                            )}
                        </div>
                        <div className="game-modal-actions">
                            <button
                                className="btn btn-primary"
                                onClick={() => initGame(gridSize, difficulty)}
                            >
                                🔄 Play Again
                            </button>
                            <a href="/leaderboard" className="btn btn-secondary">
                                🏆 Leaderboard
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
