import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js");
  });
}

const API_URL = "https://your-wifi-app-1.onrender.com";
const GROUP_ID = import.meta.env.VITE_RUIJIE_GROUP_ID || "";

function App() {
  const [code, setCode] = useState("");
  const [voucher, setVoucher] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function checkVoucher() {
    if (!code.trim()) {
      setError("Voucher Code ထည့်ပေးပါ။");
      return;
    }

    if (!GROUP_ID) {
      setError("WiFi service ကို အခုထိ configure မလုပ်ရသေးပါ။");
      return;
    }

    setLoading(true);
    setError("");
    setVoucher(null);

    try {
      const response = await fetch(API_URL + "/api/voucher", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          groupId: GROUP_ID,
          voucherCode: code.trim()
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Voucher စစ်လို့မရပါ။");
      }

      setVoucher(result);
    } catch (err) {
      setError(err.message || "Connection error. ပြန်စမ်းကြည့်ပါ။");
    } finally {
      setLoading(false);
    }
  }

  function formatStatus(status) {
    if (status === "1") return "မသုံးရသေးပါ";
    if (status === "2") return "အသုံးပြုနေသည်";
    if (status === "3") return "သက်တမ်းကုန်ပါပြီ";
    return "မသိရှိရသေးပါ";
  }

  return (
    <div className="app">
      <header>
        <h2>📶 Your WiFi</h2>
        <span>Stay Connected</span>
      </header>

      <main>
        <h1>Welcome to Your WiFi</h1>
        <p>သင်၏ Internet Data ကို စစ်ဆေးပါ။</p>

        <section className="panel">
          <h3>Voucher စစ်ဆေးရန်</h3>

          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Voucher Code ထည့်ပါ"
          />

          <button onClick={checkVoucher} disabled={loading}>
            {loading ? "စစ်ဆေးနေသည်..." : "Check My Data"}
          </button>

          {error && (
            <p className="error">{error}</p>
          )}
        </section>

        {voucher && (
          <section className="panel">
            <h3>သင်၏ Voucher အချက်အလက်</h3>

            <p>Voucher Code</p>
            <h2>{voucher.voucherCode}</h2>

            <p>Status</p>
            <h3>{formatStatus(voucher.status)}</h3>

            <div className="data">
              <h2>
                {Number(voucher.quota) - Number(voucher.usedQuota)}
              </h2>
              <p>Remaining Data (API Value)</p>
            </div>

            <p>အသုံးပြုပြီး Data: {voucher.usedQuota}</p>
            <p>စုစုပေါင်း Data: {voucher.quota}</p>

            <p>Data ပမာဏ၏ Unit ကို အတည်ပြုပြီးမှ MB / GB ပြသပါမည်။</p>
          </section>
        )}
      </main>

      <footer>© 2026 Your WiFi</footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
