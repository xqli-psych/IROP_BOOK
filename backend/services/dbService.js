import { supabase } from "../config/supabase.js";

// Fetch all available stories
export async function getStories() {
  const { data, error } = await supabase
    .from("stories")
    .select("id, title, author, genre, estimated_time, total_parts");

  if (error) throw error;
  return data;
}

// Fetch the complete ordered reading sequence
export async function getStorySequence(storyId) {
  const { data, error } = await supabase
    .from("story_pages")
    .select("*")
    .eq("story_id", storyId)
    .order("page_number", { ascending: true });

  if (error) throw error;
  return data;
}

// Fetch a specific page for a story
export async function getStoryPage(storyId, pageNumber) {
  const { data, error } = await supabase
    .from("story_pages")
    .select("*")
    .eq("story_id", storyId)
    .eq("page_number", pageNumber)
    .single();

  if (error && error.code !== "PGRST116") throw error;
  return data;
}

// Create a new session for every login
export async function createOrGetSession(
  sessionCode,
  participationId
) {
  const { data: newSession, error: insertError } =
    await supabase
      .from("sessions")
      .insert([
        {
          session_code: sessionCode,
          participation_id: participationId
        }
      ])
      .select()
      .single();

  if (insertError) throw insertError;
  return newSession;
}

// Update session progress
export async function updateSessionProgress(
  sessionId,
  pageNumber
) {
  const { error } = await supabase
    .from("sessions")
    .update({
      current_page_number: pageNumber,
      updated_at: new Date()
    })
    .eq("id", sessionId);

  if (error) throw error;
}

// Fetch the latest conversation summary
export async function getLatestSummary(sessionId) {
  const { data, error } = await supabase
    .from("session_logs")
    .select("conversation_summary")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  if (error && error.code !== "PGRST116") {
    console.error("Error fetching summary:", error);
    return "Just started reading chapter 1.";
  }

  return data
    ? data.conversation_summary
    : "Just started reading chapter 1.";
}

// Save reading data for researchers
export async function saveSessionLog(
  graphResult,
  sessionId,
  pageId
) {
  const { data: session, error: sessionError } =
    await supabase
      .from("sessions")
      .select("participation_id")
      .eq("id", sessionId)
      .single();

  if (sessionError) throw sessionError;

  const structuredAnalysis = [
    `[Question]: ${graphResult.questionText || "N/A"}`,

    `[Emotion Match]: ${graphResult.emotionMatch || "N/A"}`,

    `[MST Detected]: ${graphResult.mstDetected ? "YES" : "NO"}`,

    `[Detected Emotion]: ${graphResult.detectedEmotion || "none"}`,

    graphResult.missingNuance
      ? `[Missing Nuance]: ${graphResult.missingNuance}`
      : null,

    graphResult.followUpQuestion
      ? `[Follow-Up Question]: ${graphResult.followUpQuestion}`
      : null,

    `[Analysis]: ${graphResult.mstAnalysis || "N/A"}`
  ]
    .filter(Boolean)
    .join("\n");

  const fullPayload = {
    session_id: sessionId,
    page_id: pageId,
    participation_id: session?.participation_id ?? null,
    story_page_text: graphResult.storyPageText,
    transcript: graphResult.transcript,
    mst_detected: graphResult.mstDetected,
    mst_analysis: structuredAnalysis,
    child_response: graphResult.response,
    conversation_summary: graphResult.conversationSummary,
    question_text: graphResult.questionText,
    emotion_match: graphResult.emotionMatch,
    follow_up_question:
      graphResult.followUpQuestion || null
  };

  const { data, error } = await supabase
    .from("session_logs")
    .insert([fullPayload]);

  if (error) {
    if (error.code === "PGRST204") {
      console.warn(
        "Dedicated columns not found. Falling back to base columns."
      );

      const basePayload = {
        session_id: sessionId,
        page_id: pageId,
        participation_id: session?.participation_id ?? null,
        story_page_text: graphResult.storyPageText,
        transcript: graphResult.transcript,
        mst_detected: graphResult.mstDetected,
        mst_analysis: structuredAnalysis,
        child_response: graphResult.response,
        conversation_summary: graphResult.conversationSummary
      };

      const {
        data: fallbackData,
        error: fallbackError
      } = await supabase
        .from("session_logs")
        .insert([basePayload]);

      if (fallbackError) {
        console.error(
          "Error saving fallback to Supabase:",
          fallbackError
        );

        throw fallbackError;
      }

      return fallbackData;
    }

    console.error("Error saving to Supabase:", error);
    throw error;
  }

  return data;
}

// Link selected story to the current session
export async function updateSessionStory(
  sessionId,
  storyId
) {
  const { error } = await supabase
    .from("sessions")
    .update({
      story_id: storyId,
      updated_at: new Date()
    })
    .eq("id", sessionId);

  if (error) throw error;
}

// Retrieve previous reading sessions for a participant
export async function getParticipantHistory(sessionId) {
  // Identify the participant from the current session
  const { data: activeSession, error: sessionError } =
    await supabase
      .from("sessions")
      .select("participation_id")
      .eq("id", sessionId)
      .maybeSingle();

  if (sessionError) throw sessionError;

  if (!activeSession?.participation_id) {
    return null;
  }

  // Retrieve previous sessions for this participant
  const { data, error } = await supabase
    .from("sessions")
    .select(`
      id,
      story_id,
      current_page_number,
      updated_at,
      stories (
        id,
        title,
        total_parts
      )
    `)
    .eq(
      "participation_id",
      activeSession.participation_id
    )
    .not("story_id", "is", null)
    .order("updated_at", { ascending: false });

  if (error) throw error;

  return (data || []).map((session) => {
    const story = session.stories;

    const totalParts = Number(
      story?.total_parts || 0
    );

    const currentPage = Number(
      session.current_page_number || 0
    );

    let status = "Not started";

    if (currentPage > 0) {
      status = "In progress";
    }

    if (
      totalParts > 0 &&
      currentPage >= totalParts
    ) {
      status = "Final page reached";
    }

    return {
      id: session.id,
      storyId: session.story_id,
      title: story?.title || "Unknown story",
      currentPage,
      totalParts,
      status,
      date: session.updated_at
    };
  });
}