'use client';
import { useState } from 'react';
import { apiFetch } from '../../lib/api';

// Public demo accounts (made by backend/prisma/seed.js). They can't reach admin features.
const DEMO_ACCOUNTS = [
  { label: 'Demo owner', email: 'demo.owner@example.com', password: 'DemoOwner2026!' },
  { label: 'Demo renter', email: 'demo.user@example.com', password: 'DemoUser2026!' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const inputStyle = { padding: "0.75rem", borderRadius: "6px", border: "1px solid #e4e4e7", fontSize: "0.95rem", outline: "none", width: "100%", boxSizing: "border-box" };
  const buttonStyle = { padding: "0.75rem", borderRadius: "6px", border: "none", backgroundColor: "#000", color: "#fff", fontWeight: "bold", cursor: "pointer", fontSize: "0.95rem", transition: "background-color 0.2s" };

  async function signIn(loginEmail, loginPassword) {
    setError('');
    setBusy(true);
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      const destination = data.user.role === 'ADMIN' ? '/admin'
        : data.user.role === 'OWNER' ? '/owner'
        : '/user';
      // Full page load, so the navigation bar picks up the new login.
      window.location.href = destination;
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    signIn(email, password);
  }

  return (
    <main style={{ maxWidth: "400px", margin: "6rem auto", padding: "2.5rem", border: "1px solid #e4e4e7", borderRadius: "12px", backgroundColor: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,0.04)", fontFamily: "Arial, sans-serif" }}>
      <h1 style={{ marginBottom: "1.5rem", fontSize: "1.75rem", fontWeight: "800", color: "#000", textAlign: "center" }}>Login</h1>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required style={inputStyle} />
        <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={inputStyle} />
        {error && <p style={{ color: '#ef4444', margin: 0, fontSize: "0.85rem", textAlign: "center" }}>{error}</p>}
        <button 
          type="submit" 
          style={buttonStyle}
          onMouseOver={(e) => e.currentTarget.style.backgroundColor = "#27272a"}
          onMouseOut={(e) => e.currentTarget.style.backgroundColor = "#000"}
        >
          {busy ? 'Signing in…' : 'Login'}
        </button>
      </form>

      <div style={{ marginTop: "1.75rem", paddingTop: "1.25rem", borderTop: "1px solid #e4e4e7" }}>
        <p style={{ margin: "0 0 0.75rem", fontSize: "0.85rem", color: "#52525b", textAlign: "center" }}>
          Just looking around? Try a demo account:
        </p>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {DEMO_ACCOUNTS.map((demo) => (
            <button
              key={demo.email}
              type="button"
              disabled={busy}
              onClick={() => signIn(demo.email, demo.password)}
              style={{ ...buttonStyle, flex: 1, backgroundColor: "#fff", color: "#000", border: "1px solid #d4d4d8" }}
            >
              {demo.label}
            </button>
          ))}
        </div>
        <p style={{ margin: "0.75rem 0 0", fontSize: "0.75rem", color: "#71717a", textAlign: "center" }}>
          Demo data only. The server may take up to 30 seconds to wake up.
        </p>
      </div>
    </main>
  );
}