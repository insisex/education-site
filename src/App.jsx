import { useState, useEffect, useRef } from "react";

/* ─────────────────────────────────────────────
   GLOBAL STYLES injected once into <head>
───────────────────────────────────────────── */
const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;700&family=Syne:wght@400;700;800&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg:        #0a0c10;
    --surface:   #0f1318;
    --border:    #1e2530;
    --green:     #00ff9d;
    --cyan:      #00d4ff;
    --purple:    #b47aff;
    --orange:    #ff7a2f;
    --red:       #ff4d6a;
    --text:      #c9d1e0;
    --muted:     #4a5568;
    --font-mono: 'JetBrains Mono', monospace;
    --font-sans: 'Syne', sans-serif;
  }

  html { scroll-behavior: smooth; }

  body {
    background: var(--bg);
    color: var(--text);
    font-family: var(--font-sans);
    min-height: 100vh;
    overflow-x: hidden;
  }

  /* noise overlay */
  body::before {
    content: '';
    position: fixed; inset: 0; z-index: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.04'/%3E%3C/svg%3E");
    pointer-events: none;
    opacity: .35;
  }

  #root { position: relative; z-index: 1; }

  ::selection { background: var(--green); color: var(--bg); }

  /* scrollbar */
  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-track { background: var(--bg); }
  ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 99px; }

  /* animations */
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(24px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes blink {
    0%, 100% { opacity: 1; } 50% { opacity: 0; }
  }
  @keyframes scanline {
    0%   { transform: translateY(-100%); }
    100% { transform: translateY(100vh); }
  }
  @keyframes glowPulse {
    0%, 100% { box-shadow: 0 0 8px var(--green), 0 0 24px rgba(0,255,157,.2); }
    50%       { box-shadow: 0 0 16px var(--green), 0 0 48px rgba(0,255,157,.35); }
  }
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
  @keyframes float {
    0%, 100% { transform: translateY(0); }
    50%       { transform: translateY(-10px); }
  }
  @keyframes slideIn {
    from { opacity:0; transform: translateX(-20px); }
    to   { opacity:1; transform: translateX(0); }
  }
  @keyframes progressBar {
    from { width: 0; }
    to   { width: var(--pct); }
  }
`;

function useGlobalStyles() {
  useEffect(() => {
    if (document.getElementById("app-global-styles")) return;
    const el = document.createElement("style");
    el.id = "app-global-styles";
    el.textContent = GLOBAL_CSS;
    document.head.appendChild(el);
  }, []);
}

/* ─────────────────────────────────────────────
   SHARED UI COMPONENTS
───────────────────────────────────────────── */

function Tag({ color = "var(--green)", children }) {
  return (
    <span style={{
      fontFamily: "var(--font-mono)",
      fontSize: "11px",
      fontWeight: 700,
      letterSpacing: "1.5px",
      textTransform: "uppercase",
      color,
      background: `${color}18`,
      border: `1px solid ${color}40`,
      borderRadius: "4px",
      padding: "3px 10px",
    }}>
      {children}
    </span>
  );
}

function Card({ children, style = {}, glow }) {
  const [hover, setHover] = useState(false);
  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: "var(--surface)",
        border: `1px solid ${hover ? (glow || "var(--green)") : "var(--border)"}`,
        borderRadius: "12px",
        padding: "28px",
        transition: "border-color .25s, box-shadow .25s, transform .25s",
        transform: hover ? "translateY(-4px)" : "none",
        boxShadow: hover ? `0 8px 32px ${(glow || "var(--green)")}22` : "none",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function GreenButton({ children, onClick, secondary }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        fontFamily: "var(--font-mono)",
        fontSize: "13px",
        fontWeight: 700,
        letterSpacing: "1px",
        padding: "12px 28px",
        borderRadius: "8px",
        border: secondary ? "1px solid var(--border)" : "none",
        cursor: "pointer",
        transition: "all .2s",
        background: secondary
          ? (hover ? "var(--border)" : "transparent")
          : (hover ? "#00e08a" : "var(--green)"),
        color: secondary ? "var(--text)" : "var(--bg)",
        boxShadow: !secondary && hover ? "0 0 24px rgba(0,255,157,.4)" : "none",
        animation: !secondary && !hover ? "glowPulse 2.5s infinite" : "none",
      }}
    >
      {children}
    </button>
  );
}

/* ─────────────────────────────────────────────
   NAVBAR
───────────────────────────────────────────── */
const NAV_PAGES = [
  { id: "home",      label: "~/home" },
  { id: "roadmap",   label: "~/roadmap" },
  { id: "courses",   label: "~/courses" },
  { id: "practice",  label: "~/practice" },
  { id: "community", label: "~/community" },
];

function Navbar({ page, setPage }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <nav style={{
      position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 40px",
      height: "64px",
      background: scrolled ? "rgba(10,12,16,.92)" : "transparent",
      backdropFilter: scrolled ? "blur(16px)" : "none",
      borderBottom: scrolled ? "1px solid var(--border)" : "1px solid transparent",
      transition: "all .3s",
    }}>
      {/* logo */}
      <div
        onClick={() => setPage("home")}
        style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}
      >
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <rect width="28" height="28" rx="6" fill="var(--green)" fillOpacity=".15"/>
          <path d="M8 10l-4 4 4 4M20 10l4 4-4 4M16 7l-4 14" stroke="var(--green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: "var(--green)", fontSize: "15px" }}>
          codelab<span style={{ color: "var(--text)", fontWeight: 300 }}>.dev</span>
        </span>
      </div>

      {/* links */}
      <div style={{ display: "flex", gap: "4px" }}>
        {NAV_PAGES.map(p => (
          <button
            key={p.id}
            onClick={() => setPage(p.id)}
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "12px",
              padding: "7px 14px",
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              transition: "all .2s",
              background: page === p.id ? "rgba(0,255,157,.12)" : "transparent",
              color: page === p.id ? "var(--green)" : "var(--muted)",
              fontWeight: page === p.id ? 700 : 400,
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* cta */}
      <button
        onClick={() => setPage("courses")}
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: "12px",
          fontWeight: 700,
          padding: "8px 20px",
          borderRadius: "6px",
          border: "1px solid var(--green)",
          background: "transparent",
          color: "var(--green)",
          cursor: "pointer",
          transition: "all .2s",
        }}
        onMouseEnter={e => { e.target.style.background = "var(--green)"; e.target.style.color = "var(--bg)"; }}
        onMouseLeave={e => { e.target.style.background = "transparent"; e.target.style.color = "var(--green)"; }}
      >
        start_learning()
      </button>
    </nav>
  );
}

/* ─────────────────────────────────────────────
   PAGE 1 — HOME
───────────────────────────────────────────── */
function TypewriterText({ words, speed = 80, pause = 1500 }) {
  const [display, setDisplay] = useState("");
  const [wordIdx, setWordIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const word = words[wordIdx];
    const delay = deleting ? speed / 2 : speed;
    const timer = setTimeout(() => {
      if (!deleting) {
        if (charIdx < word.length) { setDisplay(word.slice(0, charIdx + 1)); setCharIdx(c => c + 1); }
        else { setTimeout(() => setDeleting(true), pause); }
      } else {
        if (charIdx > 0) { setDisplay(word.slice(0, charIdx - 1)); setCharIdx(c => c - 1); }
        else { setDeleting(false); setWordIdx(i => (i + 1) % words.length); }
      }
    }, delay);
    return () => clearTimeout(timer);
  }, [charIdx, deleting, wordIdx, words, speed, pause]);

  return (
    <span style={{ color: "var(--green)" }}>
      {display}
      <span style={{ animation: "blink 1s infinite", color: "var(--green)" }}>▋</span>
    </span>
  );
}

function FloatingCode() {
  const snippets = [
    "const learn = () => 🚀",
    "git commit -m 'progress'",
    "while(!success) { try(); }",
    "npm run build-career",
    "function solve(problem) {}",
    "console.log('hello world')",
  ];
  return (
    <div style={{ position: "relative", height: "420px", userSelect: "none" }}>
      {snippets.map((s, i) => (
        <div key={i} style={{
          position: "absolute",
          fontFamily: "var(--font-mono)",
          fontSize: "12px",
          color: `rgba(0,255,157,${0.08 + i * 0.04})`,
          animation: `float ${3 + i * 0.7}s ease-in-out infinite`,
          animationDelay: `${i * 0.4}s`,
          top: `${10 + i * 14}%`,
          left: `${i % 2 === 0 ? 5 + i * 3 : 45 + i * 4}%`,
          whiteSpace: "nowrap",
          pointerEvents: "none",
        }}>
          {s}
        </div>
      ))}

      {/* central terminal window */}
      <div style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%, -50%)",
        width: "460px",
        background: "#0c0f14",
        border: "1px solid var(--border)",
        borderRadius: "12px",
        overflow: "hidden",
        boxShadow: "0 24px 80px rgba(0,0,0,.6), 0 0 0 1px rgba(0,255,157,.08)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "7px", padding: "12px 16px", background: "var(--border)" }}>
          {["var(--red)", "var(--orange)", "var(--green)"].map((c, i) => (
            <div key={i} style={{ width: "11px", height: "11px", borderRadius: "50%", background: c, opacity: .8 }} />
          ))}
          <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--muted)", marginLeft: "8px" }}>
            bash — codelab
          </span>
        </div>
        <div style={{ padding: "20px 24px", fontFamily: "var(--font-mono)", fontSize: "13px", lineHeight: "2" }}>
          <div><span style={{ color: "var(--green)" }}>➜</span> <span style={{ color: "var(--cyan)" }}>~</span> whoami</div>
          <div style={{ color: "var(--muted)" }}>future_developer</div>
          <div><span style={{ color: "var(--green)" }}>➜</span> <span style={{ color: "var(--cyan)" }}>~</span> skill --list</div>
          <div style={{ color: "var(--purple)" }}>[ HTML, CSS, JS, Python, React... ]</div>
          <div><span style={{ color: "var(--green)" }}>➜</span> <span style={{ color: "var(--cyan)" }}>~</span> <span style={{ color: "var(--text)" }}>start_journey</span><span style={{ animation: "blink 1s infinite" }}>▋</span></div>
        </div>
      </div>
    </div>
  );
}

function HomePage({ setPage }) {
  const stats = [
    { value: "12K+", label: "Студентов" },
    { value: "140+", label: "Уроков" },
    { value: "8", label: "Языков" },
    { value: "94%", label: "Трудоустроены" },
  ];
  const features = [
    { icon: "⚡", title: "Практика с нуля", desc: "Каждый урок содержит живой редактор кода — пиши, ломай, исправляй." },
    { icon: "🗺️", title: "Чёткий роадмап", desc: "Структурированный путь от Hello World до Senior позиции." },
    { icon: "🤝", title: "Живое комьюнити", desc: "Discord с 5000+ разработчиков, ревью кода и менторство." },
    { icon: "🏆", title: "Сертификаты", desc: "Верифицируемые сертификаты, которые ценятся работодателями." },
    { icon: "🔄", title: "Обновления", desc: "Контент обновляется каждый квартал под рынок 2024–2025." },
    { icon: "📱", title: "Везде и всегда", desc: "Учись с любого устройства — прогресс синхронизируется." },
  ];

  return (
    <div>
      {/* hero */}
      <section style={{ minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center", padding: "100px 80px 60px" }}>
        <div style={{ animation: "fadeUp .7s ease both" }}>
          <Tag>v2.0 — открыт набор</Tag>
          <h1 style={{
            fontFamily: "var(--font-sans)",
            fontSize: "clamp(42px, 6vw, 82px)",
            fontWeight: 800,
            lineHeight: 1.05,
            marginTop: "24px",
            letterSpacing: "-2px",
          }}>
            Научись<br />
            <TypewriterText words={["программировать", "создавать сайты", "строить API", "писать на Python", "думать как разраб"]} />
          </h1>
          <p style={{ color: "var(--muted)", fontSize: "18px", marginTop: "24px", maxWidth: "520px", lineHeight: 1.7 }}>
            Интерактивная платформа для тех, кто хочет войти в IT с нуля или прокачать навыки до уровня Middle+.
          </p>
          <div style={{ display: "flex", gap: "16px", marginTop: "40px", flexWrap: "wrap" }}>
            <GreenButton onClick={() => setPage("courses")}>→ начать бесплатно</GreenButton>
            <GreenButton secondary onClick={() => setPage("roadmap")}>посмотреть роадмап</GreenButton>
          </div>
        </div>

        <FloatingCode />

        {/* stats */}
        <div style={{ display: "flex", gap: "48px", flexWrap: "wrap", animation: "fadeUp .7s .3s ease both" }}>
          {stats.map(s => (
            <div key={s.label}>
              <div style={{ fontFamily: "var(--font-mono)", fontSize: "36px", fontWeight: 700, color: "var(--green)" }}>{s.value}</div>
              <div style={{ color: "var(--muted)", fontSize: "13px", marginTop: "4px" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* features */}
      <section style={{ padding: "80px", background: "rgba(0,0,0,.3)" }}>
        <Tag color="var(--cyan)">возможности</Tag>
        <h2 style={{ fontFamily: "var(--font-sans)", fontSize: "40px", fontWeight: 800, marginTop: "16px", marginBottom: "48px" }}>
          Всё, что нужно для роста
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: "20px" }}>
          {features.map((f, i) => (
            <Card key={i} glow="var(--cyan)" style={{ animationDelay: `${i * 0.1}s` }}>
              <div style={{ fontSize: "32px", marginBottom: "16px" }}>{f.icon}</div>
              <div style={{ fontWeight: 700, fontSize: "16px", marginBottom: "8px" }}>{f.title}</div>
              <div style={{ color: "var(--muted)", fontSize: "14px", lineHeight: 1.6 }}>{f.desc}</div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ─────────────────────────────────────────────
   PAGE 2 — ROADMAP
───────────────────────────────────────────── */
function RoadmapPage() {
  const tracks = [
    {
      id: "frontend", label: "Frontend", color: "var(--cyan)",
      steps: [
        { title: "HTML & CSS", duration: "2 нед", status: "done", desc: "Семантика, Flexbox, Grid, адаптивность." },
        { title: "JavaScript", duration: "6 нед", status: "done", desc: "ES6+, DOM, события, промисы, async/await." },
        { title: "React", duration: "4 нед", status: "active", desc: "Компоненты, хуки, маршрутизация, Redux." },
        { title: "TypeScript", duration: "2 нед", status: "locked", desc: "Типизация, интерфейсы, дженерики." },
        { title: "Тест/Deploy", duration: "2 нед", status: "locked", desc: "Jest, Playwright, Vercel, CI/CD." },
      ],
    },
    {
      id: "backend", label: "Backend", color: "var(--purple)",
      steps: [
        { title: "Python основы", duration: "3 нед", status: "done", desc: "Синтаксис, ООП, файлы, исключения." },
        { title: "FastAPI / Django", duration: "5 нед", status: "active", desc: "REST API, авторизация, документация." },
        { title: "Базы данных", duration: "3 нед", status: "locked", desc: "PostgreSQL, SQLite, ORM, миграции." },
        { title: "Docker", duration: "2 нед", status: "locked", desc: "Контейнеры, Compose, volumes." },
        { title: "Облако & DevOps", duration: "3 нед", status: "locked", desc: "AWS/GCP, Kubernetes основы." },
      ],
    },
  ];

  const [activeTrack, setActiveTrack] = useState("frontend");
  const track = tracks.find(t => t.id === activeTrack);

  const statusIcon = s => s === "done" ? "✓" : s === "active" ? "◉" : "○";
  const statusColor = s => s === "done" ? "var(--green)" : s === "active" ? "var(--orange)" : "var(--border)";

  return (
    <div style={{ padding: "120px 80px 80px" }}>
      <Tag>обучение</Tag>
      <h1 style={{ fontSize: "52px", fontWeight: 800, marginTop: "16px", marginBottom: "12px" }}>Роадмап разработчика</h1>
      <p style={{ color: "var(--muted)", fontSize: "16px", maxWidth: "520px", marginBottom: "48px" }}>
        Выбери направление и следуй структурированному пути — от основ до трудоустройства.
      </p>

      {/* track switcher */}
      <div style={{ display: "flex", gap: "12px", marginBottom: "48px" }}>
        {tracks.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTrack(t.id)}
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "13px",
              fontWeight: 700,
              padding: "10px 24px",
              borderRadius: "8px",
              border: `1px solid ${activeTrack === t.id ? t.color : "var(--border)"}`,
              background: activeTrack === t.id ? `${t.color}18` : "transparent",
              color: activeTrack === t.id ? t.color : "var(--muted)",
              cursor: "pointer",
              transition: "all .2s",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* steps */}
      <div style={{ position: "relative" }}>
        {/* vertical line */}
        <div style={{
          position: "absolute", left: "22px", top: "0", bottom: "0", width: "2px",
          background: `linear-gradient(to bottom, ${track.color}, transparent)`,
        }} />

        {track.steps.map((step, i) => (
          <div key={i} style={{
            display: "flex", gap: "32px", marginBottom: "28px",
            animation: `slideIn .4s ${i * 0.1}s ease both`,
          }}>
            {/* dot */}
            <div style={{
              width: "44px", height: "44px", flexShrink: 0,
              borderRadius: "50%",
              border: `2px solid ${statusColor(step.status)}`,
              background: step.status !== "locked" ? `${statusColor(step.status)}22` : "var(--surface)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontFamily: "var(--font-mono)", fontSize: "16px",
              color: statusColor(step.status),
              position: "relative", zIndex: 1,
            }}>
              {statusIcon(step.status)}
            </div>

            <Card style={{ flex: 1, opacity: step.status === "locked" ? 0.5 : 1 }} glow={track.color}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
                <span style={{ fontWeight: 700, fontSize: "17px" }}>{step.title}</span>
                <Tag color={statusColor(step.status)}>
                  {step.status === "done" ? "пройдено" : step.status === "active" ? "в процессе" : "заблокировано"}
                </Tag>
                <span style={{ marginLeft: "auto", fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--muted)" }}>
                  ⏱ {step.duration}
                </span>
              </div>
              <div style={{ color: "var(--muted)", fontSize: "14px" }}>{step.desc}</div>
            </Card>
          </div>
        ))}
      </div>

      {/* progress summary */}
      <div style={{ marginTop: "48px", padding: "24px 32px", background: "var(--surface)", borderRadius: "12px", border: "1px solid var(--border)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
          <span style={{ fontWeight: 700 }}>Прогресс трека: {track.label}</span>
          <span style={{ fontFamily: "var(--font-mono)", color: track.color }}>
            {track.steps.filter(s => s.status === "done").length}/{track.steps.length} шагов
          </span>
        </div>
        <div style={{ height: "6px", background: "var(--border)", borderRadius: "99px", overflow: "hidden" }}>
          <div style={{
            height: "100%", borderRadius: "99px",
            background: `linear-gradient(90deg, ${track.color}, ${track.color}88)`,
            width: `${(track.steps.filter(s => s.status === "done").length / track.steps.length) * 100}%`,
            transition: "width .5s ease",
          }} />
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   PAGE 3 — COURSES
───────────────────────────────────────────── */
const COURSES = [
  { id: 1, title: "HTML & CSS с нуля", level: "Новичок", duration: "14 ч", lessons: 28, lang: "Web", color: "var(--orange)", emoji: "🌐", tags: ["HTML", "CSS", "Flexbox"], enrolled: 4200, rating: 4.9 },
  { id: 2, title: "JavaScript полный курс", level: "Средний", duration: "38 ч", lessons: 72, lang: "JS", color: "var(--green)", emoji: "⚡", tags: ["ES6", "DOM", "Async"], enrolled: 3100, rating: 4.8 },
  { id: 3, title: "React — от хуков до деплоя", level: "Средний", duration: "22 ч", lessons: 44, lang: "React", color: "var(--cyan)", emoji: "⚛️", tags: ["Hooks", "Redux", "Router"], enrolled: 2800, rating: 4.9 },
  { id: 4, title: "Python для backend", level: "Новичок", duration: "30 ч", lessons: 58, lang: "Python", color: "var(--purple)", emoji: "🐍", tags: ["Python", "FastAPI", "SQL"], enrolled: 5100, rating: 4.7 },
  { id: 5, title: "Git & GitHub практика", level: "Новичок", duration: "8 ч", lessons: 16, lang: "Git", color: "var(--orange)", emoji: "🔀", tags: ["Git", "GitHub", "CI/CD"], enrolled: 6200, rating: 4.8 },
  { id: 6, title: "Алгоритмы и структуры данных", level: "Продвинутый", duration: "20 ч", lessons: 40, lang: "Any", color: "var(--red)", emoji: "🧠", tags: ["Алгоритмы", "LeetCode", "Big-O"], enrolled: 1900, rating: 4.9 },
];

function Stars({ n }) {
  return (
    <span style={{ color: "var(--orange)", fontSize: "12px" }}>
      {"★".repeat(Math.floor(n))}{"☆".repeat(5 - Math.floor(n))}
      <span style={{ color: "var(--muted)", fontFamily: "var(--font-mono)", fontSize: "11px", marginLeft: "6px" }}>{n}</span>
    </span>
  );
}

function CoursesPage() {
  const [filter, setFilter] = useState("Все");
  const levels = ["Все", "Новичок", "Средний", "Продвинутый"];
  const filtered = filter === "Все" ? COURSES : COURSES.filter(c => c.level === filter);

  return (
    <div style={{ padding: "120px 80px 80px" }}>
      <Tag color="var(--orange)">контент</Tag>
      <h1 style={{ fontSize: "52px", fontWeight: 800, marginTop: "16px", marginBottom: "12px" }}>Курсы</h1>
      <p style={{ color: "var(--muted)", fontSize: "16px", marginBottom: "40px" }}>
        Тщательно составленные курсы с реальными проектами и проверкой знаний.
      </p>

      {/* filters */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "40px", flexWrap: "wrap" }}>
        {levels.map(l => (
          <button
            key={l}
            onClick={() => setFilter(l)}
            style={{
              fontFamily: "var(--font-mono)", fontSize: "12px", fontWeight: 700,
              padding: "8px 18px", borderRadius: "6px",
              border: `1px solid ${filter === l ? "var(--orange)" : "var(--border)"}`,
              background: filter === l ? "rgba(255,122,47,.12)" : "transparent",
              color: filter === l ? "var(--orange)" : "var(--muted)",
              cursor: "pointer", transition: "all .2s",
            }}
          >
            {l}
          </button>
        ))}
      </div>

      {/* grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: "20px" }}>
        {filtered.map((c, i) => (
          <Card key={c.id} glow={c.color} style={{ animation: `fadeUp .4s ${i * 0.07}s ease both` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
              <div style={{ fontSize: "36px" }}>{c.emoji}</div>
              <Tag color={c.color}>{c.level}</Tag>
            </div>
            <h3 style={{ fontSize: "17px", fontWeight: 700, marginBottom: "10px", lineHeight: 1.3 }}>{c.title}</h3>
            <Stars n={c.rating} />
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", margin: "14px 0" }}>
              {c.tags.map(t => (
                <span key={t} style={{
                  fontFamily: "var(--font-mono)", fontSize: "10px",
                  padding: "3px 8px", borderRadius: "4px",
                  background: `${c.color}18`, color: c.color,
                  border: `1px solid ${c.color}30`,
                }}>{t}</span>
              ))}
            </div>
            <div style={{ display: "flex", gap: "24px", color: "var(--muted)", fontSize: "12px", fontFamily: "var(--font-mono)", marginBottom: "20px" }}>
              <span>⏱ {c.duration}</span>
              <span>📚 {c.lessons} уроков</span>
              <span>👥 {(c.enrolled / 1000).toFixed(1)}K</span>
            </div>
            <button style={{
              width: "100%", padding: "10px",
              borderRadius: "8px", border: `1px solid ${c.color}`,
              background: "transparent", color: c.color,
              fontFamily: "var(--font-mono)", fontSize: "12px", fontWeight: 700,
              cursor: "pointer", transition: "all .2s",
            }}
              onMouseEnter={e => { e.target.style.background = `${c.color}22`; }}
              onMouseLeave={e => { e.target.style.background = "transparent"; }}
            >
              → открыть курс
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   PAGE 4 — PRACTICE (live code sandbox)
───────────────────────────────────────────── */
const CHALLENGES = [
  {
    id: 1, title: "Сумма массива", level: "Easy", color: "var(--green)",
    desc: "Напишите функцию sumArray(arr), которая возвращает сумму всех элементов массива.",
    starter: `function sumArray(arr) {\n  // твой код здесь\n}\n\nconsole.log(sumArray([1, 2, 3, 4, 5])); // 15`,
    expected: "15",
  },
  {
    id: 2, title: "Палиндром", level: "Easy", color: "var(--green)",
    desc: "Напишите isPalindrome(str) — true если строка читается одинаково с обеих сторон.",
    starter: `function isPalindrome(str) {\n  // твой код здесь\n}\n\nconsole.log(isPalindrome("racecar")); // true\nconsole.log(isPalindrome("hello"));   // false`,
    expected: "true\nfalse",
  },
  {
    id: 3, title: "FizzBuzz", level: "Medium", color: "var(--orange)",
    desc: "Напечатай числа 1–15. Кратные 3 → Fizz, кратные 5 → Buzz, оба → FizzBuzz.",
    starter: `for (let i = 1; i <= 15; i++) {\n  // твой код здесь\n}`,
    expected: "1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz",
  },
];

