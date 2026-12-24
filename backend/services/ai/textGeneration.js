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
  return isCloudflareConfigured();
}

export function getConfiguredAIModel() {
  return getConfiguredTextModel();
}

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

  const response = await callCloudflareTextAI(prompt, {
    requestId,
    temperature: 0.85,
    maxTokens: 3000,
    timeout: options.timeout || 60000,
  });

  const { result } = response;
  const text = typeof result === 'string' ? result : result.response || JSON.stringify(result);

  const parsed = parseJsonResponse(text);
  if (parsed) return parsed;

  if (text) {
    console.error('[AI] Cloudflare returned invalid JSON:', text.slice(0, 300));
  }
  return null;
}

export async function generateContentIdeas(options) {
  const { industry, competitors, goals, platform, requestId } = options;

  const prompt = buildContentIdeasPrompt({
    industry,
    competitors,
    goals,
    platform,
  });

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
    console.error('[AI] Cloudflare returned invalid JSON:', text.slice(0, 300));
  }
  return null;
}

export async function generateContentCalendar(options) {
  const { businessProfile, competitorInsights, contentPerformance, platform, requestId } = options;

  const prompt = buildContentCalendarPrompt({
    businessProfile,
    competitorInsights,
    contentPerformance,
    platform,
  });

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
    console.error('[AI] Cloudflare returned invalid JSON:', text.slice(0, 300));
  }
  return null;
}

export async function generateRecommendations(data) {
  const { digitalScore, competitorGap, contentPerformance, businessProfile, requestId } = data;

  const prompt = buildRecommendationsPrompt({
    digitalScore,
    competitorGap,
    contentPerformance,
    businessProfile,
  });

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
    console.error('[AI] Cloudflare returned invalid JSON:', text.slice(0, 300));
  }
  return null;
}

export async function analyzePostWithAI(post) {
  const prompt = buildPostAnalysisPrompt(post);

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
    console.error('[AI] Cloudflare returned invalid JSON:', text.slice(0, 300));
  }
  return null;
}

export async function generateGapAnalysis(myData, competitorData) {
  const prompt = buildGapAnalysisPrompt(myData, competitorData);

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
    console.error('[AI] Cloudflare returned invalid JSON:', text.slice(0, 300));
  }
  return null;
}

export async function analyzeCompetitorContent(posts, competitorName) {
  const prompt = buildCompetitorContentAnalysisPrompt(posts, competitorName);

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
    console.error('[AI] Cloudflare returned invalid JSON:', text.slice(0, 300));
  }
  return null;
}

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

export function validateGeminiResponse(parsed, topic) {
  return validateContentGenerationResponse(parsed, topic);
}
