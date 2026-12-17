require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { initializeDatabase } = require("./config/database");

const requestRoutes = require("./routes/requestRoutes");

const auditRoutes = require("./routes/auditRoutes");

const skillsRoutes = require("./routes/skillsRoutes");

const profileRoutes = require("./routes/profileRoutes");

const releaseNotesRoutes = require("./routes/releaseNotesRoutes");

const app = express();

const configuredCorsOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedCorsOrigins =
  configuredCorsOrigins.length > 0
    ? configuredCorsOrigins
    : [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
      ];

app.use(cors({ origin: allowedCorsOrigins }));
app.use(express.json());

app.use("/api/requests", requestRoutes);

app.use("/api/audit", auditRoutes);

app.use("/api/skills", skillsRoutes);

app.use("/api/release-notes", releaseNotesRoutes);
  
app.use("/api/profile", profileRoutes);



app.get("/", (req, res) => {
  res.send("Backend Running...");
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await initializeDatabase();

    app.listen(PORT, () => {
      console.log(
        `Server running on http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error(
      "Server startup aborted because SQL Server initialization failed:",
      error.message
    );

    process.exit(1);
  }
}

startServer();