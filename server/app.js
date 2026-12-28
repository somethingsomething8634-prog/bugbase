const express = require("express");
const http = require("http");
const mongoose = require("mongoose");
const { Server } = require("socket.io");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const Project = require("./models/Project");
const Bug = require("./models/Bug");

const bugRoutes = require("./routes/bugRoutes");
const projectRoutes = require("./routes/projectRoutes");
const authRoutes = require("./routes/authRoutes");
const commentRoutes = require("./routes/commentRoutes");
const invitationRoutes = require("./routes/invitationRoutes");
const notificationRoutes = require("./routes/notificationRoutes");

const authMiddleware = require("./middleware/authMiddleware");
const socketAuthMiddleware = require("./middleware/socketAuthMiddleware");

const app = express();
const server = http.createServer(app);

server.keepAliveTimeout = 120 * 1000;
server.headersTimeout = 120 * 1000;

const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        credentials: true,
    },
});

app.set("io", io);

io.use(socketAuthMiddleware);

const bugViewers = new Map();

const getBugViewerRoom = (bugId) => `bug-viewers:${bugId}`;

const getBugViewersList = (bugId) => {
    const viewers = bugViewers.get(bugId);

    if (!viewers) {
        return [];
    }

    return Array.from(viewers.values()).map((viewer) => ({
        userId: viewer.userId,
        name: viewer.name,
        email: viewer.email,
    }));
};

const broadcastBugViewers = (bugId) => {
    io.to(getBugViewerRoom(bugId)).emit("bug-viewers-updated", {
        bugId,
        viewers: getBugViewersList(bugId),
    });
};

const removeSocketFromBugPresence = async (socket, bugId) => {
    const userId = socket.user._id.toString();
    const viewers = bugViewers.get(bugId);

    if (!viewers) {
        return;
    }

    const viewer = viewers.get(userId);

    if (!viewer || !viewer.socketIds.has(socket.id)) {
        return;
    }

    viewer.socketIds.delete(socket.id);

    if (viewer.socketIds.size === 0) {
        viewers.delete(userId);
    }

    if (viewers.size === 0) {
        bugViewers.delete(bugId);
    }

    await socket.leave(getBugViewerRoom(bugId));

    broadcastBugViewers(bugId);
};

