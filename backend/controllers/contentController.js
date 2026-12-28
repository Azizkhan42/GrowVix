import Content from '../models/Content.js';
import Competitor from '../models/Competitor.js';
import Post from '../models/Post.js';
import BusinessProfile from '../models/BusinessProfile.js';
import ContentGenerationJob from '../models/ContentGenerationJob.js';
import { generateContentWithAI, generateContentIdeas, generateContentCalendar, isOpenRouterConfigured, OpenRouterError, DEFAULT_OPENROUTER_TIMEOUT_MS, isCloudflareConfigured } from '../services/aiService.js';
import { createNotification } from '../services/notificationService.js';
import { checkLimit, incrementUsage } from '../middleware/subscriptionMiddleware.js';

const MAX_TOPIC_LENGTH = 5000;
const TOPIC_STRIP_PATTERNS = [
  /^(?:please\s+)?(?:can you\s+)?(?:provide|write|create|make|give)\s+(?:me\s+)?(?:(?:some|a)\s+)?(?:social media\s+)?(?:content|post|caption|copy)\s+(?:about|on|for|related to|regarding|concerning|with|to)\s*/i,
  /\s+for\s+(?:my\s+)?(?:facebook|instagram|linkedin|tiktok)\s+audience\b.*$/i,
  /\s+in a way that\b.*$/i,
  /[.!?]+$/,
];

const IN_FLIGHT_JOBS = new Map();

export function extractContentSubject(request) {
  let cleaned = request.trim();

  for (const pattern of TOPIC_STRIP_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }

  return cleaned.trim();
}

function validateOpenRouterResponse(parsed, topic) {
  if (!parsed || typeof parsed !== 'object') {
    throw new OpenRouterError('OpenRouter AI returned an invalid response structure.', 502, true);
  }

  const { variations, engagementScore } = parsed;

  if (!Array.isArray(variations) || variations.length === 0) {
    throw new OpenRouterError('OpenRouter AI returned no content variations.', 502, true);
  }

  const validVariations = [];
  const topicLower = topic.toLowerCase();

  for (const variation of variations) {
    if (!variation || typeof variation !== 'object') continue;
    if (!variation.caption || typeof variation.caption !== 'string' || !variation.caption.trim()) continue;

    const caption = variation.caption.trim();

    if (caption.length < 10) continue;

    const captionLower = caption.toLowerCase();

    if (captionLower === topicLower) continue;

    if (captionLower.includes("here's a practical idea about") ||
        captionLower.includes('here is a practical idea about') ||
        captionLower.includes('before choosing or trying something related to') ||
        (captionLower.includes("what's your experience with") &&
         captionLower.includes(topicLower.split(' ').slice(0, 3).join(' ')))) {
      continue;
    }

    validVariations.push({
      label: variation.label || `Variation ${validVariations.length + 1}`,
      caption,
      hashtags: Array.isArray(variation.hashtags) ? variation.hashtags : [],
      style: variation.style || 'AI-generated',
      imagePrompt: typeof variation.imagePrompt === 'string' ? variation.imagePrompt : '',
    });
  }

  if (validVariations.length === 0) {
    throw new OpenRouterError('OpenRouter AI returned no valid content variations after validation.', 502, true);
  }

  if (!engagementScore || typeof engagementScore !== 'object') {
    engagementScore = {
      overall: 70,
      hook: 70,
      value: 70,
      clarity: 70,
      emotionalAppeal: 70,
      cta: 70,
      audienceRelevance: 70,
      explanation: 'AI-generated engagement score.',
    };
  }

  return { variations: validVariations, engagementScore };
}

