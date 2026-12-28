require("dotenv").config();

const { server } = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        server.listen(PORT, "0.0.0.0", () => {
            console.log(`Bugbase server running on port ${PORT}`);
        });
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();

setInterval(() => {
    const memory = Math.round(process.memoryUsage().rss / 1024 / 1024);

    console.log("Server is alive, memory:", memory, "MB");
}, 30000);