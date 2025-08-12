const axios = require('axios');
const sharp = require('sharp');
const { google } = require('googleapis');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

class ImageAutomationService {
  constructor() {
    this.cacheDir = path.join(__dirname, '../../cache/images');
    this.optimizedDir = path.join(__dirname, '../../cache/optimized');
    
    // Initialize Google Vision API
    this.vision = google.vision({
      version: 'v1',
      auth: process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.GOOGLE_API_KEY
    });

    // API keys and configurations
    this.apis = {
      unsplash: {
        baseUrl: 'https://api.unsplash.com',
        headers: {
          'Authorization': `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}`
        }
      },
      pexels: {
        baseUrl: 'https://api.pexels.com/v1',
        headers: {
          'Authorization': process.env.PEXELS_API_KEY
        }
      },
      pixabay: {
        baseUrl: 'https://pixabay.com/api',
        key: process.env.PIXABAY_API_KEY
      },
      openai: {
        baseUrl: 'https://api.openai.com/v1',
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    };

    this.ensureCacheDirectories();
  }

  async ensureCacheDirectories() {
    try {
      await fs.mkdir(this.cacheDir, { recursive: true });
      await fs.mkdir(this.optimizedDir, { recursive: true });
    } catch (error) {
      console.error('Error creating cache directories:', error);
    }
  }

  /**
   * Search for stock photos across multiple platforms
   * @param {string} query - Search query
   * @param {Object} options - Search options
   * @returns {Promise<Array>} Array of image results
   */
  async searchStockPhotos(query, options = {}) {
    const {
      count = 12,
      orientation = 'landscape',
      category = 'all',
      color = 'all',
      minWidth = 1200,
      minHeight = 800,
      sources = ['unsplash', 'pexels', 'pixabay']
    } = options;

    const results = await Promise.allSettled([
      sources.includes('unsplash') ? this.searchUnsplash(query, { count: Math.ceil(count / sources.length), orientation }) : Promise.resolve([]),
      sources.includes('pexels') ? this.searchPexels(query, { count: Math.ceil(count / sources.length), orientation }) : Promise.resolve([]),
      sources.includes('pixabay') ? this.searchPixabay(query, { count: Math.ceil(count / sources.length), orientation, category, color, minWidth, minHeight }) : Promise.resolve([])
    ]);

    // Combine and normalize results
    const allImages = results
      .filter(result => result.status === 'fulfilled')
      .flatMap(result => result.value)
      .slice(0, count);

    // Add metadata and quality scores
    return allImages.map(image => ({
      ...image,
      qualityScore: this.calculateQualityScore(image),
      seoScore: this.calculateSeoScore(image, query)
    })).sort((a, b) => (b.qualityScore + b.seoScore) - (a.qualityScore + a.seoScore));
  }

  /**
   * Search Unsplash API
   */
  async searchUnsplash(query, options = {}) {
    try {
      const response = await axios.get(`${this.apis.unsplash.baseUrl}/search/photos`, {
        headers: this.apis.unsplash.headers,
        params: {
          query,
          per_page: options.count || 10,
          orientation: options.orientation || 'landscape',
          order_by: 'relevant'
        }
      });

      return response.data.results.map(photo => ({
        id: photo.id,
        source: 'unsplash',
        url: photo.urls.regular,
        downloadUrl: photo.urls.full,
        thumbnailUrl: photo.urls.thumb,
        width: photo.width,
        height: photo.height,
        alt: photo.alt_description || photo.description || query,
        description: photo.description,
        tags: photo.tags?.map(tag => tag.title) || [],
        author: photo.user.name,
        authorUrl: photo.user.links.html,
        license: 'Unsplash License',
        downloadLocation: photo.links.download_location
      }));
    } catch (error) {
      console.error('Unsplash API error:', error.message);
      return [];
    }
  }

  /**
   * Search Pexels API
   */
  async searchPexels(query, options = {}) {
    try {
      const response = await axios.get(`${this.apis.pexels.baseUrl}/search`, {
        headers: this.apis.pexels.headers,
        params: {
          query,
          per_page: options.count || 10,
          orientation: options.orientation || 'landscape'
        }
      });

      return response.data.photos.map(photo => ({
        id: photo.id,
        source: 'pexels',
        url: photo.src.large,
        downloadUrl: photo.src.original,
        thumbnailUrl: photo.src.medium,
        width: photo.width,
        height: photo.height,
        alt: photo.alt || query,
        description: photo.alt,
        tags: [],
        author: photo.photographer,
        authorUrl: photo.photographer_url,
        license: 'Pexels License'
      }));
    } catch (error) {
      console.error('Pexels API error:', error.message);
      return [];
    }
  }

  /**
   * Search Pixabay API
   */
  async searchPixabay(query, options = {}) {
    try {
      const response = await axios.get(this.apis.pixabay.baseUrl, {
        params: {
          key: this.apis.pixabay.key,
          q: query,
          image_type: 'photo',
          orientation: options.orientation || 'horizontal',
          category: options.category || 'all',
          min_width: options.minWidth || 1200,
          min_height: options.minHeight || 800,
          per_page: options.count || 10,
          safesearch: 'true',
          order: 'popular'
        }
      });

      return response.data.hits.map(photo => ({
        id: photo.id,
        source: 'pixabay',
        url: photo.webformatURL,
        downloadUrl: photo.largeImageURL,
        thumbnailUrl: photo.previewURL,
        width: photo.imageWidth,
        height: photo.imageHeight,
        alt: photo.tags,
        description: photo.tags,
        tags: photo.tags.split(', '),
        author: photo.user,
        authorUrl: `https://pixabay.com/users/${photo.user}-${photo.user_id}`,
        license: 'Pixabay License'
      }));
    } catch (error) {
      console.error('Pixabay API error:', error.message);
      return [];
    }
  }

  /**
   * Generate AI images using DALL-E 3
   * @param {string} prompt - Text prompt for image generation
   * @param {Object} options - Generation options
   * @returns {Promise<Object>} Generated image data
   */
  async generateAIImage(prompt, options = {}) {
    const {
      size = '1792x1024',
      quality = 'hd',
      style = 'natural',
      n = 1
    } = options;

    try {
      const response = await axios.post(`${this.apis.openai.baseUrl}/images/generations`, {
        model: 'dall-e-3',
        prompt,
        size,
        quality,
        style,
        n
      }, {
        headers: this.apis.openai.headers
      });

      const imageData = response.data.data[0];
      const imageId = crypto.randomUUID();

      return {
        id: imageId,
        source: 'dall-e-3',
        url: imageData.url,
        downloadUrl: imageData.url,
        thumbnailUrl: imageData.url,
        width: parseInt(size.split('x')[0]),
        height: parseInt(size.split('x')[1]),
        alt: prompt,
        description: prompt,
        tags: this.extractTagsFromPrompt(prompt),
        author: 'DALL-E 3',
        authorUrl: 'https://openai.com',
        license: 'OpenAI Generated',
        prompt,
        revisedPrompt: imageData.revised_prompt
      };
    } catch (error) {
      console.error('DALL-E 3 API error:', error.message);
      throw new Error(`Failed to generate AI image: ${error.message}`);
    }
  }

  /**
   * Optimize images using Sharp.js
   * @param {string} imageUrl - URL of the image to optimize
   * @param {Object} options - Optimization options
   * @returns {Promise<Object>} Optimized image data
   */
  async optimizeImage(imageUrl, options = {}) {
    const {
      width = 1200,
      height = null,
      quality = 85,
      format = 'webp',
      progressive = true,
      removeMetadata = true
    } = options;

    try {
      // Download the image
      const response = await axios.get(imageUrl, {
        responseType: 'arraybuffer',
        timeout: 30000
      });

      const imageBuffer = Buffer.from(response.data);
      const imageId = crypto.createHash('md5').update(imageUrl).digest('hex');
      
      // Optimize with Sharp
      let sharpInstance = sharp(imageBuffer);
      
      // Resize if dimensions provided
      if (width || height) {
        sharpInstance = sharpInstance.resize(width, height, {
          fit: 'inside',
          withoutEnlargement: true
        });
      }

      // Remove metadata if requested
      if (removeMetadata) {
        sharpInstance = sharpInstance.withMetadata({
          exif: {},
          icc: undefined,
          iptc: undefined,
          xmp: undefined
        });
      }

      let optimizedBuffer;
      const filename = `${imageId}.${format}`;
      const outputPath = path.join(this.optimizedDir, filename);

      // Apply format-specific optimizations
      switch (format.toLowerCase()) {
        case 'webp':
          optimizedBuffer = await sharpInstance
            .webp({ quality, effort: 6 })
            .toBuffer();
          break;
        case 'jpeg':
        case 'jpg':
          optimizedBuffer = await sharpInstance
            .jpeg({ quality, progressive, mozjpeg: true })
            .toBuffer();
          break;
        case 'png':
          optimizedBuffer = await sharpInstance
            .png({ quality, progressive, compressionLevel: 9 })
            .toBuffer();
          break;
        case 'avif':
          optimizedBuffer = await sharpInstance
            .avif({ quality, effort: 9 })
            .toBuffer();
          break;
        default:
          optimizedBuffer = await sharpInstance.toBuffer();
      }

      // Save optimized image
      await fs.writeFile(outputPath, optimizedBuffer);

      // Get image metadata
      const metadata = await sharp(optimizedBuffer).metadata();
      const originalSize = imageBuffer.length;
      const optimizedSize = optimizedBuffer.length;
      const compressionRatio = (1 - optimizedSize / originalSize) * 100;

      return {
        id: imageId,
        originalUrl: imageUrl,
        optimizedPath: outputPath,
        filename,
        format: metadata.format,
        width: metadata.width,
        height: metadata.height,
        originalSize,
        optimizedSize,
        compressionRatio: Math.round(compressionRatio * 100) / 100,
        savings: originalSize - optimizedSize
      };
    } catch (error) {
      console.error('Image optimization error:', error.message);
      throw new Error(`Failed to optimize image: ${error.message}`);
    }
  }

  /**
   * Analyze image and generate alt-text using Google Vision API
   * @param {string} imageUrl - URL of the image to analyze
   * @returns {Promise<Object>} Image analysis results
   */
  async analyzeImageContent(imageUrl) {
    try {
      // Use Google Vision API for comprehensive analysis
      const [labelDetection] = await this.vision.images.annotateImage({
        image: { source: { imageUri: imageUrl } },
        features: [
          { type: 'LABEL_DETECTION', maxResults: 10 },
          { type: 'TEXT_DETECTION', maxResults: 5 },
          { type: 'OBJECT_LOCALIZATION', maxResults: 10 },
          { type: 'IMAGE_PROPERTIES' },
          { type: 'SAFE_SEARCH_DETECTION' }
        ]
      });

      const labels = labelDetection.labelAnnotations || [];
      const texts = labelDetection.textAnnotations || [];
      const objects = labelDetection.localizedObjectAnnotations || [];
      const properties = labelDetection.imagePropertiesAnnotation || {};
      const safeSearch = labelDetection.safeSearchAnnotation || {};

      // Generate smart alt-text
      const altText = this.generateSmartAltText(labels, objects, texts);
      
      // Extract dominant colors
      const dominantColors = properties.dominantColors?.colors?.slice(0, 3).map(color => ({
        rgb: `rgb(${Math.round(color.color.red || 0)}, ${Math.round(color.color.green || 0)}, ${Math.round(color.color.blue || 0)})`,
        score: color.score,
        pixelFraction: color.pixelFraction
      })) || [];

      return {
        altText,
        labels: labels.map(label => ({
          description: label.description,
          score: label.score,
          confidence: label.score > 0.8 ? 'high' : label.score > 0.6 ? 'medium' : 'low'
        })),
        detectedText: texts.map(text => text.description).filter(Boolean),
        objects: objects.map(obj => ({
          name: obj.name,
          score: obj.score,
          boundingBox: obj.boundingPoly
        })),
        dominantColors,
        safeSearch: {
          adult: safeSearch.adult,
          medical: safeSearch.medical,
          violence: safeSearch.violence,
          racy: safeSearch.racy,
          isSafe: ['VERY_UNLIKELY', 'UNLIKELY'].includes(safeSearch.adult) &&
                  ['VERY_UNLIKELY', 'UNLIKELY'].includes(safeSearch.violence)
        },
        seoRecommendations: this.generateSeoRecommendations(labels, objects, texts)
      };
    } catch (error) {
      console.error('Image analysis error:', error.message);
      
      // Fallback to basic analysis
      return {
        altText: 'Image',
        labels: [],
        detectedText: [],
        objects: [],
        dominantColors: [],
        safeSearch: { isSafe: true },
        seoRecommendations: [],
        fallback: true,
        error: error.message
      };
    }
  }

  /**
   * Get intelligent image suggestions for blog content
   * @param {string} content - Blog post content
   * @param {Object} options - Suggestion options
   * @returns {Promise<Object>} Image suggestions
   */
  async getImageSuggestions(content, options = {}) {
    const {
      maxSuggestions = 5,
      includeGenerated = true,
      preferredSources = ['unsplash', 'pexels'],
      imageTypes = ['hero', 'inline', 'thumbnail']
    } = options;

    try {
      // Extract key topics and entities from content
      const analysis = this.analyzeContent(content);
      const suggestions = {};

      for (const imageType of imageTypes) {
        suggestions[imageType] = [];

        // Get different search terms based on image type
        const searchTerms = this.getSearchTermsForImageType(analysis, imageType);

        for (const term of searchTerms.slice(0, 2)) {
          // Search stock photos
          const stockPhotos = await this.searchStockPhotos(term, {
            count: 3,
            sources: preferredSources,
            orientation: imageType === 'hero' ? 'landscape' : 'all'
          });

          suggestions[imageType].push(...stockPhotos);

          // Generate AI images if enabled
          if (includeGenerated && imageType === 'hero') {
            try {
              const aiPrompt = this.createAIPrompt(term, analysis);
              const aiImage = await this.generateAIImage(aiPrompt, {
                size: '1792x1024',
                style: 'natural'
              });
              suggestions[imageType].push(aiImage);
            } catch (error) {
              console.warn('AI image generation failed:', error.message);
            }
          }
        }

        // Sort by relevance and quality
        suggestions[imageType] = suggestions[imageType]
          .slice(0, maxSuggestions)
          .sort((a, b) => (b.qualityScore + b.seoScore) - (a.qualityScore + a.seoScore));
      }

      return {
        suggestions,
        analysis,
        placementRecommendations: this.generatePlacementRecommendations(content, suggestions)
      };
    } catch (error) {
      console.error('Image suggestion error:', error.message);
      throw new Error(`Failed to generate image suggestions: ${error.message}`);
    }
  }

  /**
   * Smart image placement algorithm
   * @param {string} content - Blog post content
   * @param {Array} images - Available images
   * @returns {Array} Placement recommendations
   */
  generatePlacementRecommendations(content, imageSuggestions) {
    const paragraphs = content.split('\n\n').filter(p => p.trim().length > 0);
    const placements = [];

    // Hero image (always at the top)
    if (imageSuggestions.hero && imageSuggestions.hero.length > 0) {
      placements.push({
        position: 0,
        type: 'hero',
        image: imageSuggestions.hero[0],
        reason: 'Primary hero image for maximum visual impact'
      });
    }

    // Inline images every 3-4 paragraphs
    const inlineImages = imageSuggestions.inline || [];
    let imageIndex = 0;

    for (let i = 3; i < paragraphs.length; i += 4) {
      if (imageIndex < inlineImages.length) {
        placements.push({
          position: i,
          type: 'inline',
          image: inlineImages[imageIndex],
          reason: `Break up text at paragraph ${i + 1} for better readability`
        });
        imageIndex++;
      }
    }

    return placements;
  }

  /**
   * Helper methods
   */
  calculateQualityScore(image) {
    let score = 0;
    
    // Resolution score (0-40 points)
    const pixels = image.width * image.height;
    if (pixels >= 2000000) score += 40; // 2MP+
    else if (pixels >= 1000000) score += 30; // 1MP+
    else if (pixels >= 500000) score += 20; // 0.5MP+
    else score += 10;

    // Aspect ratio score (0-20 points)
    const aspectRatio = image.width / image.height;
    if (aspectRatio >= 1.3 && aspectRatio <= 1.8) score += 20; // Good for web
    else if (aspectRatio >= 1.0 && aspectRatio <= 2.0) score += 15;
    else score += 10;

    // Source quality score (0-20 points)
    const sourceScores = { unsplash: 20, pexels: 18, pixabay: 15, 'dall-e-3': 17 };
    score += sourceScores[image.source] || 10;

    // Description quality (0-20 points)
    if (image.description && image.description.length > 50) score += 20;
    else if (image.description && image.description.length > 20) score += 15;
    else if (image.alt && image.alt.length > 10) score += 10;
    else score += 5;

    return Math.min(score, 100);
  }

  calculateSeoScore(image, query) {
    let score = 0;
    const queryWords = query.toLowerCase().split(' ');
    
    // Alt text relevance (0-30 points)
    const altWords = (image.alt || '').toLowerCase();
    const altMatches = queryWords.filter(word => altWords.includes(word)).length;
    score += Math.min(altMatches * 10, 30);

    // Tag relevance (0-25 points)
    const tags = (image.tags || []).map(tag => tag.toLowerCase());
    const tagMatches = queryWords.filter(word => 
      tags.some(tag => tag.includes(word))
    ).length;
    score += Math.min(tagMatches * 8, 25);

    // Description relevance (0-25 points)
    const description = (image.description || '').toLowerCase();
    const descMatches = queryWords.filter(word => description.includes(word)).length;
    score += Math.min(descMatches * 8, 25);

    // File name relevance (0-20 points)
    const fileName = (image.url || '').toLowerCase();
    const fileMatches = queryWords.filter(word => fileName.includes(word)).length;
    score += Math.min(fileMatches * 10, 20);

    return Math.min(score, 100);
  }

  generateSmartAltText(labels, objects, texts) {
    const labelDescriptions = labels.slice(0, 3).map(label => label.description);
    const objectNames = objects.slice(0, 2).map(obj => obj.name);
    const detectedTexts = texts.slice(0, 1).map(text => text.description);

    let altText = '';

    if (objectNames.length > 0) {
      altText = objectNames.join(' and ');
    } else if (labelDescriptions.length > 0) {
      altText = labelDescriptions.join(', ');
    }

    if (detectedTexts.length > 0 && detectedTexts[0].length < 50) {
      altText += altText ? ` with text "${detectedTexts[0]}"` : `Text: ${detectedTexts[0]}`;
    }

    return altText || 'Image';
  }

  generateSeoRecommendations(labels, objects, texts) {
    const recommendations = [];

    if (labels.length === 0) {
      recommendations.push('Consider adding more descriptive elements to improve image recognition');
    }

    if (texts.length > 0) {
      recommendations.push('Image contains text - ensure alt-text includes this information');
    }

    if (objects.length > 3) {
      recommendations.push('Multiple objects detected - focus alt-text on the main subject');
    }

    return recommendations;
  }

  analyzeContent(content) {
    // Extract key phrases, entities, and topics from content
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const words = content.toLowerCase().match(/\b\w+\b/g) || [];
    
    // Simple keyword extraction (in production, use NLP libraries)
    const wordFreq = {};
    words.forEach(word => {
      if (word.length > 3) {
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      }
    });

    const keywords = Object.entries(wordFreq)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([word]) => word);

    return {
      keywords,
      sentences: sentences.slice(0, 3),
      wordCount: words.length,
      topics: this.extractTopics(keywords)
    };
  }

