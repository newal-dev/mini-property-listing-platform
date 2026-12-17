require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const multer = require('multer');
const propertyRoutes = require('./routes/propertyRoutes');
const authRoutes = require('./routes/authRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');

const app = express();
const PORT = process.env.PORT || 4000;

// Render sits in front of the app as a proxy; trust it so rate limits see the real client IP.
app.set('trust proxy', 1);
app.use(helmet());

app.use(cors({
  origin: (origin, callback) => {
    // Always allow requests from localhost (dev) or no origin (curl/Postman)
    if (!origin || origin.startsWith('http://localhost:3000')) {
      return callback(null, true);
    }

    // Allow any *.vercel.app domain
    if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin)) {
      return callback(null, true);
    }

    // Otherwise block
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

app.use(express.json({ limit: '100kb' }));

// Slow down password guessing and mass sign-ups: 20 auth requests per 15 minutes per IP.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please wait 15 minutes and try again.' },
});

// General limit for everything else, generous enough for normal browsing.
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down.' },
});

// The API has no web page of its own; point visitors to the useful routes.
app.get('/', (req, res) => {
  res.json({
    name: 'Property Listing API',
    status: 'ok',
    listings: '/api/properties',
    health: '/health',
    website: 'https://mini-property-listing-platform-khnu.vercel.app/',
  });
});

app.get('/health', (req,res)=>{
    res.status(200).json({ status: 'ok' });
});

app.use('/api', apiLimiter);
app.use('/api/properties', propertyRoutes);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/favorites', favoriteRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Turn upload and body errors into clear 400s instead of generic 500s.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller' : err.message;
    return res.status(400).json({ error: message });
  }
  if (err.message === 'Only JPEG, PNG, and WEBP images are allowed' || err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: err.type === 'entity.parse.failed' ? 'Invalid JSON body' : err.message });
  }
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

app.listen(PORT, ()=>{
    console.log(`Server is running on port ${PORT}`);
});
