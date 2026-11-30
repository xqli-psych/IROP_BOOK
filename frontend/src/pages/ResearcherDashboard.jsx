import { useState, useEffect, useRef } from "react";
import { researcherApi } from "../utils/researcherApi";
import "../styles/ResearcherDashboard.css";

const fields = [
  "id",
  "participation_id",
  "session_id",
  "session_code",
  "page_number",
  "page_id",
  "created_at",
  "question_text",
  "transcript",
  "mst_detected",
  "emotion_match",
  "mst_analysis",
  "follow_up_question",
  "child_response",
  "conversation_summary",
  "story_page_text"
];

const interactionFields = [
  ["story_page_text", "Story content"],
  ["question_text", "Question"],
  ["transcript", "Participant response"],
  ["mst_detected", "Mental State Talk"],
  ["emotion_match", "Emotion match"],
  ["mst_analysis", "MST analysis"],
  ["follow_up_question", "Follow-up question"],
  ["child_response", "Child chatbot response"],
  ["conversation_summary", "Conversation summary"]
];

// Retrieve recorded field values.
function value(row, key) {
  if (row[key] != null) return row[key];

  const labels = {
    question_text: "Question",
    emotion_match: "Emotion Match",
    follow_up_question: "Follow-Up Question"
  };

  return labels[key]
    ? String(row.mst_analysis || "")
        .split("\n")
        .find(line =>
          line.startsWith(`[${labels[key]}]: `)
        )
        ?.split(": ")
        .slice(1)
        .join(": ") ?? ""
    : "";
}

// Format recorded data for display.
function displayValue(row, key) {
  if (key === "mst_detected") {
    return row.mst_detected === true
      ? "Detected"
      : row.mst_detected === false
      ? "Not detected"
      : "Unknown";
  }

  const result = value(row, key);

  if (result == null || result === "") {
    return "Not recorded";
  }

  if (typeof result === "object") {
    return JSON.stringify(result, null, 2);
  }

  return String(result);
}

// Format timestamps.
function formatDate(date) {
  if (!date) return "—";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleString();
}

function timestamp(date) {
  return Date.parse(date) || 0;
}

// Calculate MST percentage.
function calculateMstRate(logs) {
  const classified = logs.filter(
    r => typeof r.mst_detected === "boolean"
  );

  if (!classified.length) return "—";

  const detected = classified.filter(
    r => r.mst_detected === true
  ).length;

  return Math.round(
    detected / classified.length * 100
  ) + "%";
}

// Export recorded responses as CSV.
function exportCsv(rows, filename = "research-logs.csv") {
  const cell = v => {
    let s = typeof v === "object" && v !== null
      ? JSON.stringify(v)
      : String(v ?? "");

    if (/^[\s]*[=+@-]|^[\t\r\n]/.test(s)) {
      s = "'" + s;
    }

    return '"' + s.replaceAll('"', '""') + '"';
  };

  const csv = [
    fields.join(","),
    ...rows.map(row =>
      fields.map(key => cell(value(row, key))).join(",")
    )
  ].join("\r\n");

  const url = URL.createObjectURL(
    new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8"
    })
  );

  const a = document.createElement("a");

  a.href = url;
  a.download = filename;

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Group all recorded responses by session.
function groupSessions(logs) {
  const sessionMap = new Map();

  for (const row of logs) {
    const sessionKey = row.session_id != null
      ? `session:${row.session_id}`
      : `record:${row.id}`;

    if (!sessionMap.has(sessionKey)) {
      sessionMap.set(sessionKey, {
        key: sessionKey,
        participation_id: row.participation_id,
        session_code: row.session_code,
        session_id: row.session_id,
        logs: []
      });
    }

    sessionMap.get(sessionKey).logs.push(row);
  }

  return Array.from(sessionMap.values())
    .map(session => {
      const logs = [...session.logs].sort(
        (a, b) =>
          timestamp(a.created_at) -
          timestamp(b.created_at)
      );

      const pageCount = new Set(
        logs
          .filter(r => r.page_number != null)
          .map(r => String(r.page_number))
      ).size;

      return {
        ...session,
        logs,
        pageCount,
        date: logs[0]?.created_at,
        lastActivity: logs[logs.length - 1]?.created_at,
        mstRate: calculateMstRate(logs)
      };
    })
    .sort(
      (a, b) =>
        timestamp(b.lastActivity) -
        timestamp(a.lastActivity)
    );
}

