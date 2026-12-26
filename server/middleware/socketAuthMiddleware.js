const jwt = require("jsonwebtoken");
const cookie = require("cookie");
const User = require("../models/User");

const socketAuthMiddleware = async (socket, next) => {
    try {
        if (!process.env.JWT_SECRET) {
            return next(new Error("Authentication configuration error"));
        }

        const cookieHeader = socket.handshake.headers.cookie;

        if (!cookieHeader) {
            return next(new Error("Authentication required"));
        }

        const cookies = cookie.parse(cookieHeader);
        const token = cookies.token;

        if (!token) {
            return next(new Error("Authentication required"));
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = await User.findById(decoded.userId).select("-password");

        if (!user) {
            return next(new Error("User no longer exists"));
        }

        socket.user = user;

        next();
    } catch (error) {
        console.error("Socket authentication failed:", error.message);
        next(new Error("Invalid or expired authentication"));
    }
};

module.exports = socketAuthMiddleware;