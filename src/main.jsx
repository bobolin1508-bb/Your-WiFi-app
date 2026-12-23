import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

function App() {
  const [voucher, setVoucher] = useState(
    localStorage.getItem("yourwifi_voucher") || ""
  );
  const [code, setCode] = useState("");
  const [connected, setConnected] = useState(false);

  function saveVoucher() {
    if (!code.trim()) return;
    localStorage.setItem("yourwifi_voucher", code.trim());
    setVoucher(code.trim());
    setConnected(true);
  }

  function logout() {
    localStorage.removeItem("yourwifi_voucher");
    setVoucher("");
    setConnected(false);
  }

  return (
    <div className="app">
      <header>
        <h2>📶 Your WiFi</h2>
        <span>Stay Connected</span>
      </header>

      <main>
        <h1>{voucher ? "Welcome Back!" : "Welcome to Your WiFi"}</h1>
        <p>Manage your WiFi data anytime.</p>

        {!voucher ? (
          <section className="panel">
            <h3>Enter Your Voucher</h3>
            <input
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="Enter voucher code"
            />
            <button onClick={saveVoucher}>
              Continue
            </button>
          </section>
        ) : (
          <section className="panel">
            <p>Your Voucher</p>
            <h2>{voucher}</h2>
            <div className="data">
              <h1>-- GB</h1>
              <p>Remaining Data</p>
            </div>
            <p>Data usage information will appear here.</p>
            <button onClick={() => setConnected(true)}>
              Refresh Data
            </button>
            <button className="logout" onClick={logout}>
              Remove Voucher
            </button>
          </section>
        )}
      </main>

      <footer>© 2026 Your WiFi</footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