function PracticePage() {
  const [selected, setSelected] = useState(CHALLENGES[0]);
  const [code, setCode] = useState(CHALLENGES[0].starter);
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState(null); // null | "pass" | "fail" | "error"

  const runCode = () => {
    setOutput("");
    setStatus(null);
    try {
      const logs = [];
      const fakeConsole = { log: (...args) => logs.push(args.map(String).join(" ")) };
      // eslint-disable-next-line no-new-func
      const fn = new Function("console", code);
      fn(fakeConsole);
      const result = logs.join("\n");
      setOutput(result);
      const pass = result.trim() === selected.expected.trim();
      setStatus(pass ? "pass" : "fail");
    } catch (e) {
      setOutput(`❌ ${e.message}`);
      setStatus("error");
    }
  };

  const selectChallenge = c => {
    setSelected(c);
    setCode(c.starter);
    setOutput("");
    setStatus(null);
  };

  const statusInfo = {
    pass:  { bg: "rgba(0,255,157,.08)", border: "var(--green)",  label: "✓ Тест пройден!" },
    fail:  { bg: "rgba(255,122,47,.08)", border: "var(--orange)", label: "✗ Результат не совпадает" },
    error: { bg: "rgba(255,77,106,.08)", border: "var(--red)",   label: "⚠ Ошибка выполнения" },
  };

  return (
    <div style={{ padding: "120px 80px 80px" }}>
      <Tag color="var(--purple)">практика</Tag>
      <h1 style={{ fontSize: "52px", fontWeight: 800, marginTop: "16px", marginBottom: "32px" }}>Песочница кода</h1>

      <div style={{ display: "grid", gridTemplateColumns: "280px 1fr", gap: "24px" }}>
        {/* challenge list */}
        <div>
          <div style={{ marginBottom: "12px", color: "var(--muted)", fontSize: "11px", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "1px" }}>
            задачи
          </div>
          {CHALLENGES.map(c => (
            <div
              key={c.id}
              onClick={() => selectChallenge(c)}
              style={{
                padding: "14px 16px",
                borderRadius: "8px",
                border: `1px solid ${selected.id === c.id ? c.color : "var(--border)"}`,
                background: selected.id === c.id ? `${c.color}10` : "transparent",
                cursor: "pointer",
                marginBottom: "8px",
                transition: "all .2s",
              }}
            >
              <div style={{ fontWeight: 700, fontSize: "14px", marginBottom: "4px" }}>{c.title}</div>
              <Tag color={c.color}>{c.level}</Tag>
            </div>
          ))}
        </div>

        {/* editor */}
        <div>
          <Card glow="var(--purple)" style={{ padding: "0", overflow: "hidden" }}>
            {/* toolbar */}
            <div style={{ display: "flex", alignItems: "center", padding: "12px 20px", borderBottom: "1px solid var(--border)", gap: "8px" }}>
              {["var(--red)", "var(--orange)", "var(--green)"].map((c, i) => (
                <div key={i} style={{ width: "11px", height: "11px", borderRadius: "50%", background: c, opacity: .8 }} />
              ))}
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--muted)", marginLeft: "8px" }}>
                challenge_{selected.id}.js
              </span>
              <button
                onClick={runCode}
                style={{
                  marginLeft: "auto",
                  fontFamily: "var(--font-mono)", fontSize: "12px", fontWeight: 700,
                  padding: "7px 20px", borderRadius: "6px",
                  border: "none", background: "var(--green)", color: "var(--bg)",
                  cursor: "pointer",
                }}
              >
                ▶ запустить
              </button>
            </div>

            {/* description */}
            <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", background: "rgba(0,0,0,.2)" }}>
              <p style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--muted)", lineHeight: 1.6 }}>
                // {selected.desc}
              </p>
            </div>

            {/* textarea */}
            <textarea
              value={code}
              onChange={e => setCode(e.target.value)}
              spellCheck={false}
              style={{
                display: "block", width: "100%",
                minHeight: "220px", padding: "20px",
                fontFamily: "var(--font-mono)", fontSize: "14px", lineHeight: 1.7,
                background: "transparent", color: "var(--text)",
                border: "none", outline: "none", resize: "vertical",
                tabSize: 2,
              }}
            />

            {/* output */}
            {(output || status) && (
              <div style={{
                borderTop: "1px solid var(--border)",
                padding: "16px 20px",
                background: status ? statusInfo[status].bg : "rgba(0,0,0,.3)",
                borderBottom: status ? `2px solid ${statusInfo[status].border}` : "none",
              }}>
                {status && (
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: "12px", color: statusInfo[status].border, marginBottom: "8px" }}>
                    {statusInfo[status].label}
                  </div>
                )}
                <pre style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--text)", margin: 0, whiteSpace: "pre-wrap" }}>
                  {output}
                </pre>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   PAGE 5 — COMMUNITY
