const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    success: true,
    app: "Your WiFi",
    service: "Your WiFi API",
    status: "online",
    message: "Your WiFi Backend is running"
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    app: "Your WiFi",
    status: "connected",
    message: "Your WiFi Backend is working"
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(Your WiFi API running on port ${PORT});
});