export default function ResearcherDashboard({ onBack }) {
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");

  const [data, setData] = useState({
    sessions: [],
    logs: []
  });

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [selected, setSelected] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);
  const [expandedPages, setExpandedPages] = useState({});

  const dashboardRef = useRef(null);

  // Close the response details using Escape.
  useEffect(() => {
    if (!selected) return;

    function handleKeyDown(e) {
      if (e.key === "Escape") {
        setSelected(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selected]);

  function scrollToTop() {
    dashboardRef.current?.scrollTo({
      top: 0,
      behavior: "instant"
    });
  }

  // Retrieve existing database records.
  async function load(t) {
    const result = await researcherApi.data(t);

    setData({
      sessions: result.sessions || [],
      logs: result.logs || []
    });

    setSelected(null);
  }

  // Researcher authentication.
  async function login(e) {
    e.preventDefault();

    setBusy(true);
    setError("");

    try {
      const result = await researcherApi.login(password);

      await load(result.token);

      setToken(result.token);
      setPassword("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Refresh recorded data.
  async function refresh() {
    setBusy(true);
    setError("");

    try {
      await load(token);
    } catch (e) {
      setError(e.message);

      if (e.status === 401) {
        setToken("");
        setData({ sessions: [], logs: [] });
        setSelected(null);
        setSelectedSession(null);
        setExpandedPages({});
      }
    } finally {
      setBusy(false);
    }
  }

  // Sign out and return to welcome page.
  async function leave() {
    try {
      if (token) {
        await researcherApi.logout(token);
      }
    } catch {
      // Return to welcome even if logout fails.
    } finally {
      setToken("");
      setData({ sessions: [], logs: [] });
      setSelected(null);
      setSelectedSession(null);
      setExpandedPages({});

      onBack();
    }
  }

  // Search and filter recorded responses.
  const rows = data.logs.filter(r =>
    (
      filter === "all" ||
      (
        filter === "yes"
          ? r.mst_detected === true
          : filter === "no"
          ? r.mst_detected === false
          : r.mst_detected == null
      )
    ) &&
    [
      r.participation_id,
      r.session_code,
      r.session_id,
      r.transcript
    ].some(v =>
      String(v ?? "")
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    )
  );

  // Group complete sessions before filtering.
  const allSessions = groupSessions(data.logs);

  // Show sessions containing matching responses.
  const matchingRecords = new Set(rows);

  const groupedSessions = allSessions.filter(
    session =>
      session.logs.some(record =>
        matchingRecords.has(record)
      )
  );

  // Retrieve the complete selected session.
  const activeSession = allSessions.find(
    session => session.key === selectedSession
  );

  // Group selected session responses by storybook page.
  const pageMap = new Map();

  for (const record of activeSession?.logs || []) {
    const page = record.page_number == null
      ? "Unknown"
      : String(record.page_number);

    if (!pageMap.has(page)) {
      pageMap.set(page, []);
    }

    pageMap.get(page).push(record);
  }

  // Sort pages numerically.
  const groupedPages = Array.from(
    pageMap.entries()
  ).sort(([a], [b]) => {
    if (a === "Unknown") return 1;
    if (b === "Unknown") return -1;

    return Number(a) - Number(b);
  });

  // Overall dashboard MST percentage.
  const mstPercentage = calculateMstRate(data.logs);

  // Open a reading session.
  function openSession(key) {
    setSelectedSession(key);
    setExpandedPages({});
    setSelected(null);

    scrollToTop();
  }

  // Return to the session overview.
  function closeSession() {
    setSelectedSession(null);
    setExpandedPages({});
    setSelected(null);

    scrollToTop();
  }

  // Expand or collapse a storybook page.
  function togglePage(page) {
    setExpandedPages(previous => ({
      ...previous,
      [page]: !previous[page]
    }));
  }

  // Expand every page.
  function expandAllPages() {
    setExpandedPages(
      Object.fromEntries(
        groupedPages.map(([page]) => [page, true])
      )
    );
  }

  // Collapse every page.
  function collapseAllPages() {
    setExpandedPages({});
  }

  return (
    <main
      className="research-dashboard"
      ref={dashboardRef}
    >

      {/* DASHBOARD HEADER */}

      <header className="research-header">

        <button onClick={leave}>
          ← Welcome / Sign out
        </button>

        <h1>Researcher Dashboard</h1>

        <p>
          Reading sessions and Mental State Talk
        </p>

      </header>

      {/* ERROR MESSAGE */}

      {error && (
        <p role="alert" className="research-error">
          {error}
        </p>
      )}

      {!token ? (

        /* RESEARCHER LOGIN */

        <form
          className="research-login"
          onSubmit={login}
        >

          <h2>Researcher access</h2>

          <label htmlFor="research-password">
            Researcher password
          </label>

          <input
            id="research-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={e =>
              setPassword(e.target.value)
            }
          />

          <button disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>

        </form>

      ) : (
        <>

          {!activeSession ? (

            /* =================================
               SESSION OVERVIEW
               ================================= */

            <>

              {/* OVERALL STATISTICS */}

              <section className="research-metrics">

                <article>
                  <strong>
                    {data.sessions.length}
                  </strong>

                  Sessions
                </article>

                <article>
                  <strong>
                    {data.logs.length}
                  </strong>

                  Recorded responses
                </article>

                <article>
                  <strong>
                    {mstPercentage}
                  </strong>

                  AI-detected MST
                  (classified responses)
                </article>

              </section>

              {/* SEARCH, FILTER AND EXPORT */}

              <section className="research-tools">

                <input
                  aria-label="Search records"
                  placeholder="Search participant, session or transcript"
                  value={search}
                  onChange={e =>
                    setSearch(e.target.value)
                  }
                />

                <select
                  aria-label="MST filter"
                  value={filter}
                  onChange={e =>
                    setFilter(e.target.value)
                  }
                >

                  <option value="all">
                    All MST results
                  </option>

                  <option value="yes">
                    Detected
                  </option>

                  <option value="no">
                    Not detected
                  </option>

                  <option value="unknown">
                    Unknown
                  </option>

                </select>

                <button
                  onClick={refresh}
                  disabled={busy}
                >
                  {busy ? "Refreshing…" : "Refresh"}
                </button>

                <button
                  onClick={() => exportCsv(rows)}
                  disabled={!rows.length}
                >
                  Export filtered CSV
                </button>

              </section>

              <div className="research-section-heading">

                <h2>Reading sessions</h2>

                <p>
                  {groupedSessions.length} of{" "}
                  {allSessions.length} sessions with responses
                  · {rows.length} matching responses
                </p>

                <p className="research-note">
                  AI labels are not human-validated.
                  Session statistics include all recorded
                  responses within each session.
                </p>

              </div>

              {/* SESSION TABLE */}

              <div className="research-table">

                <table>

                  <thead>
                    <tr>
                      <th>Participant</th>
                      <th>Session</th>
                      <th>First recorded</th>
                      <th>Pages recorded</th>
                      <th>Responses</th>
                      <th>MST rate</th>
                      <th>Details</th>
                    </tr>
                  </thead>

                  <tbody>

                    {groupedSessions.map(session => (

                      <tr key={session.key}>

                        <td>
                          {session.participation_id ?? "—"}
                        </td>

                        <td>
                          {session.session_code ??
                            session.session_id ??
                            "—"}
                        </td>

                        <td>
                          {formatDate(session.date)}
                        </td>

                        <td>
                          {session.pageCount}
                        </td>

                        <td>
                          {session.logs.length}
                        </td>

                        <td>
                          {session.mstRate}
                        </td>

                        <td>
                          <button
                            type="button"
                            onClick={() =>
                              openSession(session.key)
                            }
                          >
                            View session
                          </button>
                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

                {!groupedSessions.length && (
                  <p className="research-empty">
                    No matching sessions.
                  </p>
                )}

              </div>

            </>

          ) : (

            /* =================================
               INDIVIDUAL SESSION DETAILS
               ================================= */

            <section className="research-session">

              <div className="research-session-actions">

                <button
                  type="button"
                  onClick={closeSession}
                >
                  ← All sessions
                </button>

                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      activeSession.logs,
                      `session-${
                        activeSession.session_code ??
                        activeSession.session_id ??
                        "unknown"
                      }.csv`
                    )
                  }
                >
                  Export session CSV
                </button>

              </div>

              <h2 className="research-session-title">
                Session{" "}
                {activeSession.session_code ??
                  activeSession.session_id ??
                  "Unknown"}
              </h2>

              <p>
                Participant:{" "}
                {activeSession.participation_id ?? "—"}
              </p>

              <p>
                First recorded:{" "}
                {formatDate(activeSession.date)}
              </p>

              <p>
                Last recorded:{" "}
                {formatDate(activeSession.lastActivity)}
              </p>

              {/* SESSION STATISTICS */}

              <section className="research-metrics">

                <article>

                  <strong>
                    {activeSession.participation_id ?? "—"}
                  </strong>

                  Participant ID

                </article>

                <article>

                  <strong>
                    {activeSession.pageCount}
                  </strong>

                  Pages recorded

                </article>

                <article>

                  <strong>
                    {activeSession.logs.length}
                  </strong>

                  Recorded responses

                </article>

                <article>

                  <strong>
                    {activeSession.mstRate}
                  </strong>

                  AI-detected MST

                </article>

              </section>

              <p className="research-note">
                Showing the complete recorded session.
                AI labels are not human-validated.
              </p>

              {/* PAGE CONTROLS */}

              <div className="research-pages-heading">

                <h2>Recorded interactions by page</h2>

                <div className="research-page-actions">

                  <button
                    type="button"
                    onClick={expandAllPages}
                  >
                    Expand all
                  </button>

                  <button
                    type="button"
                    onClick={collapseAllPages}
                  >
                    Collapse all
                  </button>

                </div>

              </div>

              {/* STORYBOOK PAGES */}

              {groupedPages.map(([page, logs]) => (

                <section
                  className="research-page-card"
                  key={page}
                >

                  <button
                    type="button"
                    className="research-page-toggle"
                    aria-expanded={!!expandedPages[page]}
                    onClick={() => togglePage(page)}
                  >

                    <span>
                      {page === "Unknown"
                        ? "Unknown page"
                        : `Page ${page}`}
                    </span>

                    <span>
                      {logs.length}{" "}
                      {logs.length === 1
                        ? "response"
                        : "responses"}

                      {" · MST: "}

                      {calculateMstRate(logs)}

                      {expandedPages[page]
                        ? " ▲"
                        : " ▼"}
                    </span>

                  </button>

                  {expandedPages[page] && (

                    <div className="research-page-content">

                      {logs.map((record, index) => (

                        <article
                          className="research-interaction"
                          key={record.id}
                        >

                          <div className="research-interaction-header">

                            <h3>
                              Interaction {index + 1}
                            </h3>

                            <span
                              className={
                                "research-mst-status " +
                                (
                                  record.mst_detected === true
                                    ? "mst-yes"
                                    : record.mst_detected === false
                                    ? "mst-no"
                                    : "mst-unknown"
                                )
                              }
                            >
                              {displayValue(
                                record,
                                "mst_detected"
                              )}
                            </span>

                          </div>

                          <p className="research-timestamp">
                            {formatDate(record.created_at)}
                          </p>

                          {interactionFields.map(
                            ([key, label]) => (

                              <div
                                className="research-detail-field"
                                key={key}
                              >

                                <h4>{label}</h4>

                                <p>
                                  {displayValue(record, key)}
                                </p>

                              </div>

                            )
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              setSelected(record)
                            }
                          >
                            View full record
                          </button>

                        </article>

                      ))}

                    </div>

                  )}

                </section>

              ))}

            </section>

          )}

          {/* =================================
             FULL RESPONSE DETAILS POP-UP
             ================================= */}

          {selected && (

            <div
              className="research-modal-overlay"
              onClick={() => setSelected(null)}
            >

              <section
                className="research-detail research-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="response-details-title"
                onClick={e => e.stopPropagation()}
              >

                <div className="research-modal-header">

                  <h2 id="response-details-title">
                    Full response details
                  </h2>

                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Close details"
                    autoFocus
                  >
                    ✕
                  </button>

                </div>

                {fields.map(key => (

                  <div
                    className="research-detail-field"
                    key={key}
                  >

                    <h3>
                      {key.replaceAll("_", " ")}
                    </h3>

                    <p>
                      {displayValue(selected, key)}
                    </p>

                  </div>

                ))}

                <button
                  type="button"
                  className="research-modal-close"
                  onClick={() => setSelected(null)}
                >
                  Close details
                </button>

              </section>

            </div>

          )}

        </>
      )}

    </main>
  );
}