───────────────────────────────────────────── */
const POSTS = [
  { id: 1, user: "alex_dev", avatar: "🧑‍💻", time: "5 мин назад", title: "Наконец-то понял замыкания в JS!", body: "Три недели боролся с этой концепцией. Помогло объяснение через 'рюкзак' — функция несёт контекст с собой.", tags: ["JavaScript", "Вопрос решён"], likes: 42, comments: 8 },
  { id: 2, user: "masha.codes", avatar: "👩‍💻", time: "1 ч назад", title: "Сделала первый коммерческий проект!", body: "Небольшой лендинг для локальной кофейни. Клиент доволен, оплата получена. Спасибо всем за ревью кода!", tags: ["React", "Успех"], likes: 134, comments: 27 },
  { id: 3, user: "pythonist_kz", avatar: "🐍", time: "3 ч назад", title: "Вопрос: как правильно структурировать FastAPI проект?", body: "Изучаю FastAPI. Нашёл разные подходы к структуре папок. Поделитесь своим опытом и что используете в продакшне?", tags: ["Python", "FastAPI"], likes: 28, comments: 15 },
  { id: 4, user: "git_guru", avatar: "🔀", time: "Вчера", title: "Топ-5 команд Git, которые изменили мою жизнь", body: "git stash, git rebase -i, git bisect, git cherry-pick и git reflog. Подробнее в комментах!", tags: ["Git", "Tips"], likes: 219, comments: 44 },
];

