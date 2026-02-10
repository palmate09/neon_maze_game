'use client';

import { useEffect, useState, useCallback } from 'react';
import './leaderboard.css';

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function LeaderboardPage() {
    const [leaderboard, setLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [difficulty, setDifficulty] = useState('all');
    const [gridSize, setGridSize] = useState('all');
    const [exporting, setExporting] = useState(null);

    const fetchLeaderboard = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            if (difficulty !== 'all') params.set('difficulty', difficulty);
            if (gridSize !== 'all') params.set('gridSize', gridSize);
            params.set('limit', '100');

            const res = await fetch(`/api/scores?${params.toString()}`);
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || 'Failed to fetch leaderboard');
                return;
            }

            setLeaderboard(data.leaderboard);
        } catch (err) {
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    }, [difficulty, gridSize]);

    useEffect(() => {
        fetchLeaderboard();
    }, [fetchLeaderboard]);

    // Export to Excel
    async function exportToExcel() {
        if (leaderboard.length === 0) return;
        setExporting('excel');

        try {
            const XLSX = await import('xlsx');

            const exportData = leaderboard.map((entry, index) => ({
                'Rank': index + 1,
                'Player Name': entry.name,
                'Email': entry.email,
                'Grid Size': `${entry.grid_size}x${entry.grid_size}`,
                'Difficulty': entry.difficulty.charAt(0).toUpperCase() + entry.difficulty.slice(1),
                'Moves': entry.moves,
                'Time': formatTime(entry.time_seconds),
                'Coverage (%)': entry.coverage_percent,
                'Score': entry.score,
                'Played At': formatDate(entry.played_at),
            }));

            const worksheet = XLSX.utils.json_to_sheet(exportData);

            // Set column widths
            worksheet['!cols'] = [
                { wch: 6 },   // Rank
                { wch: 20 },  // Player Name
                { wch: 25 },  // Email
                { wch: 10 },  // Grid Size
                { wch: 12 },  // Difficulty
                { wch: 8 },   // Moves
                { wch: 8 },   // Time
                { wch: 14 },  // Coverage
                { wch: 8 },   // Score
                { wch: 20 },  // Played At
            ];

            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Leaderboard');

            XLSX.writeFile(workbook, `NeonMaze_Leaderboard_${new Date().toISOString().slice(0, 10)}.xlsx`);
        } catch (err) {
            console.error('Excel export error:', err);
            alert('Failed to export to Excel. Please try again.');
        } finally {
            setExporting(null);
        }
    }

    // Export to PDF
    async function exportToPDF() {
        if (leaderboard.length === 0) return;
        setExporting('pdf');

        try {
            const { jsPDF } = await import('jspdf');
            const autoTable = (await import('jspdf-autotable')).default;

            const doc = new jsPDF('landscape', 'mm', 'a4');

            // Title
            doc.setFontSize(22);
            doc.setTextColor(102, 126, 234);
            doc.text('Neon Maze Challenge - Leaderboard', 148, 18, { align: 'center' });

            // Subtitle
            doc.setFontSize(10);
            doc.setTextColor(120, 120, 120);
            const filterText = `Difficulty: ${difficulty === 'all' ? 'All' : difficulty.charAt(0).toUpperCase() + difficulty.slice(1)} | Grid: ${gridSize === 'all' ? 'All' : gridSize + 'x' + gridSize} | Generated: ${new Date().toLocaleString('en-IN')}`;
            doc.text(filterText, 148, 25, { align: 'center' });

            // Table data
            const tableData = leaderboard.map((entry, index) => [
                index + 1,
                entry.name,
                `${entry.grid_size}x${entry.grid_size}`,
                entry.difficulty.charAt(0).toUpperCase() + entry.difficulty.slice(1),
                entry.moves,
                formatTime(entry.time_seconds),
                `${entry.coverage_percent}%`,
                entry.score,
            ]);

            autoTable(doc, {
                startY: 32,
                head: [['#', 'Player', 'Grid', 'Difficulty', 'Moves', 'Time', 'Coverage', 'Score']],
                body: tableData,
                theme: 'grid',
                headStyles: {
                    fillColor: [102, 126, 234],
                    textColor: [255, 255, 255],
                    fontSize: 9,
                    fontStyle: 'bold',
                    halign: 'center',
                },
                bodyStyles: {
                    fontSize: 8,
                    textColor: [50, 50, 50],
                    halign: 'center',
                },
                alternateRowStyles: {
                    fillColor: [245, 247, 250],
                },
                columnStyles: {
                    0: { cellWidth: 12 },
                    1: { cellWidth: 35, halign: 'left' },
                    2: { cellWidth: 35, halign: 'left' },
                    3: { cellWidth: 30, halign: 'left' },
                },
                margin: { top: 32, left: 14, right: 14 },
                didDrawPage: function (data) {
                    // Footer
                    doc.setFontSize(8);
                    doc.setTextColor(150, 150, 150);
                    doc.text(
                        `Page ${data.pageNumber}`,
                        data.settings.margin.left,
                        doc.internal.pageSize.height - 10
                    );
                    doc.text(
                        'Neon Maze Challenge © 2026',
                        doc.internal.pageSize.width - data.settings.margin.right,
                        doc.internal.pageSize.height - 10,
                        { align: 'right' }
                    );
                },
            });

            doc.save(`NeonMaze_Leaderboard_${new Date().toISOString().slice(0, 10)}.pdf`);
        } catch (err) {
            console.error('PDF export error:', err);
            alert('Failed to export to PDF. Please try again.');
        } finally {
            setExporting(null);
        }
    }

    function getRankBadge(index) {
        if (index === 0) return <span className="rank-badge gold">1</span>;
        if (index === 1) return <span className="rank-badge silver">2</span>;
        if (index === 2) return <span className="rank-badge bronze">3</span>;
        return <span className="rank-number">{index + 1}</span>;
    }

    function getDifficultyBadge(diff) {
        const cls = diff === 'easy' ? 'badge-success' : diff === 'medium' ? 'badge-warning' : 'badge-danger';
        return (
            <span className={`badge ${cls}`}>
                {diff.charAt(0).toUpperCase() + diff.slice(1)}
            </span>
        );
    }

    return (
        <div className="page-wrapper">
            <div className="leaderboard-page">
                {/* Header */}
                <div className="page-header animate-fade-in-up">
                    <h1 className="page-title">🏆 Leaderboard</h1>
                    <p className="page-subtitle">Top players ranked by score</p>
                </div>

                {/* Toolbar */}
                <div className="leaderboard-toolbar animate-fade-in-up animate-delay-1">
                    <div className="toolbar-filters">
                        <div className="filter-group">
                            <label className="filter-label">Difficulty</label>
                            <select
                                className="form-select filter-select"
                                value={difficulty}
                                onChange={(e) => setDifficulty(e.target.value)}
                            >
                                <option value="all">All Difficulties</option>
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                            </select>
                        </div>
                        <div className="filter-group">
                            <label className="filter-label">Grid Size</label>
                            <select
                                className="form-select filter-select"
                                value={gridSize}
                                onChange={(e) => setGridSize(e.target.value)}
                            >
                                <option value="all">All Sizes</option>
                                <option value="5">5×5</option>
                                <option value="8">8×8</option>
                                <option value="10">10×10</option>
                                <option value="12">12×12</option>
                                <option value="15">15×15</option>
                            </select>
                        </div>
                    </div>

                    <div className="toolbar-actions">
                        <button
                            className="btn btn-success btn-sm export-btn"
                            onClick={exportToExcel}
                            disabled={leaderboard.length === 0 || exporting === 'excel'}
                        >
                            {exporting === 'excel' ? (
                                <><span className="spinner"></span> Exporting...</>
                            ) : (
                                <>📊 Export Excel</>
                            )}
                        </button>
                        <button
                            className="btn btn-danger btn-sm export-btn"
                            onClick={exportToPDF}
                            disabled={leaderboard.length === 0 || exporting === 'pdf'}
                        >
                            {exporting === 'pdf' ? (
                                <><span className="spinner"></span> Exporting...</>
                            ) : (
                                <>📄 Export PDF</>
                            )}
                        </button>
                        <button
                            className="btn btn-secondary btn-sm"
                            onClick={fetchLeaderboard}
                        >
                            🔄 Refresh
                        </button>
                    </div>
                </div>

                {/* Summary Stats */}
                {!loading && leaderboard.length > 0 && (
                    <div className="leaderboard-summary animate-fade-in-up animate-delay-2">
                        <div className="summary-stat">
                            <span className="summary-stat-value">{leaderboard.length}</span>
                            <span className="summary-stat-label">Total Entries</span>
                        </div>
                        <div className="summary-stat">
                            <span className="summary-stat-value">
                                {leaderboard.length > 0 ? leaderboard[0].score : 0}
                            </span>
                            <span className="summary-stat-label">Top Score</span>
                        </div>
                        <div className="summary-stat">
                            <span className="summary-stat-value">
                                {leaderboard.length > 0 ? leaderboard[0].name : '-'}
                            </span>
                            <span className="summary-stat-label">Leading Player</span>
                        </div>
                        <div className="summary-stat">
                            <span className="summary-stat-value">
                                {leaderboard.length > 0 ?
                                    formatTime(Math.min(...leaderboard.map(e => e.time_seconds))) : '00:00'}
                            </span>
                            <span className="summary-stat-label">Best Time</span>
                        </div>
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div className="alert alert-error">❌ {error}</div>
                )}

                {/* Table */}
                <div className="leaderboard-table-wrapper animate-fade-in-up animate-delay-3">
                    {loading ? (
                        <div className="loading-overlay">
                            <div className="loading-spinner-lg"></div>
                            <p>Loading leaderboard...</p>
                        </div>
                    ) : leaderboard.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">🏆</div>
                            <h3 className="empty-state-title">No scores yet!</h3>
                            <p className="empty-state-text">Be the first to complete a maze and make it to the leaderboard.</p>
                            <a href="/play" className="btn btn-primary" style={{ marginTop: '16px' }}>
                                🎮 Play Now
                            </a>
                        </div>
                    ) : (
                        <div className="table-wrapper">
                            <table className="data-table" id="leaderboard-table">
                                <thead>
                                    <tr>
                                        <th>Rank</th>
                                        <th>Player</th>
                                        <th>Grid</th>
                                        <th>Difficulty</th>
                                        <th>Moves</th>
                                        <th>Time</th>
                                        <th>Coverage</th>
                                        <th>Score</th>
                                        <th>Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {leaderboard.map((entry, index) => (
                                        <tr key={entry.id} className={index < 3 ? 'top-rank' : ''}>
                                            <td className="rank-cell">{getRankBadge(index)}</td>
                                            <td>
                                                <div className="player-name">{entry.name}</div>
                                                <div className="player-dept-small">{entry.email}</div>
                                            </td>
                                            <td>
                                                <span className="badge badge-primary">{entry.grid_size}×{entry.grid_size}</span>
                                            </td>
                                            <td>{getDifficultyBadge(entry.difficulty)}</td>
                                            <td className="numeric-cell">{entry.moves}</td>
                                            <td className="numeric-cell">{formatTime(entry.time_seconds)}</td>
                                            <td className="numeric-cell">{entry.coverage_percent}%</td>
                                            <td className="score-cell">
                                                <span className="score-value">{entry.score}</span>
                                            </td>
                                            <td className="date-cell">{formatDate(entry.played_at)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