io.on("connection", async (socket) => {
    console.log("Authenticated socket connected:", socket.id);
    console.log("Authenticated user:", socket.user._id.toString());

    const userRoom = `user:${socket.user._id.toString()}`;
    await socket.join(userRoom);

    console.log(`User ${socket.user._id} joined private room ${userRoom}`);

    socket.on("join-project", async (projectId, callback) => {
        try {
            if (typeof callback !== "function") {
                return;
            }

            if (!mongoose.Types.ObjectId.isValid(projectId)) {
                return callback({
                    success: false,
                    message: "Invalid project ID",
                });
            }

            const project = await Project.findOne({
                _id: projectId,
                $or: [
                    { owner: socket.user._id },
                    { members: socket.user._id },
                ],
            }).select("_id");

            if (!project) {
                return callback({
                    success: false,
                    message: "You are not a member of this project",
                });
            }

            const roomName = `project:${project._id.toString()}`;

            await socket.join(roomName);

            console.log(
                `User ${socket.user._id} joined room ${roomName}`
            );

            return callback({
                success: true,
                message: "Successfully joined project room",
                room: roomName,
            });
        } catch (error) {
            console.error("Join project room error:", error.message);

            return callback({
                success: false,
                message: "Failed to join project room",
            });
        }
    });

    socket.on("join-bug-viewers", async (bugId, callback) => {
        try {
            if (typeof callback !== "function") {
                return;
            }

            if (!mongoose.Types.ObjectId.isValid(bugId)) {
                return callback({
                    success: false,
                    message: "Invalid bug ID",
                });
            }

            const normalizedBugId = bugId.toString();

            const bug = await Bug.findById(normalizedBugId)
                .select("project")
                .lean();

            if (!bug) {
                return callback({
                    success: false,
                    message: "Bug not found",
                });
            }

            const project = await Project.findOne({
                _id: bug.project,
                $or: [
                    { owner: socket.user._id },
                    { members: socket.user._id },
                ],
            }).select("_id");

            if (!project) {
                return callback({
                    success: false,
                    message: "You are not authorized to view this bug",
                });
            }

            const userId = socket.user._id.toString();

            let viewers = bugViewers.get(normalizedBugId);

            if (!viewers) {
                viewers = new Map();
                bugViewers.set(normalizedBugId, viewers);
            }

            let viewer = viewers.get(userId);

            if (!viewer) {
                viewer = {
                    userId,
                    name: socket.user.name,
                    email: socket.user.email,
                    socketIds: new Set(),
                };

                viewers.set(userId, viewer);
            }

            const isNewSocket = !viewer.socketIds.has(socket.id);

            viewer.socketIds.add(socket.id);

            if (!socket.data.viewingBugIds) {
                socket.data.viewingBugIds = new Set();
            }

            socket.data.viewingBugIds.add(normalizedBugId);

            await socket.join(getBugViewerRoom(normalizedBugId));

            if (isNewSocket) {
                broadcastBugViewers(normalizedBugId);
            }

            return callback({
                success: true,
                message: "Successfully joined bug viewers",
                bugId: normalizedBugId,
                viewers: getBugViewersList(normalizedBugId),
            });
        } catch (error) {
            console.error("Join bug viewers error:", error.message);

            return callback({
                success: false,
                message: "Failed to join bug viewers",
            });
        }
    });

    socket.on("leave-bug-viewers", async (bugId, callback) => {
        try {
            if (!mongoose.Types.ObjectId.isValid(bugId)) {
                if (typeof callback === "function") {
                    callback({
                        success: false,
                        message: "Invalid bug ID",
                    });
                }

                return;
            }

            const normalizedBugId = bugId.toString();

            await removeSocketFromBugPresence(socket, normalizedBugId);

            if (socket.data.viewingBugIds) {
                socket.data.viewingBugIds.delete(normalizedBugId);
            }

            if (typeof callback === "function") {
                callback({
                    success: true,
                    message: "Successfully left bug viewers",
                });
            }
        } catch (error) {
            console.error("Leave bug viewers error:", error.message);

            if (typeof callback === "function") {
                callback({
                    success: false,
                    message: "Failed to leave bug viewers",
                });
            }
        }
    });

    socket.on("disconnect", async () => {
        console.log("Socket disconnected:", socket.id);

        const viewingBugIds = Array.from(
            socket.data.viewingBugIds || []
        );

        for (const bugId of viewingBugIds) {
            try {
                await removeSocketFromBugPresence(socket, bugId);
            } catch (error) {
                console.error(
                    `Disconnect presence cleanup error for bug ${bugId}:`,
                    error.message
                );
            }
        }
    });
});

app.use(
    cors({
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        credentials: true,
    })
);

app.use(express.json());

app.use((req, res, next) => {
    console.log(req.method, req.url);

    next();
});

app.use(cookieParser());

app.get("/", (req, res) => {
    res.json({
        message: "Bugbase API is running!",
        status: "success",
    });
});

app.get("/health", (req, res) => {
    const isDatabaseConnected = mongoose.connection.readyState === 1;

    if (!isDatabaseConnected) {
        return res.status(503).json({
            message: "Database connection unavailable",
            status: "error",
        });
    }

    res.status(200).json({
        message: "Bugbase API is healthy",
        status: "success",
    });
});

app.get("/api/auth/me", authMiddleware, (req, res) => {
    res.json({
        message: "Authentication successful",
        user: req.user,
    });
});

app.use("/api/bugs", bugRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", commentRoutes);
app.use("/api/invitations", invitationRoutes);
app.use("/api/notifications", notificationRoutes);

module.exports = { app, server, io };
