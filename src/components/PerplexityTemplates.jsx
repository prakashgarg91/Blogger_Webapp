import React, { useState } from 'react'
import { perplexityApi } from '../services/perplexityApi'
import { Zap, BookOpen, TrendingUp, Target, FileText, Search, Sparkles } from 'lucide-react'

export default function PerplexityTemplates({ onContentGenerated }) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState('')
  const [topic, setTopic] = useState('')
  const [customPrompt, setCustomPrompt] = useState('')
  const [targetKeywords, setTargetKeywords] = useState('')
  const [generatedContent, setGeneratedContent] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)

  const templates = [
    {
      id: 'how-to-guide',
      name: 'How-To Guide',
      description: 'Step-by-step instructional content',
      icon: BookOpen,
      example: 'How to build a React application from scratch'
    },
    {
      id: 'listicle',
      name: 'Listicle',
      description: 'List-based articles that are easy to scan',
      icon: FileText,
      example: '10 Best JavaScript Frameworks in 2024'
    },
    {
      id: 'comparison',
      name: 'Comparison',
      description: 'Compare different options or solutions',
      icon: Target,
      example: 'React vs Vue.js: Which is better for your project?'
    },
    {
      id: 'trend-analysis',
      name: 'Trend Analysis',
      description: 'Analyze current trends and predictions',
      icon: TrendingUp,
      example: 'Web Development Trends to Watch in 2024'
    },
    {
      id: 'beginner-guide',
      name: 'Beginner Guide',
      description: 'Comprehensive guides for newcomers',
      icon: Sparkles,
      example: 'Complete Beginner\'s Guide to Web Development'
    },
    {
      id: 'news-analysis',
      name: 'News Analysis',
      description: 'Current events and their implications',
      icon: Search,
      example: 'Impact of AI on the Job Market: Latest Updates'
    },
    {
      id: 'review',
      name: 'Product Review',
      description: 'Detailed reviews and recommendations',
      icon: Zap,
      example: 'Comprehensive Review of Visual Studio Code Extensions'
    }
  ]

  const handleGenerate = async () => {
    if (!selectedTemplate || !topic.trim()) {
      alert('Please select a template and enter a topic')
      return
    }

    setIsGenerating(true)
    setGeneratedContent('')

    try {
      const content = await perplexityApi.generateWithTemplate(
        selectedTemplate,
        topic.trim(),
        customPrompt.trim()
      )
      
      setGeneratedContent(content)
      
      // If parent component wants the content, pass it up
      if (onContentGenerated) {
        onContentGenerated({
          content,
          template: selectedTemplate,
          topic: topic.trim(),
          keywords: targetKeywords.split(',').map(k => k.trim()).filter(k => k)
        })
      }
    } catch (error) {
      console.error('Error generating content:', error)
      alert('Failed to generate content. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSEOGenerate = async () => {
    if (!topic.trim()) {
      alert('Please enter a topic for SEO content generation')
      return
    }

    setIsGenerating(true)
    setGeneratedContent('')

    try {
      const keywords = targetKeywords.split(',').map(k => k.trim()).filter(k => k)
      const content = await perplexityApi.generateSEOContent(
        topic.trim(),
        keywords,
        'blog post'
      )
      
      setGeneratedContent(content)
      
      if (onContentGenerated) {
        onContentGenerated({
          content,
          template: 'seo-optimized',
          topic: topic.trim(),
          keywords
        })
      }
    } catch (error) {
      console.error('Error generating SEO content:', error)
      alert('Failed to generate SEO content. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleOptimizeStructure = async () => {
    if (!topic.trim()) {
      alert('Please enter a topic for structure optimization')
      return
    }

    setIsGenerating(true)
    
    try {
      const optimization = await perplexityApi.optimizeStructure(
        topic.trim(),
        generatedContent
      )
      
      setGeneratedContent(prev => `${prev}\n\n--- STRUCTURE OPTIMIZATION ---\n\n${optimization}`)
    } catch (error) {
      console.error('Error optimizing structure:', error)
      alert('Failed to optimize structure. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="text-4xl mb-3">🔍</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Perplexity Content Templates</h2>
        <p className="text-gray-600">Generate professional blog content using AI-powered research and templates</p>
      </div>

      {/* Template Selection */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold">📝 Choose Content Template</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
            {templates.map(template => {
              const IconComponent = template.icon
              return (
                <div
                  key={template.id}
                  onClick={() => setSelectedTemplate(template.id)}
                  className={`p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 ${
                    selectedTemplate === template.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center mb-2">
                    <IconComponent className="h-5 w-5 mr-2 text-blue-600" />
                    <span className="font-semibold text-gray-900">{template.name}</span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{template.description}</p>
                  <p className="text-xs text-blue-600 italic">{template.example}</p>
                </div>
              )
            })}
          </div>

          {/* Topic Input */}
          <div className="space-y-4">
            <div>
              <label className="form-label">Topic / Subject</label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Enter your blog post topic (e.g., 'AI in web development')"
                className="form-input"
              />
            </div>

            {/* Advanced Options Toggle */}
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
            >
              {showAdvanced ? '▼' : '▶'} Advanced Options
            </button>

            {showAdvanced && (
              <div className="space-y-4 bg-gray-50 p-4 rounded-lg">
                <div>
                  <label className="form-label">Custom Prompt (Optional)</label>
                  <textarea
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Add specific requirements or focus areas..."
                    className="form-textarea h-20"
                  />
                </div>

                <div>
                  <label className="form-label">Target Keywords (Optional)</label>
                  <input
                    type="text"
                    value={targetKeywords}
                    onChange={(e) => setTargetKeywords(e.target.value)}
                    placeholder="keyword1, keyword2, keyword3"
                    className="form-input"
                  />
                  <p className="text-xs text-gray-500 mt-1">Separate keywords with commas for SEO optimization</p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleGenerate}
                disabled={isGenerating || !selectedTemplate || !topic.trim()}
                className="btn-ai flex items-center"
              >
                {isGenerating ? (
                  <>
                    <div className="loading-spinner mr-2"></div>
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate Content
                  </>
                )}
              </button>

              <button
                onClick={handleSEOGenerate}
                disabled={isGenerating || !topic.trim()}
                className="btn-success flex items-center"
              >
                <Target className="mr-2 h-4 w-4" />
                SEO Optimized
              </button>

              {generatedContent && (
                <button
                  onClick={handleOptimizeStructure}
                  disabled={isGenerating}
                  className="btn-warning flex items-center"
                >
                  <TrendingUp className="mr-2 h-4 w-4" />
                  Optimize Structure
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Generated Content */}
      {generatedContent && (
        <div className="card">
          <div className="card-header">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">🎯 Generated Content</h3>
              <div className="flex space-x-2">
                <button
                  onClick={() => navigator.clipboard.writeText(generatedContent)}
                  className="btn-secondary text-sm"
                >
                  Copy to Clipboard
                </button>
                {onContentGenerated && (
                  <button
                    onClick={() => onContentGenerated({ 
                      content: generatedContent, 
                      template: selectedTemplate,
                      topic: topic.trim(),
                      keywords: targetKeywords.split(',').map(k => k.trim()).filter(k => k)
                    })}
                    className="btn-primary text-sm"
                  >
                    Use This Content
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="card-body">
            <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
              <pre className="whitespace-pre-wrap text-sm text-gray-800 font-sans leading-relaxed">
                {generatedContent}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Template Guide */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-semibold">💡 Template Usage Guide</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">🎯 Best Practices</h4>
              <ul className="space-y-1 text-gray-600">
                <li>• Be specific with your topic for better results</li>
                <li>• Use target keywords for SEO optimization</li>
                <li>• Add custom prompts for unique angles</li>
                <li>• Generate multiple versions and compare</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">🚀 Pro Tips</h4>
              <ul className="space-y-1 text-gray-600">
                <li>• Combine templates for comprehensive content</li>
                <li>• Use structure optimization for better flow</li>
                <li>• Review and edit generated content</li>
                <li>• Add personal insights and examples</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}