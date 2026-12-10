import React, { useState, useEffect } from "react";

import {
  ArrowLeft,
  CheckCircle,
  Clock,
  BookOpen
} from "lucide-react";

import { apiClient } from "../utils/apiClient";

function HistoryPage({ onBack }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadHistory = async () => {
      setLoading(true);
      setError("");
      setRecords([]);

      try {
        const sessionId =
          sessionStorage.getItem("activeSessionId");

        if (!sessionId) {
          throw new Error(
            "Please enter your participation ID first."
          );
        }

        const response =
          await apiClient.getReadingHistory(sessionId);

        if (!response.success) {
          throw new Error(
            "Unable to retrieve reading history."
          );
        }

        if (!cancelled) {
          setRecords(response.data || []);
        }

      } catch (err) {
        console.error("History error:", err);

        if (!cancelled) {
          setError(
            err.message || "Failed to load reading history."
          );
        }

      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadHistory();

    return () => {
      cancelled = true;
    };

  }, [retry]);

  const finalPageSessions = records.filter(
    (record) => record.status === "Final page reached"
  ).length;

  return (
    <main className="app reader-options">

      <header className="reader-header">

        <button onClick={onBack}>
          <ArrowLeft size={22} />
          Back
        </button>

        <h1>My Reading History</h1>

        <p>Your previous reading sessions</p>

      </header>

      <div className="reader-body">

        {loading && (
          <section className="reader-card">

            <h2>Loading your history...</h2>

            <p>Please wait a moment.</p>

          </section>
        )}

        {!loading && error && (
          <section className="reader-card">

            <h2>Unable to load history</h2>

            <p>{error}</p>

            <button
              className="reader-done"
              onClick={() => setRetry(value => value + 1)}
            >
              Try again
            </button>

          </section>
        )}

        {!loading && !error && records.length === 0 && (
          <section className="reader-card">

            <h2>No reading sessions yet</h2>

            <p>
              Your previous reading sessions will
              appear here once you start reading.
            </p>

          </section>
        )}

        {!loading && !error && records.map((record) => {

          const reachedEnd =
            record.status === "Final page reached";

          const progress = record.totalParts > 0
            ? Math.min(
                100,
                (record.currentPage / record.totalParts) * 100
              )
            : 0;

          return (
            <article
              className="reader-card reader-history"
              key={record.id}
            >

              {record.storyId ===
                "11111111-1111-1111-1111-111111111111" ? (

                <img
                  src="/images/alligator-cover-page.jpg"
                  alt={`${record.title} cover`}
                />

              ) : (

                <BookOpen size={70} />

              )}

              <div className="reader-history-details">

                <h2>{record.title}</h2>

                <p
                  className={
                    reachedEnd
                      ? "reader-completed"
                      : "reader-in-progress"
                  }
                >

                  {reachedEnd ? (
                    <CheckCircle size={22} />
                  ) : (
                    <Clock size={22} />
                  )}

                  {record.status}

                </p>

                {record.totalParts > 0 && (
                  <>

                    <div
                      className="reader-history-progress"
                      role="progressbar"
                      aria-label="Last saved reading position"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(progress)}
                    >

                      <div
                        className={
                          reachedEnd
                            ? "reader-history-fill completed"
                            : "reader-history-fill"
                        }
                        style={{
                          width: `${progress}%`
                        }}
                      />

                    </div>

                    <p>
                      Last saved position:{" "}
                      {record.currentPage} of{" "}
                      {record.totalParts} spreads
                    </p>

                  </>
                )}

                {record.date && (
                  <p className="reader-history-date">

                    Last activity:{" "}

                    {new Date(record.date).toLocaleDateString(
                      "en-GB",
                      {
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                      }
                    )}

                  </p>
                )}

              </div>

            </article>
          );
        })}

        {!loading && !error && (
          <section className="reader-card">

            <div className="reader-total">

              <strong>Total reading sessions</strong>

              <strong>{records.length}</strong>

            </div>

            <div className="reader-summary-divider" />

            <div className="reader-total">

              <strong>Sessions reaching the final page</strong>

              <strong>{finalPageSessions}</strong>

            </div>

          </section>
        )}

      </div>

    </main>
  );
}

export default HistoryPage;