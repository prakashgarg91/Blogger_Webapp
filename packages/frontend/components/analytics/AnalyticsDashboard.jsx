import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer,
  AreaChart, Area
} from 'recharts'
import CountUp from 'react-countup'
import { 
  TrendingUp, TrendingDown, Eye, MessageCircle, 
  Share2, Users, Calendar, Activity, Clock,
  Target, Award, Zap
} from 'lucide-react'
import { format, subDays, startOfWeek, endOfWeek } from 'date-fns'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card'
import { Select } from '../ui/Select'
import { Button } from '../ui/Button'
import { LoadingState } from '../ui/LoadingState'

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8']

const AnalyticsDashboard = () => {
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('7d')
  const [selectedBlog, setSelectedBlog] = useState('all')
  const [analyticsData, setAnalyticsData] = useState({
    overview: {
      totalViews: 0,
      totalComments: 0,
      totalShares: 0,
      engagementRate: 0
    },
    trends: [],
    topPosts: [],
    audienceData: [],
    performanceMetrics: [],
    realtimeData: {}
  })

  useEffect(() => {
    fetchAnalyticsData()
    const interval = setInterval(fetchRealtimeData, 30000) // Update every 30 seconds
    return () => clearInterval(interval)
  }, [timeRange, selectedBlog])

  const fetchAnalyticsData = async () => {
    setLoading(true)
    try {
      // Simulated API call - replace with actual analytics API
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      const mockData = generateMockAnalyticsData()
      setAnalyticsData(mockData)
    } catch (error) {
      console.error('Failed to fetch analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchRealtimeData = async () => {
    try {
      // Simulated real-time data fetch
      const realtimeData = {
        currentVisitors: Math.floor(Math.random() * 50) + 10,
        avgSessionDuration: Math.floor(Math.random() * 300) + 120,
        bounceRate: Math.floor(Math.random() * 40) + 30
      }
      setAnalyticsData(prev => ({
        ...prev,
        realtimeData
      }))
    } catch (error) {
      console.error('Failed to fetch real-time data:', error)
    }
  }

  const generateMockAnalyticsData = () => {
    const days = parseInt(timeRange.replace('d', ''))
    const trends = []
    
    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(new Date(), i)
      trends.push({
        date: format(date, 'MMM dd'),
        views: Math.floor(Math.random() * 1000) + 200,
        comments: Math.floor(Math.random() * 50) + 5,
        shares: Math.floor(Math.random() * 30) + 2,
        engagement: Math.floor(Math.random() * 15) + 2
      })
    }

    return {
      overview: {
        totalViews: 45672,
        totalComments: 1234,
        totalShares: 567,
        engagementRate: 7.8
      },
      trends,
      topPosts: [
        { title: 'Getting Started with React Hooks', views: 2345, comments: 67, engagement: 8.5 },
        { title: 'Advanced TypeScript Patterns', views: 1987, comments: 45, engagement: 7.2 },
        { title: 'Building Modern UIs with Tailwind', views: 1654, comments: 38, engagement: 6.9 },
        { title: 'Next.js Performance Optimization', views: 1432, comments: 29, engagement: 6.1 },
        { title: 'React Testing Best Practices', views: 1289, comments: 34, engagement: 5.8 }
      ],
      audienceData: [
        { name: 'Developers', value: 45, count: 2580 },
        { name: 'Students', value: 30, count: 1720 },
        { name: 'Entrepreneurs', value: 15, count: 860 },
        { name: 'Designers', value: 10, count: 573 }
      ],
      performanceMetrics: [
        { metric: 'Page Load Time', value: 2.3, unit: 's', trend: 'down' },
        { metric: 'Bounce Rate', value: 32.5, unit: '%', trend: 'down' },
        { metric: 'Session Duration', value: 4.2, unit: 'min', trend: 'up' },
        { metric: 'Pages per Session', value: 3.8, unit: '', trend: 'up' }
      ],
      realtimeData: {
        currentVisitors: 23,
        avgSessionDuration: 245,
        bounceRate: 35
      }
    }
  }

  const StatCard = ({ title, value, subtitle, icon: Icon, trend, color = 'blue' }) => {
    const colorClasses = {
      blue: 'text-blue-600 bg-blue-50',
      green: 'text-green-600 bg-green-50',
      purple: 'text-purple-600 bg-purple-50',
      orange: 'text-orange-600 bg-orange-50'
    }

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{title}</p>
                <div className="flex items-baseline mt-2">
                  <p className="text-3xl font-bold text-gray-900">
                    <CountUp end={value} duration={2} separator="," />
                  </p>
                  {trend && (
                    <div className={`flex items-center ml-2 ${
                      trend > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {trend > 0 ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      <span className="text-sm ml-1">{Math.abs(trend)}%</span>
                    </div>
                  )}
                </div>
                {subtitle && (
                  <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
                )}
              </div>
              <div className={`p-3 rounded-full ${colorClasses[color]}`}>
                <Icon className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    )
  }

  if (loading) {
    return <LoadingState message="Loading analytics data..." />
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600 mt-1">Track your blog performance and audience insights</p>
        </div>
        <div className="flex gap-4">
          <Select
            value={selectedBlog}
            onValueChange={setSelectedBlog}
            placeholder="Select Blog"
          >
            <option value="all">All Blogs</option>
            <option value="tech-blog">Tech Blog</option>
            <option value="personal-blog">Personal Blog</option>
          </Select>
          <Select
            value={timeRange}
            onValueChange={setTimeRange}
            placeholder="Time Range"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </Select>
        </div>
      </div>

      {/* Real-time Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-green-600" />
            Real-time Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                <CountUp end={analyticsData.realtimeData.currentVisitors} duration={1} />
              </div>
              <div className="text-sm text-gray-600">Current Visitors</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                <CountUp end={analyticsData.realtimeData.avgSessionDuration} duration={1} />s
              </div>
              <div className="text-sm text-gray-600">Avg Session Duration</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                <CountUp end={analyticsData.realtimeData.bounceRate} duration={1} />%
              </div>
              <div className="text-sm text-gray-600">Bounce Rate</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Views"
          value={analyticsData.overview.totalViews}
          subtitle="This period"
          icon={Eye}
          trend={12.5}
          color="blue"
        />
        <StatCard
          title="Total Comments"
          value={analyticsData.overview.totalComments}
          subtitle="Engagement growing"
          icon={MessageCircle}
          trend={8.2}
          color="green"
        />
        <StatCard
          title="Social Shares"
          value={analyticsData.overview.totalShares}
          subtitle="Cross-platform"
          icon={Share2}
          trend={15.7}
          color="purple"
        />
        <StatCard
          title="Engagement Rate"
          value={analyticsData.overview.engagementRate}
          subtitle="Average %"
          icon={Target}
          trend={-2.1}
          color="orange"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Traffic Trends */}
        <Card>
          <CardHeader>
            <CardTitle>Traffic Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analyticsData.trends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="views"
                    stackId="1"
                    stroke="#0088FE"
                    fill="#0088FE"
                    fillOpacity={0.6}
                  />
                  <Area
                    type="monotone"
                    dataKey="comments"
                    stackId="2"
                    stroke="#00C49F"
                    fill="#00C49F"
                    fillOpacity={0.6}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Audience Demographics */}
        <Card>
          <CardHeader>
            <CardTitle>Audience Demographics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analyticsData.audienceData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {analyticsData.audienceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Performing Posts */}
      <Card>
        <CardHeader>
          <CardTitle>Top Performing Posts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {analyticsData.topPosts.map((post, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{post.title}</h3>
                  <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                      <Eye className="w-4 h-4" />
                      {post.views.toLocaleString()} views
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageCircle className="w-4 h-4" />
                      {post.comments} comments
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-blue-600">{post.engagement}%</div>
                  <div className="text-sm text-gray-600">Engagement</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Performance Metrics */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Metrics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {analyticsData.performanceMetrics.map((metric, index) => (
              <div key={index} className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <span className="text-2xl font-bold">
                    {metric.value}
                    {metric.unit}
                  </span>
                  {metric.trend === 'up' ? (
                    <TrendingUp className="w-5 h-5 text-green-600" />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-red-600" />
                  )}
                </div>
                <div className="text-sm text-gray-600">{metric.metric}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default AnalyticsDashboard