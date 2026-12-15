import PlatformSettings from '../../models/PlatformSettings.js';
import AdminAuditLog from '../../models/AdminAuditLog.js';
import { logAdminAction } from '../../middleware/adminMiddleware.js';

const SENSITIVE_KEYS = ['gemini_api_key', 'apify_api_token', 'cloudflare_api_token', 'facebook_client_secret', 'linkedin_client_secret', 'jwt_secret'];

export const getSettings = async (req, res) => {
  try {
    const { category } = req.query;
    const filter = category ? { category } : {};
    const settings = await PlatformSettings.find(filter).sort({ category: 1, key: 1 }).lean();

    const sanitized = settings.map(s => ({
      ...s,
      value: s.isSensitive && SENSITIVE_KEYS.includes(s.key) ? '***HIDDEN***' : s.value,
    }));

    res.json({ settings: sanitized });
  } catch (error) {
    console.error('[Admin Settings] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const updateSetting = async (req, res) => {
  try {
    const { key } = req.params;
    const { value, category } = req.body;

    if (value === undefined) {
      return res.status(400).json({ message: 'Value is required' });
    }

    const setting = await PlatformSettings.findOneAndUpdate(
      { key },
      { value, category: category || 'general', updatedBy: req.user.id, updatedAt: new Date() },
      { upsert: true, new: true }
    );

    await logAdminAction(req.user.id, 'update_setting', 'PlatformSettings', setting._id, {
      key,
      category,
      isSensitive: setting.isSensitive || false,
    }, true);

    const responseValue = setting.isSensitive && SENSITIVE_KEYS.includes(key) ? '***HIDDEN***' : value;

    res.json({ message: 'Setting updated', setting: { ...setting.toObject(), value: responseValue } });
  } catch (error) {
    console.error('[Admin Update Setting] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const deleteSetting = async (req, res) => {
  try {
    const { key } = req.params;
    const setting = await PlatformSettings.findOneAndDelete({ key });
    if (!setting) return res.status(404).json({ message: 'Setting not found' });

    await logAdminAction(req.user.id, 'delete_setting', 'PlatformSettings', setting._id, { key }, true);

    res.json({ message: 'Setting deleted' });
  } catch (error) {
    console.error('[Admin Delete Setting] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getFeatureFlags = async (req, res) => {
  try {
    const flags = await PlatformSettings.find({ category: 'feature_flags' }).lean();
    const flagMap = {};
    flags.forEach(f => { flagMap[f.key] = f.value; });

    const defaults = {
      ai_content_generation: true,
      ai_image_generation: true,
      competitor_analysis: true,
      social_publishing: true,
      user_registration: true,
      maintenance_mode: false,
    };

    res.json({ flags: { ...defaults, ...flagMap } });
  } catch (error) {
    console.error('[Admin Feature Flags] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const updateFeatureFlag = async (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;

    if (typeof value !== 'boolean') {
      return res.status(400).json({ message: 'Value must be boolean' });
    }

    const setting = await PlatformSettings.findOneAndUpdate(
      { key, category: 'feature_flags' },
      { value, updatedBy: req.user.id, updatedAt: new Date() },
      { upsert: true, new: true }
    );

    await logAdminAction(req.user.id, 'update_feature_flag', 'PlatformSettings', setting._id, {
      key,
      value,
    }, true);

    res.json({ message: 'Feature flag updated', key, value });
  } catch (error) {
    console.error('[Admin Update Feature Flag] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
