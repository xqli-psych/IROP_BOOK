import {
  getStories,
  getStoryPage,
  getStorySequence
} from "../services/dbService.js";

import {
  generateAndStoreQuestionsForStory,
  createStoryWithAiQuestions
} from "../services/aiQuestionService.js";

import { generateSpeech } from "../services/ttsService.js";

import {
  OPEN_PAGE_PROMPTS,
  BOOK_MST_FOLLOW_UPS
} from "./readingController.js";

// Cache avatar comment audio
const commentAudioCache = new Map();

// Retrieve available stories
export const listStories = async (req, res) => {
  try {
    const stories = await getStories();

    res.json({
      success: true,
      data: stories
    });
  } catch (error) {
    console.error("Error fetching stories:", error);

    res.status(500).json({
      error: "Failed to fetch stories."
    });
  }
};

// Retrieve the ordered reading sequence
export const fetchSequence = async (req, res) => {
  try {
    const { storyId } = req.params;

    const pages = await getStorySequence(storyId);

    res.json({
      success: true,
      data: pages.map(page => ({
        id: page.id,
        page_number: page.page_number
      }))
    });
  } catch (error) {
    console.error(
      "Error fetching story sequence:",
      error
    );

    res.status(500).json({
      error: "Failed to load story sequence."
    });
  }
};

// Retrieve an individual story page
export const fetchPage = async (req, res) => {
  try {
    const { storyId, pageNumber } = req.params;

    const page = await getStoryPage(
      storyId,
      parseInt(pageNumber, 10)
    );

    if (!page) {
      return res.status(404).json({
        error: "Page not found."
      });
    }

    let commentAudioBase64 = null;

    // Generate or retrieve cached avatar audio
    if (page.avatar_comment) {
      const cacheKey = `${page.id}:${page.avatar_comment}`;
      if (commentAudioCache.has(cacheKey)) {
        commentAudioBase64 =
          commentAudioCache.get(cacheKey);
      } else {
        try {
          commentAudioBase64 = await generateSpeech(
            page.avatar_comment
          );

          commentAudioCache.set(
            cacheKey,
            commentAudioBase64
          );
        } catch (audioErr) {
          console.warn(
            `Could not synthesize comment audio for page ${pageNumber}:`,
            audioErr.message
          );
        }
      }
    }

    const pageNum = parseInt(pageNumber, 10);

    const openPrompt =
      OPEN_PAGE_PROMPTS[pageNum] ||
      page.open_prompt ||
      page.mst_prompt;

    const followUpPrompt =
      BOOK_MST_FOLLOW_UPS[pageNum] ||
      page.follow_up_prompt;

    res.json({
      success: true,
      data: {
        ...page,
        openPrompt,
        followUpPrompt,
        commentAudioBase64
      }
    });
  } catch (error) {
    console.error("Error fetching page:", error);

    res.status(500).json({
      error: "Failed to fetch page content."
    });
  }
};

// Generate and store questions for an existing story
export const generateStoryQuestions = async (
  req,
  res
) => {
  try {
    const { storyId } = req.params;

    const { forceRegenerate } = req.body || {};

    const result =
      await generateAndStoreQuestionsForStory(
        storyId,
        Boolean(forceRegenerate)
      );

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error(
      "Error generating questions for story:",
      error
    );

    res.status(500).json({
      error:
        error.message ||
        "Failed to generate story questions."
    });
  }
};

// Add a new story with AI-generated questions
export const addStoryWithAiQuestions = async (
  req,
  res
) => {
  try {
    const {
      title,
      author,
      genre,
      estimatedTime,
      pages
    } = req.body;

    if (!title || !pages || pages.length === 0) {
      return res.status(400).json({
        error:
          "Story title and an array of pages are required."
      });
    }

    const result = await createStoryWithAiQuestions({
      title,
      author,
      genre,
      estimatedTime,
      pages
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error(
      "Error adding story with AI questions:",
      error
    );

    res.status(500).json({
      error:
        error.message ||
        "Failed to add story with questions."
    });
  }
};