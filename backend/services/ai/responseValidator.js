export function parseJsonResponse(text) {
  if (typeof text !== 'string' || !text.trim()) return null;

  const withoutFence = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const candidates = [withoutFence];
  const firstObject = withoutFence.indexOf('{');
  const firstArray = withoutFence.indexOf('[');
  const starts = [firstObject, firstArray].filter((index) => index >= 0);
  if (starts.length > 0) {
    const start = Math.min(...starts);
    const end = Math.max(
      withoutFence.lastIndexOf('}'),
      withoutFence.lastIndexOf(']'),
    );
    if (end > start) candidates.push(withoutFence.slice(start, end + 1));
  }

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch {}
  }

  let repaired = withoutFence;
  repaired = repaired.replace(/([{,]\s*)(\w+)(\s*:)/g, '$1"$2"$3');
  repaired = repaired.replace(/: ([^",{}[\]\s][^",{}\]\n]*)/g, ': "$1"');
  try {
    return JSON.parse(repaired);
  } catch {}

  return null;
}

export function validateContentGenerationResponse(parsed, topic) {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Cloudflare AI returned an invalid response structure.');
  }

  const { variations, engagementScore } = parsed;

  if (!Array.isArray(variations) || variations.length === 0) {
    throw new Error('Cloudflare AI returned no content variations.');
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

    if (
      captionLower.includes("here's a practical idea about") ||
      captionLower.includes('here is a practical idea about') ||
      captionLower.includes('before choosing or trying something related to') ||
      (captionLower.includes("what's your experience with") &&
        captionLower.includes(topicLower.split(' ').slice(0, 3).join(' ')))
    ) {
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
    throw new Error('Cloudflare AI returned no valid content variations after validation.');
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

export function normalizeHashtags(hashtags) {
  if (!Array.isArray(hashtags)) return [];
  return [...new Set(
    hashtags
      .map((tag) => String(tag).trim().replace(/^#+/, '').replace(/[^a-zA-Z0-9_]/g, ''))
      .filter(Boolean)
      .map((tag) => `#${tag}`)
  )];
}
