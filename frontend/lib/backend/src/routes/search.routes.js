import express from "express";
import {
  getSearchHealth,
  getSuggestionsEndpoint,
  searchContent,
  trackSearchEvent,
} from "../controllers/search/search.controller.js";
import {
  searchQueryRateLimiter,
  searchSuggestionRateLimiter,
  searchTrackRateLimiter,
} from "../middleware/rateLimiter.js";

const searchRouter = express.Router();

searchRouter.get("/", searchQueryRateLimiter, searchContent);
searchRouter.get("/suggestions", searchSuggestionRateLimiter, getSuggestionsEndpoint);
searchRouter.post("/track", searchTrackRateLimiter, trackSearchEvent);
searchRouter.get("/health", getSearchHealth);

export default searchRouter;
