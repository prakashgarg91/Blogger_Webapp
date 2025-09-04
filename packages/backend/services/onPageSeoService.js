const cheerio = require('cheerio');

class OnPageSeoService {
  /**
   * Optimizes HTML content for on-page SEO
   /**
   * Optimizes HTML content for on-page SEO
   * @param {Object} postData - Generated post data
   * @param {string} postData.title - Post title
   * @param {string} postData.body - HTML content
   * @param {string} postData.metaDescription - Meta description
   * @param {Array} postData.keywords - Target keywords
   * @param {string} imageUrl - Featured image URL
   * @param {string} blogName - Blog name for schema
   * @param {string} blogUrl - Blog URL for schema
   * @returns {string} - Optimized HTML content
   */
  optimizeContent(postData, imageUrl, blogName, blogUrl) {
    const { title, body, metaDescription, keywords } = postData;
    const $ = cheerio.load(body);
    
    // Ensure proper heading structure
    this.optimizeHeadings($, title);
    
    // Add image alt text
    this.addImageAltText($, title);
    
    // Add schema markup
    this.addSchemaMarkup($, title, metaDescription, imageUrl);
    
    // Add meta description
    $('head').append(`<meta name="description" content="${metaDescription}">`);
    
    // Add keyword meta tags
    if (keywords.length > 0) {
      $('head').append(`<meta name="keywords" content="${keywords.join(',')}">`);
    }
    
    return $.html();
  }

  optimizeHeadings($, title) {
    // Ensure title is in H1
    if ($('h1').length === 0) {
      $('body').prepend(`<h1>${title}</h1>`);
    } else {
      $('h1').first().text(title);
    }
    
    // Ensure proper heading hierarchy
    let lastLevel = 1;
    $(':header').each(function() {
      const level = parseInt(this.tagName.substring(1), 1);
      if (level > lastLevel + 1) {
        $(this).replaceWith(`<h${lastLevel + 1}>${$(this).text()}</h${lastLevel + 1}>`);
      }
      lastLevel = level;
    });
  }

  addImageAltText($, title) {
    $('img').attr('alt', title);
  }

  addSchemaMarkup($, title, description, imageUrl) {
    const schema = {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": title,
      "description": description,
      "image": imageUrl ? [imageUrl] : undefined,
      "author": {
        "@type": "Person",
        "name": "AutoBlogger"
      },
      "publisher": {
        "@type": "Organization",
        "name": blogName,
        "url": blogUrl,
        "logo": {
          "@type": "ImageObject",
          "url": `${blogUrl}/logo.png`
        }
      },
      "datePublished": new Date().toISOString(),
      "dateModified": new Date().toISOString()
    };
    
    $('body').append(`<script type="application/ld+json">${JSON.stringify(schema)}</script>`);
  }
}

module.exports = new OnPageSeoService();