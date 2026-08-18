const serverless = require("serverless-http");
const app = require("../../backend/src/server");

// Netlify Functions serverless handler for Express REST API
module.exports.handler = serverless(app);
