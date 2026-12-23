const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    status: "online",
    app: "YourLink API",
    message: "Backend is working"
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "YourLink Backend Connected"
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(YourLink API running on port ${PORT});
});
