const key = () =>
  `irop:reader:${encodeURIComponent(
    sessionStorage.getItem("readerId") || ""
  )}`;

function read() {
  try {
    return JSON.parse(localStorage.getItem(key())) || {};
  } catch {
    return {};
  }
}

export function preferences() {
  return {
    gender: "Girl",
    size: "Standard",
    ...read().settings,
  };
}

export function savePreferences(settings) {
  localStorage.setItem(
    key(),
    JSON.stringify({
      ...read(),
      settings,
    })
  );
}

export function history() {
  return read().history || [];
}

export function recordCompletion(story) {
  const entry = {
    id: crypto.randomUUID(),
    title: story.title,
    parts: story.total_parts,
    date: new Date().toISOString(),
  };

  localStorage.setItem(
    key(),
    JSON.stringify({
      ...read(),
      history: [entry, ...history()],
    })
  );
}

export function companion() {
  const boy = preferences().gender === "Boy";

  return {
    name: boy ? "Alex" : "Alice",
    image: boy
      ? "/images/Avatar_Boy.png"
      : "/images/Avatar_Image_nobg.png",
  };
}