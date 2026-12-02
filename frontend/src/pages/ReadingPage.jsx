import React, {
  useState,
  useEffect,
  useRef
} from "react";

import TopBar from "../components/TopBar";
import StoryBook from "../components/StoryBook";
import TranscriptDrawer from "../components/TranscriptDrawer";
import AvatarComment from "../components/AvatarComment";
import MSTPrompt from "../components/MSTPrompt";
import PausedOverlay from "../components/PausedOverlay";

import { apiClient } from "../utils/apiClient";
import { useSession } from "../hooks/useSession";

function ReadingPage({
  story,
  onFinish,
  onExit
}) {

  const [transcriptOpen, setTranscriptOpen] =
    useState(false);

  // Reading stages:
  // 1. Adult narrates the story
  // 2. Alice makes a comment
  // 3. Alice asks a question

  const [stage, setStage] =
    useState("reading");

  const [pageIndex, setPageIndex] =
    useState(0);

  const [paused, setPaused] =
    useState(false);

  // Actual reading sequence from Supabase
  const [sequence, setSequence] =
    useState([]);

  const [pageData, setPageData] =
    useState(null);

  const [isLoading, setIsLoading] =
    useState(true);

  const [loadError, setLoadError] =
    useState("");

  const [retry, setRetry] =
    useState(0);

  const { sessionId } = useSession();

  const commentAudioRef = useRef(null);

  const autoAdvanceTimerRef = useRef(null);

  // Actual database page number
  const currentPageNumber =
    sequence[pageIndex]?.page_number;

  const currentPageId =
    sequence[pageIndex]?.id;

  // Progress is based on actual story length
  const isLastPage =
    sequence.length > 0 &&
    pageIndex + 1 >= sequence.length;

  // ========================================
  // AUDIO CONTROL
  // ========================================

  const stopCommentAudio = () => {

    if (autoAdvanceTimerRef.current) {
      clearTimeout(
        autoAdvanceTimerRef.current
      );

      autoAdvanceTimerRef.current = null;
    }

    if (commentAudioRef.current) {
      try {
        commentAudioRef.current.onended = null;

        commentAudioRef.current.pause();

        commentAudioRef.current.currentTime = 0;

        commentAudioRef.current = null;
      } catch (err) {
        console.warn(
          "Could not pause audio:",
          err
        );
      }
    }
  };

  const playCommentVoice = (
    audioBase64,
    onEndedCallback
  ) => {

    if (!audioBase64) {
      if (onEndedCallback) {
        onEndedCallback();
      }

      return;
    }

    stopCommentAudio();

    try {
      const audio = new Audio(
        "data:audio/wav;base64," +
        audioBase64
      );

      audio.preservesPitch = false;
      audio.mozPreservesPitch = false;
      audio.webkitPreservesPitch = false;

      audio.playbackRate = 1.18;

      if (onEndedCallback) {
        audio.onended = onEndedCallback;
      }

      commentAudioRef.current = audio;

      audio.play().catch(err => {
        console.warn(
          "Audio playback was blocked:",
          err
        );
      });

    } catch (error) {
      console.warn(
        "Error playing comment audio:",
        error
      );

      if (onEndedCallback) {
        onEndedCallback();
      }
    }
  };

  // ========================================
  // LOAD THE COMPLETE STORY SEQUENCE
  // ========================================

  useEffect(() => {

    let active = true;

    setLoadError("");
    setIsLoading(true);
    setPageData(null);
    setSequence([]);

    async function loadSequence() {

      try {
        const result =
          await apiClient.getStorySequence(
            story.id
          );

        if (!active) return;

        if (
          !result.success ||
          !result.data?.length
        ) {
          throw new Error(
            "No story pages found."
          );
        }

        setSequence(result.data);

        setPageIndex(previous =>
          Math.min(
            previous,
            result.data.length - 1
          )
        );

      } catch (error) {

        if (active) {
          setLoadError(error.message);
          setIsLoading(false);
        }
      }
    }

    loadSequence();

    return () => {
      active = false;
    };

  }, [story.id, retry]);

  // ========================================
  // LOAD THE CURRENT STORY PAGE
  // ========================================

  useEffect(() => {

    if (
      currentPageNumber == null ||
      !currentPageId
    ) {
      return;
    }

    let active = true;

    stopCommentAudio();

    setPageData(null);
    setIsLoading(true);
    setLoadError("");
    setStage("reading");

    async function loadPage() {

      try {

        const response =
          await apiClient.getStoryPage(
            story.id,
            currentPageNumber
          );

        if (!active) return;

        if (!response.success) {
          throw new Error(
            "Failed to retrieve story page."
          );
        }

        // Ensure the loaded page matches
        // the actual database page ID

        if (
          response.data?.id !== currentPageId
        ) {
          throw new Error(
            "Story page changed. Please reload the sequence."
          );
        }

        setPageData(response.data);

      } catch (error) {

        if (active) {
          setLoadError(error.message);
        }

      } finally {

        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadPage();

    return () => {
      active = false;
      stopCommentAudio();
    };

  }, [
    story.id,
    currentPageNumber,
    currentPageId
  ]);

  // ========================================
  // READING FLOW
  // ========================================

  // Stage 1 -> Stage 2
  const handleFinishedReading = () => {

    stopCommentAudio();

    setStage("comment");

    if (pageData?.commentAudioBase64) {

      playCommentVoice(
        pageData.commentAudioBase64,

        () => {

          autoAdvanceTimerRef.current =
            setTimeout(() => {

              setStage(previous =>
                previous === "comment"
                  ? "prompt"
                  : previous
              );

            }, 800);
        }
      );
    }
  };

  // Stage 2 -> Stage 3
  const handleProceedToPrompt = () => {

    stopCommentAudio();

    setStage("prompt");
  };

  // Move to the next actual story page
  const goToNextPageOrFinish = async () => {

    if (isLoading || !pageData) return;

    stopCommentAudio();

    setPageData(null);
    setIsLoading(true);
    setStage("reading");

    if (isLastPage) {

      onFinish();

      return;
    }

    const nextPageIndex =
      pageIndex + 1;

    const nextPage =
      sequence[nextPageIndex];

    setPageIndex(nextPageIndex);

    try {

      await apiClient.updateProgress(
        sessionId,
        nextPage.page_number
      );

    } catch (error) {

      console.error(
        "Failed to save progress:",
        error
      );
    }
  };

  // Save and exit reading session
  const handleSaveAndExit = async () => {

    stopCommentAudio();

    try {

      await apiClient.updateProgress(
        sessionId,
        currentPageNumber
      );

    } catch (error) {

      console.error(
        "Failed to save session:",
        error
      );

    } finally {

      onExit();
    }
  };

  // ========================================
  // ERROR SCREEN
  // ========================================

  if (loadError) {

    return (

      <main
        className="app"
        style={{
          display: "grid",
          placeContent: "center",
          gap: 16,
          textAlign: "center"
        }}
      >

        <h2>Unable to load story</h2>

        <p role="alert">
          {loadError}
        </p>

        <button
          onClick={() => {
            setSequence([]);
            setRetry(previous => previous + 1);
          }}
        >
          Try again
        </button>

        <button onClick={onExit}>
          Return to stories
        </button>

      </main>
    );
  }

  // ========================================
  // LOADING SCREEN
  // ========================================

  if (
    isLoading ||
    !pageData ||
    pageData.id !== currentPageId
  ) {

    return (

      <div
        className="app"
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh"
        }}
      >

        <h2>Loading page...</h2>

      </div>
    );
  }

  // ========================================
  // MAIN READING INTERFACE
  // ========================================

  return (

    <div className="app">

      <TopBar

        title={story.title}

        part={pageIndex + 1}

        totalParts={sequence.length}

        onContinue={
          stage === "reading"
            ? handleFinishedReading
            : handleProceedToPrompt
        }

        showContinue={false}

        onPause={() => {
          stopCommentAudio();
          setPaused(true);
        }}

      />

      <main
        className={
          `reading-layout${
            paused
              ? " reading-layout-paused"
              : ""
          }`
        }
      >

        <div className="reading-main">

          <StoryBook

            leftImage={
              pageData.left_image_url
            }

            rightImage={
              pageData.right_image_url
            }

            faded={stage === "prompt"}

          />

          {/* Stage 1: Narrator reads the story */}

          {stage === "reading" && (

            <div className="reading-finish-bar">

              <button

                type="button"

                className="finished-reading-btn"

                onClick={handleFinishedReading}

              >

                <span>
                  Finished Reading
                </span>

              </button>

            </div>

          )}

          {/* Stage 2: Alice makes a comment */}

          {stage === "comment" && (

            <AvatarComment

              comment={
                pageData.avatar_comment
              }

              hasAudio={
                Boolean(
                  pageData.commentAudioBase64
                )
              }

              onReplay={() =>
                playCommentVoice(
                  pageData.commentAudioBase64
                )
              }

              onProceed={
                handleProceedToPrompt
              }

            />

          )}

          {/* Stage 3: Mental State Talk prompt */}

          {stage === "prompt" && (

            <MSTPrompt

              key={pageData.id}

              prompt={
                pageData.openPrompt ||
                pageData.mst_prompt
              }

              followUpQuestionProp={
                pageData.followUpPrompt ||
                pageData.follow_up_prompt
              }

              reaction={
                pageData.mst_response
              }

              avatarComment={
                pageData.avatar_comment
              }

              onReplayComment={() =>
                playCommentVoice(
                  pageData.commentAudioBase64
                )
              }

              hasCommentAudio={
                Boolean(
                  pageData.commentAudioBase64
                )
              }

              onBack={() => {
                stopCommentAudio();
                setStage("reading");
              }}

              onSkip={
                goToNextPageOrFinish
              }

              onContinue={
                goToNextPageOrFinish
              }

              pageId={pageData.id}

              storyPageText={
                pageData.page_text
              }

            />

          )}

        </div>

        <TranscriptDrawer

          isOpen={transcriptOpen}

          transcript={
            pageData.page_text
          }

          onToggle={() =>
            setTranscriptOpen(
              previous => !previous
            )
          }

        />

      </main>

      {paused && (

        <PausedOverlay

          onKeepReading={() =>
            setPaused(false)
          }

          onSaveExit={
            handleSaveAndExit
          }

        />

      )}

    </div>
  );
}

export default ReadingPage;