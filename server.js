import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const PORT = process.env.PORT || 3000;
const CLOUD_URL = "https://cloud-as.ruijienetworks.com";

const APPID = process.env.RUIJIE_APPID;
const SECRET = process.env.RUIJIE_SECRET;

app.use(cors());
app.use(express.json());

// Serve React frontend
app.use(express.static(path.join(__dirname, "dist")));

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    app: "Your WiFi",
    status: "connected"
  });
});

// Check voucher
app.post("/api/voucher", async (req, res) => {
  try {
    const { groupId, voucherCode } = req.body;

    if (!groupId || !voucherCode) {
      return res.status(400).json({
        success: false,
        message: "Group ID and voucher code are required"
      });
    }

    if (!APPID || !SECRET) {
      return res.status(500).json({
        success: false,
        message: "Ruijie credentials are not configured"
      });
    }

    const tokenUrl =
      CLOUD_URL +
      "/service/api/oauth20/client/access_token?token=d63dss0a81e4415a889ac5b78fsc904a";

    const tokenResponse = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        appid: APPID,
        secret: SECRET
      })
    });

    const tokenData = await tokenResponse.json();

    if (
      !tokenResponse.ok ||
      tokenData.code !== 0 ||
      !tokenData.accessToken
    ) {
      return res.status(502).json({
        success: false,
        message: "Could not get Ruijie access token"
      });
    }

    const detailUrl =
      CLOUD_URL +
      "/service/api/open/auth/voucher/getDetail/" +
      encodeURIComponent(groupId) +
      "/" +
      encodeURIComponent(voucherCode) +
      "?access_token=" +
      encodeURIComponent(tokenData.accessToken);

    const detailResponse = await fetch(detailUrl);
    const detailData = await detailResponse.json();

    if (
      !detailResponse.ok ||
      detailData.code !== 0 ||
      !detailData.data
    ) {
      return res.status(404).json({
        success: false,
        message: "Voucher not found or Ruijie request failed"
      });
    }

    const voucher = detailData.data;

    return res.json({
      success: true,
      voucherCode: voucher.voucherCode,
      status: voucher.status,
      quota: voucher.quota,
      usedQuota: voucher.usedQuota,
      expiryTime: voucher.expiryTime
    });

  } catch (error) {
    console.error("Voucher API error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error while checking voucher"
    });
  }
});

// React app fallback
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "dist", "index.html"));
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Your WiFi running on port " + PORT);
});
