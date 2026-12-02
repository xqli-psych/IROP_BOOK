const BASE_URL = "http://localhost:3000/api";

export const apiClient = {

  // Fetch all available stories
  getStories: async () => {
    const res = await fetch(
      `${BASE_URL}/stories`
    );

    if (!res.ok) {
      throw new Error("Failed to fetch stories");
    }

    return res.json();
  },

  // Fetch the actual ordered story sequence
  getStorySequence: async (storyId) => {
    const res = await fetch(
      `${BASE_URL}/stories/${storyId}/sequence`
    );

    if (!res.ok) {
      throw new Error(
        "Failed to load story sequence"
      );
    }

    return res.json();
  },

  // Fetch a specific story page
  getStoryPage: async (storyId, pageNumber) => {
    const res = await fetch(
      `${BASE_URL}/stories/${storyId}/pages/${pageNumber}`
    );

    if (!res.ok) {
      throw new Error("Failed to fetch page");
    }

    return res.json();
  },

  // Create a new reading session
  loginSession: async (
    sessionCode,
    participationId
  ) => {
    const res = await fetch(
      `${BASE_URL}/sessions/login`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          sessionCode,
          participationId
        })
      }
    );

    if (!res.ok) {
      throw new Error("Failed to start session");
    }

    return res.json();
  },

  // Link selected story to the session
  linkStory: async (sessionId, storyId) => {
    const res = await fetch(
      `${BASE_URL}/sessions/${sessionId}/story`,
      {
        method: "PUT",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          storyId
        })
      }
    );

    if (!res.ok) {
      throw new Error(
        "Failed to link story to session"
      );
    }

    return res.json();
  },

  // Update the current reading position
  updateProgress: async (
    sessionId,
    pageNumber
  ) => {
    const res = await fetch(
      `${BASE_URL}/sessions/${sessionId}/progress`,
      {
        method: "PUT",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          pageNumber
        })
      }
    );

    if (!res.ok) {
      throw new Error(
        "Failed to update progress"
      );
    }

    return res.json();
  },

  // Send participant response for AI analysis
  analyzeReading: async (formData) => {
    const res = await fetch(
      `${BASE_URL}/analyze-reading`,
      {
        method: "POST",
        body: formData
      }
    );

    if (!res.ok) {
      throw new Error(
        "Failed to analyze reading"
      );
    }

    return res.json();
  }

};