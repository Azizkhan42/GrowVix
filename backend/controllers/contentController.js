import Content from '../models/Content.js';
import Competitor from '../models/Competitor.js';
import Post from '../models/Post.js';
import BusinessProfile from '../models/BusinessProfile.js';
import { generateContentWithAI, generateContentIdeas, generateContentCalendar, isGeminiConfigured, GeminiError } from '../services/aiService.js';
import { createNotification } from '../services/notificationService.js';
import { checkLimit, incrementUsage } from '../middleware/subscriptionMiddleware.js';

const MAX_TOPIC_LENGTH = 5000;
const TOPIC_STRIP_PATTERNS = [
  /^(?:please\s+)?(?:can you\s+)?(?:provide|write|create|make|give)\s+(?:me\s+)?(?:(?:some|a)\s+)?(?:social media\s+)?(?:content|post|caption|copy)\s+(?:about|on|for|related to|regarding|concerning|with|to)\s*/i,
  /\s+for\s+(?:my\s+)?(?:facebook|instagram|linkedin|tiktok)\s+audience\b.*$/i,
  /\s+in a way that\b.*$/i,
  /[.!?]+$/,
];

export function extractContentSubject(request) {
  let cleaned = request.trim();

  for (const pattern of TOPIC_STRIP_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }

  return cleaned.trim();
}

