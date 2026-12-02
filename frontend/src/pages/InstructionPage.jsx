import { ArrowLeft, Play } from "lucide-react";
import "../styles/InstructionPage.css";

export default function InstructionPage({
  onBack,
  onStart
}) {
  return (
    <main className="narrator-instructions">

      <header className="narrator-header">

        <button
          type="button"
          className="narrator-back"
          onClick={onBack}
        >
          <ArrowLeft size={22} />
          Back
        </button>

        <h1>You are the narrator!</h1>

        <p>
          Let's read a story together with Alice.
        </p>

      </header>

      <div className="narrator-body">

        <div className="narrator-avatar">

          <img
            src="/images/Avatar_Image_nobg.png"
            alt="Alice, your reading companion"
          />

          <div className="narrator-speech">

            I'm excited to hear your story!

          </div>

        </div>

        <section className="narrator-steps">

          <article className="narrator-card">

            <div className="narrator-number">
              1
            </div>

            <div>

              <h2>Read the story</h2>

              <p>
                Look at the pictures and tell Alice
                what happens in the story in your own
                words. Take your time.
              </p>

            </div>

          </article>

          <article className="narrator-card">

            <div className="narrator-number">
              2
            </div>

            <div>

              <h2>Talk with Alice</h2>

              <p>
                Alice will listen and ask you questions
                about the story. Respond to her as you
                would when reading with a child.
              </p>

            </div>

          </article>

          <article className="narrator-card">

            <div className="narrator-number">
              3
            </div>

            <div>

              <h2>Continue together</h2>

              <p>
                Alice may ask follow-up questions.
                Share your thoughts before moving
                on to the next page.
              </p>

            </div>

          </article>

          <p className="narrator-note">
            There are no right or wrong answers.
            Just enjoy the story together!
          </p>

          <button
            type="button"
            className="narrator-start"
            onClick={onStart}
          >
            <Play size={24} />
            Start Reading
          </button>

        </section>

      </div>

    </main>
  );
}