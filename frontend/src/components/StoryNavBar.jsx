import { Clock, Settings } from "lucide-react";

export default function StoryNavBar({
  onHistory,
  onSettings,
}) {
  return (
    <nav className="story-nav-bar">
      <button type="button" onClick={onHistory}>
        <Clock size={22} />
        History
      </button>

      <button type="button" onClick={onSettings}>
        <Settings size={22} />
        Settings
      </button>
    </nav>
  );
}