const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ path: '.env.local' });

console.log("Testing DB connection...");
console.log("DATABASE_URL:", process.env.DATABASE_URL);

const prisma = new PrismaClient();

async function main() {
    try {
        console.log("Connecting...");
        await prisma.$connect();
        console.log("Connected successfully!");

        const count = await prisma.player.count();
        console.log("Player count:", count);

    } catch (e) {
        console.error("Connection failed:", e);
    } finally {
        await prisma.$disconnect();
    }
}

main();
