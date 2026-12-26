import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import socket from "./socket";

socket.on("connect", () => {
    console.log("Socket connected:", socket.id);
});

socket.on("disconnect", () => {
    console.log("Socket disconnected");
});

socket.connect();

createRoot(document.getElementById("root")).render(
    <StrictMode>
        <App />
    </StrictMode>
);