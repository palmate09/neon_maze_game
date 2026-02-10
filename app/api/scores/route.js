import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

// POST - Save a game score
export async function POST(request) {
    try {
        const body = await request.json();
        const { playerId, gridSize, difficulty, moves, timeSeconds, coveragePercent } = body;

        if (!playerId || !gridSize || !difficulty || moves === undefined || timeSeconds === undefined) {
            return NextResponse.json(
                { error: 'Missing required fields.' },
                { status: 400 }
            );
        }

        // Calculate score
        const difficultyBonus = { easy: 0, medium: 50, hard: 100 };
        const score = Math.max(
            0,
            (gridSize * 100) +
            ((coveragePercent || 100) * 10) -
            (moves * 2) -
            timeSeconds +
            (difficultyBonus[difficulty] || 0)
        );

        const gameScore = await prisma.gameScore.create({
            data: {
                playerId,
                gridSize,
                difficulty,
                moves,
                timeSeconds,
                coveragePercent: coveragePercent || 100,
                score: Math.round(score),
            },
        });

        return NextResponse.json(
            { message: 'Score saved!', scoreId: gameScore.id, score: Math.round(score) },
            { status: 201 }
        );
    } catch (error) {
        console.error('Save score error:', error);
        return NextResponse.json(
            { error: 'Internal server error.' },
            { status: 500 }
        );
    }
}

// GET - Get leaderboard
export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const difficulty = searchParams.get('difficulty');
        const gridSize = searchParams.get('gridSize');
        const limit = parseInt(searchParams.get('limit') || '50');

        const where = {};

        if (difficulty && difficulty !== 'all') {
            where.difficulty = difficulty;
        }

        if (gridSize && gridSize !== 'all') {
            where.gridSize = parseInt(gridSize);
        }

        const scores = await prisma.gameScore.findMany({
            where,
            include: {
                player: {
                    select: {
                        name: true,
                        email: true,
                    },
                },
            },
            orderBy: [
                { score: 'desc' },
                { timeSeconds: 'asc' },
                { moves: 'asc' },
            ],
            take: Math.min(Math.max(1, limit), 500),
        });

        // Flatten for frontend compatibility
        const leaderboard = scores.map((s) => ({
            id: s.id,
            name: s.player.name,
            email: s.player.email,
            grid_size: s.gridSize,
            difficulty: s.difficulty,
            moves: s.moves,
            time_seconds: s.timeSeconds,
            coverage_percent: Number(s.coveragePercent),
            score: s.score,
            played_at: s.playedAt,
        }));

        return NextResponse.json({ leaderboard });
    } catch (error) {
        console.error('Leaderboard error:', error);
        return NextResponse.json(
            { error: 'Internal server error.' },
            { status: 500 }
        );
    }
}
