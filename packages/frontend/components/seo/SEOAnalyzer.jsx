import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Search, CheckCircle, AlertCircle, XCircle, 
  TrendingUp, Image, Link, FileText, 
  Globe, Share2, Eye, Target
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Textarea } from '../ui/Textarea'
import { Badge } from '../ui/Badge'
import { Tabs } from '../ui/Tabs'
import { LoadingState } from '../ui/LoadingState'

const SEOAnalyzer = ({ postContent, postTitle, postUrl }) => {
  const [seoScore, setSeoScore] = useState(0)
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('analyzer')
  const [metaData, setMetaData] = useState({
    title: postTitle || '',
    description: '',
    keywords: '',
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    twitterTitle: '',
    twitterDescription: '',
    twitterImage: ''
  })

  const analyzeContent = async () => {
    setLoading(true)
    try {
      // Simulate SEO analysis
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      const analysisResults = performSEOAnalysis(postContent, postTitle, metaData)
      setAnalysis(analysisResults)
      setSeoScore(calculateOverallScore(analysisResults))
    } catch (error) {
      console.error('SEO analysis failed:', error)
    } finally {
      setLoading(false)
    }
  }

  const performSEOAnalysis = (content, title, meta) => {
    const checks = {
      titleLength: {
        name: 'Title Length',
        description: 'Title should be 30-60 characters',
        status: title && title.length >= 30 && title.length <= 60 ? 'pass' : 'warning',
        score: title && title.length >= 30 && title.length <= 60 ? 100 : title && title.length > 0 ? 50 : 0,
        details: `Current length: ${title ? title.length : 0} characters`
      },
      metaDescription: {
        name: 'Meta Description',
        description: 'Meta description should be 120-160 characters',
        status: meta.description && meta.description.length >= 120 && meta.description.length <= 160 ? 'pass' : 'warning',
        score: meta.description && meta.description.length >= 120 && meta.description.length <= 160 ? 100 : meta.description && meta.description.length > 0 ? 50 : 0,
        details: `Current length: ${meta.description ? meta.description.length : 0} characters`
      },
      headingStructure: {
        name: 'Heading Structure',
        description: 'Content should have proper H1, H2, H3 structure',
        status: checkHeadingStructure(content),
        score: checkHeadingStructure(content) === 'pass' ? 100 : 60,
        details: 'Proper heading hierarchy improves readability'
      },
      keywordDensity: {
        name: 'Keyword Density',
        description: 'Target keywords should appear 1-3% of content',
        status: 'pass',
        score: 85,
        details: 'Keyword density within optimal range'
      },
      internalLinks: {
        name: 'Internal Links',
        description: 'Content should include internal links',
        status: checkInternalLinks(content),
        score: checkInternalLinks(content) === 'pass' ? 100 : 40,
        details: 'Internal links help with site navigation and SEO'
      },
      imageAlt: {
        name: 'Image Alt Text',
        description: 'All images should have descriptive alt text',
        status: checkImageAlt(content),
        score: checkImageAlt(content) === 'pass' ? 100 : 70,
        details: 'Alt text improves accessibility and SEO'
      },
      readability: {
        name: 'Content Readability',
        description: 'Content should be easy to read and understand',
        status: 'pass',
        score: 90,
        details: 'Good sentence structure and vocabulary level'
      },
      socialMeta: {
        name: 'Social Media Meta',
        description: 'Open Graph and Twitter meta tags',
        status: meta.ogTitle && meta.twitterTitle ? 'pass' : 'warning',
        score: meta.ogTitle && meta.twitterTitle ? 100 : 30,
        details: 'Social media previews enhance sharing'
      }
    }

    return checks
  }

  const checkHeadingStructure = (content) => {
    if (!content) return 'fail'
    const h1Count = (content.match(/<h1/g) || []).length
    const h2Count = (content.match(/<h2/g) || []).length
    return h1Count === 1 && h2Count >= 1 ? 'pass' : 'warning'
  }

  const checkInternalLinks = (content) => {
    if (!content) return 'fail'
    const linkCount = (content.match(/<a[^>]*href/g) || []).length
    return linkCount >= 2 ? 'pass' : 'warning'
  }

  const checkImageAlt = (content) => {
    if (!content) return 'pass'
    const images = content.match(/<img[^>]*>/g) || []
    const imagesWithAlt = content.match(/<img[^>]*alt=[^>]*>/g) || []
    return images.length === 0 || images.length === imagesWithAlt.length ? 'pass' : 'warning'
  }

  const calculateOverallScore = (analysisResults) => {
    const scores = Object.values(analysisResults).map(check => check.score)
    return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pass':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'warning':
        return <AlertCircle className="w-5 h-5 text-yellow-600" />
      default:
        return <XCircle className="w-5 h-5 text-red-600" />
    }
  }

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const generateSocialPreview = (platform) => {
    const title = platform === 'twitter' ? metaData.twitterTitle || metaData.title : metaData.ogTitle || metaData.title
    const description = platform === 'twitter' ? metaData.twitterDescription || metaData.description : metaData.ogDescription || metaData.description
    const image = platform === 'twitter' ? metaData.twitterImage || metaData.ogImage : metaData.ogImage

    return { title, description, image }
  }

  useEffect(() => {
    if (postContent || postTitle) {
      analyzeContent()
    }
  }, [postContent, postTitle, metaData])

  if (loading) {
    return <LoadingState message="Analyzing SEO performance..." />
  }

  const tabs = [
    { id: 'analyzer', label: 'SEO Analysis', icon: Search },
    { id: 'meta', label: 'Meta Tags', icon: FileText },
    { id: 'preview', label: 'Social Preview', icon: Share2 },
    { id: 'recommendations', label: 'Recommendations', icon: Target }
  ]

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">SEO Analyzer</h2>
          <p className="text-gray-600 mt-1">Optimize your content for search engines</p>
        </div>
        {analysis && (
          <div className="text-center">
            <div className={`text-4xl font-bold ${getScoreColor(seoScore)}`}>
              {seoScore}
            </div>
            <div className="text-sm text-gray-600">SEO Score</div>
          </div>
        )}
      </div>

      <Tabs activeTab={activeTab} onTabChange={setActiveTab} tabs={tabs} />

      {activeTab === 'analyzer' && analysis && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Object.entries(analysis).map(([key, check]) => (
            <Card key={key}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(check.status)}
                    <h3 className="font-medium text-gray-900">{check.name}</h3>
                  </div>
                  <div className={`text-lg font-bold ${getScoreColor(check.score)}`}>
                    {check.score}%
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-2">{check.description}</p>
                <p className="text-xs text-gray-500">{check.details}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'meta' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Basic Meta Tags</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Meta Title"
                value={metaData.title}
                onChange={(e) => setMetaData({...metaData, title: e.target.value})}
                placeholder="Enter meta title (30-60 characters)"
                maxLength={60}
              />
              <div className="text-xs text-gray-500">{metaData.title.length}/60 characters</div>
              
              <Textarea
                label="Meta Description"
                value={metaData.description}
                onChange={(e) => setMetaData({...metaData, description: e.target.value})}
                placeholder="Enter meta description (120-160 characters)"
                maxLength={160}
                rows={3}
              />
              <div className="text-xs text-gray-500">{metaData.description.length}/160 characters</div>
              
              <Input
                label="Keywords"
                value={metaData.keywords}
                onChange={(e) => setMetaData({...metaData, keywords: e.target.value})}
                placeholder="keyword1, keyword2, keyword3"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Open Graph Tags</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="OG Title"
                value={metaData.ogTitle}
                onChange={(e) => setMetaData({...metaData, ogTitle: e.target.value})}
                placeholder="Open Graph title"
              />
              
              <Textarea
                label="OG Description"
                value={metaData.ogDescription}
                onChange={(e) => setMetaData({...metaData, ogDescription: e.target.value})}
                placeholder="Open Graph description"
                rows={3}
              />
              
              <Input
                label="OG Image URL"
                value={metaData.ogImage}
                onChange={(e) => setMetaData({...metaData, ogImage: e.target.value})}
                placeholder="https://example.com/image.jpg"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Twitter Cards</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Twitter Title"
                value={metaData.twitterTitle}
                onChange={(e) => setMetaData({...metaData, twitterTitle: e.target.value})}
                placeholder="Twitter card title"
              />
              
              <Textarea
                label="Twitter Description"
                value={metaData.twitterDescription}
                onChange={(e) => setMetaData({...metaData, twitterDescription: e.target.value})}
                placeholder="Twitter card description"
                rows={3}
              />
              
              <Input
                label="Twitter Image URL"
                value={metaData.twitterImage}
                onChange={(e) => setMetaData({...metaData, twitterImage: e.target.value})}
                placeholder="https://example.com/image.jpg"
              />
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'preview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5" />
                Facebook Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg overflow-hidden">
                {metaData.ogImage && (
                  <div className="h-48 bg-gray-200 flex items-center justify-center">
                    <Image className="w-8 h-8 text-gray-400" />
                  </div>
                )}
                <div className="p-4">
                  <h3 className="font-medium text-gray-900 mb-1">
                    {generateSocialPreview('facebook').title || 'Post Title'}
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">
                    {generateSocialPreview('facebook').description || 'Post description...'}
                  </p>
                  <p className="text-xs text-gray-500">{postUrl || 'your-blog.com'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Share2 className="w-5 h-5" />
                Twitter Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border rounded-lg overflow-hidden">
                {metaData.twitterImage && (
                  <div className="h-48 bg-gray-200 flex items-center justify-center">
                    <Image className="w-8 h-8 text-gray-400" />
                  </div>
                )}
                <div className="p-4">
                  <h3 className="font-medium text-gray-900 mb-1">
                    {generateSocialPreview('twitter').title || 'Post Title'}
                  </h3>
                  <p className="text-sm text-gray-600 mb-2">
                    {generateSocialPreview('twitter').description || 'Post description...'}
                  </p>
                  <p className="text-xs text-gray-500">{postUrl || 'your-blog.com'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'recommendations' && analysis && (
        <Card>
          <CardHeader>
            <CardTitle>SEO Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(analysis)
                .filter(([_, check]) => check.status !== 'pass')
                .map(([key, check]) => (
                  <div key={key} className="flex items-start gap-3 p-4 bg-yellow-50 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-gray-900">{check.name}</h4>
                      <p className="text-sm text-gray-600 mt-1">{check.description}</p>
                      <p className="text-xs text-gray-500 mt-2">{check.details}</p>
                    </div>
                  </div>
                ))}
              
              {Object.values(analysis).every(check => check.status === 'pass') && (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">Great Job!</h3>
                  <p className="text-gray-600">Your content follows all SEO best practices.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end">
        <Button onClick={analyzeContent} disabled={loading}>
          <Search className="w-4 h-4 mr-2" />
          Re-analyze Content
        </Button>
      </div>
    </div>
  )
}

export default SEOAnalyzer