const MENTORS = [
  { name: "Айгерим С.", spec: "Frontend", emoji: "👩‍🎨", sessions: "150+", rating: 4.9, color: "var(--cyan)" },
  { name: "Данияр М.", spec: "Backend", emoji: "👨‍💻", sessions: "200+", rating: 4.8, color: "var(--purple)" },
  { name: "Камила Н.", spec: "Fullstack", emoji: "👩‍🚀", sessions: "90+",  rating: 5.0, color: "var(--green)" },
];

function CommunityPage() {
  const [liked, setLiked] = useState(new Set());

  const toggleLike = id => {
    setLiked(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  };

  return (
    <div style={{ padding: "120px 80px 80px" }}>
      <Tag color="var(--red)">сообщество</Tag>
      <h1 style={{ fontSize: "52px", fontWeight: 800, marginTop: "16px", marginBottom: "12px" }}>Комьюнити</h1>
      <p style={{ color: "var(--muted)", fontSize: "16px", marginBottom: "48px" }}>
        Учись вместе с тысячами разработчиков. Задавай вопросы, делись успехами, находи менторов.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "32px" }}>
        {/* posts */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
            <span style={{ fontWeight: 700 }}>Лента</span>
            <button style={{
              fontFamily: "var(--font-mono)", fontSize: "12px", fontWeight: 700,
              padding: "9px 20px", borderRadius: "8px",
              border: "none", background: "var(--green)", color: "var(--bg)",
              cursor: "pointer",
            }}>+ новый пост</button>
          </div>

          {POSTS.map((p, i) => (
            <Card key={p.id} glow="var(--red)" style={{ marginBottom: "16px", animation: `fadeUp .4s ${i * 0.1}s ease both` }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
                <div style={{
                  width: "40px", height: "40px", borderRadius: "50%",
                  background: "var(--border)", display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "20px",
                }}>
                  {p.avatar}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "14px" }}>{p.user}</div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--muted)" }}>{p.time}</div>
                </div>
              </div>

              <h3 style={{ fontSize: "16px", fontWeight: 700, marginBottom: "8px" }}>{p.title}</h3>
              <p style={{ color: "var(--muted)", fontSize: "14px", lineHeight: 1.6, marginBottom: "14px" }}>{p.body}</p>

              <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
                {p.tags.map(t => (
                  <span key={t} style={{
                    fontFamily: "var(--font-mono)", fontSize: "10px",
                    padding: "3px 10px", borderRadius: "4px",
                    background: "var(--border)", color: "var(--muted)",
                  }}>{t}</span>
                ))}
              </div>

              <div style={{ display: "flex", gap: "20px" }}>
                <button
                  onClick={() => toggleLike(p.id)}
                  style={{
                    background: "none", border: "none", cursor: "pointer",
                    fontFamily: "var(--font-mono)", fontSize: "13px",
                    color: liked.has(p.id) ? "var(--red)" : "var(--muted)",
                    transition: "color .2s",
                  }}
                >
                  {liked.has(p.id) ? "♥" : "♡"} {p.likes + (liked.has(p.id) ? 1 : 0)}
                </button>
                <button style={{
                  background: "none", border: "none", cursor: "pointer",
                  fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--muted)",
                }}>
                  💬 {p.comments}
                </button>
                <button style={{
                  background: "none", border: "none", cursor: "pointer",
                  fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--muted)",
                }}>
                  ↗ поделиться
                </button>
              </div>
            </Card>
          ))}
        </div>

        {/* sidebar */}
        <div>
          {/* stats */}
          <Card glow="var(--green)" style={{ marginBottom: "20px" }}>
            <div style={{ fontWeight: 700, marginBottom: "16px" }}>Онлайн сейчас</div>
            {[
              { label: "Участников онлайн", value: "1 247", color: "var(--green)" },
              { label: "Вопросов сегодня", value: "84", color: "var(--cyan)" },
              { label: "Ревью кода", value: "31", color: "var(--purple)" },
            ].map(s => (
              <div key={s.label} style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                <span style={{ color: "var(--muted)", fontSize: "13px" }}>{s.label}</span>
                <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700, color: s.color }}>{s.value}</span>
              </div>
            ))}
          </Card>

          {/* mentors */}
          <div style={{ fontWeight: 700, marginBottom: "12px" }}>Менторы недели</div>
          {MENTORS.map(m => (
            <Card key={m.name} glow={m.color} style={{ marginBottom: "10px", padding: "16px 18px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{
                  width: "44px", height: "44px", borderRadius: "50%",
                  background: `${m.color}22`,
                  border: `1px solid ${m.color}50`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "22px",
                }}>
                  {m.emoji}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: "14px" }}>{m.name}</div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--muted)" }}>
                    {m.spec} · {m.sessions} сессий · ★{m.rating}
                  </div>
                </div>
                <button style={{
                  fontFamily: "var(--font-mono)", fontSize: "11px", fontWeight: 700,
                  padding: "6px 12px", borderRadius: "6px",
                  border: `1px solid ${m.color}`,
                  background: "transparent", color: m.color, cursor: "pointer",
                }}>
                  записаться
                </button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   FOOTER
