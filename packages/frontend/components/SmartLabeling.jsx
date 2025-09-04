import React, { useState, useEffect, useCallback } from 'react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { LoadingState } from './ui/LoadingState';
import { Toast } from './ui/Toast';
import smartLabelingApi from '../services/smartLabelingApi';

const SmartLabeling = ({ 
  content, 
  currentLabels = [], 
  onLabelsChange, 
  blogId,
  postId,
  options = {} 
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [isLoadingTrends, setIsLoadingTrends] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [trendingTopics, setTrendingTopics] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [selectedLabels, setSelectedLabels] = useState(new Set(currentLabels));
  const [searchQuery, setSearchQuery] = useState('');
  const [showRecommendations, setShowRecommendations] = useState(false);
  const [toast, setToast] = useState(null);
  
  const defaultOptions = {
    targetAudience: 'general',
    blogNiche: 'general',
    seoFocus: true,
    autoApply: false,
    ...options
  };

  // Initialize with current labels
  useEffect(() => {
    setSelectedLabels(new Set(currentLabels));
  }, [currentLabels]);

  // Load trending topics on mount
  useEffect(() => {
    loadTrendingTopics();
  }, [defaultOptions.blogNiche]);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const loadTrendingTopics = async () => {
    setIsLoadingTrends(true);
    try {
      const result = await smartLabelingApi.getTrendingTopics({
        category: defaultOptions.blogNiche,
        limit: 10
      });

      if (result.success) {
        setTrendingTopics(result.trending);
      } else {
        console.warn('Failed to load trending topics:', result.error);
        setTrendingTopics(result.trending || []);
      }
    } catch (error) {
      console.error('Error loading trending topics:', error);
    } finally {
      setIsLoadingTrends(false);
    }
  };

  const analyzeContent = async () => {
    if (!content?.title && !content?.body && !content?.content) {
      showToast('Please add some content before analyzing for labels', 'warning');
      return;
    }

    setIsAnalyzing(true);
    try {
      const result = await smartLabelingApi.analyzeContent(content, {
        ...defaultOptions,
        postId,
        blogId,
        originalLabels: currentLabels
      });

      setAnalysisResult(result);

      if (result.success) {
        showToast('Content analysis completed! Review the suggested labels below.', 'success');
        setShowRecommendations(true);

        // Auto-apply primary labels if enabled
        if (defaultOptions.autoApply) {
          const newLabels = new Set([...selectedLabels]);
          result.labels.primary.forEach(labelObj => {
            const label = typeof labelObj === 'string' ? labelObj : labelObj.label;
            newLabels.add(label);
          });
          setSelectedLabels(newLabels);
          onLabelsChange(Array.from(newLabels));
        }
      } else {
        showToast(result.error || 'Analysis failed, showing fallback suggestions', 'error');
        
        // Use fallback labels if available
        if (result.fallbackLabels) {
          const fallbackSet = new Set([...selectedLabels, ...result.fallbackLabels]);
          setSelectedLabels(fallbackSet);
        }
      }
    } catch (error) {
      console.error('Analysis error:', error);
      showToast('Failed to analyze content. Please try again.', 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const optimizeLabels = async () => {
    if (selectedLabels.size === 0) {
      showToast('Please add some labels before optimizing', 'warning');
      return;
    }

    setIsOptimizing(true);
    try {
      const result = await smartLabelingApi.optimizeLabels(
        Array.from(selectedLabels),
        content,
        {
          ...defaultOptions,
          postId,
          blogId
        }
      );

      if (result.success) {
        const optimizedLabels = result.optimized.map(item => item.label);
        setSelectedLabels(new Set(optimizedLabels));
        onLabelsChange(optimizedLabels);
        
        showToast(`Labels optimized! ${result.summary.labelsAdded} added, ${result.summary.labelsKept} kept.`, 'success');
        setAnalysisResult({ ...result, isOptimization: true });
        setShowRecommendations(true);
      } else {
        showToast(result.error || 'Optimization failed', 'error');
      }
    } catch (error) {
      console.error('Optimization error:', error);
      showToast('Failed to optimize labels. Please try again.', 'error');
    } finally {
      setIsOptimizing(false);
    }
  };

  const searchLabels = async (query) => {
    if (query.length < 3) {
      setSuggestions([]);
      return;
    }

    try {
      const result = await smartLabelingApi.getLabelSuggestions(query, {
        category: defaultOptions.blogNiche,
        limit: 8
      });

      if (result.success) {
        setSuggestions(result.suggestions);
      } else {
        setSuggestions([]);
      }
    } catch (error) {
      console.error('Search error:', error);
      setSuggestions([]);
    }
  };

  const toggleLabel = (label) => {
    const newSelected = new Set(selectedLabels);
    if (newSelected.has(label)) {
      newSelected.delete(label);
    } else {
      newSelected.add(label);
    }
    setSelectedLabels(newSelected);
    onLabelsChange(Array.from(newSelected));
  };

  const addCustomLabel = (label) => {
    if (label.trim() && !selectedLabels.has(label.trim())) {
      const newSelected = new Set([...selectedLabels, label.trim()]);
      setSelectedLabels(newSelected);
      onLabelsChange(Array.from(newSelected));
    }
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (value.length >= 3) {
      searchLabels(value);
    } else {
      setSuggestions([]);
    }
  };

  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      addCustomLabel(searchQuery.trim());
      setSearchQuery('');
      setSuggestions([]);
    }
  };

  const renderLabelChip = (label, source = 'manual', score = null, isSelected = false) => {
    const getChipColor = () => {
      if (source === 'trending') return 'bg-orange-100 text-orange-800 border-orange-200';
      if (source === 'ai' || source === 'primary') return 'bg-blue-100 text-blue-800 border-blue-200';
      if (source === 'secondary') return 'bg-purple-100 text-purple-800 border-purple-200';
      return 'bg-gray-100 text-gray-800 border-gray-200';
    };

    return (
      <div
        key={`${label}-${source}`}
        className={`inline-flex items-center px-3 py-1 rounded-full text-sm border cursor-pointer transition-all hover:shadow-sm ${
          isSelected 
            ? 'bg-green-100 text-green-800 border-green-300 shadow-sm' 
            : getChipColor()
        }`}
        onClick={() => toggleLabel(label)}
      >
        <span>{label}</span>
        {score && (
          <span className="ml-2 text-xs opacity-75">
            {score.toFixed(1)}
          </span>
        )}
        {isSelected && (
          <span className="ml-2 text-green-600">✓</span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header with action buttons */}
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={analyzeContent}
          disabled={isAnalyzing}
          variant="primary"
          size="sm"
        >
          {isAnalyzing ? 'Analyzing...' : 'Analyze Content'}
        </Button>
        
        <Button
          onClick={optimizeLabels}
          disabled={isOptimizing || selectedLabels.size === 0}
          variant="outline"
          size="sm"
        >
          {isOptimizing ? 'Optimizing...' : 'Optimize Labels'}
        </Button>
        
        <Button
          onClick={loadTrendingTopics}
          disabled={isLoadingTrends}
          variant="outline"
          size="sm"
        >
          {isLoadingTrends ? 'Loading...' : 'Refresh Trends'}
        </Button>
      </div>

      {/* Search and manual input */}
      <div className="space-y-3">
        <div className="relative">
          <Input
            type="text"
            placeholder="Search for labels or add custom ones (press Enter to add)"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            onKeyPress={handleSearchKeyPress}
            className="w-full"
          />
          
          {suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-10 max-h-48 overflow-y-auto">
              {suggestions.map((suggestion) => (
                <div
                  key={suggestion.label}
                  className="px-3 py-2 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                  onClick={() => {
                    toggleLabel(suggestion.label);
                    setSearchQuery('');
                    setSuggestions([]);
                  }}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">{suggestion.label}</span>
                    <div className="flex items-center space-x-2 text-xs text-gray-500">
                      <span>{suggestion.category}</span>
                      <span className="text-orange-600">↗ {suggestion.relevance}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Currently selected labels */}
      <div>
        <h4 className="text-sm font-medium text-gray-900 mb-3">
          Selected Labels ({selectedLabels.size})
        </h4>
        {selectedLabels.size > 0 ? (
          <div className="flex flex-wrap gap-2">
            {Array.from(selectedLabels).map(label => 
              renderLabelChip(label, 'manual', null, true)
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-500 italic">No labels selected</p>
        )}
      </div>

      {/* Analysis results */}
      {analysisResult && showRecommendations && (
        <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
          <div className="flex justify-between items-center">
            <h4 className="text-sm font-medium text-gray-900">
              {analysisResult.isOptimization ? 'Optimization Results' : 'Analysis Results'}
            </h4>
            <Button
              onClick={() => setShowRecommendations(false)}
              variant="ghost"
              size="sm"
            >
              ✕
            </Button>
          </div>

          {analysisResult.success && (
            <>
              {/* Primary suggestions */}
              {analysisResult.labels?.primary && analysisResult.labels.primary.length > 0 && (
                <div>
                  <h5 className="text-xs font-medium text-blue-700 mb-2">
                    🎯 Primary Labels (High Impact)
                  </h5>
                  <div className="flex flex-wrap gap-2">
                    {analysisResult.labels.primary.map(labelObj => {
                      const label = typeof labelObj === 'string' ? labelObj : labelObj.label;
                      const score = typeof labelObj === 'object' ? labelObj.score : null;
                      return renderLabelChip(label, 'primary', score, selectedLabels.has(label));
                    })}
                  </div>
                </div>
              )}

              {/* Secondary suggestions */}
              {analysisResult.labels?.secondary && analysisResult.labels.secondary.length > 0 && (
                <div>
                  <h5 className="text-xs font-medium text-purple-700 mb-2">
                    📈 Secondary Labels
                  </h5>
                  <div className="flex flex-wrap gap-2">
                    {analysisResult.labels.secondary.map(labelObj => {
                      const label = typeof labelObj === 'string' ? labelObj : labelObj.label;
                      const score = typeof labelObj === 'object' ? labelObj.score : null;
                      return renderLabelChip(label, 'secondary', score, selectedLabels.has(label));
                    })}
                  </div>
                </div>
              )}

              {/* Analysis metrics */}
              {analysisResult.analysis && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                  <div className="text-center p-2 bg-white rounded border">
                    <div className="text-lg font-bold text-blue-600">
                      {analysisResult.analysis.contentScore || 0}
                    </div>
                    <div className="text-xs text-gray-600">Content Score</div>
                  </div>
                  <div className="text-center p-2 bg-white rounded border">
                    <div className="text-lg font-bold text-green-600">
                      {analysisResult.analysis.readabilityScore || 0}
                    </div>
                    <div className="text-xs text-gray-600">Readability</div>
                  </div>
                  <div className="text-center p-2 bg-white rounded border">
                    <div className="text-lg font-bold text-purple-600">
                      {analysisResult.analysis.topicRelevance || 0}
                    </div>
                    <div className="text-xs text-gray-600">Trend Relevance</div>
                  </div>
                  <div className="text-center p-2 bg-white rounded border">
                    <div className="text-lg font-bold text-orange-600">
                      {analysisResult.analysis.sentimentScore || 'neutral'}
                    </div>
                    <div className="text-xs text-gray-600">Sentiment</div>
                  </div>
                </div>
              )}

              {/* Recommendations */}
              {analysisResult.recommendations && analysisResult.recommendations.length > 0 && (
                <div>
                  <h5 className="text-xs font-medium text-gray-700 mb-2">💡 Recommendations</h5>
                  <div className="space-y-1">
                    {analysisResult.recommendations.map((rec, index) => (
                      <div key={index} className="text-xs p-2 bg-white rounded border-l-3 border-l-yellow-400">
                        <span className="font-medium">{rec.type}:</span> {rec.message}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Trending topics */}
      {trendingTopics.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-900 mb-3">
            🔥 Trending Topics
          </h4>
          <div className="flex flex-wrap gap-2">
            {trendingTopics.slice(0, 8).map(topic => 
              renderLabelChip(
                topic.topic, 
                'trending', 
                topic.trendScore, 
                selectedLabels.has(topic.topic)
              )
            )}
          </div>
        </div>
      )}

      {/* Loading states */}
      {(isAnalyzing || isOptimizing) && (
        <LoadingState message={
          isAnalyzing 
            ? "Analyzing your content with AI to generate smart labels..." 
            : "Optimizing your labels for better SEO performance..."
        } />
      )}

      {/* Toast notifications */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

export default SmartLabeling;