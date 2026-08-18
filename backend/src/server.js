/**
 * ResQRoute — Express API server.
 * Serves the REST API under /api and, in production, the built React app
 * from frontend/dist (single-origin deployment for low-bandwidth rural use).
 */
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const config = require("./config");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middleware");

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Simple request log (lightweight for demo)
app.use((req, res, next) => {
  if (req.path.startsWith("/api")) {
    console.log(`[API] ${req.method} ${req.path}`);
  }
  next();
});

// Health check used by the platform & uptime monitors
app.get(["/api/health", "/.netlify/functions/api/health", "/health"], (req, res) => {
  res.json({
    status: "ok",
    service: "ResQRoute API",
    tagline: config.TAGLINE,
    time: new Date().toISOString(),
    demo: config.IS_DEMO,
  });
});

// REST API (supports both direct server and Netlify Functions)
app.use("/api", routes);
app.use("/.netlify/functions/api", routes);

// Production: serve the built React frontend (root dist or frontend/dist)
const rootDistPath = path.join(__dirname, "..", "..", "dist");
const frontendDistPath = path.join(__dirname, "..", "..", "frontend", "dist");
const distPath = fs.existsSync(rootDistPath) ? rootDistPath : frontendDistPath;

if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  // SPA fallback — all non-API GET routes serve the React app
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res
      .status(200)
      .json({ message: "ResQRoute API is running. Build the frontend to serve the app." });
  });
}

app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  const PORT = config.PORT;
  app.listen(PORT, () => {
    console.log(`🚑 ResQRoute API running on http://localhost:${PORT}`);
    console.log(`   Tagline: ${config.TAGLINE}`);
    console.log(`   Demo mode: ${config.IS_DEMO ? "ON (demo data)" : "OFF"}`);
  });
}

module.exports = app;