───────────────────────────────────────────── */
function Footer({ setPage }) {
  return (
    <footer style={{
      borderTop: "1px solid var(--border)",
      padding: "48px 80px",
      display: "flex", justifyContent: "space-between", alignItems: "center",
      flexWrap: "wrap", gap: "24px",
    }}>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--muted)" }}>
        © 2025 codelab.dev — учись. строй. расти.
      </div>
      <div style={{ display: "flex", gap: "20px" }}>
        {NAV_PAGES.map(p => (
          <button key={p.id} onClick={() => setPage(p.id)} style={{
            background: "none", border: "none", cursor: "pointer",
            fontFamily: "var(--font-mono)", fontSize: "12px", color: "var(--muted)",
            transition: "color .2s",
          }}
            onMouseEnter={e => e.target.style.color = "var(--green)"}
            onMouseLeave={e => e.target.style.color = "var(--muted)"}
          >
            {p.label}
          </button>
        ))}
      </div>
    </footer>
  );
}

/* ─────────────────────────────────────────────
   APP ROOT
───────────────────────────────────────────── */
function App() {
  useGlobalStyles();
  const [page, setPage] = useState("home");

  // scroll to top on page change
  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [page]);

  const renderPage = () => {
    switch (page) {
      case "home":      return <HomePage setPage={setPage} />;
      case "roadmap":   return <RoadmapPage />;
      case "courses":   return <CoursesPage />;
      case "practice":  return <PracticePage />;
      case "community": return <CommunityPage />;
      default:          return <HomePage setPage={setPage} />;
    }
  };

  return (
    <div>
      <Navbar page={page} setPage={setPage} />
      <main>{renderPage()}</main>
      <Footer setPage={setPage} />
    </div>
  );
}

export default App;