  extractTopics(keywords) {
    // Simple topic categorization
    const categories = {
      technology: ['tech', 'software', 'computer', 'digital', 'app', 'web', 'code'],
      business: ['business', 'company', 'market', 'finance', 'strategy', 'growth'],
      health: ['health', 'medical', 'fitness', 'wellness', 'diet', 'exercise'],
      lifestyle: ['lifestyle', 'home', 'family', 'travel', 'food', 'fashion'],
      education: ['education', 'learning', 'school', 'training', 'course', 'study']
    };

    const topics = [];
    for (const [category, categoryWords] of Object.entries(categories)) {
      if (keywords.some(keyword => categoryWords.includes(keyword))) {
        topics.push(category);
      }
    }

    return topics.length > 0 ? topics : ['general'];
  }

  getSearchTermsForImageType(analysis, imageType) {
    const { keywords, topics } = analysis;
    
    switch (imageType) {
      case 'hero':
        return [keywords[0], topics[0]].filter(Boolean);
      case 'inline':
        return keywords.slice(1, 4);
      case 'thumbnail':
        return [keywords[0]];
      default:
        return keywords.slice(0, 2);
    }
  }

  createAIPrompt(term, analysis) {
    const { topics } = analysis;
    const style = topics.includes('technology') ? 'modern and clean' : 
                  topics.includes('business') ? 'professional and corporate' :
                  'natural and engaging';
    
    return `A ${style} image representing ${term}, high quality, photorealistic, suitable for blog content`;
  }

  extractTagsFromPrompt(prompt) {
    return prompt.toLowerCase()
      .split(/[,\s]+/)
      .filter(word => word.length > 2)
      .slice(0, 5);
  }
}

module.exports = new ImageAutomationService();