import dotenv from "dotenv"
dotenv.config()
import express from "express";
import cors from "cors";
import routes from "./src/routes/index.js";
import authRoutes from "./src/modules/authorization/authorization.routes.js";


const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/api/auth", authRoutes);  // Auth routes pehle
app.use("/api", routes);            // General routes baad mein


// Global error handler
app.use((err, req, res, next) => {
  console.error("Global Error:", err.stack);
  res.status(500).json({
    success: false,
    message: "Something went wrong!"
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


export default app;