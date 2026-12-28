
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import crypto from 'crypto';

import authRoutes from './routes/authRoutes.js';
import competitorRoutes from './routes/competitorRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import contentRoutes from './routes/contentRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import socialRoutes from './routes/socialRoutes.js';
import businessRoutes from './routes/businessRoutes.js';
import intelligenceRoutes from './routes/intelligenceRoutes.js';
import imageRoutes from './routes/imageRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import subscriptionRoutes from './routes/subscriptionRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

import { startWorker } from './worker.js';
import { seedSubscriptionPlans } from './config/planSeeder.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==========================================
// 0. REQUEST ID MIDDLEWARE
// ==========================================

app.use((req, res, next) => {
  const requestId = req.headers['x-request-id'] || `req-${crypto.randomBytes(8).toString('hex')}`;
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);
  next();
});

// ==========================================
// 1. CORS CONFIGURATION
// ==========================================

const allowedOrigins = [
  'https://web-growvix.vercel.app',
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000'
].filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {

    // Allow server-to-server requests (no origin header)
    if (!origin) {
      return callback(null, '*');
    }

    if (allowedOrigins.includes(origin)) {
      console.log(`✅ CORS allowed origin: ${origin}`);
      return callback(null, origin);
    }

    console.error('❌ CORS blocked origin:', origin);
    console.error('   Allowed origins:', allowedOrigins);

    return callback(new Error('Not allowed by CORS: ' + origin));
  },

  credentials: true,

  methods: [
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'OPTIONS'
  ],

  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Request-Id',
    'Cache-Control',
    'Pragma'
  ],

  optionsSuccessStatus: 204
};

// Apply CORS globally
app.use(cors(corsOptions));

// Explicitly handle preflight requests
app.options(/.*/, cors(corsOptions));

// ==========================================
// 2. BODY PARSER
// ==========================================

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded images (Cloudflare-generated images)
app.use('/api/images/serve', express.static(path.resolve('uploads/images')));

// ==========================================
// 3. API ROUTES
// ==========================================

app.use('/api/auth', authRoutes);
app.use('/api/competitors', competitorRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/business', businessRoutes);
app.use('/api/intelligence', intelligenceRoutes);
app.use('/api/images', imageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/admin', adminRoutes);

// ==========================================
// 3b. ROUTE REGISTRATION DIAGNOSTICS
// ==========================================

console.log('📋 Registered API route prefixes:');
console.log('   - /api/auth');
console.log('   - /api/competitors');
console.log('   - /api/ai');
console.log('   - /api/content');
console.log('   - /api/analytics');
console.log('   - /api/social');
console.log('   - /api/business');
console.log('   - /api/intelligence');
console.log('   - /api/images (image generation, quota, styles)');
console.log('   - /api/images/serve (static image files)');
console.log('   - /api/notifications (notification management)');
console.log('   - /api/subscription (subscription plans, usage & management)');
console.log('   - /api/payment (manual payment submission, receipts, settings)');
console.log('   - /api/admin (admin panel - dashboard, users, plans, subscriptions, AI usage, business, content, competitors, social, notifications, support, analytics, settings, audit logs)');

// ==========================================
// 4. HOME ROUTE
// ==========================================

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'GrowVix API is running',
    status: 'Active',
    providers: {
      openrouter: {
        configured: Boolean(process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY.trim().length > 0),
        model: process.env.OPENROUTER_MODEL || 'openrouter/auto',
        usedFor: ['content_generation'],
      },
      cloudflare: {
        configured: Boolean(
          process.env.CLOUDFLARE_ACCOUNT_ID &&
            process.env.CLOUDFLARE_API_TOKEN &&
            process.env.CLOUDFLARE_ACCOUNT_ID !== 'your_cloudflare_account_id' &&
            process.env.CLOUDFLARE_API_TOKEN !== 'your_cloudflare_api_token'
        ),
        textModel: process.env.CLOUDFLARE_TEXT_MODEL || '@cf/zai-org/glm-4.7-flash',
        imageModel: process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b',
        usedFor: ['content_ideas', 'content_calendar', 'recommendations', 'post_analysis', 'competitor_analysis', 'image_generation'],
      },
    },
  });
});

// ==========================================
// 4b. ROUTE DIAGNOSTIC ENDPOINT
// ==========================================

app.get('/api/routes', (req, res) => {
  const routes = [];
  const routerStack = app._router ? app._router.stack : (app.stack || []);

  routerStack.forEach((middleware) => {
    if (middleware.handle && middleware.handle.stack) {
      middleware.handle.stack.forEach((handler) => {
        if (handler.route) {
          const path = handler.route.path;
          const methods = Object.keys(handler.route.methods).join(',').toUpperCase();
          routes.push({ method: methods, path });
        }
      });
    }
  });

  res.json({
    success: true,
    totalRoutes: routes.length,
    routes: routes.sort((a, b) => a.path.localeCompare(b.path))
  });
});

// ==========================================
// 5. 404 HANDLER
// ==========================================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
});

// ==========================================
// 6. GLOBAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {

  console.error('Server Error:', err.stack || err.message);

  if (err.message?.startsWith('Not allowed by CORS')) {
    return res.status(403).json({
      success: false,
      message: 'Origin not allowed by CORS'
    });
  }

  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error:
      process.env.NODE_ENV === 'development'
        ? err.message
        : undefined
  });
});

// ==========================================
// 7. DATABASE & SERVER STARTUP
// ==========================================

const startServer = async () => {
  try {

    await mongoose.connect(process.env.MONGODB_URI);

    console.log('✅ Connected to MongoDB');

    // Seed subscription plans (server-side source of truth)
    await seedSubscriptionPlans();

    // Check OpenRouter AI configuration (required for content generation)
    const openrouterConfigured = process.env.OPENROUTER_API_KEY && process.env.OPENROUTER_API_KEY.trim().length > 0;
    if (openrouterConfigured) {
      console.log('✅ OpenRouter AI is configured');
      console.log(`   Model: ${process.env.OPENROUTER_MODEL || 'openrouter/auto'}`);
    } else {
      console.warn('⚠️  OpenRouter AI is NOT configured. Content generation will return 503.');
      console.warn('   Set OPENROUTER_API_KEY and OPENROUTER_MODEL in your Railway dashboard.');
    }

    // Check Cloudflare AI configuration (required for ideas, calendar, recommendations, images)
    const cfConfigured = process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN &&
      process.env.CLOUDFLARE_ACCOUNT_ID !== 'your_cloudflare_account_id' &&
      process.env.CLOUDFLARE_API_TOKEN !== 'your_cloudflare_api_token';
    if (cfConfigured) {
      console.log('✅ Cloudflare Workers AI is configured');
      console.log(`   Text model: ${process.env.CLOUDFLARE_TEXT_MODEL || '@cf/zai-org/glm-4.7-flash'}`);
      console.log(`   Image model: ${process.env.CLOUDFLARE_IMAGE_MODEL || '@cf/black-forest-labs/flux-2-klein-4b'}`);
    } else {
      console.warn('⚠️  Cloudflare Workers AI is NOT configured. Image and analysis features will return 503.');
      console.warn('   Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in your Railway dashboard.');
    }

    // Start background worker
    startWorker();

    // Start Express server
    app.listen(PORT, '0.0.0.0', () => {

      console.log(`🚀 GrowVix server running on port ${PORT}`);

      console.log('🌐 Allowed frontend origins:');

      allowedOrigins.forEach(origin => {
        console.log(`   - ${origin}`);
      });

    });

  } catch (error) {

    console.error(
      '❌ Server startup failed:',
      error.message
    );

    process.exit(1);
  }
};

startServer();
