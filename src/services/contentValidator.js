import natural from 'natural';
import { SentimentAnalyzer, PorterStemmer } from 'natural';
import axios from 'axios';

// Initialize NLP tools
const tokenizer = new natural.WordTokenizer();
const analyzer = new SentimentAnalyzer('English', PorterStemmer, 'afinn');

export const validateContent = (content) => {
  const errors = [];
  const warnings = [];
  const result = { valid: true, errors, warnings };
  
  // 1. Check minimum length
  if (content.body.length < 1000) {
    errors.push('Content too short (min 1000 chars)');
  }
  
  // 2. Check readability score
  const readability = calculateReadability(content.body);
  if (readability < 50) {
    warnings.push(`Low readability score: ${readability.toFixed(1)} (aim for 60+)`);
  }
  
  // 3. Check sentiment balance
  const sentiment = analyzer.getSentiment(tokenizer.tokenize(content.body));
  if (sentiment < -0.5 || sentiment > 0.5) {
    warnings.push(`Extreme sentiment detected: ${sentiment.toFixed(2)} (ideal range -0.5 to 0.5)`);
  }
  
  // 4. Check keyword density
  const keywordDensity = calculateKeywordDensity(content.body, content.keywords);
  if (keywordDensity < 1 || keywordDensity > 3) {
    warnings.push(`Keyword density out of range: ${keywordDensity.toFixed(1)}% (ideal 1-3%)`);
  }
  
  // 5. Check plagiarism (simulated)
  if (detectPotentialPlagiarism(content.body)) {
    errors.push('Potential plagiarism detected');
  }
  
  // 6. Check factual accuracy (simulated)
  if (content.claims && !verifyClaims(content.claims)) {
    warnings.push('Unverified claims present');
  }
  
  result.valid = errors.length === 0;
  return result;
};

function calculateReadability(text) {
  // Simplified Flesch reading ease score
  const words = text.split(/\s+/);
  const sentences = text.split(/[.!?]+/).filter(Boolean);
  const syllables = words.reduce((count, word) => count + natural.SyllableTokenizer.syllableCount(word), 0);
  
  return 206.835 - 
    (1.015 * (words.length / sentences.length)) - 
    (84.6 * (syllables / words.length));
}

function calculateKeywordDensity(text, keywords) {
  if (!keywords || keywords.length === 0) return 0;
  
  const wordCount = text.split(/\s+/).length;
  let keywordCount = 0;
  
  keywords.forEach(keyword => {
    const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
    keywordCount += (text.match(regex) || []).length;
  });
  
  return (keywordCount / wordCount) * 100;
}

function detectPotentialPlagiarism(text) {
  // In a real implementation, this would call a plagiarism API
  // For now, we'll simulate with some basic checks
  const forbiddenPhrases = [
    "as an AI language model",
    "I don't have personal experiences",
    "according to my training data"
  ];
  
  return forbiddenPhrases.some(phrase => text.includes(phrase));
}

async function verifyClaims(claims) {
  // This would be expanded to actually verify claims
  // For now, just check if sources are cited
  return claims.every(claim => claim.sources && claim.sources.length > 0);
}