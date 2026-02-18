import { useState, useEffect, useRef } from "react";

async function loadData(key) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : null;
  } catch { return null; }
}
async function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function todayStr() { return new Date().toLocaleDateString("en-CA"); }
function fmtTime(ts) { return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); }
function fmtDate(s) { return new Date(s + "T12:00:00").toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" }); }
function hourOf(ts) { return new Date(ts).getHours(); }

// ── Hourly sparkline
function HourlyChart({ entries }) {
  const buckets = Array(24).fill(0);
  entries.forEach(e => { buckets[hourOf(e.timestamp)] += e.calories || 0; });
  const max = Math.max(...buckets, 1);
  const pts = buckets.map((v, i) => `${(i / 23) * 240},${44 - (v / max) * 40}`).join(" ");
  const filled = buckets.map((v, i) => `${(i / 23) * 240},${44 - (v / max) * 40}`).join(" ") + " 240,44 0,44";
  return (
    <svg viewBox="0 0 240 48" style={{ width: "100%", height: 48 }}>
      <defs>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B9EE0" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#3B9EE0" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={filled} fill="url(#sparkFill)" />
      <polyline points={pts} fill="none" stroke="#3B9EE0" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      {buckets.map((v, i) => v > 0 && v === Math.max(...buckets) ? (
        <circle key={i} cx={(i / 23) * 240} cy={44 - (v / max) * 40} r={3} fill="#00C8FF" />
      ) : null)}
      {["12a","6a","12p","6p"].map((l, i) => (
        <text key={l} x={i * 80} y={48} fontSize={7} fill="#8BA8C0" opacity={0.7}>{l}</text>
      ))}
    </svg>
  );
}

// ── Macro pill
function MacroPill({ label, value, goal, color }) {
  const pct = Math.min(1, value / Math.max(goal, 1));
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", color: "#7A9DB8", textTransform: "uppercase" }}>{label}</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: "#0E2340" }}>{Math.round(value)}<span style={{ fontSize: 9, fontWeight: 500, color: "#7A9DB8" }}>g</span></span>
      </div>
      <div style={{ height: 5, borderRadius: 99, background: "#E4EFF8", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct * 100}%`, borderRadius: 99, background: color, transition: "width 0.6s cubic-bezier(.4,0,.2,1)" }} />
      </div>
      <span style={{ fontSize: 9, color: "#A0BCCF" }}>of {goal}g</span>
    </div>
  );
}

// ── 7-day bars
function WeekChart({ allEntries, goal }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const key = d.toLocaleDateString("en-CA");
    return { label: d.toLocaleDateString([], { weekday: "short" }), total: (allEntries[key] || []).reduce((s, e) => s + (e.calories || 0), 0), isToday: key === todayStr() };
  });
  const max = Math.max(...days.map(d => d.total), goal, 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 80 }}>
      {days.map((d, i) => {
        const h = Math.max(4, (d.total / max) * 64);
        const over = d.total > goal;
        return (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
            {d.total > 0 && <span style={{ fontSize: 8, color: over ? "#F87171" : "#7A9DB8", fontWeight: 600 }}>{d.total}</span>}
            <div style={{ width: "100%", height: 64, display: "flex", alignItems: "flex-end" }}>
              <div style={{
                width: "100%", height: h, borderRadius: 5,
                background: over ? "linear-gradient(180deg,#F87171,#EF4444)" : d.isToday ? "linear-gradient(180deg,#00C8FF,#1A7FBF)" : d.total > 0 ? "linear-gradient(180deg,#3B9EE0,#1D6FA8)" : "#E4EFF8",
                opacity: d.total > 0 ? 1 : 0.5,
                position: "relative", overflow: "hidden",
              }}>
                {d.isToday && d.total > 0 && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(255,255,255,0.2),transparent)" }} />}
              </div>
            </div>
            <span style={{ fontSize: 9, color: d.isToday ? "#1A7FBF" : "#A0BCCF", fontWeight: d.isToday ? 700 : 400 }}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Smart insight
function Insight({ entries, goals, total }) {
  const hour = new Date().getHours();
  const rem = goals.calories - total;
  const pct = total / goals.calories;
  let msg, icon, accent;
  if (total === 0 && hour >= 8) { msg = "No meals logged yet today."; icon = "🌤"; accent = "#F59E0B"; }
  else if (pct > 1.12) { msg = `${Math.abs(rem)} kcal over your goal — keep dinner light.`; icon = "●"; accent = "#EF4444"; }
  else if (pct >= 0.85) { msg = rem > 0 ? `${rem} kcal remaining — great pacing.` : "Daily goal hit!"; icon = "●"; accent = "#10B981"; }
  else if (hour >= 20 && rem > 400) { msg = `${rem} kcal left — consider a light evening snack.`; icon = "🌙"; accent = "#8B5CF6"; }
  else if (entries.length > 0 && (hour - hourOf(entries[entries.length - 1].timestamp)) >= 5) {
    msg = `${hour - hourOf(entries[entries.length - 1].timestamp)}h since your last meal.`; icon = "⏱"; accent = "#F59E0B";
  } else { msg = rem > 0 ? `${rem} kcal remaining today.` : "Goal reached — great work!"; icon = "●"; accent = "#3B9EE0"; }
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", background: accent + "10", borderRadius: 14, border: `1px solid ${accent}25` }}>
      <span style={{ fontSize: icon === "●" ? 10 : 16, color: accent, lineHeight: 1 }}>{icon}</span>
      <span style={{ fontSize: 13, color: "#0E2340", lineHeight: 1.4, fontWeight: 450 }}>{msg}</span>
    </div>
  );
}

export default function CalMammoth() {
  const [messages, setMessages] = useState([{
    role: "assistant",
    content: "What did you eat? Tell me anything — \"two eggs and toast\", \"Chipotle bowl\", or ask me a question."
  }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [allEntries, setAllEntries] = useState({});
  const [goals, setGoals] = useState({ calories: 2000, protein: 150, carbs: 200, fat: 65 });
  const [showGoals, setShowGoals] = useState(false);
  const [tab, setTab] = useState("today");
  const [logoSrc, setLogoSrc] = useState(null);
  const chatRef = useRef(null);
  const fileRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    (async () => {
      const e = await loadData("cm-entries-v3");
      const g = await loadData("cm-goals-v3");
      const l = await loadData("cm-logo-v1");
      if (e) setAllEntries(e);
      if (g) setGoals(g);
      if (l) setLogoSrc(l);
    })();
  }, []);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, loading]);

  const today = todayStr();
  const todayEntries = allEntries[today] || [];
  const todayTotal = todayEntries.reduce((s, e) => s + (e.calories || 0), 0);
  const todayProtein = todayEntries.reduce((s, e) => s + (e.protein || 0), 0);
  const todayCarbs = todayEntries.reduce((s, e) => s + (e.carbs || 0), 0);
  const todayFat = todayEntries.reduce((s, e) => s + (e.fat || 0), 0);
  const remaining = goals.calories - todayTotal;
  const pct = Math.min(1, todayTotal / goals.calories);

  async function send() {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMsg }]);
    setLoading(true);

    const logLines = todayEntries.length
      ? todayEntries.map(e => `${fmtTime(e.timestamp)}: ${e.food} — ${e.calories}kcal P:${e.protein}g C:${e.carbs}g F:${e.fat}g`).join("\n")
      : "No entries.";

    const system = `You are CalMammoth, a concise AI nutrition coach. Today: ${new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })}, ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.
Goals: ${goals.calories}kcal | P:${goals.protein}g C:${goals.carbs}g F:${goals.fat}g
Today: ${todayTotal}kcal consumed, ${remaining} remaining.
${logLines}

RULES:
- Max 2 sentences. No headers, no bullets, no markdown.
- If user describes food → reply ONLY with raw JSON (no code fences, no preamble):
  {"food":"name","calories":0,"protein":0,"carbs":0,"fat":0,"note":"one short tip"}
- If NOT food → plain conversational text, very brief.
- Estimate generously for restaurant meals.`;

    try {
      // Use direct OpenAI call locally, proxy in production
      const isDev = window.location.hostname === 'localhost';
      
      const res = isDev 
        ? await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${import.meta.env.VITE_OPENAI_API_KEY}`
            },
            body: JSON.stringify({
              model: "gpt-4o-mini",
              max_tokens: 300,
              messages: [
                { role: "system", content: system },
                ...messages.map(m => ({ role: m.role, content: m.content })),
                { role: "user", content: userMsg }
              ]
            })
          })
        : await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              system,
              messages: messages.map(m => ({ role: m.role, content: m.content })).concat([{ role: "user", content: userMsg }])
            })
          });

      const data = await res.json();
      const raw = isDev 
        ? data.choices?.[0]?.message?.content?.trim() || ""
        : data.content?.[0]?.text?.trim() || "";
      let parsed = null;
      try { const m = raw.match(/\{[\s\S]*\}/); if (m) parsed = JSON.parse(m[0]); } catch {}

      if (parsed?.calories) {
        const entry = { id: Date.now(), timestamp: Date.now(), food: parsed.food, calories: Math.round(parsed.calories), protein: Math.round(parsed.protein || 0), carbs: Math.round(parsed.carbs || 0), fat: Math.round(parsed.fat || 0) };
        const updated = { ...allEntries, [today]: [...(allEntries[today] || []), entry] };
        setAllEntries(updated);
        await saveData("cm-entries-v3", updated);
        setMessages(prev => [...prev, { role: "assistant", content: `Logged **${entry.food}** — ${entry.calories} kcal · ${entry.protein}g P · ${entry.carbs}g C · ${entry.fat}g F.${parsed.note ? "  " + parsed.note : ""}`, isLog: true, entry }]);
      } else {
        setMessages(prev => [...prev, { role: "assistant", content: raw }]);
      }
    } catch {
      setMessages(prev => [...prev, { role: "assistant", content: "Connection issue — try again." }]);
    }
    setLoading(false);
  }

  async function deleteEntry(dateKey, id) {
    const updated = { ...allEntries, [dateKey]: (allEntries[dateKey] || []).filter(e => e.id !== id) };
    setAllEntries(updated);
    await saveData("cm-entries-v3", updated);
  }

  async function handleGoalChange(key, val) {
    const g = { ...goals, [key]: Number(val) };
    setGoals(g);
    await saveData("cm-goals-v3", g);
  }

  function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async ev => { setLogoSrc(ev.target.result); await saveData("cm-logo-v1", ev.target.result); };
    reader.readAsDataURL(file);
  }

  // Big ring
  const R = 52, CX = 60, CY = 60, CIRC = 2 * Math.PI * R;
  const over = pct >= 1;

  return (
    <div style={{ fontFamily: "'SF Pro Display',-apple-system,'Helvetica Neue',sans-serif", background: "#F0F6FC", minHeight: "100vh", display: "flex", flexDirection: "column", maxWidth: 480, margin: "0 auto", position: "relative" }}>

      {/* ── HEADER ── */}
      <div style={{ background: "rgba(240,246,252,0.85)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", borderBottom: "1px solid rgba(180,210,235,0.5)", padding: "14px 18px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
          {logoSrc ? (
            <img src={logoSrc} alt="logo" style={{ width: 34, height: 34, borderRadius: 9, objectFit: "contain", border: "1px solid rgba(180,210,235,0.6)" }} />
          ) : (
            <img src="logo.svg" alt="logo" style={{ width: 34, height: 34, borderRadius: 9, objectFit: "contain", border: "1px solid rgba(180,210,235,0.6)" }} />
          
          
          )}
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, color: "#0A1E35", letterSpacing: "-0.03em", lineHeight: 1 }}>CalMammoth</div>
            {!logoSrc && <div style={{ fontSize: 9, color: "#8AAFC8", marginTop: 1 }}>AI Calorie Tracker</div>}
          </div>
        </div>
        <button onClick={() => setShowGoals(true)} style={{ background: "rgba(255,255,255,0.8)", border: "1px solid rgba(180,210,235,0.7)", borderRadius: 10, padding: "7px 13px", fontSize: 12, fontWeight: 600, color: "#1A6FA8", cursor: "pointer", backdropFilter: "blur(10px)", letterSpacing: "-0.01em" }}>
          Goals
        </button>
      </div>

      {/* ── CHAT ── */}
      <div ref={chatRef} style={{ flex: "0 0 auto", height: 272, overflowY: "auto", padding: "16px 16px 8px", display: "flex", flexDirection: "column", gap: 8, background: "#F0F6FC" }}>
        {messages.map((m, i) => (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: m.role === "user" ? "flex-end" : "flex-start", gap: 3 }}>
            <div style={{
              maxWidth: "78%", padding: "10px 14px", fontSize: 14, lineHeight: 1.5,
              borderRadius: m.role === "user" ? "20px 20px 5px 20px" : "20px 20px 20px 5px",
              background: m.role === "user" ? "linear-gradient(145deg,#1A7FBF,#0E4B7A)" : "rgba(255,255,255,0.92)",
              color: m.role === "user" ? "#fff" : "#0A1E35",
              border: m.role === "assistant" ? "1px solid rgba(180,210,235,0.5)" : "none",
              boxShadow: m.role === "user" ? "0 4px 16px rgba(14,75,122,0.25)" : "0 1px 8px rgba(0,60,120,0.08)",
              backdropFilter: m.role === "assistant" ? "blur(12px)" : "none",
              fontWeight: 400,
              letterSpacing: "-0.01em",
            }}>
              {m.content.split("**").map((p, j) => j % 2 === 1 ? <strong key={j} style={{ fontWeight: 700 }}>{p}</strong> : <span key={j}>{p}</span>)}
            </div>
            {m.isLog && m.entry && (
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(0,200,255,0.1)", border: "1px solid rgba(0,200,255,0.2)", borderRadius: 8, padding: "4px 10px", fontSize: 11, color: "#1A6FA8", fontWeight: 600, letterSpacing: "-0.01em" }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#10B981", display: "inline-block" }} />
                {m.entry.calories} kcal logged · {fmtTime(m.entry.timestamp)}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div style={{ maxWidth: "78%", padding: "12px 16px", background: "rgba(255,255,255,0.92)", border: "1px solid rgba(180,210,235,0.5)", borderRadius: "20px 20px 20px 5px", boxShadow: "0 1px 8px rgba(0,60,120,0.08)", display: "flex", gap: 5, alignItems: "center" }}>
            {[0,1,2].map(i => (
              <span key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: "#3B9EE0", display: "inline-block", animation: "pulse 1.2s ease-in-out infinite", animationDelay: `${i * 0.2}s` }} />
            ))}
          </div>
        )}
      </div>

      {/* ── INPUT BAR ── */}
      <div style={{ padding: "10px 14px 12px", background: "rgba(240,246,252,0.95)", backdropFilter: "blur(20px)", borderTop: "1px solid rgba(180,210,235,0.4)", borderBottom: "1px solid rgba(180,210,235,0.4)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(255,255,255,0.88)", border: "1px solid rgba(160,200,230,0.5)", borderRadius: 24, padding: "4px 6px 4px 16px", boxShadow: "0 2px 16px rgba(0,60,120,0.08), inset 0 1px 2px rgba(255,255,255,0.8)" }}>
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && send()}
            placeholder="Log a meal or ask a question…"
            style={{ flex: 1, border: "none", background: "transparent", fontSize: 14, color: "#0A1E35", outline: "none", fontFamily: "inherit", letterSpacing: "-0.01em", padding: "8px 0" }}
          />
          <button
            onClick={send}
            disabled={loading || !input.trim()}
            style={{
              width: 36, height: 36, borderRadius: "50%", border: "none", cursor: input.trim() ? "pointer" : "default", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center",
              background: input.trim() ? "linear-gradient(145deg,#1A7FBF,#0D3F6E)" : "#D4E8F5",
              boxShadow: input.trim() ? "0 2px 10px rgba(14,75,122,0.35)" : "none",
              transition: "all 0.2s ease",
            }}>
            <svg width={16} height={16} viewBox="0 0 24 24" fill="none">
              <path d="M12 4L12 20M12 4L6 10M12 4L18 10" stroke={input.trim() ? "white" : "#A0C0D8"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      {/* ── DASHBOARD ── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "14px 14px 24px", display: "flex", flexDirection: "column", gap: 12 }}>

        {/* Tabs */}
        <div style={{ display: "flex", background: "rgba(255,255,255,0.7)", border: "1px solid rgba(180,210,235,0.5)", borderRadius: 14, padding: 4, gap: 2, backdropFilter: "blur(10px)" }}>
          {[["today","Today"],["week","7 Days"],["log","Log"]].map(([key,label]) => (
            <button key={key} onClick={() => setTab(key)} style={{
              flex: 1, padding: "8px 0", borderRadius: 10, border: "none", cursor: "pointer", fontSize: 13, fontWeight: tab === key ? 600 : 400, letterSpacing: "-0.01em",
              background: tab === key ? "white" : "transparent",
              color: tab === key ? "#0A1E35" : "#8AAFC8",
              boxShadow: tab === key ? "0 1px 6px rgba(0,60,120,0.12)" : "none",
              transition: "all 0.18s ease",
            }}>{label}</button>
          ))}
        </div>

        {/* Insight */}
        <Insight entries={todayEntries} goals={goals} total={todayTotal} />

        {/* TODAY */}
        {tab === "today" && <>
          {/* Calorie card */}
          <div style={{ background: "rgba(255,255,255,0.8)", border: "1px solid rgba(180,210,235,0.5)", borderRadius: 20, padding: "18px 20px", backdropFilter: "blur(16px)", boxShadow: "0 4px 24px rgba(0,60,120,0.07)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", color: "#8AAFC8", textTransform: "uppercase" }}>Calories</span>
              <span style={{ fontSize: 11, color: "#A0BCCF" }}>{fmtDate(today)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 20, marginTop: 12 }}>
              {/* Ring */}
              <svg width={120} height={120}>
                <defs>
                  <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={over ? "#FCA5A5" : "#00C8FF"} />
                    <stop offset="100%" stopColor={over ? "#EF4444" : "#1A4FA8"} />
                  </linearGradient>
                </defs>
                <circle cx={CX} cy={CY} r={R} fill="none" stroke="#E4EFF8" strokeWidth={10} />
                <circle cx={CX} cy={CY} r={R} fill="none" stroke="url(#ringGrad)"
                  strokeWidth={10} strokeDasharray={`${pct * CIRC} ${CIRC}`}
                  strokeLinecap="round" transform={`rotate(-90 ${CX} ${CY})`}
                  style={{ transition: "stroke-dasharray 0.6s cubic-bezier(.4,0,.2,1)" }} />
                <text x={CX} y={CY - 10} textAnchor="middle" fontSize={24} fontWeight={700} fill="#0A1E35" style={{ letterSpacing: "-1px" }}>{todayTotal}</text>
                <text x={CX} y={CY + 8} textAnchor="middle" fontSize={10} fill="#8AAFC8">of {goals.calories}</text>
                <text x={CX} y={CY + 24} textAnchor="middle" fontSize={11} fontWeight={600} fill={remaining < 0 ? "#EF4444" : "#10B981"}>
                  {remaining >= 0 ? `${remaining} left` : `${Math.abs(remaining)} over`}
                </text>
              </svg>
              {/* Stats */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, color: "#8AAFC8" }}>Entries</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#0A1E35" }}>{todayEntries.length}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, color: "#8AAFC8" }}>Last meal</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#0A1E35" }}>{todayEntries.length ? fmtTime(todayEntries[todayEntries.length - 1].timestamp) : "—"}</span>
                </div>
                <div style={{ height: 1, background: "rgba(180,210,235,0.4)" }} />
                <div>
                  <div style={{ fontSize: 10, color: "#A0BCCF", marginBottom: 3, fontWeight: 500, letterSpacing: "0.06em", textTransform: "uppercase" }}>Eating window</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#0A1E35" }}>
                    {todayEntries.length > 0 ? `${fmtTime(todayEntries[0].timestamp)} – ${fmtTime(todayEntries[todayEntries.length - 1].timestamp)}` : "—"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Macros card */}
          <div style={{ background: "rgba(255,255,255,0.8)", border: "1px solid rgba(180,210,235,0.5)", borderRadius: 20, padding: "18px 20px", backdropFilter: "blur(16px)", boxShadow: "0 4px 24px rgba(0,60,120,0.07)" }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", color: "#8AAFC8", textTransform: "uppercase", marginBottom: 14 }}>Macros</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <MacroPill label="Protein" value={todayProtein} goal={goals.protein} color="linear-gradient(90deg,#00C8FF,#1A7FBF)" />
              <MacroPill label="Carbs"   value={todayCarbs}   goal={goals.carbs}   color="linear-gradient(90deg,#3B9EE0,#0E4B7A)" />
              <MacroPill label="Fat"     value={todayFat}     goal={goals.fat}     color="linear-gradient(90deg,#60BAE8,#1A5E88)" />
            </div>
          </div>

          {/* Hourly pattern */}
          <div style={{ background: "rgba(255,255,255,0.8)", border: "1px solid rgba(180,210,235,0.5)", borderRadius: 20, padding: "18px 20px", backdropFilter: "blur(16px)", boxShadow: "0 4px 24px rgba(0,60,120,0.07)" }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", color: "#8AAFC8", textTransform: "uppercase", marginBottom: 10 }}>Eating Pattern</div>
            <HourlyChart entries={todayEntries} />
          </div>
        </>}

        {/* WEEK */}
        {tab === "week" && (
          <div style={{ background: "rgba(255,255,255,0.8)", border: "1px solid rgba(180,210,235,0.5)", borderRadius: 20, padding: "18px 20px", backdropFilter: "blur(16px)", boxShadow: "0 4px 24px rgba(0,60,120,0.07)" }}>
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", color: "#8AAFC8", textTransform: "uppercase", marginBottom: 14 }}>7-Day Calories</div>
            <WeekChart allEntries={allEntries} goal={goals.calories} />
            <div style={{ marginTop: 14, height: 1, background: "rgba(180,210,235,0.3)" }} />
            <div style={{ marginTop: 12, display: "flex", gap: 16, flexWrap: "wrap" }}>
              {[["#1D6FA8","Under goal"],["#EF4444","Over goal"],["#00C8FF","Today"]].map(([color, label]) => (
                <div key={label} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#8AAFC8" }}>
                  <div style={{ width: 8, height: 8, borderRadius: 3, background: color }} />{label}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LOG */}
        {tab === "log" && (
          <div style={{ background: "rgba(255,255,255,0.8)", border: "1px solid rgba(180,210,235,0.5)", borderRadius: 20, padding: "18px 20px", backdropFilter: "blur(16px)", boxShadow: "0 4px 24px rgba(0,60,120,0.07)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", color: "#8AAFC8", textTransform: "uppercase" }}>Today's Log</div>
              <div style={{ fontSize: 11, color: "#A0BCCF" }}>{fmtDate(today)}</div>
            </div>
            {todayEntries.length === 0 && (
              <div style={{ textAlign: "center", padding: "32px 0", color: "#B0CEDE", fontSize: 14 }}>Nothing logged yet.</div>
            )}
            {[...todayEntries].reverse().map((e, i, arr) => (
              <div key={e.id} style={{ padding: "12px 0", borderBottom: i < arr.length - 1 ? "1px solid rgba(180,210,235,0.25)" : "none", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: "#0A1E35", letterSpacing: "-0.01em" }}>{e.food}</div>
                  <div style={{ fontSize: 11, color: "#8AAFC8", marginTop: 3 }}>{fmtTime(e.timestamp)} · P {e.protein}g · C {e.carbs}g · F {e.fat}g</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 16, fontWeight: 700, color: "#0E4B7A", letterSpacing: "-0.02em" }}>{e.calories}</span>
                  <button onClick={() => deleteEntry(today, e.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#C5DCEA", fontSize: 20, lineHeight: 1, padding: 0, display: "flex", alignItems: "center" }}>×</button>
                </div>
              </div>
            ))}
            {todayEntries.length > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 14, marginTop: 2 }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: "#8AAFC8", letterSpacing: "0.06em", textTransform: "uppercase" }}>Total</span>
                <span style={{ fontSize: 18, fontWeight: 700, color: "#0A1E35", letterSpacing: "-0.02em" }}>{todayTotal} <span style={{ fontSize: 11, fontWeight: 500, color: "#8AAFC8" }}>kcal</span></span>
              </div>
            )}
          </div>
        )}

      </div>

      {/* ── GOALS SHEET ── */}
      {showGoals && (
        <div onClick={() => setShowGoals(false)} style={{ position: "fixed", inset: 0, background: "rgba(8,20,40,0.4)", backdropFilter: "blur(4px)", display: "flex", alignItems: "flex-end", zIndex: 100 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: "rgba(245,251,255,0.97)", backdropFilter: "blur(30px)", borderRadius: "24px 24px 0 0", padding: "8px 24px 36px", width: "100%", maxWidth: 480, margin: "0 auto", border: "1px solid rgba(180,210,235,0.5)", borderBottom: "none" }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, background: "#C5DCEA", margin: "12px auto 20px" }} />
            <div style={{ fontSize: 17, fontWeight: 700, color: "#0A1E35", letterSpacing: "-0.02em", marginBottom: 20 }}>Daily Goals</div>
            {[
              { key: "calories", label: "Calories", unit: "kcal", step: 50 },
              { key: "protein",  label: "Protein",  unit: "g",    step: 5  },
              { key: "carbs",    label: "Carbs",    unit: "g",    step: 5  },
              { key: "fat",      label: "Fat",      unit: "g",    step: 5  },
            ].map(({ key, label, unit, step }) => (
              <div key={key} style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                  <label style={{ fontSize: 13, fontWeight: 500, color: "#3A6080" }}>{label}</label>
                  <span style={{ fontSize: 12, color: "#8AAFC8" }}>{goals[key]} {unit}</span>
                </div>
                <input type="number" value={goals[key]} step={step}
                  onChange={e => handleGoalChange(key, e.target.value)}
                  style={{ width: "100%", border: "1px solid rgba(180,210,235,0.7)", borderRadius: 12, padding: "11px 14px", fontSize: 15, fontFamily: "inherit", color: "#0A1E35", outline: "none", background: "rgba(255,255,255,0.8)", letterSpacing: "-0.01em" }} />
              </div>
            ))}
            <button onClick={() => setShowGoals(false)} style={{ width: "100%", background: "linear-gradient(145deg,#1A7FBF,#0D3F6E)", border: "none", borderRadius: 14, padding: 15, color: "#fff", fontSize: 15, fontWeight: 600, cursor: "pointer", marginTop: 8, letterSpacing: "-0.01em", boxShadow: "0 4px 16px rgba(14,75,122,0.3)" }}>
              Save
            </button>
          </div>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input::placeholder { color: #A0BCCF; }
        ::-webkit-scrollbar { width: 0; }
        @keyframes pulse {
          0%,100% { opacity: 0.4; transform: scale(0.85); }
          50%      { opacity: 1;   transform: scale(1.1); }
        }
      `}</style>
    </div>
  );
}
