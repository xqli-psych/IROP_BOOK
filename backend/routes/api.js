import express from "express";

import { upload } from "../middlewares/upload.js";

import {
  analyzeReading,
  getLogs
} from "../controllers/readingController.js";

import {
  listStories,
  fetchPage,
  generateStoryQuestions,
  addStoryWithAiQuestions
} from "../controllers/storyController.js";

import {
  loginSession,
  updateProgress,
  linkStoryToSession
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

// Researcher Routes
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

// Story & Content Routes
router.get("/stories", listStories);

router.get(
  "/stories/:storyId/pages/:pageNumber",
  fetchPage
);

router.post(
  "/stories/:storyId/generate-questions",
  generateStoryQuestions
);

router.post("/stories/add", addStoryWithAiQuestions);

// Reading & Analysis Routes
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

// Session Routes
router.post("/sessions/login", loginSession);

router.put(
  "/sessions/:sessionId/progress",
  updateProgress
);

router.put(
  "/sessions/:sessionId/story",
  linkStoryToSession
);

export default router;