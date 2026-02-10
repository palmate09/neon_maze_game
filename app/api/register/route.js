import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

// POST - Register a new player
export async function POST(request) {
    try {
        const body = await request.json();
        const { name, email, mobile } = body;

        // Validation
        if (!name || !email || !mobile) {
            return NextResponse.json(
                { error: 'Name, email, and mobile number are required.' },
                { status: 400 }
            );
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return NextResponse.json(
                { error: 'Invalid email format.' },
                { status: 400 }
            );
        }

        const mobileRegex = /^[0-9]{10}$/;
        if (!mobileRegex.test(mobile)) {
            return NextResponse.json(
                { error: 'Mobile number must be 10 digits.' },
                { status: 400 }
            );
        }

        // Check if player already exists
        const existing = await prisma.player.findUnique({
            where: { email },
        });

        if (existing) {
            return NextResponse.json(
                {
                    message: 'Player already registered!',
                    player: { id: existing.id, name: existing.name, email: existing.email },
                    alreadyExists: true,
                },
                { status: 200 }
            );
        }

        // Create new player
        const newPlayer = await prisma.player.create({
            data: {
                name,
                email,
                mobile,
            },
        });

        return NextResponse.json(
            {
                message: 'Registration successful!',
                player: { id: newPlayer.id, name: newPlayer.name, email: newPlayer.email },
                alreadyExists: false,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error('Registration error:', error);
        return NextResponse.json(
            { error: error.message || 'Internal server error. Please try again.' },
            { status: 500 }
        );
    }
}

// GET - Get player by email
export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const email = searchParams.get('email');

        if (!email) {
            return NextResponse.json(
                { error: 'Email is required.' },
                { status: 400 }
            );
        }

        const player = await prisma.player.findUnique({
            where: { email },
            select: { id: true, name: true, email: true },
        });

        if (!player) {
            return NextResponse.json(
                { error: 'Player not found. Please register first.' },
                { status: 404 }
            );
        }

        return NextResponse.json({ player });
    } catch (error) {
        console.error('Get player error:', error);
        return NextResponse.json(
            { error: 'Internal server error.' },
            { status: 500 }
        );
    }
}
