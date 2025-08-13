import express from "express";
import "dotenv/config";
import cors from "cors";
import http from "http";
import { connectDB } from "./lib/db.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoutes.js";
import { Server } from "socket.io";

// Create an Express application and HTTP server

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO Server
export const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

// Store online users
export const userSocketMap = {}; // Map to keep track of online users {userId: socketId}

//Socket.io connection handling
io.on("connection", (socket) => {
  const userId = socket.handshake.query.userId;
  console.log(`User connected: ${userId} with socket ID: ${socket.id}`);

  if (userId) {
    userSocketMap[userId] = socket.id; // Store the user's socket ID
  }
  io.emit("getOnlineUsers", Object.keys(userSocketMap)); // Emit online users to all clients

  socket.on("disconnect", () => {
    console.log(`User disconnected: ${userId}`);
    delete userSocketMap[userId]; // Remove the user from the map
    io.emit("getOnlineUsers", Object.keys(userSocketMap)); // Emit updated online users
  });
});

// Middleware setup

app.use(
  express.json({
    limit: "4mb",
  })
);
app.use(cors());

// Define routes
app.use("/api/status", (req, res) => res.send("Server is running"));
app.use("/api/auth", userRouter);
app.use("/api/messages", messageRouter);

//version for Render
// Connect DB and start server

const startServer = async () => {
  await connectDB();
  const PORT = process.env.PORT || 5000;
  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
};

startServer();
