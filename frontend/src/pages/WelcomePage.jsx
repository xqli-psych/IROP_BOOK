import { useState } from "react";
import { Play } from "lucide-react";
import "../styles/global.css";
import "../styles/WelcomePage.css";
import "../styles/ResearcherDashboard.css";

function WelcomePage({ onStart, onResearcher }) {
  const [greetingIndex, setGreetingIndex] = useState(0);
  const greetings = [
    "Hello! I’m happy to read with you today. Whenever you’re ready, we can begin.",
    "Psst... I heard this story has a very good plot twist!",
    "Get comfy, story explorer. Your next adventure is just a page away!",
  ];

  return (
    <div className="app welcome-page">

      <header className="welcome-header">

        <button
          type="button"
          className="researcher-access"
          onClick={onResearcher}
        >
          Researcher Access
        </button>

        <div className="welcome-title">
          <span className="welcome-title-icon" aria-hidden="true">📖</span>
          <h1>Let’s Read!</h1>
          <span className="welcome-title-icon" aria-hidden="true">✨</span>
        </div>

        <p>
          Take your time, get comfortable, and enjoy a story with me.
          We can pause along the way to share what we think and feel.
        </p>

      </header>

      <div className="welcome-body">

        <button
          type="button"
          className="welcome-avatar"
          aria-label="Tap Alice for a new greeting"
          onClick={() => setGreetingIndex((index) => (index + 1) % greetings.length)}
        >
          <img
            className="avatar-media"
            src="/images/Avatar_Image_nobg.png"
            alt="Reading companion avatar"
          />
          <span className="avatar-tap-hint">Tap me for a hello!</span>
        </button>

        <div className="welcome-message">

          <p aria-live="polite">{greetings[greetingIndex]}</p>

          <button className="start-reading-button" onClick={onStart}>
            <Play size={26} aria-hidden="true" />
            Start Reading!
          </button>

        </div>

      </div>

    </div>
  );
}

export default WelcomePage;
