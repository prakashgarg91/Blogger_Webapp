const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const imageAutomationService = require('../services/imageAutomationService');
const ImageMetadata = require('../models/ImageMetadata');
const ImageAnalytics = require('../models/ImageAnalytics');
const auditLogger = require('../services/auditLogger');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/images');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

/**
 * POST /api/images/search
 * Search for stock photos by keywords
 */
router.post('/search', async (req, res) => {
  try {
    const {
      query,
      count = 12,
      orientation = 'landscape',
      category = 'all',
      color = 'all',
      minWidth = 1200,
      minHeight = 800,
      sources = ['unsplash', 'pexels', 'pixabay']
    } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    const results = await imageAutomationService.searchStockPhotos(query.trim(), {
      count: parseInt(count),
      orientation,
      category,
      color,
      minWidth: parseInt(minWidth),
      minHeight: parseInt(minHeight),
      sources
    });

    // Log search analytics
    await ImageAnalytics.create({
      userId: req.user?.id || 'anonymous',
      action: 'search',
      query: query.trim(),
      resultCount: results.length,
      sources,
      metadata: {
        orientation,
        category,
        color,
        minWidth,
        minHeight
      }
    });

    await auditLogger.log({
      userId: req.user?.id || 'anonymous',
      action: 'IMAGE_SEARCH',
      details: {
        query: query.trim(),
        resultCount: results.length,
        sources
      }
    });

    res.json({
      success: true,
      data: {
        query: query.trim(),
        results,
        total: results.length,
        sources
      }
    });
  } catch (error) {
    console.error('Image search error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to search images'
    });
  }
});

/**
 * POST /api/images/generate
 * Generate AI images from text prompts
 */
router.post('/generate', async (req, res) => {
  try {
    const {
      prompt,
      size = '1792x1024',
      quality = 'hd',
      style = 'natural',
      n = 1
    } = req.body;

    if (!prompt || prompt.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Image prompt is required'
      });
    }

    if (prompt.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        error: 'Prompt must be less than 1000 characters'
      });
    }

    const result = await imageAutomationService.generateAIImage(prompt.trim(), {
      size,
      quality,
      style,
      n: parseInt(n)
    });

    // Save image metadata to database
    const imageMetadata = await ImageMetadata.create({
      imageId: result.id,
      source: result.source,
      originalUrl: result.url,
      width: result.width,
      height: result.height,
      format: 'png', // DALL-E generates PNG
      altText: result.alt,
      description: result.description,
      tags: result.tags,
      author: result.author,
      license: result.license,
      generationData: {
        prompt: result.prompt,
        revisedPrompt: result.revisedPrompt,
        size,
        quality,
        style
      },
      userId: req.user?.id || 'anonymous'
    });

    // Log generation analytics
    await ImageAnalytics.create({
      userId: req.user?.id || 'anonymous',
      action: 'generate',
      query: prompt.trim(),
      resultCount: 1,
      sources: ['dall-e-3'],
      metadata: {
        size,
        quality,
        style,
        imageId: result.id
      }
    });

    await auditLogger.log({
      userId: req.user?.id || 'anonymous',
      action: 'AI_IMAGE_GENERATION',
      details: {
        prompt: prompt.trim(),
        imageId: result.id,
        size,
        quality,
        style
      }
    });

    res.json({
      success: true,
      data: {
        ...result,
        metadata: imageMetadata
      }
    });
  } catch (error) {
    console.error('AI image generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate AI image'
    });
  }
});

/**
 * POST /api/images/optimize
 * Optimize images (resize, compress, convert)
 */
