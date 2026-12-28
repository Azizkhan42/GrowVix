export {
  isOpenRouterConfigured,
  getConfiguredOpenRouterModel,
  callOpenRouterTextAI,
  OpenRouterError,
  isPermanentOpenRouterError,
  isRetryableOpenRouterError,
} from './ai/openrouterAI.js';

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
  validateOpenRouterResponse,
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
  OpenRouterError as GeminiError,
  isPermanentOpenRouterError as isPermanentGeminiError,
} from './ai/index.js';

export const DEFAULT_OPENROUTER_MODEL = 'openrouter/auto';
export const DEFAULT_OPENROUTER_TIMEOUT_MS = 60000;
