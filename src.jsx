import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import {
  Heart,
  Mail,
  Plus,
  Settings2,
  Search,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  PenLine,
  Trash2,
  X,
  Monitor,
  Pause,
  Play,
  Download,
  Check,
  LogOut,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource/lora/latin-600.css";
import "./style.css";
const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key } = import.meta.env;
const db = url && key ? createClient(url, key) : null;
const date = () => {
  let d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
};
const friendly = (s) =>
  new Date(s + "T12:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const status = (m) => (!m.active ? "Paused" : m.display_date > date() ? "Scheduled" : "Active");
const blank = () => ({
  content: "",
  active: true,
  display_date: null,
});
function Berry() {
  return (
    <svg width="100%" viewBox="0 0 48 51">
      <path fill="#ef455a" stroke="#c33445" strokeWidth="2" d="M24 47C14 45 2 26 4 17Q6 7 24 10Q42 7 44 17C46 26 34 45 24 47Z" />
      <path fill="#64b579" stroke="#418858" strokeWidth="1.5" d="M23 10Q17 4 8 6L15 12 8 17 21 15 25 22 29 15 41 17 33 11 40 5Q30 4 26 10L27 2H23Z" />
      {[
        [12, 22],
        [20, 27],
        [32, 23],
        [28, 32],
        [24, 39],
        [15, 32],
        [37, 20],
      ].map(([x, y]) => (
        <ellipse key={x} cx={x} cy={y} rx="1.4" ry="2" fill="#ffe5a0" />
      ))}
    </svg>
  );
}
function Device({ message, next }) {
  let t = message?.content || "Your message here",
    len = Array.from(t).length;
  return (
    <div className="board">
      <div className="frame">
        <div className="screen">
          <svg viewBox="0 0 11 9" width="22">
            <path d="M1 0H4V1H5V2H6V1H7V0H10V1H11V4H10V5H9V6H8V7H7V8H6V9H5V8H4V7H3V6H2V5H1V4H0V1H1Z" />
          </svg>
          <div
            style={{
              fontSize: (len > 62 ? 4.3 : len > 38 ? 5 : len > 22 ? 6.2 : 7.2) + "cqw",
            }}
          >
            {t}
          </div>
        </div>
      </div>
      <button className="berry" aria-label="Next message on display" disabled={!next} onClick={next}>
        <Berry />
      </button>
    </div>
  );
}
function Login() {
  const [error, set] = state("");
  return (
    <form
      className="login card"
      onSubmit={async (e) => {
        e.preventDefault();
        let { error } = await db.auth.signInWithPassword(Object.fromEntries(new FormData(e.target)));
        set(
          !error ? "" : error.code === "invalid_credentials"
            ? "That email and password don’t match. Please check them and try again."
            : "We couldn’t sign you in. Please try again in a moment.",
        );
      }}
    >
      <h2>Sign In</h2>
      <input name="email" type="email" required placeholder="Email" />
      <input name="password" type="password" required placeholder="Password" />
      <button className="primary">Sign in</button>
      {error && <p className="login-error" role="alert">{error}</p>}
    </form>
  );
}
function App() {
  const [user, U] = state(null),
    [list, L] = state([]),
    [tab, T] = state("All"),
    [query, Q] = state(""),
    [id, I] = state(null),
    [dialog, D] = state(""),
    [draft, F] = state(blank),
    [menu, M] = state(null),
    [error, E] = state(""),
    [busy, B] = state(false),
    [toast, N] = state(""),
    [, tick] = state(0);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    const close = (e) => {
      if (e.key === "Escape") {
        M(null);
        if (!busy) D("");
      }
    };
    window.addEventListener("keydown", close);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", close);
    };
  }, [busy]);
  useEffect(() => {
    if (db) {
      let { data } = db.auth.onAuthStateChange((_, s) => U(s?.user.id));
      return () => data.subscription.unsubscribe();
    }
  }, []);
  useEffect(() => {
    if (!db || !user) return;
    let done = false;
    db.from("messages")
      .select("id, content, active, display_date, created_at")
      .order("created_at", { ascending: false })
      .then(({ error, data }) => {
        if (!done) error ? E(error.message) : L(data);
      });
    return () => {
      done = true;
    };
  }, [user]);
  useEffect(() => {
    if (toast) {
      let t = setTimeout(() => N(""), 2400);
      return () => clearTimeout(t);
    }
  }, [toast]);
  if (!db) return <p>Both Supabase environment variables are required.</p>;
  if (!user) return <Login />;
  const match = list.filter((m) => m.content.toLowerCase().includes(query.trim().toLowerCase()));
  const rows = match.filter((m) => tab === "All" || status(m) === tab);
  const current = rows.find((m) => m.id === id) || rows[0],
    index = rows.indexOf(current);
  function step(n) {
    if (rows.length) I(rows[(index + n + rows.length) % rows.length].id);
  }
  function open(name, item = blank()) {
    F(item);
    D(name);
    E("");
  }
  async function save(item, del = false) {
    B(true);
    E("");
    try {
      const fresh = !item.id;
      let m = fresh
        ? {
            ...item,
            id: crypto.randomUUID(),
            created_at: new Date().toISOString(),
          }
        : item;
      const table = db.from("messages");
      const { error, data } = await (del ? table.delete().eq("id", m.id) : fresh ? table.insert(m) : table.update(m).eq("id", m.id))
        .select()
        .single();
      if (error) throw error;
      m = data;
      const next = del ? list.filter((x) => x.id !== m.id) : fresh ? [m, ...list] : list.map((x) => (x.id === m.id ? m : x));
      L(next);
      D("");
      if (!del) {
        I(m.id);
        if (fresh || dialog === "edit") {
          T("All");
          Q("");
        }
      }
      N(del ? "Message deleted" : fresh ? "Message added" : "Message updated");
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <div onClick={() => M(null)}>
      <header>
        <nav>
          <strong>
            <span className="logo">
              <Mail size={25} />
              <Heart size={14} fill="white" />
            </span>
            e-paper-note
          </strong>
          <div className="flex">
            <button className="mode" onClick={() => open("settings")}>
              <span className="dot" />
              Supabase
            </button>
            <i />
            <button aria-label="Settings" onClick={() => open("settings")}>
              <Settings2 size={20} />
            </button>
            <button className="avatar" onClick={() => open("settings")}>
              SG
            </button>
          </div>
        </nav>
      </header>
      <main>
        <section className="title">
          <h1>Messages</h1>
          <button className="primary" onClick={() => open("edit")}>
            <Plus size={19} />
            New message
          </button>
        </section>
        {error && !dialog && <p role="alert">{error}</p>}
        <div className="grid">
          <section className="card library">
            <div className="tools">
              {["All", "Active", "Scheduled", "Paused"].map((t) => (
                <button key={t} className={tab === t ? "chosen" : ""} onClick={() => T(t)}>
                  {t}
                  <small>{t === "All" ? match.length : match.filter((m) => status(m) === t).length}</small>
                </button>
              ))}
              <label className="search">
                <Search size={17} />
                <input placeholder="Search" aria-label="Search messages" type="search" value={query} onChange={(e) => Q(e.target.value)} />
              </label>
            </div>
            {rows.map((m) => {
              let s = status(m);
              return (
                <article key={m.id} className={current === m ? "selected" : ""}>
                  <button className="row" onClick={() => I(m.id)}>
                    <span className="copy">
                      {m.content}
                      <sub>{s === "Scheduled" ? "Starts " + friendly(m.display_date) : friendly(m.created_at.slice(0, 10))}</sub>
                    </span>
                    <span className={"badge " + s}>
                      <span className="dot" />
                      {s}
                    </span>
                  </button>
                  <button
                    className="more"
                    aria-label={"Actions for " + m.content}
                    onClick={(e) => {
                      e.stopPropagation();
                      M(menu === m.id ? null : m.id);
                    }}
                  >
                    <Ellipsis size={20} />
                  </button>
                  {menu === m.id && (
                    <div className="menu card">
                      <button onClick={() => open("edit", m)}>
                        <PenLine />
                        Edit
                      </button>
                      <button disabled={busy} onClick={() => save({ ...m, active: !m.active })}>
                        {m.active ? <Pause /> : <Play />}
                        {m.active ? "Pause" : "Resume"}
                      </button>
                      <button className="red" onClick={() => open("delete", m)}>
                        <Trash2 />
                        Delete
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
            {!rows.length && <p className="empty">No messages here yet.</p>}
          </section>
          <aside>
            <section className="card preview">
              <h2>
                <Monitor />
                Display preview
              </h2>
              <div className="stage">
                <Device message={current} next={rows.length > 1 ? () => step(1) : null} />
              </div>
              <div className="controls">
                <button disabled={rows.length < 2} aria-label="Previous" onClick={() => step(-1)}>
                  <ChevronLeft />
                </button>
                <span>
                  {index + 1} of {rows.length}
                </span>
                <button disabled={rows.length < 2} aria-label="Next" onClick={() => step(1)}>
                  <ChevronRight />
                </button>
              </div>
            </section>
            {current && (
              <section className="card info">
                <h2>
                  Message details
                  <button onClick={() => open("edit", current)}>
                    <PenLine size={15} />
                    Edit
                  </button>
                </h2>
                <p>
                  Status{" "}
                  <span className={"badge " + status(current)}>
                    <span className="dot" />
                    {status(current)}
                  </span>
                </p>
                <p>
                  Characters <b>{current.content.length} / 80</b>
                </p>
                <p>
                  Start date <b>{current.display_date ? friendly(current.display_date) : "Anytime"}</b>
                </p>
              </section>
            )}
          </aside>
        </div>
      </main>
      {dialog && (
        <div
          className="shade"
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) D("");
          }}
        >
          <section className="card modal" role="dialog" aria-modal="true">
            <h2>
              {dialog === "edit" ? (draft.id ? "Edit message" : "New message") : dialog === "delete" ? "Delete message?" : "Settings"}
              <button disabled={busy} aria-label="Close" onClick={() => D("")}>
                <X />
              </button>
            </h2>
            {dialog === "edit" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save({ ...draft, content: draft.content.trim() });
                }}
              >
                <div className="mini">
                  <Device message={draft} />
                </div>
                <textarea
                  autoFocus
                  aria-label="Message"
                  maxLength={80}
                  placeholder="Write something sweet…"
                  value={draft.content}
                  onChange={(e) => F({ ...draft, content: e.target.value.replace(/\n/g, " ") })}
                />
                <sub>{draft.content.length} / 80 characters</sub>
                <label>
                  Start date (optional)
                  <input type="date" value={draft.display_date || ""} onChange={(e) => F({ ...draft, display_date: e.target.value || null })} />
                </label>
                <label className="flex">
                  <input type="checkbox" checked={draft.active} onChange={(e) => F({ ...draft, active: e.target.checked })} />
                  Enabled
                </label>
                <button className="primary" disabled={busy || !draft.content.trim()}>
                  {draft.id ? "Save changes" : "Add message"}
                </button>
              </form>
            ) : dialog === "delete" ? (
              <>
                <p>“{draft.content}”</p>
                <p>This cannot be undone.</p>
                <button className="primary danger" disabled={busy} onClick={() => save(draft, true)}>
                  Delete message
                </button>
              </>
            ) : (
              <>
                <p>Signed in to Supabase.</p>
                <p>
                  The display is a simulation. Tap the strawberry to cycle through the filtered messages. Scheduled notes become active on their start
                  date.
                </p>
                <a download="e-paper-note.json" href={"data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(list, null, 2))}>
                  <Download size={17} />
                  Export messages
                </a>
                <button
                  onClick={() => {
                    L([]);
                    D("");
                    db.auth.signOut();
                  }}
                >
                  <LogOut />
                  Sign out
                </button>
              </>
            )}
            {error && <p role="alert">{error}</p>}
          </section>
        </div>
      )}
      {toast && (
        <div className="toast">
          <Check size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
