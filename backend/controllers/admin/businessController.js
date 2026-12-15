import BusinessProfile from '../../models/BusinessProfile.js';
import User from '../../models/User.js';
import SocialAccount from '../../models/SocialAccount.js';
import AdminAuditLog from '../../models/AdminAuditLog.js';
import { logAdminAction } from '../../middleware/adminMiddleware.js';

export const getBusinesses = async (req, res) => {
  try {
    const { page = 1, limit = 20, search, category } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (search) {
      filter.$or = [
        { businessName: { $regex: search, $options: 'i' } },
        { industry: { $regex: search, $options: 'i' } },
      ];
    }
    if (category) filter.industry = category;

    const [businesses, total] = await Promise.all([
      BusinessProfile.find(filter)
        .populate('userId', 'name email plan role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      BusinessProfile.countDocuments(filter),
    ]);

    res.json({
      businesses,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('[Admin Businesses] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const getBusinessDetails = async (req, res) => {
  try {
    const { businessId } = req.params;
    const business = await BusinessProfile.findById(businessId)
      .populate('userId', 'name email plan role')
      .lean();
    if (!business) return res.status(404).json({ message: 'Business profile not found' });

    const socialAccounts = await SocialAccount.find({ userId: business.userId }).lean();

    res.json({ business, socialAccounts });
  } catch (error) {
    console.error('[Admin Business Details] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const toggleBusinessStatus = async (req, res) => {
  try {
    const { businessId } = req.params;
    const business = await BusinessProfile.findById(businessId);
    if (!business) return res.status(404).json({ message: 'Business profile not found' });

    business.isActive = business.isActive === false ? true : false;
    await business.save();

    await logAdminAction(req.user.id, business.isActive ? 'activate_business' : 'suspend_business', 'BusinessProfile', business._id, {
      businessName: business.businessName,
      ownerId: business.userId,
    }, true);

    res.json({ message: `Business ${business.isActive ? 'activated' : 'suspended'}`, business });
  } catch (error) {
    console.error('[Admin Toggle Business] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const deleteBusiness = async (req, res) => {
  try {
    const { businessId } = req.params;
    const business = await BusinessProfile.findById(businessId);
    if (!business) return res.status(404).json({ message: 'Business profile not found' });

    await SocialAccount.deleteMany({ userId: business.userId });
    await business.deleteOne();

    await logAdminAction(req.user.id, 'delete_business', 'BusinessProfile', businessId, {
      businessName: business.businessName,
      ownerId: business.userId,
    }, true);

    res.json({ message: 'Business profile deleted' });
  } catch (error) {
    console.error('[Admin Delete Business] Error:', error.message);
    res.status(500).json({ message: error.message });
  }
};