function validateGeminiResponse(parsed, topic) {
  if (!parsed || typeof parsed !== 'object') {
    throw new GeminiError('Gemini returned an invalid response structure.', 502, true);
  }

  const { variations, engagementScore } = parsed;

  if (!Array.isArray(variations) || variations.length === 0) {
    throw new GeminiError('Gemini returned no content variations.', 502, true);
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

    if (captionLower.includes('here\'s a practical idea about') ||
        captionLower.includes('here is a practical idea about') ||
        captionLower.includes('before choosing or trying something related to') ||
        captionLower.includes('what\'s your experience with') &&
        captionLower.includes(topicLower.split(' ').slice(0, 3).join(' '))) {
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
    throw new GeminiError('Gemini returned no valid content variations after validation.', 502, true);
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

export const generateContent = async (req, res) => {
  const startTime = Date.now();
  const logs = [];

  const log = (stage, message) => {
    const elapsed = Date.now() - startTime;
    const entry = `[Content][${stage}] ${message} (+${elapsed}ms)`;
    logs.push(entry);
    console.log(entry);
  };

  try {
    log('START', 'Content generation request received');

    const { topic: requestedTopic, audience, tone, platform, includeImage, objective } = req.body;

    if (typeof requestedTopic !== 'string' || !requestedTopic.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a topic.' });
    }

    if (requestedTopic.length > MAX_TOPIC_LENGTH) {
      return res.status(400).json({ success: false, message: 'Topic is too long. Maximum 500 characters.' });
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

    if (!isGeminiConfigured()) {
      log('ERROR', 'Gemini API key is not configured');
      return res.status(503).json({
        success: false,
        generationSource: 'gemini',
        message: 'AI content generation is not configured. Please contact support.',
      });
    }

    let competitorInsights = null;
    let businessProfile = null;

    try {
      [competitorInsights, businessProfile] = await Promise.all([
        (async () => {
          try {
            const competitors = await Competitor.find({ userId: req.user.id });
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
            return await BusinessProfile.findOne({ userId: req.user.id });
          } catch (err) {
            console.error('[Content] Business profile error:', err.message);
            return null;
          }
        })(),
      ]);
    } catch (err) {
      console.error('[Content] Context loading error:', err.message);
    }

    log('CONTEXT', 'Competitor insights and business profile loaded');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    let aiResult = null;
    let generationError = null;

    try {
      log('GEMINI_START', 'Sending request to Gemini API');
      aiResult = await generateContentWithAI({
        topic,
        platform,
        tone: tone || 'Professional',
        audience,
        objective: objective || 'engagement',
        competitorInsights,
        businessProfile,
      }, { signal: controller.signal });
      log('GEMINI_RESPONSE', 'Gemini API response received');
    } catch (err) {
      clearTimeout(timeoutId);
      generationError = err;
      log('GEMINI_ERROR', `Gemini API failed: ${err.message}`);

      if (err instanceof GeminiError) {
        let statusCode = 502;
        let userMessage = 'AI content generation is temporarily unavailable. Please try again.';

        if (err.statusCode === 401 || err.statusCode === 403) {
          statusCode = 503;
          userMessage = 'AI service authentication failed. Please contact support.';
        } else if (err.statusCode === 429) {
          statusCode = 429;
          userMessage = 'AI service rate limit exceeded. Please try again later.';
        } else if (err.statusCode === 503) {
          statusCode = 503;
          userMessage = 'AI service is temporarily unavailable. Please try again later.';
        } else if (err.statusCode === 504) {
          statusCode = 504;
          userMessage = 'AI content generation timed out. Please try again.';
        } else if (err.statusCode === 502) {
          statusCode = 502;
          userMessage = 'AI content generation failed. Please try again.';
        }

        return res.status(statusCode).json({
          success: false,
          generationSource: 'gemini',
          message: userMessage,
        });
      }

      return res.status(500).json({
        success: false,
        generationSource: 'gemini',
        message: 'AI content generation failed. Please try again.',
      });
    }

    clearTimeout(timeoutId);

    let validatedResult;
    try {
      validatedResult = validateGeminiResponse(aiResult, topic);
      log('VALIDATION', 'Gemini response validated successfully');
    } catch (err) {
      log('VALIDATION_ERROR', `Response validation failed: ${err.message}`);

      if (err instanceof GeminiError) {
        let statusCode = 502;
        let userMessage = 'AI content generation failed. Please try again.';

        if (err.statusCode === 429) {
          statusCode = 429;
          userMessage = 'AI service rate limit exceeded. Please try again later.';
        } else if (err.statusCode === 503) {
          statusCode = 503;
          userMessage = 'AI service is temporarily unavailable. Please try again later.';
        }

        return res.status(statusCode).json({
          success: false,
          generationSource: 'gemini',
          message: userMessage,
        });
      }

      return res.status(502).json({
        success: false,
        generationSource: 'gemini',
        message: 'AI content generation returned invalid content. Please try again.',
      });
    }

    const { variations, engagementScore } = validatedResult;

    const normalizedVariations = variations.map((variation) => ({
      ...variation,
      hashtags: normalizeHashtags(variation.hashtags),
      imagePrompt: buildImagePrompt(variation.imagePrompt, topic, platform),
    }));

    const selectedVariation = normalizedVariations[0];

    log('DB_START', 'Saving content to database');

    const newContent = await Content.create({
      userId: req.user.id,
      platform,
      caption: selectedVariation.caption,
      hashtags: normalizeHashtags(selectedVariation.hashtags?.length ? selectedVariation.hashtags : []),
      imageUrl: '',
      contentType: 'post',
      objective: objective || 'engagement',
      tone: tone || 'Professional',
      topic,
      variations: normalizedVariations,
      engagementScore: engagementScore || {
        overall: 70, hook: 70, value: 70, clarity: 70, emotionalAppeal: 70, cta: 70, audienceRelevance: 70, explanation: 'AI-generated engagement score.',
      },
      status: 'draft',
    });

    log('DB_SAVE', 'Content saved to database');

    try {
      await incrementUsage(req.user.id, 'aiContentGenerations');
    } catch (incErr) {
      console.error('[Content] Usage increment error:', incErr.message);
    }

    try {
      await createNotification({
        userId: req.user.id,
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
    log('COMPLETE', `Total generation duration: ${totalDuration}ms`);

    res.status(201).json({
      ...newContent.toObject(),
      generationSource: 'gemini',
      success: true,
      _generationDurationMs: totalDuration,
    });
  } catch (error) {
    const totalDuration = Date.now() - startTime;
    log('ERROR', `Unhandled error: ${error.message} (${totalDuration}ms)`);

    res.status(500).json({
      success: false,
      generationSource: 'gemini',
      message: 'AI content generation failed. Please try again.',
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
      if (obj.imageUrl && /pollinations/i.test(obj.imageUrl)) {
        obj.imageUrl = '';
      }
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
    if (obj.imageUrl && /pollinations/i.test(obj.imageUrl)) {
      obj.imageUrl = '';
    }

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
    if (obj.imageUrl && /pollinations/i.test(obj.imageUrl)) {
      obj.imageUrl = '';
    }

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
    if (obj.imageUrl && /pollinations/i.test(obj.imageUrl)) {
      obj.imageUrl = '';
    }

    res.status(201).json(obj);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getContentIdeas = async (req, res) => {
  try {
    const { platform, category } = req.body;

    if (!isGeminiConfigured()) {
      return res.status(503).json({ message: 'AI content ideas service is not configured.' });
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

    if (!isGeminiConfigured()) {
      return res.status(503).json({ message: 'AI content calendar service is not configured.' });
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
