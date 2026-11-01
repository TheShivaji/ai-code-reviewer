import dotenv from "dotenv";
dotenv.config();
import app from "./app.js";
import prisma from "./db/prisma.js";

async function startServer() {
    try {
        await prisma.$connect();
        console.log("Prisma connected to PostgreSQL successfully");

        const PORT = process.env.PORT || 3000;
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Error connecting to database:", (error as Error).message);
        process.exit(1);
    }
}

startServer();
