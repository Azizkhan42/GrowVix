export {
  isAIConfigured as isGeminiConfigured,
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
} from './textGeneration.js';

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
} from './cloudflareAI.js';

export {
  parseJsonResponse,
  validateContentGenerationResponse,
  normalizeHashtags,
} from './responseValidator.js';

export {
  buildContentGenerationPrompt,
  buildContentIdeasPrompt,
  buildContentCalendarPrompt,
  buildRecommendationsPrompt,
  buildPostAnalysisPrompt,
  buildGapAnalysisPrompt,
  buildCompetitorContentAnalysisPrompt,
  buildVisualPrompt,
} from './promptBuilder.js';

export {
  CloudflareAIError as GeminiError,
  isPermanentCloudflareError as isPermanentGeminiError,
} from './aiErrors.js';