router.post('/optimize', upload.single('image'), async (req, res) => {
  try {
    const {
      width,
      height,
      quality = 85,
      format = 'webp',
      progressive = true,
      removeMetadata = true,
      imageUrl
    } = req.body;

    let targetUrl;
    
    if (req.file) {
      // Use uploaded file
      targetUrl = `file://${req.file.path}`;
    } else if (imageUrl) {
      // Use provided URL
      targetUrl = imageUrl;
    } else {
      return res.status(400).json({
        success: false,
        error: 'Either upload an image file or provide an image URL'
      });
    }

    const result = await imageAutomationService.optimizeImage(targetUrl, {
      width: width ? parseInt(width) : undefined,
      height: height ? parseInt(height) : undefined,
      quality: parseInt(quality),
      format,
      progressive: progressive === 'true',
      removeMetadata: removeMetadata === 'true'
    });

    // Save optimization metadata
    const imageMetadata = await ImageMetadata.create({
      imageId: result.id,
      source: 'optimized',
      originalUrl: targetUrl,
      optimizedPath: result.optimizedPath,
      width: result.width,
      height: result.height,
      format: result.format,
      optimization: {
        originalSize: result.originalSize,
        optimizedSize: result.optimizedSize,
        compressionRatio: result.compressionRatio,
        savings: result.savings
      },
      userId: req.user?.id || 'anonymous'
    });

    // Log optimization analytics
    await ImageAnalytics.create({
      userId: req.user?.id || 'anonymous',
      action: 'optimize',
      resultCount: 1,
      metadata: {
        originalSize: result.originalSize,
        optimizedSize: result.optimizedSize,
        compressionRatio: result.compressionRatio,
        format,
        imageId: result.id
      }
    });

    await auditLogger.log({
      userId: req.user?.id || 'anonymous',
      action: 'IMAGE_OPTIMIZATION',
      details: {
        imageId: result.id,
        originalSize: result.originalSize,
        optimizedSize: result.optimizedSize,
        compressionRatio: result.compressionRatio,
        format
      }
    });

    // Clean up uploaded file if it was temporary
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (error) {
        console.warn('Failed to clean up uploaded file:', error.message);
      }
    }

    res.json({
      success: true,
      data: {
        ...result,
        metadata: imageMetadata
      }
    });
  } catch (error) {
    console.error('Image optimization error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to optimize image'
    });
  }
});

/**
 * POST /api/images/analyze
 * Analyze images and generate alt-text
 */
router.post('/analyze', async (req, res) => {
  try {
    const { imageUrl } = req.body;

    if (!imageUrl) {
      return res.status(400).json({
        success: false,
        error: 'Image URL is required'
      });
    }

    const analysis = await imageAutomationService.analyzeImageContent(imageUrl);

    // Save analysis results
    const imageMetadata = await ImageMetadata.findOneAndUpdate(
      { originalUrl: imageUrl },
      {
        $set: {
          altText: analysis.altText,
          analysisData: {
            labels: analysis.labels,
            detectedText: analysis.detectedText,
            objects: analysis.objects,
            dominantColors: analysis.dominantColors,
            safeSearch: analysis.safeSearch,
            seoRecommendations: analysis.seoRecommendations,
            analyzedAt: new Date()
          }
        }
      },
      { new: true, upsert: true }
    );

    // Log analysis analytics
    await ImageAnalytics.create({
      userId: req.user?.id || 'anonymous',
      action: 'analyze',
      resultCount: 1,
      metadata: {
        imageUrl,
        labelsDetected: analysis.labels.length,
        objectsDetected: analysis.objects.length,
        textDetected: analysis.detectedText.length > 0,
        isSafe: analysis.safeSearch.isSafe
      }
    });

    await auditLogger.log({
      userId: req.user?.id || 'anonymous',
      action: 'IMAGE_ANALYSIS',
      details: {
        imageUrl,
        altTextGenerated: analysis.altText,
        labelsDetected: analysis.labels.length,
        isSafe: analysis.safeSearch.isSafe
      }
    });

    res.json({
      success: true,
      data: {
        analysis,
        metadata: imageMetadata
      }
    });
  } catch (error) {
    console.error('Image analysis error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to analyze image'
    });
  }
});

/**
 * POST /api/images/suggest
 * Get image suggestions for blog content
 */
router.post('/suggest', async (req, res) => {
  try {
    const {
      content,
      maxSuggestions = 5,
      includeGenerated = true,
      preferredSources = ['unsplash', 'pexels'],
      imageTypes = ['hero', 'inline', 'thumbnail']
    } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Blog content is required'
      });
    }

    if (content.trim().length < 100) {
      return res.status(400).json({
        success: false,
        error: 'Content must be at least 100 characters long for meaningful suggestions'
      });
    }

    const suggestions = await imageAutomationService.getImageSuggestions(content.trim(), {
      maxSuggestions: parseInt(maxSuggestions),
      includeGenerated: includeGenerated === true || includeGenerated === 'true',
      preferredSources,
      imageTypes
    });

    // Log suggestion analytics
    await ImageAnalytics.create({
      userId: req.user?.id || 'anonymous',
      action: 'suggest',
      query: suggestions.analysis.keywords.slice(0, 3).join(', '),
      resultCount: Object.values(suggestions.suggestions).flat().length,
      sources: preferredSources,
      metadata: {
        contentLength: content.trim().length,
        keywords: suggestions.analysis.keywords,
        topics: suggestions.analysis.topics,
        imageTypes,
        includeGenerated
      }
    });

    await auditLogger.log({
      userId: req.user?.id || 'anonymous',
      action: 'IMAGE_SUGGESTIONS',
      details: {
        contentLength: content.trim().length,
        suggestionsGenerated: Object.values(suggestions.suggestions).flat().length,
        topics: suggestions.analysis.topics,
        imageTypes
      }
    });

    res.json({
      success: true,
      data: suggestions
    });
  } catch (error) {
    console.error('Image suggestion error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to generate image suggestions'
    });
  }
});

