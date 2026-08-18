/**
 * ResQRoute — central configuration.
 * Reads from backend/.env when present; falls back to safe demo defaults.
 */
const path = require("path");

try {
  require("dotenv").config({
    path: path.join(__dirname, "..", "..", ".env"),
  });
} catch (e) {
  /* dotenv optional */
}

module.exports = {
  APP_NAME: "ResQRoute",
  TAGLINE: "Healthcare, closer to you.",
  PORT: Number(process.env.PORT) || 3000,
  JWT_SECRET: process.env.JWT_SECRET || "resqroute-demo-secret",
  JWT_EXPIRES: process.env.JWT_EXPIRES || "7d",
  AI_API_KEY: process.env.AI_API_KEY || "",
  IS_DEMO: true,
};
