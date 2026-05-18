import { useState, useEffect, useCallback } from "react";

/* ─────────────────────────────────────────
   DATA
───────────────────────────────────────── */
const GROUPS = {
  A: ["Mexico","South Africa","South Korea","Czechia"],
  B: ["Canada","Bosnia & Herz.","Qatar","Switzerland"],
  C: ["Brazil","Morocco","Haiti","Scotland"],
  D: ["USA","Paraguay","Australia","Türkiye"],
  E: ["Germany","Curaçao","Ivory Coast","Ecuador"],
  F: ["Netherlands","Japan","Sweden","Tunisia"],
  G: ["Belgium","Iran","Egypt","New Zealand"],
  H: ["Spain","Cape Verde","Saudi Arabia","Uruguay"],
  I: ["France","Senegal","Iraq","Norway"],
  J: ["Argentina","Algeria","Austria","Jordan"],
  K: ["Portugal","DR Congo","Uzbekistan","Colombia"],
  L: ["England","Croatia","Ghana","Panama"],
};

const FLAGS = {
  "Mexico":"🇲🇽","South Africa":"🇿🇦","South Korea":"🇰🇷","Czechia":"🇨🇿",
  "Canada":"🇨🇦","Bosnia & Herz.":"🇧🇦","Qatar":"🇶🇦","Switzerland":"🇨🇭",
  "Brazil":"🇧🇷","Morocco":"🇲🇦","Haiti":"🇭🇹","Scotland":"🏴󠁧󠁢󠁳󠁣󠁴󠁿",
  "USA":"🇺🇸","Paraguay":"🇵🇾","Australia":"🇦🇺","Türkiye":"🇹🇷",
  "Germany":"🇩🇪","Curaçao":"🇨🇼","Ivory Coast":"🇨🇮","Ecuador":"🇪🇨",
  "Netherlands":"🇳🇱","Japan":"🇯🇵","Sweden":"🇸🇪","Tunisia":"🇹🇳",
  "Belgium":"🇧🇪","Iran":"🇮🇷","Egypt":"🇪🇬","New Zealand":"🇳🇿",
  "Spain":"🇪🇸","Cape Verde":"🇨🇻","Saudi Arabia":"🇸🇦","Uruguay":"🇺🇾",
  "France":"🇫🇷","Senegal":"🇸🇳","Iraq":"🇮🇶","Norway":"🇳🇴",
  "Argentina":"🇦🇷","Algeria":"🇩🇿","Austria":"🇦🇹","Jordan":"🇯🇴",
  "Portugal":"🇵🇹","DR Congo":"🇨🇩","Uzbekistan":"🇺🇿","Colombia":"🇨🇴",
  "England":"🏴󠁧󠁢󠁥󠁮󠁧󠁿","Croatia":"🇭🇷","Ghana":"🇬🇭","Panama":"🇵🇦",
};

// Round-robin pairs: MD1=[0v1,2v3], MD2=[0v2,1v3], MD3=[0v3,1v2]
const MD_PAIRS = [[0,1],[2,3],[0,2],[1,3],[0,3],[1,2]];

function generateMatches() {
  const all = [];
  Object.entries(GROUPS).forEach(([grp, teams]) => {
    MD_PAIRS.forEach(([i,j], idx) => {
      const md = idx < 2 ? 1 : idx < 4 ? 2 : 3;
      all.push({ id:`${grp}${idx+1}`, group:grp, home:teams[i], away:teams[j], matchDay:md });
    });
  });
  return all;
}
const ALL_MATCHES = generateMatches();

const ADMIN_PASSWORD = "admin2026";

/* ─────────────────────────────────────────
   SCORING
───────────────────────────────────────── */
function calcMatchPoints(pred, result) {
  if (!pred || result?.h === undefined || result?.a === undefined) return null;
  if (pred.h === undefined || pred.a === undefined) return null;
  if (Number(pred.h) === Number(result.h) && Number(pred.a) === Number(result.a)) return 5;
  const rOut = result.h > result.a ? "H" : result.h < result.a ? "A" : "D";
  const pOut = pred.h   > pred.a   ? "H" : pred.h   < pred.a   ? "A" : "D";
  return rOut === pOut ? 3 : 0;
}

function calcUserTotal(predictions, results) {
  let total = 0;
  ALL_MATCHES.forEach(m => {
    const pts = calcMatchPoints(predictions?.[m.id], results?.[m.id]);
    if (pts !== null) total += pts;
  });
  return total;
}

/* ─────────────────────────────────────────
   STORAGE HELPERS
───────────────────────────────────────── */
async function storeGet(key) {
  try { const r = await window.storage.get(key); return r ? JSON.parse(r.value) : null; }
  catch { return null; }
}
async function storeSet(key, val) {
  try { await window.storage.set(key, JSON.stringify(val)); return true; }
  catch { return false; }
}

