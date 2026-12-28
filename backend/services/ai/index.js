export {
  isOpenRouterConfigured,
  getConfiguredOpenRouterModel,
  callOpenRouterTextAI,
  OpenRouterError,
  isPermanentOpenRouterError,
  isRetryableOpenRouterError,
} from './openrouterAI.js';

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
  validateOpenRouterResponse,
} from './textGeneration.js';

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
  isPermanentCloudflareError,
  isRetryableCloudflareError,
} from './aiErrors.js';
