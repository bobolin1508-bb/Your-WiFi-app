import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const app = express();

// File paths
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const PORT = process.env.PORT || 3000;
const CLOUD_URL = "https://cloud-as.ruijienetworks.com";

const APPID = process.env.RUIJIE_APPID;
const SECRET = process.env.RUIJIE_SECRET;
console.log("APPID loaded:", Boolean(APPID));
console.log("SECRET loaded:", Boolean(SECRET));

// Middleware
app.use(cors());
app.use(express.json());

// Frontend files
const DIST_PATH = path.join(__dirname, "dist");
app.use(express.static(DIST_PATH));

// Home page
app.get("/", (req, res) => {
  res.sendFile(path.join(DIST_PATH, "index.html"));
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    app: "Your WiFi",
    status: "connected"
  });
});

// Voucher API
app.post("/api/voucher", async (req, res) => {
  try {
    const { groupId, voucherCode } = req.body || {};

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

    // Get access token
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
    console.log("TOKEN HTTP STATUS:", tokenResponse.status);
    console.log("TOKEN RESPONSE:", JSON.stringify(tokenData));
    console.log("Ruijie token response:", tokenData);
    console.log("TOKEN HTTP STATUS:", tokenResponse.status);
console.log("TOKEN RESPONSE:", JSON.stringify(tokenData));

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

    // Get voucher details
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
    console.error("Voucher API error:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while checking voucher"
    });
  }
});

// Start server
app.get("/api/groups", async (req, res) => {
  try {
    if (!APPID || !SECRET) {
      return res.status(500).json({
        success: false,
        message: "Ruijie credentials are missing"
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

console.log("TOKEN HTTP STATUS:", tokenResponse.status);
console.log("TOKEN RESPONSE:", JSON.stringify(tokenData));

if (
  !tokenResponse.ok ||
  tokenData.code !== 0 ||
  !tokenData.accessToken
) {
  return res.status(502).json({
    success: false,
    message: "Ruijie token request failed",
    ruijieCode: tokenData.code,
    ruijieMessage: tokenData.msg
  });
}

    const groupUrl =
      CLOUD_URL +
      "/service/api/group/single/tree?depth=BUILDING&access_token=" +
      encodeURIComponent(tokenData.accessToken);

    const groupResponse = await fetch(groupUrl);
    const groupData = await groupResponse.json();

    if (!groupResponse.ok || groupData.code !== 0) {
      return res.status(502).json({
        success: false,
        message: "Could not retrieve Ruijie groups",
        details: groupData
      });
    }

    return res.json({
      success: true,
      groups: groupData.data
    });

  } catch (error) {
    console.error("Group API error:", error);

    return res.status(500).json({
      success: false,
      message: "Group request failed"
    });
  }
});
app.listen(PORT, "0.0.0.0", () => {
  console.log("Your WiFi running on port " + PORT);
});
