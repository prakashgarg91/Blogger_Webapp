import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Search, Filter, X, Calendar, Tag, 
  User, TrendingUp, Clock, SortAsc, 
  SortDesc, Grid, List, Bookmark,
  Star, Eye, MessageCircle
} from 'lucide-react'
import { Card, CardContent } from '../ui/Card'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Badge } from '../ui/Badge'
import { Checkbox } from '../ui/Checkbox'

const AdvancedSearch = ({ onSearch, onFilter, data = [], isLoading = false }) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState({
    dateRange: 'all',
    status: 'all',
    tags: [],
    author: 'all',
    category: 'all',
    minViews: '',
    minComments: '',
    featured: false
  })
  const [sortBy, setSortBy] = useState('date')
  const [sortOrder, setSortOrder] = useState('desc')
  const [viewMode, setViewMode] = useState('grid')
  const [showFilters, setShowFilters] = useState(false)
  const [savedSearches, setSavedSearches] = useState([])
  const [searchSuggestions, setSearchSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  
  const searchInputRef = useRef(null)
  const debounceTimeoutRef = useRef(null)

  // Mock data for suggestions and saved searches
  useEffect(() => {
    const mockSuggestions = [
      'React hooks tutorial',
      'JavaScript best practices',
      'CSS grid layout',
      'Node.js performance',
      'TypeScript migration'
    ]
    setSearchSuggestions(mockSuggestions)

    const mockSavedSearches = [
      { id: 1, name: 'High Traffic Posts', query: 'views > 1000' },
      { id: 2, name: 'Recent Drafts', query: 'status:draft date:week' },
      { id: 3, name: 'Popular Tags', query: 'tags:react,javascript' }
    ]
    setSavedSearches(mockSavedSearches)
  }, [])

  // Debounced search
  useEffect(() => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current)
    }

    debounceTimeoutRef.current = setTimeout(() => {
      if (searchQuery || Object.values(filters).some(value => 
        Array.isArray(value) ? value.length > 0 : value && value !== 'all'
      )) {
        handleSearch()
      }
    }, 300)

    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current)
      }
    }
  }, [searchQuery, filters])

  const handleSearch = () => {
    const searchParams = {
      query: searchQuery,
      filters: filters,
      sortBy: sortBy,
      sortOrder: sortOrder
    }
    
    if (onSearch) {
      onSearch(searchParams)
    }
  }

  const updateFilter = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const addTag = (tag) => {
    if (!filters.tags.includes(tag)) {
      updateFilter('tags', [...filters.tags, tag])
    }
  }

  const removeTag = (tag) => {
    updateFilter('tags', filters.tags.filter(t => t !== tag))
  }

  const clearFilters = () => {
    setFilters({
      dateRange: 'all',
      status: 'all',
      tags: [],
      author: 'all',
      category: 'all',
      minViews: '',
      minComments: '',
      featured: false
    })
    setSearchQuery('')
  }

  const saveCurrentSearch = () => {
    const searchName = prompt('Enter a name for this search:')
    if (searchName) {
      const newSearch = {
        id: Date.now(),
        name: searchName,
        query: searchQuery,
        filters: { ...filters }
      }
      setSavedSearches(prev => [...prev, newSearch])
    }
  }

  const loadSavedSearch = (savedSearch) => {
    setSearchQuery(savedSearch.query)
    if (savedSearch.filters) {
      setFilters(savedSearch.filters)
    }
  }

  const handleSuggestionClick = (suggestion) => {
    setSearchQuery(suggestion)
    setShowSuggestions(false)
  }

  const getActiveFiltersCount = () => {
    let count = 0
    Object.entries(filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        count += value.length
      } else if (value && value !== 'all') {
        count += 1
      }
    })
    return count
  }

  return (
    <div className="space-y-4">
      {/* Main Search Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                placeholder="Search posts, pages, comments..."
                className="pl-10"
              />
              
              {/* Search Suggestions */}
              <AnimatePresence>
                {showSuggestions && searchSuggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 z-10"
                  >
                    {searchSuggestions
                      .filter(suggestion => 
                        suggestion.toLowerCase().includes(searchQuery.toLowerCase())
                      )
                      .slice(0, 5)
                      .map((suggestion, index) => (
                        <div
                          key={index}
                          onClick={() => handleSuggestionClick(suggestion)}
                          className="px-4 py-2 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                        >
                          <div className="flex items-center gap-2">
                            <Search className="w-4 h-4 text-gray-400" />
                            <span>{suggestion}</span>
                          </div>
                        </div>
                      ))
                    }
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="relative"
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
              {getActiveFiltersCount() > 0 && (
                <Badge 
                  variant="primary" 
                  size="sm"
                  className="absolute -top-2 -right-2 min-w-[20px] h-5"
                >
                  {getActiveFiltersCount()}
                </Badge>
              )}
            </Button>
            
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              >
                {viewMode === 'grid' ? <List className="w-4 h-4" /> : <Grid className="w-4 h-4" />}
              </Button>
              
              <Select
                value={`${sortBy}-${sortOrder}`}
                onValueChange={(value) => {
                  const [field, order] = value.split('-')
                  setSortBy(field)
                  setSortOrder(order)
                }}
              >
                <option value="date-desc">Newest First</option>
                <option value="date-asc">Oldest First</option>
                <option value="title-asc">Title A-Z</option>
                <option value="title-desc">Title Z-A</option>
                <option value="views-desc">Most Viewed</option>
                <option value="comments-desc">Most Comments</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Advanced Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Card>
              <CardContent className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">Advanced Filters</h3>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={saveCurrentSearch}>
                      <Bookmark className="w-4 h-4 mr-1" />
                      Save Search
                    </Button>
                    <Button variant="outline" size="sm" onClick={clearFilters}>
                      <X className="w-4 h-4 mr-1" />
                      Clear All
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Date Range */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Calendar className="w-4 h-4 inline mr-1" />
                      Date Range
                    </label>
                    <Select
                      value={filters.dateRange}
                      onValueChange={(value) => updateFilter('dateRange', value)}
                    >
                      <option value="all">All Time</option>
                      <option value="today">Today</option>
                      <option value="week">This Week</option>
                      <option value="month">This Month</option>
                      <option value="quarter">This Quarter</option>
                      <option value="year">This Year</option>
                    </Select>
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Clock className="w-4 h-4 inline mr-1" />
                      Status
                    </label>
                    <Select
                      value={filters.status}
                      onValueChange={(value) => updateFilter('status', value)}
                    >
                      <option value="all">All Statuses</option>
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="archived">Archived</option>
                    </Select>
                  </div>

                  {/* Author */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <User className="w-4 h-4 inline mr-1" />
                      Author
                    </label>
                    <Select
                      value={filters.author}
                      onValueChange={(value) => updateFilter('author', value)}
                    >
                      <option value="all">All Authors</option>
                      <option value="me">My Posts</option>
                      <option value="others">Other Authors</option>
                    </Select>
                  </div>

                  {/* Min Views */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Eye className="w-4 h-4 inline mr-1" />
                      Minimum Views
                    </label>
                    <Input
                      type="number"
                      value={filters.minViews}
                      onChange={(e) => updateFilter('minViews', e.target.value)}
                      placeholder="e.g. 1000"
                    />
                  </div>

                  {/* Min Comments */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <MessageCircle className="w-4 h-4 inline mr-1" />
                      Minimum Comments
                    </label>
                    <Input
                      type="number"
                      value={filters.minComments}
                      onChange={(e) => updateFilter('minComments', e.target.value)}
                      placeholder="e.g. 10"
                    />
                  </div>

                  {/* Featured */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Star className="w-4 h-4 inline mr-1" />
                      Special
                    </label>
                    <Checkbox
                      checked={filters.featured}
                      onCheckedChange={(checked) => updateFilter('featured', checked)}
                      label="Featured posts only"
                    />
                  </div>
                </div>

                {/* Tags */}
                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Tag className="w-4 h-4 inline mr-1" />
                    Tags
                  </label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {filters.tags.map(tag => (
                      <Badge key={tag} variant="primary" className="flex items-center gap-1">
                        {tag}
                        <button
                          onClick={() => removeTag(tag)}
                          className="ml-1 hover:text-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                  <Input
                    placeholder="Type tag and press Enter..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.target.value.trim()) {
                        addTag(e.target.value.trim())
                        e.target.value = ''
                      }
                    }}
                  />
                </div>

                {/* Saved Searches */}
                {savedSearches.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <h4 className="text-sm font-medium text-gray-700 mb-3">Saved Searches</h4>
                    <div className="flex flex-wrap gap-2">
                      {savedSearches.map(savedSearch => (
                        <Button
                          key={savedSearch.id}
                          variant="outline"
                          size="sm"
                          onClick={() => loadSavedSearch(savedSearch)}
                        >
                          {savedSearch.name}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Filters Display */}
      {getActiveFiltersCount() > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">Active Filters:</span>
                <div className="flex flex-wrap gap-2">
                  {searchQuery && (
                    <Badge variant="primary">Query: {searchQuery}</Badge>
                  )}
                  {filters.dateRange !== 'all' && (
                    <Badge variant="secondary">Date: {filters.dateRange}</Badge>
                  )}
                  {filters.status !== 'all' && (
                    <Badge variant="secondary">Status: {filters.status}</Badge>
                  )}
                  {filters.tags.map(tag => (
                    <Badge key={tag} variant="secondary">Tag: {tag}</Badge>
                  ))}
                  {filters.minViews && (
                    <Badge variant="secondary">Views ≥ {filters.minViews}</Badge>
                  )}
                  {filters.minComments && (
                    <Badge variant="secondary">Comments ≥ {filters.minComments}</Badge>
                  )}
                  {filters.featured && (
                    <Badge variant="secondary">Featured</Badge>
                  )}
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={clearFilters}>
                <X className="w-4 h-4 mr-1" />
                Clear
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export default AdvancedSearch