/**
 * GET /api/images/analytics
 * Get image usage analytics
 */
router.get('/analytics', async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      userId,
      action,
      limit = 100,
      page = 1
    } = req.query;

    const filter = {};
    
    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    if (userId) filter.userId = userId;
    if (action) filter.action = action;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [analytics, total] = await Promise.all([
      ImageAnalytics.find(filter)
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .skip(skip),
      ImageAnalytics.countDocuments(filter)
    ]);

    // Aggregate statistics
    const stats = await ImageAnalytics.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 },
          totalResults: { $sum: '$resultCount' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        analytics,
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / parseInt(limit)),
          count: analytics.length,
          totalRecords: total
        },
        statistics: stats
      }
    });
  } catch (error) {
    console.error('Analytics retrieval error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to retrieve analytics'
    });
  }
});

/**
 * GET /api/images/metadata/:imageId
 * Get metadata for a specific image
 */
router.get('/metadata/:imageId', async (req, res) => {
  try {
    const { imageId } = req.params;

    const metadata = await ImageMetadata.findOne({ imageId });

    if (!metadata) {
      return res.status(404).json({
        success: false,
        error: 'Image metadata not found'
      });
    }

    res.json({
      success: true,
      data: metadata
    });
  } catch (error) {
    console.error('Metadata retrieval error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to retrieve image metadata'
    });
  }
});

/**
 * DELETE /api/images/:imageId
 * Delete image and its metadata
 */
router.delete('/:imageId', async (req, res) => {
  try {
    const { imageId } = req.params;

    const metadata = await ImageMetadata.findOne({ imageId });

    if (!metadata) {
      return res.status(404).json({
        success: false,
        error: 'Image not found'
      });
    }

    // Delete physical file if it exists
    if (metadata.optimizedPath) {
      try {
        await fs.unlink(metadata.optimizedPath);
      } catch (error) {
        console.warn('Failed to delete physical file:', error.message);
      }
    }

    // Delete metadata
    await ImageMetadata.deleteOne({ imageId });

    await auditLogger.log({
      userId: req.user?.id || 'anonymous',
      action: 'IMAGE_DELETION',
      details: {
        imageId,
        source: metadata.source
      }
    });

    res.json({
      success: true,
      message: 'Image deleted successfully'
    });
  } catch (error) {
    console.error('Image deletion error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to delete image'
    });
  }
});

/**
 * GET /api/images/health
 * Health check for image automation service
 */
router.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        unsplash: !!process.env.UNSPLASH_ACCESS_KEY,
        pexels: !!process.env.PEXELS_API_KEY,
        pixabay: !!process.env.PIXABAY_API_KEY,
        openai: !!process.env.OPENAI_API_KEY,
        googleVision: !!(process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_API_KEY)
      }
    };

    // Check if cache directories exist
    const cacheStatus = {
      imagesCache: false,
      optimizedCache: false
    };

    try {
      await fs.access(path.join(__dirname, '../../cache/images'));
      cacheStatus.imagesCache = true;
    } catch (error) {
      console.warn('Images cache directory not accessible');
    }

    try {
      await fs.access(path.join(__dirname, '../../cache/optimized'));
      cacheStatus.optimizedCache = true;
    } catch (error) {
      console.warn('Optimized cache directory not accessible');
    }

    health.cache = cacheStatus;

    // Count recent analytics
    const recentAnalytics = await ImageAnalytics.countDocuments({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    });

    health.usage = {
      last24Hours: recentAnalytics
    };

    res.json({
      success: true,
      data: health
    });
  } catch (error) {
    console.error('Health check error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Health check failed'
    });
  }
});

module.exports = router;