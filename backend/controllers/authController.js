import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import UserSubscription from '../models/UserSubscription.js';
import { getPlanDefinition, isPaidPlan } from '../config/planDefinitions.js';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please add all fields' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({ name, email, password: hashedPassword });

    if (user) {
      res.status(201).json({
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email });

    if (user && (await bcrypt.compare(password, user.password))) {
      res.json({
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: 'Invalid credentials' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    const user = await User.findById(req.user.id);

    if (!user) return res.status(404).json({ message: 'User not found' });

    if (name) user.name = name;
    if (email) {
      const emailExists = await User.findOne({ email, _id: { $ne: user._id } });
      if (emailExists) return res.status(400).json({ message: 'Email already in use' });
      user.email = email;
    }

    await user.save();
    res.json({
      _id: user.id,
      name: user.name,
      email: user.email
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Please provide current and new password' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) return res.status(400).json({ message: 'Current password is incorrect' });

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updatePlan = async (req, res) => {
  try {
    const { plan } = req.body;
    if (!plan || !['free', 'pro', 'agency'].includes(plan)) {
      return res.status(400).json({ message: 'Invalid subscription plan' });
    }
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const planDef = getPlanDefinition(plan);
    const currentPlan = user.plan || 'free';

    if (currentPlan === plan) {
      return res.json({
        _id: user.id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        message: 'Already on this plan',
      });
    }

    if (isPaidPlan(plan)) {
      // Paid upgrades require manual admin activation (no payment gateway yet).
      let subscription = await UserSubscription.findOne({ userId: user._id });
      if (!subscription) {
        subscription = new UserSubscription({
          userId: user._id,
          planId: plan,
          planName: planDef.name,
          status: 'pending',
          monthlyAmount: planDef.priceMonthly,
          currency: planDef.currency,
          isPaid: true,
          activationRequestedAt: new Date(),
        });
      } else {
        subscription.planId = plan;
        subscription.planName = planDef.name;
        subscription.status = 'pending';
        subscription.monthlyAmount = planDef.priceMonthly;
        subscription.currency = planDef.currency;
        subscription.isPaid = true;
        subscription.activationRequestedAt = new Date();
        subscription.activatedBy = undefined;
        subscription.activatedAt = undefined;
      }
      await subscription.save();

      // user.plan stays unchanged until admin activates.
      return res.json({
        _id: user.id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        requestedPlan: plan,
        status: 'pending',
        message: `Upgrade request to ${planDef.name} submitted. Awaiting admin activation.`,
      });
    }

    // Free plan: immediate switch.
    user.plan = 'free';
    await user.save();

    let subscription = await UserSubscription.findOne({ userId: user._id });
    if (!subscription) {
      subscription = new UserSubscription({
        userId: user._id,
        planId: 'free',
        planName: 'Free',
        status: 'active',
        monthlyAmount: 0,
        currency: 'PKR',
        isPaid: false,
        startDate: new Date(),
        expiryDate: null,
      });
    } else {
      subscription.planId = 'free';
      subscription.planName = 'Free';
      subscription.status = 'active';
      subscription.monthlyAmount = 0;
      subscription.currency = 'PKR';
      subscription.isPaid = false;
      subscription.startDate = new Date();
      subscription.expiryDate = null;
      subscription.cancelledAt = undefined;
    }
    await subscription.save();

    res.json({
      _id: user.id,
      name: user.name,
      email: user.email,
      plan: user.plan,
      status: 'active',
      message: 'Switched to Free plan.',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
