export {
  isGeminiConfigured,
  getConfiguredGeminiModel,
  callGeminiTextAI,
  GeminiError,
  isPermanentGeminiError,
  isRetryableGeminiError,
} from './ai/geminiAI.js';

export {
  callCloudflareTextAI,
  callCloudflareImageAI,
  isCloudflareConfigured,
  getConfiguredTextModel,
  getConfiguredImageModel,
  DEFAULT_TEXT_MODEL,
  DEFAULT_IMAGE_MODEL,
  DEFAULT_TIMEOUT_MS,
  MAX_RETRIES,
  CloudflareAIError,
  isPermanentCloudflareError,
} from './ai/index.js';

export {
  isAIConfigured,
  getConfiguredAIModel,
  generateContentWithAI,
  generateContentIdeas,
  generateContentCalendar,
  generateRecommendations,
  analyzePostWithAI,
  generateGapAnalysis,
  analyzeCompetitorContent,
  generateVisualPrompt,
  validateGeminiResponse,
} from './ai/index.js';

export {
  parseJsonResponse,
  validateContentGenerationResponse,
  normalizeHashtags,
} from './ai/index.js';

export {
  buildContentGenerationPrompt,
  buildContentIdeasPrompt,
  buildContentCalendarPrompt,
  buildRecommendationsPrompt,
  buildPostAnalysisPrompt,
  buildGapAnalysisPrompt,
  buildCompetitorContentAnalysisPrompt,
  buildVisualPrompt,
} from './ai/index.js';

export const DEFAULT_GEMINI_MODEL = 'gemini-1.5-flash';
export const DEFAULT_GEMINI_TIMEOUT_MS = 60000;
