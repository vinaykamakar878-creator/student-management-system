import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDB } from "./config/db.js";
import adminRoutes from "./routes/adminRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import { bootstrapAdmin, getJwtSecret } from "./services/authService.js";

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (request, response) => {
  response.json({ message: "Student Management API is running." });
});

app.use("/api/students", studentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

async function startServer() {
  try {
    getJwtSecret();
    await connectDB();
    await bootstrapAdmin();
    app.listen(port, function () {
      console.log(`Server is listening on port ${port}.`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exitCode = 1;
  }
}

startServer();

