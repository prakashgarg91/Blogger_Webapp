import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, Upload, Wand2, Eye, Download, Settings, Filter, Grid, List, ChevronLeft, ChevronRight, Star, Zap, Image as ImageIcon } from 'lucide-react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Modal } from './ui/Modal';
import { LoadingState } from './ui/LoadingState';
import { Toast } from './ui/Toast';

const ImageSelector = ({ 
  isOpen, 
  onClose, 
  onSelect, 
  blogContent = '',
  selectedImages = [],
  maxSelections = 1,
  preferredSources = ['unsplash', 'pexels'],
  autoSuggest = true
}) => {
  // State management
  const [activeTab, setActiveTab] = useState('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [aiGeneratedImages, setAiGeneratedImages] = useState([]);
  const [suggestions, setSuggestions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [selectedImageIds, setSelectedImageIds] = useState(new Set(selectedImages.map(img => img.id)));
  
  // Search filters
  const [filters, setFilters] = useState({
    orientation: 'landscape',
    category: 'all',
    color: 'all',
    sources: preferredSources,
    minWidth: 1200,
    minHeight: 800
  });

  // AI generation settings
  const [aiSettings, setAiSettings] = useState({
    size: '1792x1024',
    quality: 'hd',
    style: 'natural'
  });

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const imagesPerPage = 12;

  // Auto-suggestions on component mount
  useEffect(() => {
    if (isOpen && autoSuggest && blogContent.trim().length > 100) {
      generateSuggestions();
    }
  }, [isOpen, blogContent, autoSuggest]);

  // API calls
  const searchImages = useCallback(async (query, page = 1) => {
    if (!query.trim()) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/images/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: query.trim(),
          count: imagesPerPage,
          ...filters
        })
      });

      const data = await response.json();
      
      if (data.success) {
        if (page === 1) {
          setSearchResults(data.data.results);
        } else {
          setSearchResults(prev => [...prev, ...data.data.results]);
        }
        setCurrentPage(page);
      } else {
        throw new Error(data.error || 'Search failed');
      }
    } catch (err) {
      setError(`Search failed: ${err.message}`);
      console.error('Image search error:', err);
    } finally {
      setLoading(false);
    }
  }, [filters, imagesPerPage]);

  const generateAIImage = useCallback(async (prompt) => {
    if (!prompt.trim()) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/images/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: prompt.trim(),
          ...aiSettings
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setAiGeneratedImages(prev => [data.data, ...prev]);
        setActiveTab('ai-generated');
      } else {
        throw new Error(data.error || 'AI generation failed');
      }
    } catch (err) {
      setError(`AI generation failed: ${err.message}`);
      console.error('AI image generation error:', err);
    } finally {
      setLoading(false);
    }
  }, [aiSettings]);

  const generateSuggestions = useCallback(async () => {
    if (!blogContent.trim()) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/images/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: blogContent.trim(),
          maxSuggestions: 5,
          includeGenerated: true,
          preferredSources: filters.sources,
          imageTypes: ['hero', 'inline', 'thumbnail']
        })
      });

      const data = await response.json();
      
      if (data.success) {
        setSuggestions(data.data);
        setActiveTab('suggestions');
      } else {
        throw new Error(data.error || 'Suggestion generation failed');
      }
    } catch (err) {
      setError(`Suggestion generation failed: ${err.message}`);
      console.error('Image suggestion error:', err);
    } finally {
      setLoading(false);
    }
  }, [blogContent, filters.sources]);

  const analyzeImage = useCallback(async (imageUrl) => {
    try {
      const response = await fetch('/api/images/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ imageUrl })
      });

      const data = await response.json();
      return data.success ? data.data.analysis : null;
    } catch (err) {
      console.error('Image analysis error:', err);
      return null;
    }
  }, []);

  // Event handlers
  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      searchImages(searchQuery, 1);
      setActiveTab('search');
    }
  };

  const handleImageSelect = (image) => {
    const imageId = image.id;
    const newSelectedIds = new Set(selectedImageIds);
    
    if (selectedImageIds.has(imageId)) {
      newSelectedIds.delete(imageId);
    } else {
      if (maxSelections === 1) {
        newSelectedIds.clear();
      } else if (newSelectedIds.size >= maxSelections) {
        return; // Max selections reached
      }
      newSelectedIds.add(imageId);
    }
    
    setSelectedImageIds(newSelectedIds);
  };

  const handleConfirmSelection = () => {
    const selectedImages = [];
    
    // Collect selected images from all sources
    const allImages = [
      ...searchResults,
      ...aiGeneratedImages,
      ...(suggestions ? Object.values(suggestions.suggestions).flat() : [])
    ];
    
    selectedImageIds.forEach(id => {
      const image = allImages.find(img => img.id === id);
      if (image) {
        selectedImages.push(image);
      }
    });
    
    onSelect(selectedImages);
    onClose();
  };

  const loadMoreImages = () => {
    if (searchQuery.trim() && !loading) {
      searchImages(searchQuery, currentPage + 1);
    }
  };

  // Computed values
  const allImages = useMemo(() => {
    const images = [];
    
    switch (activeTab) {
      case 'search':
        return searchResults;
      case 'ai-generated':
        return aiGeneratedImages;
      case 'suggestions':
        if (suggestions) {
          return Object.values(suggestions.suggestions).flat();
        }
        return [];
      default:
        return [];
    }
  }, [activeTab, searchResults, aiGeneratedImages, suggestions]);

  const hasSelection = selectedImageIds.size > 0;

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl">
      <div className="flex flex-col h-[80vh]">
        {/* Header */}
        <div className="border-b border-gray-200 p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Image Selector</h2>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              >
                {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid className="h-4 w-4" />}
              </Button>
              <Button variant="outline" size="sm" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>

          {/* Search Form */}
          <form onSubmit={handleSearch} className="flex gap-2 mb-4">
            <div className="flex-1">
              <Input
                type="text"
                placeholder="Search for images..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
              />
            </div>
            <Button type="submit" disabled={loading || !searchQuery.trim()}>
              <Search className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={generateSuggestions}
              disabled={loading || !blogContent.trim()}
            >
              <Wand2 className="h-4 w-4" />
              Suggest
            </Button>
          </form>

          {/* Tabs */}
          <div className="flex border-b border-gray-200">
            <button
              className={`px-4 py-2 text-sm font-medium ${
                activeTab === 'search'
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              onClick={() => setActiveTab('search')}
            >
              Search Results ({searchResults.length})
            </button>
            <button
              className={`px-4 py-2 text-sm font-medium ${
                activeTab === 'ai-generated'
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              onClick={() => setActiveTab('ai-generated')}
            >
              AI Generated ({aiGeneratedImages.length})
            </button>
            {suggestions && (
              <button
                className={`px-4 py-2 text-sm font-medium ${
                  activeTab === 'suggestions'
                    ? 'border-b-2 border-blue-500 text-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
                onClick={() => setActiveTab('suggestions')}
              >
                Suggestions ({Object.values(suggestions.suggestions).flat().length})
              </button>
            )}
          </div>
        </div>

        {/* Filters (for search tab) */}
        {activeTab === 'search' && (
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Select
                value={filters.orientation}
                onChange={(value) => setFilters(prev => ({ ...prev, orientation: value }))}
              >
                <option value="landscape">Landscape</option>
                <option value="portrait">Portrait</option>
                <option value="square">Square</option>
                <option value="all">All Orientations</option>
              </Select>
              
              <Select
                value={filters.category}
                onChange={(value) => setFilters(prev => ({ ...prev, category: value }))}
              >
                <option value="all">All Categories</option>
                <option value="business">Business</option>
                <option value="technology">Technology</option>
                <option value="nature">Nature</option>
                <option value="people">People</option>
                <option value="food">Food</option>
              </Select>

              <Select
                value={filters.color}
                onChange={(value) => setFilters(prev => ({ ...prev, color: value }))}
              >
                <option value="all">All Colors</option>
                <option value="red">Red</option>
                <option value="blue">Blue</option>
                <option value="green">Green</option>
                <option value="yellow">Yellow</option>
                <option value="black">Black</option>
                <option value="white">White</option>
              </Select>

              <div className="flex gap-1">
                {['unsplash', 'pexels', 'pixabay'].map(source => (
                  <button
                    key={source}
                    className={`px-2 py-1 text-xs rounded ${
                      filters.sources.includes(source)
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                    onClick={() => {
                      const newSources = filters.sources.includes(source)
                        ? filters.sources.filter(s => s !== source)
                        : [...filters.sources, source];
                      setFilters(prev => ({ ...prev, sources: newSources }));
                    }}
                  >
                    {source}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* AI Generation Panel (for ai-generated tab) */}
        {activeTab === 'ai-generated' && (
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <Input
                  placeholder="Describe the image you want to generate..."
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && e.target.value.trim()) {
                      generateAIImage(e.target.value);
                      e.target.value = '';
                    }
                  }}
                />
              </div>
              <Select
                value={aiSettings.style}
                onChange={(value) => setAiSettings(prev => ({ ...prev, style: value }))}
              >
                <option value="natural">Natural</option>
                <option value="vivid">Vivid</option>
              </Select>
              <Select
                value={aiSettings.quality}
                onChange={(value) => setAiSettings(prev => ({ ...prev, quality: value }))}
              >
                <option value="standard">Standard</option>
                <option value="hd">HD</option>
              </Select>
            </div>
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-4">
          {loading && <LoadingState message="Loading images..." />}
          
          {error && (
            <Toast type="error" message={error} onClose={() => setError(null)} />
          )}

          {!loading && allImages.length === 0 && (
            <div className="text-center py-12">
              <ImageIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">
                {activeTab === 'search' ? 'Search for images to get started' :
                 activeTab === 'ai-generated' ? 'Generate AI images using the prompt above' :
                 'Generate suggestions from your blog content'}
              </p>
            </div>
          )}

          {allImages.length > 0 && (
            <>
              {/* Image Grid/List */}
              <div className={
                viewMode === 'grid'
                  ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4'
                  : 'space-y-4'
              }>
                {allImages.map((image) => (
                  <ImageCard
                    key={image.id}
                    image={image}
                    isSelected={selectedImageIds.has(image.id)}
                    onSelect={() => handleImageSelect(image)}
                    viewMode={viewMode}
                    onAnalyze={analyzeImage}
                  />
                ))}
              </div>

              {/* Load More Button */}
              {activeTab === 'search' && searchResults.length > 0 && (
                <div className="text-center mt-6">
                  <Button
                    variant="outline"
                    onClick={loadMoreImages}
                    disabled={loading}
                  >
                    Load More Images
                  </Button>
                </div>
              )}
            </>
          )}

          {/* Suggestions Content */}
          {activeTab === 'suggestions' && suggestions && (
            <div className="space-y-6">
              {Object.entries(suggestions.suggestions).map(([type, images]) => (
                <div key={type}>
                  <h3 className="text-lg font-medium text-gray-900 mb-3 capitalize">
                    {type} Images ({images.length})
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {images.map((image) => (
                      <ImageCard
                        key={image.id}
                        image={image}
                        isSelected={selectedImageIds.has(image.id)}
                        onSelect={() => handleImageSelect(image)}
                        viewMode="grid"
                        showType={type}
                      />
                    ))}
                  </div>
                </div>
              ))}

              {/* Placement Recommendations */}
              {suggestions.placementRecommendations && (
                <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                  <h4 className="font-medium text-blue-900 mb-2">Placement Recommendations</h4>
                  <ul className="space-y-1 text-sm text-blue-800">
                    {suggestions.placementRecommendations.map((rec, index) => (
                      <li key={index}>
                        <strong>{rec.type}:</strong> {rec.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              {selectedImageIds.size} of {maxSelections} selected
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                onClick={handleConfirmSelection}
                disabled={!hasSelection}
              >
                Use Selected Image{selectedImageIds.size > 1 ? 's' : ''}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};

// Image Card Component
const ImageCard = ({ image, isSelected, onSelect, viewMode, onAnalyze, showType }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);

  const handleAnalyze = async () => {
    if (onAnalyze && !analysis && !analyzing) {
      setAnalyzing(true);
      const result = await onAnalyze(image.url);
      setAnalysis(result);
      setAnalyzing(false);
    }
  };

  if (viewMode === 'list') {
    return (
      <div className={`flex gap-4 p-4 border rounded-lg ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200'}`}>
        <img
          src={image.thumbnailUrl || image.url}
          alt={image.alt}
          className="w-24 h-24 object-cover rounded cursor-pointer"
          onClick={onSelect}
        />
        <div className="flex-1">
          <div className="flex items-start justify-between">
            <div>
              <h4 className="font-medium text-gray-900">{image.alt}</h4>
              <p className="text-sm text-gray-500">{image.width} × {image.height}</p>
              <p className="text-sm text-gray-500">Source: {image.source}</p>
              {image.author && <p className="text-sm text-gray-500">By: {image.author}</p>}
            </div>
            <div className="flex gap-1">
              {image.qualityScore && (
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                  Quality: {Math.round(image.qualityScore)}
                </span>
              )}
              {showType && (
                <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">
                  {showType}
                </span>
              )}
            </div>
          </div>
          {image.description && (
            <p className="text-sm text-gray-600 mt-2">{image.description}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative group border rounded-lg overflow-hidden ${isSelected ? 'border-blue-500' : 'border-gray-200'}`}>
      <div className="aspect-w-16 aspect-h-12">
        <img
          src={image.thumbnailUrl || image.url}
          alt={image.alt}
          className="w-full h-48 object-cover cursor-pointer"
          onClick={onSelect}
        />
      </div>
      
      {/* Overlay */}
      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-opacity">
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            className="p-1 bg-white rounded-full shadow-sm hover:bg-gray-50"
            onClick={() => setShowDetails(!showDetails)}
          >
            <Eye className="h-4 w-4" />
          </button>
          {onAnalyze && (
            <button
              className="p-1 bg-white rounded-full shadow-sm hover:bg-gray-50"
              onClick={handleAnalyze}
              disabled={analyzing}
            >
              {analyzing ? (
                <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              ) : (
                <Zap className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Selection Indicator */}
      {isSelected && (
        <div className="absolute top-2 left-2">
          <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
            <Star className="h-4 w-4 text-white fill-current" />
          </div>
        </div>
      )}

      {/* Quality/Type Badges */}
      <div className="absolute bottom-2 left-2 flex gap-1">
        {image.qualityScore && (
          <span className="text-xs bg-black bg-opacity-70 text-white px-2 py-1 rounded">
            {Math.round(image.qualityScore)}
          </span>
        )}
        {showType && (
          <span className="text-xs bg-purple-500 text-white px-2 py-1 rounded">
            {showType}
          </span>
        )}
      </div>

      {/* Image Info */}
      <div className="p-3">
        <h4 className="text-sm font-medium text-gray-900 truncate">{image.alt}</h4>
        <p className="text-xs text-gray-500">{image.width} × {image.height} • {image.source}</p>
      </div>

      {/* Details Panel */}
      {showDetails && (
        <div className="absolute inset-0 bg-white p-4 overflow-auto">
          <div className="space-y-2">
            <h4 className="font-medium">{image.alt}</h4>
            <p className="text-sm text-gray-600">{image.description}</p>
            <div className="text-xs text-gray-500">
              <p>Size: {image.width} × {image.height}</p>
              <p>Source: {image.source}</p>
              {image.author && <p>Author: {image.author}</p>}
              {image.tags && image.tags.length > 0 && (
                <p>Tags: {image.tags.slice(0, 3).join(', ')}</p>
              )}
            </div>
            {analysis && (
              <div className="mt-3 p-2 bg-gray-50 rounded text-xs">
                <p><strong>AI Analysis:</strong> {analysis.altText}</p>
                {analysis.labels.length > 0 && (
                  <p><strong>Labels:</strong> {analysis.labels.slice(0, 3).map(l => l.description).join(', ')}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ImageSelector;