function normalizeHashtags(hashtags) {
  if (!Array.isArray(hashtags)) return [];
  return [...new Set(
    hashtags
      .map((tag) => String(tag).trim().replace(/^#+/, '').replace(/[^a-zA-Z0-9_]/g, ''))
      .filter(Boolean)
      .map((tag) => `#${tag}`)
  )];
}

function buildImagePrompt(aiImagePrompt, topic, platform) {
  const cleanAiPrompt =
    typeof aiImagePrompt === 'string' &&
    aiImagePrompt.trim() &&
    !/^null\b/i.test(aiImagePrompt.trim()) &&
    !/pollinations/i.test(aiImagePrompt)
      ? aiImagePrompt.trim()
      : '';

  if (cleanAiPrompt) {
    return cleanAiPrompt;
  }

  const framing =
    platform === 'instagram'
      ? 'vertical social media composition'
      : platform === 'linkedin'
        ? 'landscape editorial composition'
        : 'square social media composition';

  return `A clear, realistic visual scene directly depicting ${topic}. ${framing}, professional commercial photography, balanced natural lighting, clean background, sharp focus, no text overlays, no watermark.`;
}

function makeLog(jobId, requestId) {
  const startTime = Date.now();
  const logs = [];

  const log = (stage, message, extraMs = null) => {
    const elapsed = Date.now() - startTime;
    const entry = `[Content][${jobId}][${stage}] ${message} (+${elapsed}ms)`;
    logs.push(entry);
    console.log(entry);
    return { elapsed, entry };
  };

  log.getStartTime = () => startTime;
  log.getLogs = () => logs;
  return log;
}

async function loadUserContext(userId, structuredLog) {
  const contextStart = Date.now();
  let competitorInsights = null;
  let businessProfile = null;

  try {
    [competitorInsights, businessProfile] = await Promise.all([
      (async () => {
        try {
          const competitors = await Competitor.find({ userId });
          if (competitors.length > 0) {
            const compIds = competitors.map((c) => c._id);
            const recentPosts = await Post.find({ competitorId: { $in: compIds } }).sort({ postDate: -1 }).limit(10);
            if (recentPosts.length > 0) {
              return {
                averageEngagement: recentPosts.reduce((s, p) => s + p.engagementRate, 0) / recentPosts.length,
                topContentTypes: [...new Set(recentPosts.map((p) => p.contentType))],
                topCategories: [...new Set(recentPosts.map((p) => p.contentCategory))],
                themes: recentPosts.slice(0, 5).map((p) => (p.caption || '').substring(0, 80)),
              };
            }
          }
        } catch (err) {
          console.error('[Content] Competitor context error:', err.message);
        }
        return null;
      })(),
      (async () => {
        try {
          return await BusinessProfile.findOne({ userId });
        } catch (err) {
          console.error('[Content] Business profile error:', err.message);
          return null;
        }
      })(),
    ]);
  } catch (err) {
    console.error('[Content] Context loading error:', err.message);
  }

  const contextDuration = Date.now() - contextStart;
  structuredLog('CONTEXT', `Competitor insights and business profile loaded (${contextDuration}ms)`);
  return { competitorInsights, businessProfile, contextDurationMs: contextDuration };
}

async function saveContentToDb(userId, platform, topic, tone, objective, normalizedVariations, engagementScore, structuredLog, timing) {
  const dbStart = Date.now();
  timing.dbStartAt = new Date();

  const newContent = await Content.create({
    userId,
    platform,
    caption: normalizedVariations[0]?.caption || '',
    hashtags: normalizeHashtags(normalizedVariations[0]?.hashtags?.length ? normalizedVariations[0].hashtags : []),
    imageUrl: '',
    contentType: 'post',
    objective,
    tone,
    topic,
    variations: normalizedVariations,
    engagementScore: engagementScore || {
      overall: 70, hook: 70, value: 70, clarity: 70, emotionalAppeal: 70, cta: 70, audienceRelevance: 70, explanation: 'AI-generated engagement score.',
    },
    status: 'draft',
  });

  const dbDuration = Date.now() - dbStart;
  timing.dbEndAt = new Date();
  timing.dbDurationMs = dbDuration;
  structuredLog('DB_SAVE', `Content saved to database (${dbDuration}ms)`, dbDuration);

  return newContent;
}

async function runGeneration(job, { log } = {}) {
  const {
    userId,
    request: { topic, platform, tone, audience, objective, includeImage, imageStyle, imageFormat },
    requestId,
  } = job;

  const timing = {};
  const startTime = Date.now();

  const structuredLog = (stage, message, durationMs = null) => {
    const elapsed = Date.now() - startTime;
    const entry = `[OpenRouter][${job.jobId}][${stage}] ${message} (+${elapsed}ms)`;
    console.log(entry);
    if (typeof log === 'function') {
      log(stage, message, durationMs);
    }
    return { elapsed, entry };
  };

  try {
    structuredLog('START', 'Generation job started');

    if (!isOpenRouterConfigured()) {
      const missing = [];
      if (!process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY.trim().length === 0) missing.push('OPENROUTER_API_KEY');
      structuredLog('ERROR', `OpenRouter API not configured. Missing env vars: ${missing.join(', ')}`);
      throw new OpenRouterError('AI content generation is not configured. OPENROUTER_API_KEY is missing.', 401, false);
    }

    const { competitorInsights, businessProfile, contextDurationMs } = await loadUserContext(userId, structuredLog);

    structuredLog('OPENROUTER_START', 'Sending request to OpenRouter API');
    timing.openrouterStartAt = new Date();

    let aiResult;
    try {
      const openrouterPromise = generateContentWithAI({
        topic,
        platform,
        tone: tone || 'Professional',
        audience,
        objective: objective || 'engagement',
        competitorInsights,
        businessProfile,
        requestId,
      }, {
        requestId,
        timeout: DEFAULT_OPENROUTER_TIMEOUT_MS,
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new OpenRouterError('OpenRouter API request timed out.', 504, true)), DEFAULT_OPENROUTER_TIMEOUT_MS)
      );

      aiResult = await Promise.race([openrouterPromise, timeoutPromise]);
      structuredLog('OPENROUTER_RESPONSE', 'OpenRouter API response received');
    } catch (err) {
      timing.openrouterEndAt = new Date();
      timing.openrouterDurationMs = Date.now() - timing.openrouterStartAt;

      structuredLog('OPENROUTER_ERROR', `OpenRouter AI failed: ${err.message}`);

      if (err instanceof OpenRouterError) {
        throw err;
      }
      throw new OpenRouterError(`OpenRouter AI request failed: ${err.message}`, 502, true);
    }

    timing.openrouterEndAt = new Date();
    timing.openrouterDurationMs = Date.now() - timing.openrouterStartAt;
    structuredLog('OPENROUTER_RESPONSE', `OpenRouter AI response processed (${timing.openrouterDurationMs}ms)`);

    if (!aiResult) {
      const err = new OpenRouterError('OpenRouter AI returned no response content. Please try again.', 502, true);
      structuredLog('OPENROUTER_ERROR', 'OpenRouter AI returned no response content');
      throw err;
    }

    let validatedResult;
    try {
      validatedResult = validateOpenRouterResponse(aiResult, topic);
      structuredLog('VALIDATION', 'OpenRouter AI response validated successfully');
    } catch (err) {
      structuredLog('VALIDATION_ERROR', `Response validation failed: ${err.message}`);

      if (err instanceof OpenRouterError) {
        throw err;
      }
      throw new OpenRouterError('AI content generation returned invalid content.', 502, true);
    }

    const { variations, engagementScore } = validatedResult;

    const normalizedVariations = variations.map((variation) => ({
      ...variation,
      hashtags: normalizeHashtags(variation.hashtags),
      imagePrompt: buildImagePrompt(variation.imagePrompt, topic, platform),
    }));

    const newContent = await saveContentToDb(userId, platform, topic, tone || 'Professional', objective || 'engagement', normalizedVariations, engagementScore, structuredLog, timing);

    try {
      await incrementUsage(userId, 'aiContentGenerations');
    } catch (incErr) {
      console.error('[Content] Usage increment error:', incErr.message);
    }

    try {
      await createNotification({
        userId,
        title: 'Content Generated',
        message: `Your ${platform} content about "${topic}" has been generated successfully.`,
        type: 'content_generation_success',
        link: '/content-generator',
        metadata: { contentId: newContent._id.toString(), platform, topic },
      });
    } catch (notifErr) {
      console.error('[Content] Notification error:', notifErr.message);
    }

    const totalDuration = Date.now() - startTime;
    timing.totalDurationMs = totalDuration;
    structuredLog('COMPLETE', `Total generation duration: ${totalDuration}ms`);

    return {
      contentId: newContent._id,
      variations: normalizedVariations,
      engagementScore,
      caption: normalizedVariations[0]?.caption || '',
      hashtags: normalizeHashtags(normalizedVariations[0]?.hashtags?.length ? normalizedVariations[0].hashtags : []),
      imagePrompt: normalizedVariations[0]?.imagePrompt || '',
      platform,
      objective: objective || 'engagement',
      tone: tone || 'Professional',
      topic,
      timing,
      generationSource: 'openrouter',
      success: true,
    };
  } catch (error) {
    const totalDuration = Date.now() - startTime;
    timing.totalDurationMs = totalDuration;
    structuredLog('ERROR', `Generation failed: ${error.message} (${totalDuration}ms)`);
    throw error;
  }
}

export const generateContent = async (req, res) => {
  const requestId = req.requestId || `req-${Date.now()}`;
  const startTime = Date.now();

  const log = (stage, message) => {
    const elapsed = Date.now() - startTime;
    const entry = `[Content][${requestId}][${stage}] ${message} (+${elapsed}ms)`;
    console.log(entry);
  };

  try {
    log('START', 'Content generation request received');

    const { topic: requestedTopic, audience, tone, platform, includeImage, objective, imageStyle, imageFormat } = req.body;

    if (typeof requestedTopic !== 'string' || !requestedTopic.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a topic.' });
    }

    if (requestedTopic.length > MAX_TOPIC_LENGTH) {
      return res.status(400).json({ success: false, message: 'Topic is too long. Maximum 5000 characters.' });
    }

    if (typeof platform !== 'string' || !['instagram', 'linkedin', 'facebook'].includes(platform)) {
      return res.status(400).json({ success: false, message: 'Invalid platform. Choose LinkedIn, Instagram, or Facebook.' });
    }

    const topic = extractContentSubject(requestedTopic);
    if (!topic || topic.length < 2) {
      return res.status(400).json({ success: false, message: 'Please provide a clear topic or subject.' });
    }

    log('VALIDATION', `Input validated. Topic: "${topic}", Platform: ${platform}`);

    try {
      await checkLimit(req.user.id, 'aiContentGenerations');
    } catch (err) {
      if (err.statusCode === 403) {
        return res.status(403).json({
          success: false,
          message: err.message,
          upgradeRequired: true,
          currentPlan: err.currentPlan,
          limit: err.limit,
          current: err.current,
        });
      }
      throw err;
    }

    if (!isOpenRouterConfigured()) {
      const missing = [];
      if (!process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY.trim().length === 0) missing.push('OPENROUTER_API_KEY');
      log('ERROR', `OpenRouter API not configured. Missing env vars: ${missing.join(', ')}`);
      return res.status(503).json({
        success: false,
        generationSource: 'openrouter',
        message: `AI content generation is not configured. Missing environment variables: ${missing.join(', ')}. Please set them in your Railway dashboard.`,
        missingEnv: missing,
      });
    }

    const userId = req.user.id;
    const inFlightKey = `generate:${userId}`;

    if (IN_FLIGHT_JOBS.has(inFlightKey)) {
      const existingJob = IN_FLIGHT_JOBS.get(inFlightKey);
      log('DUPLICATE', `Duplicate request detected, returning existing job: ${existingJob.jobId}`);
      return res.status(202).json({
        success: false,
        message: 'A content generation request is already in progress for this user.',
        jobId: existingJob.jobId,
        status: existingJob.status,
        duplicate: true,
      });
    }

    const jobId = `job-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    const job = await ContentGenerationJob.create({
      userId,
      jobId,
      status: 'pending',
      request: {
        topic,
        platform,
        tone: tone || 'Professional',
        audience,
        objective: objective || 'engagement',
        includeImage: includeImage || false,
        imageStyle,
        imageFormat,
      },
      requestId,
      timing: {
        startedAt: new Date(),
      },
      maxRetries: 2,
      retryCount: 0,
    });

    IN_FLIGHT_JOBS.set(inFlightKey, job);

    const totalDuration = Date.now() - startTime;
    log('JOB_CREATED', `Job created and queued (${totalDuration}ms)`);

    return res.status(202).json({
      success: true,
      message: 'Content generation job created. Poll job status for results.',
      jobId,
      status: 'pending',
      requestId,
      _generationDurationMs: totalDuration,
    });
  } catch (error) {
    const totalDuration = Date.now() - startTime;
    log('ERROR', `Unhandled error: ${error.message} (${totalDuration}ms)`);

    res.status(500).json({
      success: false,
      generationSource: 'openrouter',
      message: 'AI content generation failed. Please try again.',
    });
  }
};

export const getJobStatus = async (req, res) => {
  const { jobId } = req.params;
  const requestId = req.requestId || `req-${Date.now()}`;

  try {
    const job = await ContentGenerationJob.findOne({ jobId, userId: req.user.id });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: 'Generation job not found.',
      });
    }

    const response = {
      success: true,
      jobId: job.jobId,
      status: job.status,
      requestId,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      retryCount: job.retryCount,
      maxRetries: job.maxRetries,
    };

    if (job.status === 'completed' && job.result) {
      response.result = job.result;
      response.timing = job.timing;
    }

    if (job.status === 'failed' || job.status === 'timeout') {
      response.error = job.error;
    }

    res.json(response);
  } catch (error) {
    console.error('[Content] Job status error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch job status.',
    });
  }
};

export const getContent = async (req, res) => {
  try {
    const { page = 1, limit = 20, platform, status, search, date } = req.query;

    const query = { userId: req.user.id };
    if (platform) query.platform = platform;
    if (status) query.status = status;
    if (search) {
      const safeSearch = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { topic: { $regex: safeSearch, $options: 'i' } },
        { caption: { $regex: safeSearch, $options: 'i' } },
        { hashtags: { $regex: safeSearch, $options: 'i' } },
      ];
    }
    if (date) {
      const now = new Date();
      let since = null;
      if (date === 'today') {
        since = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (date === '7d') {
        since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (date === '30d') {
        since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }
      if (since) query.createdAt = { $gte: since };
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [contentList, total] = await Promise.all([
      Content.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit, 10)),
      Content.countDocuments(query),
    ]);

    const sanitized = contentList.map((item) => {
      const obj = item.toObject();
      return obj;
    });

    res.json({
      content: sanitized,
      total,
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      hasMore: skip + sanitized.length < total,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getContentById = async (req, res) => {
  try {
    const content = await Content.findOne({ _id: req.params.id, userId: req.user.id });
    if (!content) return res.status(404).json({ message: 'Content not found' });

    const obj = content.toObject();
    res.json(obj);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateContent = async (req, res) => {
  try {
    const {
      caption, topic, hashtags, imageUrl, contentType, objective, tone, platform, status,
    } = req.body;

    const content = await Content.findOne({ _id: req.params.id, userId: req.user.id });
    if (!content) return res.status(404).json({ message: 'Content not found' });

    const updateFields = {};
    if (caption !== undefined) updateFields.caption = caption;
    if (topic !== undefined) updateFields.topic = topic;
    if (hashtags !== undefined) updateFields.hashtags = normalizeHashtags(hashtags);
    if (imageUrl !== undefined) updateFields.imageUrl = imageUrl;
    if (contentType !== undefined) updateFields.contentType = contentType;
    if (objective !== undefined) updateFields.objective = objective;
    if (tone !== undefined) updateFields.tone = tone;
    if (platform !== undefined) updateFields.platform = platform;
    if (status !== undefined) updateFields.status = status;

    const updated = await Content.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: updateFields },
      { new: true, runValidators: true }
    );

    const obj = updated.toObject();
    res.json(obj);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteContent = async (req, res) => {
  try {
    const content = await Content.findOne({ _id: req.params.id, userId: req.user.id });
    if (!content) return res.status(404).json({ message: 'Content not found' });
    await content.deleteOne();
    res.json({ id: req.params.id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createContent = async (req, res) => {
  try {
    const {
      caption, topic, hashtags, imageUrl, contentType, objective, tone, platform, status, variations, engagementScore,
    } = req.body;

    if (!caption || !platform) {
      return res.status(400).json({ message: 'Caption and platform are required' });
    }

    const created = await Content.create({
      userId: req.user.id,
      platform,
      caption,
      topic: topic || '',
      hashtags: normalizeHashtags(hashtags),
      imageUrl: imageUrl || '',
      contentType: contentType || 'post',
      objective: objective || 'engagement',
      tone: tone || 'Professional',
      status: status || 'draft',
      variations: Array.isArray(variations) ? variations : [],
      engagementScore: engagementScore || {
        overall: 0, hook: 0, value: 0, clarity: 0, emotionalAppeal: 0, cta: 0, audienceRelevance: 0, explanation: '',
      },
    });

    const obj = created.toObject();
    res.status(201).json(obj);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getContentIdeas = async (req, res) => {
  try {
    const { platform, category } = req.body;

    if (!isCloudflareConfigured) {
      const missing = [];
      if (!process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CLOUDFLARE_ACCOUNT_ID === 'your_cloudflare_account_id') missing.push('CLOUDFLARE_ACCOUNT_ID');
      if (!process.env.CLOUDFLARE_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN === 'your_cloudflare_api_token') missing.push('CLOUDFLARE_API_TOKEN');
      return res.status(503).json({
        message: `AI content ideas service is not configured. Missing environment variables: ${missing.join(', ')}. Please set them in your Railway dashboard.`,
        missingEnv: missing,
      });
    }

    let businessProfile = null;
    try {
      businessProfile = await BusinessProfile.findOne({ userId: req.user.id });
    } catch (err) {}

    let competitorData = [];
    try {
      const competitors = await Competitor.find({ userId: req.user.id });
      const compIds = competitors.map((c) => c._id);
      const posts = await Post.find({ competitorId: { $in: compIds } }).sort({ postDate: -1 }).limit(20);

      competitorData = competitors.map((comp) => {
        const compPosts = posts.filter((p) => p.competitorId.toString() === comp._id.toString());
        return {
          name: comp.name || comp.username,
          strengths: compPosts.length > 0
            ? [`Avg engagement: ${(compPosts.reduce((s, p) => s + p.engagementRate, 0) / compPosts.length).toFixed(1)}%`]
            : [],
          themes: compPosts.slice(0, 5).map((p) => (p.caption || '').substring(0, 50)),
        };
      });
    } catch (err) {}

    let ideas = null;

    try {
      const aiResult = await generateContentIdeas({
        industry: businessProfile?.industry || 'business',
        competitors: competitorData,
        goals: businessProfile?.goals || ['engagement', 'awareness'],
        platform: platform || 'social media',
      });
      if (aiResult?.ideas) ideas = aiResult;
    } catch (err) {
      console.error('[Content Ideas] AI error:', err.message);
    }

    if (!ideas) {
      return res.status(502).json({ message: 'Failed to generate content ideas. Please try again.' });
    }

    res.json(ideas);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getContentCalendar = async (req, res) => {
  try {
    const { platform } = req.body;

    if (!isCloudflareConfigured) {
      const missing = [];
      if (!process.env.CLOUDFLARE_ACCOUNT_ID || process.env.CLOUDFLARE_ACCOUNT_ID === 'your_cloudflare_account_id') missing.push('CLOUDFLARE_ACCOUNT_ID');
      if (!process.env.CLOUDFLARE_API_TOKEN || process.env.CLOUDFLARE_API_TOKEN === 'your_cloudflare_api_token') missing.push('CLOUDFLARE_API_TOKEN');
      return res.status(503).json({
        message: `AI content calendar service is not configured. Missing environment variables: ${missing.join(', ')}. Please set them in your Railway dashboard.`,
        missingEnv: missing,
      });
    }

    let businessProfile = null;
    try {
      businessProfile = await BusinessProfile.findOne({ userId: req.user.id });
    } catch (err) {}

    let competitorInsights = null;
    try {
      const competitors = await Competitor.find({ userId: req.user.id });
      if (competitors.length > 0) {
        const posts = await Post.find({ competitorId: { $in: competitors.map((c) => c._id) } }).sort({ postDate: -1 }).limit(15);
        competitorInsights = {
          avgPostsPerWeek: Math.round(posts.length / 2),
          topContentTypes: [...new Set(posts.map((p) => p.contentType))],
          engagementRange: `${Math.min(...posts.map((p) => p.engagementRate)).toFixed(1)}% - ${Math.max(...posts.map((p) => p.engagementRate)).toFixed(1)}%`,
        };
      }
    } catch (err) {}

    let contentPerformance = null;
    try {
      const contents = await Content.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(20);
      if (contents.length > 0) {
        contentPerformance = {
          totalContent: contents.length,
          platforms: [...new Set(contents.map((c) => c.platform))],
          avgEngagementScore: Math.round(contents.reduce((s, c) => s + (c.engagementScore?.overall || 0), 0) / contents.length),
        };
      }
    } catch (err) {}

    let calendar = null;

    try {
      const aiResult = await generateContentCalendar({
        businessProfile,
        competitorInsights,
        contentPerformance,
        platform: platform || 'multi-platform',
      });
      if (aiResult?.calendar) calendar = aiResult;
    } catch (err) {
      console.error('[Calendar] AI error:', err.message);
    }

    if (!calendar) {
      return res.status(502).json({ message: 'Failed to generate content calendar. Please try again.' });
    }

    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - now.getDay() + 1);

    const ContentCalendar = (await import('../models/ContentCalendar.js')).default;
    const saved = await ContentCalendar.create({
      userId: req.user.id,
      weekStarting: monday,
      entries: calendar.calendar,
    });

    res.json(saved);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export { runGeneration, IN_FLIGHT_JOBS };
