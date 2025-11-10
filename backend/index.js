import express from "express";
import { createServer } from "http";
import mongoose from "mongoose";
import { PORT, mongoDBURL } from "./config.js";
import scoreRoute from "./routes/scoreRoute.js";
import userRoute from "./routes/userRoute.js";
import authRoute from "./routes/authRoute.js";
import roomRoute from "./routes/roomRoute.js";
import cors from "cors";
import { initializeSocket } from "./socket.js";

const app = express();

// Middleware configuration
// ========================
app.use(express.json());

const options = {
  origin: [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost:60760",
    "http://10.0.0.141:60760"
  ],
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
};
app.use(cors(options));

// API Route Handlers
// ==================
app.use("/user", userRoute);
app.use("/score", scoreRoute);
app.use("/auth", authRoute);
app.use("/room", roomRoute);

// Create HTTP server
const httpServer = createServer(app);

// Initialize Socket.IO
export const io = initializeSocket(httpServer);

// Make io available to routes
app.set("io", io);

// DB Connection and Server Initialization
// =======================================
mongoose
  .connect(mongoDBURL)
  .then(() => {
    console.log("App connected to DB.");
    httpServer.listen(PORT, () => {
      console.log(`App is listening to port: ${PORT}`);
      console.log(`WebSocket server is ready`);
    });
  })
  .catch((error) => {
    console.log(error);
  });
