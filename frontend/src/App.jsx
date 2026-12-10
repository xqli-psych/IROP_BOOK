import { useState, useEffect } from "react";

import WelcomePage from "./pages/WelcomePage";
import SessionSetupPage from "./pages/SessionSetupPage";
import StorySelectionPage from "./pages/StorySelectionPage";
import StoryPreviewPage from "./pages/StoryPreviewPage";
import ReadingPage from "./pages/ReadingPage";
import FinishedPage from "./pages/FinishedPage";
import ResearcherDashboard from "./pages/ResearcherDashboard";
import InstructionPage from "./pages/InstructionPage";

import SettingsPage from "./pages/SettingsPage";
import HistoryPage from "./pages/HistoryPage";

import { preferences } from "./utils/readerPreferences";

import "./App.css";
import "./styles/ReaderOptions.css";

function App() {
  const [screen, setScreen] = useState("welcome");
  const [selectedStory, setSelectedStory] = useState(null);

  // Apply the saved text size preference
  useEffect(() => {
    document.documentElement.dataset.readerSize =
      preferences().size;
  }, [screen]);

  // WELCOME PAGE

  if (screen === "welcome") {
    return (
      <WelcomePage
        onStart={() => setScreen("setup")}
        onResearcher={() => setScreen("researcher")}
      />
    );
  }

  // RESEARCHER DASHBOARD

  if (screen === "researcher") {
    return (
      <ResearcherDashboard
        onBack={() => setScreen("welcome")}
      />
    );
  }

  // SESSION SETUP PAGE

  if (screen === "setup") {
    return (
      <SessionSetupPage
        onBack={() => setScreen("welcome")}
        onContinue={() => setScreen("selection")}
      />
    );
  }

  // STORY SELECTION PAGE

  if (screen === "selection") {
    return (
      <StorySelectionPage
        onHistory={() => setScreen("history")}
        onSettings={() => setScreen("settings")}
        onViewStory={(story) => {
          setSelectedStory(story);
          setScreen("preview");
        }}
      />
    );
  }

  // HISTORY PAGE

  if (screen === "history") {
    return (
      <HistoryPage
        onBack={() => setScreen("selection")}
      />
    );
  }

  // SETTINGS PAGE

  if (screen === "settings") {
    return (
      <SettingsPage
        onBack={() => setScreen("selection")}
      />
    );
  }

  // STORY PREVIEW PAGE

  if (screen === "preview") {
    return (
      <StoryPreviewPage
        story={selectedStory}
        onBack={() => setScreen("selection")}
        onBegin={() => setScreen("instructions")}
      />
    );
  }

  // NARRATOR INSTRUCTION PAGE

  if (screen === "instructions") {
    return (
      <InstructionPage
        onBack={() => setScreen("preview")}
        onStart={() => setScreen("reading")}
      />
    );
  }

  // FINISHED PAGE

  if (screen === "finished") {
    return (
      <FinishedPage
        story={selectedStory}
        onReturnToStories={() => setScreen("selection")}
      />
    );
  }

  // READING PAGE

  return (
    <ReadingPage
      story={selectedStory}
      onFinish={() => {
        setScreen("finished");
      }}
      onExit={() => setScreen("selection")}
    />
  );
}

export default App;