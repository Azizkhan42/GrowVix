export {
  isAIConfigured as isGeminiConfigured,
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
  isRetryableCloudflareError,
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

export {
  CloudflareAIError as GeminiError,
  isPermanentCloudflareError as isPermanentGeminiError,
} from './ai/index.js';

export const DEFAULT_GEMINI_MODEL = '@cf/zai-org/glm-4.7-flash';
export const DEFAULT_GEMINI_TIMEOUT_MS = 60000;
