export {
  isAIConfigured,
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
  CloudflareAIError,
  CloudflareAIError as GeminiError,
  isPermanentCloudflareError,
  isPermanentCloudflareError as isPermanentGeminiError,
  isRetryableCloudflareError,
} from './aiErrors.js';
