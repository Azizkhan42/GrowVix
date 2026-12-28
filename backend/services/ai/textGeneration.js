import {
  callOpenRouterTextAI,
  isOpenRouterConfigured,
  getConfiguredOpenRouterModel,
  OpenRouterError,
  isPermanentOpenRouterError,
} from './openrouterAI.js';
import {
  callCloudflareTextAI,
  isCloudflareConfigured,
  getConfiguredTextModel,
} from './cloudflareAI.js';
import {
  buildContentGenerationPrompt,
  buildContentIdeasPrompt,
  buildContentCalendarPrompt,
  buildRecommendationsPrompt,
  buildPostAnalysisPrompt,
  buildGapAnalysisPrompt,
  buildCompetitorContentAnalysisPrompt,
  buildVisualPrompt,
} from './promptBuilder.js';
import { parseJsonResponse, validateContentGenerationResponse } from './responseValidator.js';

export function isAIConfigured() {
  return isOpenRouterConfigured();
}

export function getConfiguredAIModel() {
  return getConfiguredOpenRouterModel();
}

/**
 * Generate social media content using OpenRouter API only.
 * This is the ONLY function that uses OpenRouter for text generation.
 */
export async function generateContentWithAI(options) {
  const {
    topic,
    platform,
    tone,
    audience,
    objective,
    competitorInsights,
    businessProfile,
    requestId,
  } = options;

  const prompt = buildContentGenerationPrompt({
    topic,
    platform,
    tone: tone || 'Professional',
    audience,
    objective: objective || 'engagement',
    competitorInsights,
    businessProfile,
  });

  console.log(`[OpenRouter] Content generation started | topic="${topic}" | platform=${platform}`);

  const response = await callOpenRouterTextAI(prompt, {
    requestId,
    temperature: 0.85,
    maxTokens: 3000,
    timeout: options.timeout || 60000,
  });

  const { result } = response;
  const text = typeof result === 'string' ? result : result.response || JSON.stringify(result);

  console.log(`[OpenRouter] Content generation completed | topic="${topic}" | textLength=${text.length}`);

  const parsed = parseJsonResponse(text);
  if (parsed) return parsed;

  if (text) {
    console.error('[OpenRouter] Invalid JSON response:', text.slice(0, 300));
  }
  return null;
}

/**
 * Generate content ideas using Cloudflare Workers AI.
 */
export async function generateContentIdeas(options) {
  const { industry, competitors, goals, platform, requestId } = options;

  const prompt = buildContentIdeasPrompt({
    industry,
    competitors,
    goals,
    platform,
  });

  console.log('[Cloudflare] Content ideas generation started');

  const response = await callCloudflareTextAI(prompt, {
    requestId,
    temperature: 0.9,
    maxTokens: 3000,
    timeout: options.timeout || 60000,
  });

  const { result } = response;
  const text = typeof result === 'string' ? result : result.response || JSON.stringify(result);

  const parsed = parseJsonResponse(text);
  if (parsed) return parsed;

  if (text) {
    console.error('[Cloudflare] Invalid JSON response for ideas:', text.slice(0, 300));
  }
  return null;
}

/**
 * Generate content calendar using Cloudflare Workers AI.
 */
export async function generateContentCalendar(options) {
  const { businessProfile, competitorInsights, contentPerformance, platform, requestId } = options;

  const prompt = buildContentCalendarPrompt({
    businessProfile,
    competitorInsights,
    contentPerformance,
    platform,
  });

  console.log('[Cloudflare] Content calendar generation started');

  const response = await callCloudflareTextAI(prompt, {
    requestId,
    temperature: 0.8,
    maxTokens: 3000,
    timeout: options.timeout || 60000,
  });

  const { result } = response;
  const text = typeof result === 'string' ? result : result.response || JSON.stringify(result);

  const parsed = parseJsonResponse(text);
  if (parsed) return parsed;

  if (text) {
    console.error('[Cloudflare] Invalid JSON response for calendar:', text.slice(0, 300));
  }
  return null;
}

/**
 * Generate marketing recommendations using Cloudflare Workers AI.
 */
export async function generateRecommendations(data) {
  const { digitalScore, competitorGap, contentPerformance, businessProfile, requestId } = data;

  const prompt = buildRecommendationsPrompt({
    digitalScore,
    competitorGap,
    contentPerformance,
    businessProfile,
  });

  console.log('[Cloudflare] Recommendations generation started');

  const response = await callCloudflareTextAI(prompt, {
    requestId,
    temperature: 0.6,
    maxTokens: 3000,
    timeout: data.timeout || 60000,
  });

  const { result } = response;
  const text = typeof result === 'string' ? result : result.response || JSON.stringify(result);

  const parsed = parseJsonResponse(text);
  if (parsed) return parsed;

  if (text) {
    console.error('[Cloudflare] Invalid JSON response for recommendations:', text.slice(0, 300));
  }
  return null;
}

/**
 * Analyze a social media post using Cloudflare Workers AI.
 */
export async function analyzePostWithAI(post) {
  const prompt = buildPostAnalysisPrompt(post);

  console.log('[Cloudflare] Post analysis started');

  const response = await callCloudflareTextAI(prompt, {
    temperature: 0.5,
    maxTokens: 1500,
    timeout: 30000,
  });

  const { result } = response;
  const text = typeof result === 'string' ? result : result.response || JSON.stringify(result);

  const parsed = parseJsonResponse(text);
  if (parsed) return parsed;

  if (text) {
    console.error('[Cloudflare] Invalid JSON response for post analysis:', text.slice(0, 300));
  }
  return null;
}

/**
 * Perform competitive gap analysis using Cloudflare Workers AI.
 */
export async function generateGapAnalysis(myData, competitorData) {
  const prompt = buildGapAnalysisPrompt(myData, competitorData);

  console.log('[Cloudflare] Gap analysis started');

  const response = await callCloudflareTextAI(prompt, {
    temperature: 0.5,
    maxTokens: 3000,
    timeout: 60000,
  });

  const { result } = response;
  const text = typeof result === 'string' ? result : result.response || JSON.stringify(result);

  const parsed = parseJsonResponse(text);
  if (parsed) return parsed;

  if (text) {
    console.error('[Cloudflare] Invalid JSON response for gap analysis:', text.slice(0, 300));
  }
  return null;
}

/**
 * Analyze competitor content using Cloudflare Workers AI.
 */
export async function analyzeCompetitorContent(posts, competitorName) {
  const prompt = buildCompetitorContentAnalysisPrompt(posts, competitorName);

  console.log('[Cloudflare] Competitor content analysis started');

  const response = await callCloudflareTextAI(prompt, {
    temperature: 0.5,
    maxTokens: 3000,
    timeout: 60000,
  });

  const { result } = response;
  const text = typeof result === 'string' ? result : result.response || JSON.stringify(result);

  const parsed = parseJsonResponse(text);
  if (parsed) return parsed;

  if (text) {
    console.error('[Cloudflare] Invalid JSON response for competitor analysis:', text.slice(0, 300));
  }
  return null;
}

/**
 * Generate visual image prompt using local prompt builder (no AI call).
 */
export async function generateVisualPrompt({ topic, caption, style, format }) {
  if (!topic) return null;

  const prompt = buildVisualPrompt({
    topic,
    caption,
    style,
    format,
  });

  return prompt.length >= 15 ? prompt : null;
}

export function validateOpenRouterResponse(parsed, topic) {
  return validateContentGenerationResponse(parsed, topic);
}

export { validateOpenRouterResponse as validateGeminiResponse };