/* ─────────────────────────────────────────
   STYLES
───────────────────────────────────────── */
const C = {
  bg: "#080c14",
  card: "#0f1623",
  border: "#1e2d45",
  accent: "#e8006e",
  accentHover: "#ff2587",
  gold: "#ffd700",
  green: "#00e676",
  text: "#e8edf5",
  muted: "#7a8ba8",
  input: "#172030",
};

const gs = {
  root: {
    fontFamily: "'Nunito', sans-serif",
    background: C.bg,
    color: C.text,
    minHeight: "100vh",
    position: "relative",
    overflow: "hidden",
  },
  bgGrid: {
    position: "fixed", inset:0, zIndex:0,
    background: `radial-gradient(ellipse at 20% 20%, rgba(232,0,110,0.08) 0%, transparent 60%),
                 radial-gradient(ellipse at 80% 80%, rgba(0,100,255,0.06) 0%, transparent 60%)`,
    pointerEvents: "none",
  },
};

/* ─────────────────────────────────────────
   FONT LOADER
───────────────────────────────────────── */
const FontLoader = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Nunito:wght@400;600;700;800&display=swap');
    * { box-sizing: border-box; margin:0; padding:0; }
    input[type=number]::-webkit-outer-spin-button,
    input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
    input[type=number] { -moz-appearance: textfield; }
    ::-webkit-scrollbar { width:6px; }
    ::-webkit-scrollbar-track { background: ${C.bg}; }
    ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius:3px; }
    .btn-primary {
      background: ${C.accent}; color:#fff; border:none; border-radius:10px;
      padding:10px 22px; font-family:'Nunito',sans-serif; font-weight:800;
      font-size:14px; cursor:pointer; transition:all .2s; letter-spacing:.5px;
    }
    .btn-primary:hover { background:${C.accentHover}; transform:translateY(-1px); box-shadow:0 4px 20px rgba(232,0,110,.4); }
    .btn-ghost {
      background:transparent; color:${C.muted}; border:1px solid ${C.border};
      border-radius:10px; padding:10px 22px; font-family:'Nunito',sans-serif;
      font-weight:700; font-size:14px; cursor:pointer; transition:all .2s;
    }
    .btn-ghost:hover { color:${C.text}; border-color:${C.accent}; }
    .tab-btn {
      background:transparent; border:none; color:${C.muted}; font-family:'Nunito',sans-serif;
      font-weight:700; font-size:13px; cursor:pointer; padding:8px 14px;
      border-radius:8px; transition:all .2s; white-space:nowrap;
    }
    .tab-btn.active { background:${C.accent}; color:#fff; }
    .tab-btn:hover:not(.active) { color:${C.text}; background:rgba(255,255,255,0.05); }
    .score-input {
      width:48px; height:48px; background:${C.input}; border:2px solid ${C.border};
      border-radius:10px; color:${C.text}; font-size:20px; font-weight:800;
      text-align:center; outline:none; transition:all .2s; font-family:'Bebas Neue',sans-serif;
    }
    .score-input:focus { border-color:${C.accent}; box-shadow:0 0 0 3px rgba(232,0,110,.2); }
    .score-input.locked { opacity:.6; cursor:not-allowed; }
    .grp-tab {
      width:36px; height:36px; display:flex; align-items:center; justify-content:center;
      border-radius:8px; font-weight:800; font-size:13px; cursor:pointer;
      border:1px solid ${C.border}; background:transparent; color:${C.muted};
      transition:all .15s; font-family:'Bebas Neue',sans-serif;
    }
    .grp-tab.active { background:${C.accent}; color:#fff; border-color:${C.accent}; }
    .grp-tab:hover:not(.active) { border-color:${C.accent}; color:${C.text}; }
    @keyframes fadeIn { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:none} }
    .fade-in { animation: fadeIn .3s ease; }
  `}</style>
);

/* ─────────────────────────────────────────
   AUTH SCREEN
───────────────────────────────────────── */
function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username:"", name:"", password:"", confirm:"" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async () => {
    setErr(""); setLoading(true);
    const users = (await storeGet("wc26_users")) || {};

    if (mode === "login") {
      const u = users[form.username.toLowerCase().trim()];
      if (!u) { setErr("User not found."); setLoading(false); return; }
      if (u.password !== form.password) { setErr("Wrong password."); setLoading(false); return; }
      onLogin({ username: form.username.toLowerCase().trim(), name: u.name, isAdmin: false });
    } else {
      const un = form.username.toLowerCase().trim();
      if (!un || !form.name || !form.password) { setErr("All fields required."); setLoading(false); return; }
      if (form.password !== form.confirm) { setErr("Passwords don't match."); setLoading(false); return; }
      if (un.length < 3) { setErr("Username must be 3+ characters."); setLoading(false); return; }
      if (users[un]) { setErr("Username already taken."); setLoading(false); return; }
      users[un] = { name: form.name.trim(), password: form.password, registeredAt: Date.now() };
      await storeSet("wc26_users", users);
      onLogin({ username: un, name: form.name.trim(), isAdmin: false });
    }
    setLoading(false);
  };

  const handleAdmin = async () => {
    setErr(""); setLoading(true);
    if (form.password === ADMIN_PASSWORD) {
      onLogin({ username:"__admin__", name:"Admin", isAdmin:true });
    } else {
      setErr("Wrong admin password.");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", padding:"20px" }}>
      <div style={{ width:"100%", maxWidth:"420px" }} className="fade-in">
        {/* Logo */}
        <div style={{ textAlign:"center", marginBottom:"32px" }}>
          <div style={{ fontSize:"48px", lineHeight:1 }}>⚽</div>
          <h1 style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"42px", color:"#fff", letterSpacing:"3px", marginTop:"8px" }}>
            FIFA 2026
          </h1>
          <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"18px", color:C.accent, letterSpacing:"6px" }}>
            PREDICTION GAME
          </div>
          <div style={{ fontSize:"12px", color:C.muted, marginTop:"4px" }}>Presented by eticketnepal.com</div>
        </div>

        {/* Card */}
        <div style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:"20px", padding:"32px", boxShadow:"0 20px 60px rgba(0,0,0,.5)" }}>
          {/* Mode toggle */}
          <div style={{ display:"flex", gap:"8px", marginBottom:"24px", background:C.bg, borderRadius:"12px", padding:"4px" }}>
            {["login","register"].map(m => (
              <button key={m} onClick={() => { setMode(m); setErr(""); }}
                style={{ flex:1, padding:"8px", borderRadius:"8px", border:"none", cursor:"pointer",
                  background: mode===m ? C.accent : "transparent",
                  color: mode===m ? "#fff" : C.muted,
                  fontFamily:"'Nunito',sans-serif", fontWeight:700, fontSize:"13px", transition:"all .2s" }}>
                {m === "login" ? "Sign In" : "Register"}
              </button>
            ))}
          </div>

          {/* Fields */}
          <div style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
            <input placeholder="Username" value={form.username} onChange={set("username")}
              onKeyDown={e => e.key==="Enter" && handleSubmit()}
              style={{ background:C.input, border:`1px solid ${C.border}`, borderRadius:"10px", padding:"12px 16px",
                color:C.text, fontFamily:"'Nunito',sans-serif", fontSize:"14px", outline:"none", width:"100%" }} />
            {mode === "register" && (
              <input placeholder="Display Name" value={form.name} onChange={set("name")}
                style={{ background:C.input, border:`1px solid ${C.border}`, borderRadius:"10px", padding:"12px 16px",
                  color:C.text, fontFamily:"'Nunito',sans-serif", fontSize:"14px", outline:"none", width:"100%" }} />
            )}
            <input type="password" placeholder="Password" value={form.password} onChange={set("password")}
              onKeyDown={e => e.key==="Enter" && handleSubmit()}
              style={{ background:C.input, border:`1px solid ${C.border}`, borderRadius:"10px", padding:"12px 16px",
                color:C.text, fontFamily:"'Nunito',sans-serif", fontSize:"14px", outline:"none", width:"100%" }} />
            {mode === "register" && (
              <input type="password" placeholder="Confirm Password" value={form.confirm} onChange={set("confirm")}
                style={{ background:C.input, border:`1px solid ${C.border}`, borderRadius:"10px", padding:"12px 16px",
                  color:C.text, fontFamily:"'Nunito',sans-serif", fontSize:"14px", outline:"none", width:"100%" }} />
            )}
          </div>

          {err && <div style={{ marginTop:"12px", color:"#ff5c5c", fontSize:"13px", fontWeight:600 }}>⚠ {err}</div>}

          <button className="btn-primary" onClick={handleSubmit} disabled={loading}
            style={{ width:"100%", marginTop:"20px", padding:"14px", fontSize:"15px" }}>
            {loading ? "..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>

          <div style={{ textAlign:"center", marginTop:"16px" }}>
            <button onClick={handleAdmin} style={{ background:"transparent", border:"none", color:C.muted,
              fontSize:"12px", cursor:"pointer", fontFamily:"'Nunito',sans-serif", textDecoration:"underline" }}>
              Admin Login
            </button>
          </div>
        </div>

        <div style={{ textAlign:"center", marginTop:"20px", fontSize:"12px", color:C.muted }}>
          🏆 3pts Correct Winner · 5pts Exact Score · 72 Group Matches
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   NAVBAR
───────────────────────────────────────── */
function Navbar({ user, tab, setTab, onLogout }) {
  const tabs = user.isAdmin
    ? [["results","📋 Results"],["leaderboard","🏆 Leaderboard"]]
    : [["predict","⚽ Predict"],["leaderboard","🏆 Leaderboard"],["mypicks","📊 My Picks"]];

  return (
    <div style={{ position:"sticky", top:0, zIndex:100, background:"rgba(8,12,20,.95)",
      backdropFilter:"blur(12px)", borderBottom:`1px solid ${C.border}`, padding:"0 16px" }}>
      <div style={{ maxWidth:"900px", margin:"0 auto", display:"flex", alignItems:"center", gap:"12px", height:"56px" }}>
        <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"22px", color:C.accent, letterSpacing:"2px", flex:0 }}>
          ⚽ FIFA 2026
        </div>
        <div style={{ flex:1, display:"flex", gap:"4px", overflowX:"auto" }}>
          {tabs.map(([id,label]) => (
            <button key={id} className={`tab-btn${tab===id?" active":""}`} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:"10px", flexShrink:0 }}>
          <span style={{ fontSize:"12px", color:C.muted }}>{user.name}</span>
          <button className="btn-ghost" onClick={onLogout} style={{ padding:"6px 12px", fontSize:"12px" }}>Exit</button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   PREDICT TAB
───────────────────────────────────────── */
function PredictTab({ user }) {
  const [activeGrp, setActiveGrp] = useState("A");
  const [preds, setPreds] = useState({});
  const [saved, setSaved] = useState({});
  const [saveMsg, setSaveMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState({});

  useEffect(() => {
    (async () => {
      const p = (await storeGet(`wc26_preds_${user.username}`)) || {};
      const r = (await storeGet("wc26_results")) || {};
      setPreds(p); setSaved(p); setResults(r); setLoading(false);
    })();
  }, [user.username]);

  const setScore = (matchId, side, val) => {
    const n = Math.max(0, Math.min(99, parseInt(val) || 0));
    setPreds(prev => ({ ...prev, [matchId]: { ...(prev[matchId]||{}), [side]: n } }));
  };

  const saveGroup = async () => {
    const merged = { ...saved, ...preds };
    const ok = await storeSet(`wc26_preds_${user.username}`, merged);
    if (ok) { setSaved(merged); setSaveMsg("Saved! ✓"); setTimeout(() => setSaveMsg(""), 2500); }
    else setSaveMsg("Save failed.");
  };

  const grpMatches = ALL_MATCHES.filter(m => m.group === activeGrp);
  const predCount = ALL_MATCHES.filter(m => {
    const p = preds[m.id];
    return p?.h !== undefined && p?.a !== undefined;
  }).length;

  if (loading) return <div style={{ textAlign:"center", padding:"60px", color:C.muted }}>Loading...</div>;

  return (
    <div className="fade-in">
      {/* Progress bar */}
      <div style={{ background:C.card, borderBottom:`1px solid ${C.border}`, padding:"12px 16px" }}>
        <div style={{ maxWidth:"900px", margin:"0 auto", display:"flex", alignItems:"center", gap:"16px" }}>
          <div style={{ flex:1 }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"6px" }}>
              <span style={{ fontSize:"12px", color:C.muted }}>Predictions Submitted</span>
              <span style={{ fontSize:"12px", fontWeight:700, color:C.gold }}>{predCount} / 72</span>
            </div>
            <div style={{ background:C.border, borderRadius:"4px", height:"6px" }}>
              <div style={{ background:`linear-gradient(90deg,${C.accent},${C.gold})`, height:"100%",
                borderRadius:"4px", width:`${(predCount/72)*100}%`, transition:"width .5s" }} />
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth:"900px", margin:"0 auto", padding:"20px 16px" }}>
        {/* Scoring guide */}
        <div style={{ display:"flex", gap:"12px", marginBottom:"20px", flexWrap:"wrap" }}>
          {[["🎯","Exact Score","5 pts",C.gold],["✅","Correct Winner","3 pts",C.green],["❌","Wrong","0 pts",C.muted]].map(([ic,lb,pt,col]) => (
            <div key={lb} style={{ display:"flex", alignItems:"center", gap:"8px", background:C.card,
              border:`1px solid ${C.border}`, borderRadius:"10px", padding:"8px 14px" }}>
              <span>{ic}</span>
              <span style={{ fontSize:"13px", color:C.muted }}>{lb}</span>
              <span style={{ fontSize:"13px", fontWeight:800, color:col }}>{pt}</span>
            </div>
          ))}
        </div>

        {/* Group selector */}
        <div style={{ display:"flex", gap:"8px", flexWrap:"wrap", marginBottom:"20px" }}>
          {Object.keys(GROUPS).map(g => {
            const gPreds = ALL_MATCHES.filter(m => m.group===g && preds[m.id]?.h !== undefined).length;
            return (
              <button key={g} className={`grp-tab${activeGrp===g?" active":""}`} onClick={() => setActiveGrp(g)}
                style={{ position:"relative" }}>
                {g}
                {gPreds === 6 && <span style={{ position:"absolute", top:-4, right:-4, width:8, height:8,
                  background:C.green, borderRadius:"50%", border:`1px solid ${C.bg}` }} />}
              </button>
            );
          })}
        </div>

        {/* Group header */}
        <div style={{ marginBottom:"16px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <h2 style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"28px", letterSpacing:"2px" }}>
              Group {activeGrp}
            </h2>
            <div style={{ color:C.muted, fontSize:"13px" }}>
              {GROUPS[activeGrp].map(t => `${FLAGS[t]||""} ${t}`).join(" · ")}
            </div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:"12px" }}>
            {saveMsg && <span style={{ color:saveMsg.includes("✓") ? C.green : "#ff5c5c", fontSize:"13px", fontWeight:700 }}>{saveMsg}</span>}
            <button className="btn-primary" onClick={saveGroup}>Save Group {activeGrp}</button>
          </div>
        </div>

        {/* Matches */}
        {[1,2,3].map(md => (
          <div key={md} style={{ marginBottom:"20px" }}>
            <div style={{ fontSize:"11px", fontWeight:800, color:C.muted, letterSpacing:"3px",
              textTransform:"uppercase", marginBottom:"10px" }}>Matchday {md}</div>
            <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
              {grpMatches.filter(m => m.matchDay === md).map(match => {
                const p = preds[match.id] || {};
                const r = results[match.id];
                const hasResult = r?.h !== undefined;
                const pts = hasResult ? calcMatchPoints(p, r) : null;
                return (
                  <MatchRow key={match.id} match={match} p={p} r={r} pts={pts}
                    hasResult={hasResult} onSet={setScore} />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MatchRow({ match, p, r, pts, hasResult, onSet }) {
  const getOutcome = (h, a) => {
    if (h === undefined || a === undefined) return null;
    return h > a ? "H" : h < a ? "A" : "D";
  };
  const resultOut = r ? getOutcome(r.h, r.a) : null;
  const predOut   = p.h !== undefined ? getOutcome(p.h, p.a) : null;
  const predCorrectOut = resultOut && predOut && resultOut === predOut;

  return (
    <div style={{ background:C.card, border:`1px solid ${pts===5 ? C.gold : pts===3 ? C.green : pts===0 && hasResult ? "#ff5c5c30" : C.border}`,
      borderRadius:"14px", padding:"16px 20px", display:"flex", alignItems:"center", gap:"12px",
      transition:"border-color .3s" }}>
      {/* Home team */}
      <div style={{ flex:1, textAlign:"right" }}>
        <div style={{ fontSize:"13px", fontWeight:700 }}>{FLAGS[match.home]||""} {match.home}</div>
      </div>

      {/* Prediction inputs */}
      <div style={{ display:"flex", alignItems:"center", gap:"10px", flexShrink:0 }}>
        <input type="number" min="0" max="99" value={p.h ?? ""} disabled={hasResult}
          placeholder="0" onChange={e => onSet(match.id,"h",e.target.value)}
          className={`score-input${hasResult?" locked":""}`} />
        <span style={{ color:C.muted, fontFamily:"'Bebas Neue',sans-serif", fontSize:"18px" }}>VS</span>
        <input type="number" min="0" max="99" value={p.a ?? ""} disabled={hasResult}
          placeholder="0" onChange={e => onSet(match.id,"a",e.target.value)}
          className={`score-input${hasResult?" locked":""}`} />
      </div>

      {/* Away team */}
      <div style={{ flex:1 }}>
        <div style={{ fontSize:"13px", fontWeight:700 }}>{FLAGS[match.away]||""} {match.away}</div>
      </div>

      {/* Result / Points */}
      <div style={{ flexShrink:0, minWidth:"80px", textAlign:"right" }}>
        {hasResult ? (
          <div>
            <div style={{ fontSize:"12px", color:C.muted, marginBottom:"2px" }}>
              Result: <strong style={{ color:C.text }}>{r.h} – {r.a}</strong>
            </div>
            <div style={{ display:"inline-flex", alignItems:"center", gap:"4px",
              background: pts===5 ? "rgba(255,215,0,.15)" : pts===3 ? "rgba(0,230,118,.12)" : "rgba(255,92,92,.1)",
              border:`1px solid ${pts===5 ? C.gold : pts===3 ? C.green : "#ff5c5c40"}`,
              borderRadius:"6px", padding:"2px 8px" }}>
              <span style={{ fontSize:"13px", fontWeight:800, color: pts===5 ? C.gold : pts===3 ? C.green : C.muted }}>
                {pts===5 ? "🎯 +5" : pts===3 ? "✅ +3" : "❌ +0"}
              </span>
            </div>
          </div>
        ) : (
          <div style={{ fontSize:"11px", color:C.muted }}>Pending</div>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   LEADERBOARD TAB
───────────────────────────────────────── */
function LeaderboardTab({ currentUser }) {
  const [board, setBoard] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const users = (await storeGet("wc26_users")) || {};
      const results = (await storeGet("wc26_results")) || {};
      const entries = await Promise.all(
        Object.entries(users).map(async ([un, info]) => {
          const preds = (await storeGet(`wc26_preds_${un}`)) || {};
          const total = calcUserTotal(preds, results);
          const predCount = ALL_MATCHES.filter(m => preds[m.id]?.h !== undefined).length;
          return { username: un, name: info.name, total, predCount };
        })
      );
      entries.sort((a,b) => b.total - a.total || b.predCount - a.predCount);
      setBoard(entries); setLoading(false);
    })();
  }, []);

  if (loading) return <div style={{ textAlign:"center", padding:"60px", color:C.muted }}>Loading...</div>;

  const medals = ["🥇","🥈","🥉"];

  return (
    <div className="fade-in" style={{ maxWidth:"700px", margin:"0 auto", padding:"24px 16px" }}>
      <h2 style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"36px", letterSpacing:"3px", marginBottom:"6px" }}>
        🏆 Leaderboard
      </h2>
      <p style={{ color:C.muted, fontSize:"13px", marginBottom:"24px" }}>
        Live standings · Points update as results come in
      </p>

      {board.length === 0 ? (
        <div style={{ textAlign:"center", padding:"60px", color:C.muted }}>No players yet.</div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
          {board.map((entry, idx) => {
            const isMe = entry.username === currentUser.username;
            return (
              <div key={entry.username} style={{
                background: isMe ? `linear-gradient(135deg, rgba(232,0,110,.15), rgba(232,0,110,.05))` : C.card,
                border:`1px solid ${isMe ? C.accent : idx < 3 ? C.gold+"40" : C.border}`,
                borderRadius:"14px", padding:"16px 20px",
                display:"flex", alignItems:"center", gap:"16px",
                boxShadow: isMe ? `0 0 20px rgba(232,0,110,.2)` : "none",
              }}>
                {/* Rank */}
                <div style={{ width:"36px", textAlign:"center", fontFamily:"'Bebas Neue',sans-serif",
                  fontSize: idx < 3 ? "28px" : "22px" }}>
                  {idx < 3 ? medals[idx] : <span style={{ color:C.muted }}>#{idx+1}</span>}
                </div>

                {/* Name */}
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:800, fontSize:"15px", color: isMe ? C.accent : C.text }}>
                    {entry.name} {isMe && <span style={{ fontSize:"11px", color:C.accent }}>(You)</span>}
                  </div>
                  <div style={{ fontSize:"12px", color:C.muted, marginTop:"2px" }}>
                    {entry.predCount}/72 predictions submitted
                  </div>
                </div>

                {/* Score */}
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"36px",
                    color: idx===0 ? C.gold : idx===1 ? "#c0c0c0" : idx===2 ? "#cd7f32" : C.text,
                    lineHeight:1 }}>
                    {entry.total}
                  </div>
                  <div style={{ fontSize:"11px", color:C.muted }}>points</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────
   MY PICKS TAB
───────────────────────────────────────── */
function MyPicksTab({ user }) {
  const [preds, setPreds] = useState({});
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const p = (await storeGet(`wc26_preds_${user.username}`)) || {};
      const r = (await storeGet("wc26_results")) || {};
      setPreds(p); setResults(r); setLoading(false);
    })();
  }, [user.username]);

  const total = calcUserTotal(preds, results);
  const predCount = ALL_MATCHES.filter(m => preds[m.id]?.h !== undefined).length;
  const resultCount = ALL_MATCHES.filter(m => results[m.id]?.h !== undefined).length;
  const exact = ALL_MATCHES.filter(m => calcMatchPoints(preds[m.id], results[m.id]) === 5).length;
  const correct = ALL_MATCHES.filter(m => calcMatchPoints(preds[m.id], results[m.id]) === 3).length;

  if (loading) return <div style={{ textAlign:"center", padding:"60px", color:C.muted }}>Loading...</div>;

  return (
    <div className="fade-in" style={{ maxWidth:"900px", margin:"0 auto", padding:"24px 16px" }}>
      <h2 style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"36px", letterSpacing:"3px", marginBottom:"20px" }}>
        📊 My Stats
      </h2>

      {/* Stats grid */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:"12px", marginBottom:"28px" }}>
        {[
          ["Total Points", total, C.gold, "🏆"],
          ["Predictions", `${predCount}/72`, C.accent, "📝"],
          ["Exact Scores", exact, C.green, "🎯"],
          ["Correct Outcomes", correct, "#64b5f6", "✅"],
        ].map(([label, val, col, ic]) => (
          <div key={label} style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:"14px", padding:"20px" }}>
            <div style={{ fontSize:"24px", marginBottom:"8px" }}>{ic}</div>
            <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"32px", color:col }}>{val}</div>
            <div style={{ fontSize:"12px", color:C.muted, marginTop:"4px" }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Per-group breakdown */}
      <h3 style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"22px", letterSpacing:"2px", marginBottom:"16px" }}>
        Group Breakdown
      </h3>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:"10px" }}>
        {Object.keys(GROUPS).map(grp => {
          const gm = ALL_MATCHES.filter(m => m.group===grp);
          const gPts = gm.reduce((s,m) => s + (calcMatchPoints(preds[m.id], results[m.id]) || 0), 0);
          const gPred = gm.filter(m => preds[m.id]?.h !== undefined).length;
          const gRes = gm.filter(m => results[m.id]?.h !== undefined).length;
          return (
            <div key={grp} style={{ background:C.card, border:`1px solid ${C.border}`, borderRadius:"12px", padding:"14px" }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"8px" }}>
                <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"20px" }}>Group {grp}</span>
                <span style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"20px", color:C.gold }}>{gPts}pts</span>
              </div>
              <div style={{ fontSize:"12px", color:C.muted }}>
                {gPred}/6 predicted · {gRes}/6 played
              </div>
              <div style={{ marginTop:"8px", background:C.border, borderRadius:"4px", height:"4px" }}>
                <div style={{ background:C.accent, height:"100%", borderRadius:"4px",
                  width:`${(gPred/6)*100}%`, transition:"width .5s" }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   ADMIN: ENTER RESULTS
───────────────────────────────────────── */
function ResultsTab() {
  const [activeGrp, setActiveGrp] = useState("A");
  const [results, setResults] = useState({});
  const [saved, setSaved] = useState({});
  const [saveMsg, setSaveMsg] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const r = (await storeGet("wc26_results")) || {};
      setResults(r); setSaved(r); setLoading(false);
    })();
  }, []);

  const setScore = (matchId, side, val) => {
    const n = Math.max(0, Math.min(99, parseInt(val) || 0));
    setResults(prev => ({ ...prev, [matchId]: { ...(prev[matchId]||{}), [side]: n } }));
  };

  const clearResult = (matchId) => {
    setResults(prev => { const n = {...prev}; delete n[matchId]; return n; });
  };

  const saveAll = async () => {
    const ok = await storeSet("wc26_results", results);
    if (ok) { setSaved(results); setSaveMsg("All results saved! ✓"); setTimeout(() => setSaveMsg(""), 3000); }
    else setSaveMsg("Save failed.");
  };

  const grpMatches = ALL_MATCHES.filter(m => m.group === activeGrp);
  const totalResults = ALL_MATCHES.filter(m => results[m.id]?.h !== undefined).length;

  if (loading) return <div style={{ textAlign:"center", padding:"60px", color:C.muted }}>Loading...</div>;

  return (
    <div className="fade-in">
      <div style={{ background:C.card, borderBottom:`1px solid ${C.border}`, padding:"12px 16px" }}>
        <div style={{ maxWidth:"900px", margin:"0 auto", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ fontSize:"14px", color:C.muted }}>
            Results entered: <strong style={{ color:C.gold }}>{totalResults}/72</strong>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:"12px" }}>
            {saveMsg && <span style={{ color: saveMsg.includes("✓") ? C.green : "#ff5c5c", fontSize:"13px", fontWeight:700 }}>{saveMsg}</span>}
            <button className="btn-primary" onClick={saveAll}>💾 Save All Results</button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth:"900px", margin:"0 auto", padding:"20px 16px" }}>
        <div style={{ background:"rgba(255,215,0,.08)", border:`1px solid rgba(255,215,0,.2)`,
          borderRadius:"10px", padding:"12px 16px", marginBottom:"20px", fontSize:"13px", color:C.gold }}>
          ⚠ Admin Mode — Enter actual match results. Scores are automatically calculated for all players.
        </div>

        {/* Group selector */}
        <div style={{ display:"flex", gap:"8px", flexWrap:"wrap", marginBottom:"20px" }}>
          {Object.keys(GROUPS).map(g => {
            const done = ALL_MATCHES.filter(m => m.group===g && results[m.id]?.h !== undefined).length;
            return (
              <button key={g} className={`grp-tab${activeGrp===g?" active":""}`} onClick={() => setActiveGrp(g)}>
                {g} {done > 0 && <sup style={{ fontSize:"9px", color:done===6?C.green:C.gold }}>({done})</sup>}
              </button>
            );
          })}
        </div>

        <div style={{ marginBottom:"16px" }}>
          <h2 style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"28px", letterSpacing:"2px" }}>Group {activeGrp}</h2>
          <div style={{ color:C.muted, fontSize:"13px" }}>{GROUPS[activeGrp].map(t => `${FLAGS[t]||""} ${t}`).join(" · ")}</div>
        </div>

        {[1,2,3].map(md => (
          <div key={md} style={{ marginBottom:"20px" }}>
            <div style={{ fontSize:"11px", fontWeight:800, color:C.muted, letterSpacing:"3px", textTransform:"uppercase", marginBottom:"10px" }}>
              Matchday {md}
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
              {grpMatches.filter(m => m.matchDay===md).map(match => {
                const r = results[match.id] || {};
                const hasResult = r.h !== undefined;
                return (
                  <div key={match.id} style={{ background:C.card,
                    border:`1px solid ${hasResult ? C.green+"60" : C.border}`,
                    borderRadius:"14px", padding:"16px 20px", display:"flex", alignItems:"center", gap:"12px" }}>
                    <div style={{ flex:1, textAlign:"right", fontSize:"14px", fontWeight:700 }}>
                      {FLAGS[match.home]||""} {match.home}
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
                      <input type="number" min="0" max="99" value={r.h ?? ""}
                        placeholder="–" onChange={e => setScore(match.id,"h",e.target.value)}
                        className="score-input" />
                      <span style={{ color:C.accent, fontFamily:"'Bebas Neue',sans-serif", fontSize:"18px" }}>–</span>
                      <input type="number" min="0" max="99" value={r.a ?? ""}
                        placeholder="–" onChange={e => setScore(match.id,"a",e.target.value)}
                        className="score-input" />
                    </div>
                    <div style={{ flex:1, fontSize:"14px", fontWeight:700 }}>
                      {FLAGS[match.away]||""} {match.away}
                    </div>
                    {hasResult && (
                      <button onClick={() => clearResult(match.id)}
                        style={{ background:"transparent", border:"none", color:"#ff5c5c", cursor:"pointer",
                          fontSize:"18px", flexShrink:0 }}>✕</button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   MAIN APP
───────────────────────────────────────── */
export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("predict");
  const [appLoading, setAppLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const sess = (await storeGet("wc26_session")) || null;
      if (sess?.username) {
        if (sess.username === "__admin__") {
          setUser({ username:"__admin__", name:"Admin", isAdmin:true });
          setTab("results");
        } else {
          const users = (await storeGet("wc26_users")) || {};
          if (users[sess.username]) {
            setUser({ username:sess.username, name:users[sess.username].name, isAdmin:false });
          }
        }
      }
      setAppLoading(false);
    })();
  }, []);

  const handleLogin = async (u) => {
    setUser(u);
    await storeSet("wc26_session", { username: u.username });
    setTab(u.isAdmin ? "results" : "predict");
  };

  const handleLogout = async () => {
    await storeSet("wc26_session", {});
    setUser(null);
  };

  return (
    <div style={gs.root}>
      <FontLoader />
      <div style={gs.bgGrid} />
      <div style={{ position:"relative", zIndex:1 }}>
        {appLoading ? (
          <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <div style={{ textAlign:"center" }}>
              <div style={{ fontSize:"48px" }}>⚽</div>
              <div style={{ fontFamily:"'Bebas Neue',sans-serif", fontSize:"24px", color:C.accent, marginTop:"12px", letterSpacing:"4px" }}>
                LOADING...
              </div>
            </div>
          </div>
        ) : !user ? (
          <AuthScreen onLogin={handleLogin} />
        ) : (
          <>
            <Navbar user={user} tab={tab} setTab={setTab} onLogout={handleLogout} />
            {user.isAdmin ? (
              tab === "results" ? <ResultsTab /> : <LeaderboardTab currentUser={user} />
            ) : (
              tab === "predict" ? <PredictTab user={user} /> :
              tab === "leaderboard" ? <LeaderboardTab currentUser={user} /> :
              <MyPicksTab user={user} />
            )}
          </>
        )}
      </div>
    </div>
  );
}
