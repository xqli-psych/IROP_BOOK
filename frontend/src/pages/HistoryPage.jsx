import React from "react";
import { ArrowLeft, CheckCircle } from "lucide-react";
import { history } from "../utils/readerPreferences";

function HistoryPage({ onBack }) {
  const records = history();

  return (
    <main className="app reader-options">
      <header className="reader-header">
        <button onClick={onBack}>
          <ArrowLeft size={22} />
          Back
        </button>

        <h1>My Reading History</h1>
        <p>Your previous reading sessions on this device.</p>
      </header>

      <div className="reader-body">
        {records.length === 0 && (
          <section className="reader-card">
            <h2>No completed stories yet</h2>
            <p>Your completed stories will appear here.</p>
          </section>
        )}

        {records.map((record) => (
          <article
            className="reader-card reader-history"
            key={record.id}
          >
            <img
              src="/images/alligator-cover-page.jpg"
              alt="Story cover"
            />

            <div>
              <h2>{record.title}</h2>

              <p className="reader-completed">
                <CheckCircle size={22} />
                Completed
              </p>

              {record.parts && (
                <p>
                  {record.parts} of {record.parts} spreads
                </p>
              )}

              <p>
                {new Date(record.date).toLocaleDateString()}
              </p>
            </div>
          </article>
        ))}

        <section className="reader-card reader-total">
          <strong>Completed reading sessions</strong>
          <strong>{records.length}</strong>
        </section>
      </div>
    </main>
  );
}

export default HistoryPage;