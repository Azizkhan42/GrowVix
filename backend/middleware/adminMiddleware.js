import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AdminAuditLog from '../models/AdminAuditLog.js';

export const adminProtect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return res.status(401).json({ message: 'Not authorized, user not found' });
      }

      if (user.role !== 'admin') {
        return res.status(403).json({ message: 'Admin access required' });
      }

      req.user = user;
      return next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

export const logAdminAction = async (adminId, action, targetType, targetId, metadata = {}, success = true) => {
  try {
    await AdminAuditLog.create({
      adminId,
      action,
      targetType,
      targetId: targetId || null,
      metadata,
      success,
      createdAt: new Date(),
    });
  } catch (error) {
    console.error('[AuditLog] Failed to write audit entry:', error.message);
  }
};
