import express from "express";

import { upload } from "../middlewares/upload.js";

import {
  analyzeReading,
  getLogs
} from "../controllers/readingController.js";

import {
  listStories,
  fetchPage,
  fetchSequence,
  generateStoryQuestions,
  addStoryWithAiQuestions
} from "../controllers/storyController.js";

import {
  loginSession,
  updateProgress,
  linkStoryToSession,
  fetchParticipantHistory
} from "../controllers/sessionController.js";

// Researcher imports
import {
  researcherLogin,
  requireResearcher,
  researcherLogout
} from "../middlewares/researcherAuth.js";

import {
  getResearcherData
} from "../controllers/researcherController.js";

const router = express.Router();

// ========================================
// RESEARCHER ROUTES
// ========================================

router.post(
  "/researcher/login",
  researcherLogin
);

router.post(
  "/researcher/logout",
  requireResearcher,
  researcherLogout
);

router.get(
  "/researcher/data",
  requireResearcher,
  getResearcherData
);

// ========================================
// STORY AND CONTENT ROUTES
// ========================================

router.get(
  "/stories",
  listStories
);

// New reading sequence endpoint
router.get(
  "/stories/:storyId/sequence",
  fetchSequence
);

router.get(
  "/stories/:storyId/pages/:pageNumber",
  fetchPage
);

router.post(
  "/stories/:storyId/generate-questions",
  generateStoryQuestions
);

router.post(
  "/stories/add",
  addStoryWithAiQuestions
);

// ========================================
// READING AND ANALYSIS ROUTES
// ========================================

router.post(
  "/analyze-reading",
  upload.single("audioFile"),
  analyzeReading
);

router.get(
  "/logs",
  requireResearcher,
  getLogs
);

// ========================================
// SESSION ROUTES
// ========================================

router.post(
  "/sessions/login",
  loginSession
);

router.put(
  "/sessions/:sessionId/progress",
  updateProgress
);

router.put(
  "/sessions/:sessionId/story",
  linkStoryToSession
);

// Retrieve participant reading history
router.get(
  "/sessions/:sessionId/history",
  fetchParticipantHistory
);

export default router;