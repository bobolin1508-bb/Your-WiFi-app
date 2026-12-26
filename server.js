import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;
const CLOUD_URL = "https://cloud-as.ruijienetworks.com";

const APPID = process.env.RUIJIE_APPID;
const SECRET = process.env.RUIJIE_SECRET;

app.use(cors());
app.use(express.json());

const DIST_PATH = path.join(__dirname, "dist");
app.use(express.static(DIST_PATH));

app.get("/", (req, res) => {
  res.sendFile(path.join(DIST_PATH, "index.html"));
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    app: "Your WiFi",
    status: "running"
  });
});

// Get Ruijie access token
async function getAccessToken() {
  if (!APPID || !SECRET) {
    throw new Error("Ruijie credentials are missing");
  }

  const url =
    CLOUD_URL +
    "/service/api/oauth20/client/access_token?token=d63dss0a81e4415a889ac5b78fsc904a";

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      appid: APPID,
      secret: SECRET
    })
  });

  const data = await response.json();

  console.log("TOKEN HTTP STATUS:", response.status);
  console.log("TOKEN CODE:", data.code);
  console.log("TOKEN MESSAGE:", data.msg || "");

  if (
  !response.ok ||
  data.code !== 0 ||
  !data.accessToken
) {
    throw new Error(
      "Ruijie token failed: " + (data.msg || data.code)
    );
  }

  return data.accessToken;
}

// Get group tree
async function getGroupTree(accessToken) {
  const url =
    CLOUD_URL +
    "/service/api/group/single/tree?depth=BUILDING&access_token=" +
    encodeURIComponent(accessToken);

  const response = await fetch(url);
  const data = await response.json();

  if (!response.ok || data.code !== 0) {
    throw new Error("Could not retrieve Ruijie groups");
  }

  return data.data;
}

// Collect group IDs from group tree
function collectGroupIds(node, result = []) {
  if (Array.isArray(node)) {
    for (const item of node) {
      collectGroupIds(item, result);
    }
    return result;
  }

  if (!node || typeof node !== "object") {
    return result;
  }

  if (node.groupId) {
    result.push(String(node.groupId));
  }

  if (Array.isArray(node.subGroups)) {
    collectGroupIds(node.subGroups, result);
  }

  return [...new Set(result)];
}

// Extract voucher records from API response
function findVoucherRecords(data) {
  if (Array.isArray(data)) {
    if (data.some(item => item && typeof item === "object" && "codeNo" in item)) {
      return data;
    }

    for (const item of data) {
      const found = findVoucherRecords(item);
      if (found.length) return found;
    }
  }

  if (data && typeof data === "object") {
    for (const key of [
      "list",
      "records",
      "voucherList",
      "data",
      "result"
    ]) {
      if (data[key] !== undefined) {
        const found = findVoucherRecords(data[key]);
        if (found.length) return found;
      }
    }
  }

  return [];
}

// Get voucher list from one group
async function getVouchers(accessToken, groupId) {
  const allVouchers = [];
  let start = 0;
  const pageSize = 200;

  while (true) {
    const url =
      CLOUD_URL +
      "/service/api/open/auth/voucher/getList/" +
      encodeURIComponent(groupId) +
      "?access_token=" +
      encodeURIComponent(accessToken) +
      "&start=" +
      start +
      "&pageSize=" +
      pageSize;

    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok || data.code !== 0) {
      throw new Error("Could not retrieve voucher list");
    }

    const records = findVoucherRecords(data.data);

    allVouchers.push(...records);

    if (records.length < pageSize) {
      break;
    }

    start += records.length;
  }

  return allVouchers;
}

// Groups API
app.get("/api/groups", async (req, res) => {
  try {
    const accessToken = await getAccessToken();
    const groups = await getGroupTree(accessToken);

    res.json({
      success: true,
      groups
    });
  } catch (error) {
    console.error("Group API error:", error.message);

    res.status(502).json({
      success: false,
      message: error.message
    });
  }
});

// Customer voucher check
app.post("/api/voucher", async (req, res) => {
  try {
    const { groupId, voucherCode } = req.body || {};

    if (!voucherCode || typeof voucherCode !== "string") {
      return res.status(400).json({
        success: false,
        message: "Voucher code is required"
      });
    }

    const code = voucherCode.trim();

    if (!code || code.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Invalid voucher code"
      });
    }

    const accessToken = await getAccessToken();

    let groupIds = [];

    if (groupId) {
      groupIds = [String(groupId)];
    } else {
      const groups = await getGroupTree(accessToken);
      groupIds = collectGroupIds(groups);
    }

    if (!groupIds.length) {
      return res.status(404).json({
        success: false,
        message: "No Ruijie groups found"
      });
    }

    let matchedVoucher = null;

    for (const id of groupIds) {
      const vouchers = await getVouchers(accessToken, id);

      matchedVoucher = vouchers.find(
        voucher => String(voucher.codeNo).trim() === code
      );

      if (matchedVoucher) break;
    }

    if (!matchedVoucher) {
      return res.status(404).json({
        success: false,
        message: "Voucher not found"
      });
    }

    const quota = Number(matchedVoucher.quota || 0);
    const usedQuota = Number(matchedVoucher.usedQuota || 0);

    const remainingQuota =
      quota === 0
        ? 0
        : Math.max(0, quota - usedQuota);

    return res.json({
      success: true,
      voucherCode: matchedVoucher.codeNo,
      status: matchedVoucher.status,
      quota,
      usedQuota,
      remainingQuota,
      unlimited: quota === 0,
      expiryTime: matchedVoucher.expiryTime || null
    });

  } catch (error) {
    console.error("Voucher API error:", error.message);

    return res.status(502).json({
      success: false,
      message: error.message
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Your WiFi running on port " + PORT);
});
