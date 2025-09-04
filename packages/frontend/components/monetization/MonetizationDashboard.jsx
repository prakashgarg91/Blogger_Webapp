import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import CountUp from 'react-countup'
import { 
  DollarSign, TrendingUp, CreditCard, 
  Users, Eye, BarChart3, Calendar,
  Settings, Download, RefreshCw, 
  Award, Target, Zap, Lock
} from 'lucide-react'
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
  BarChart, Bar
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card'
import { Button } from '../ui/Button'
import { Select } from '../ui/Select'
import { Badge } from '../ui/Badge'
import { Tabs } from '../ui/Tabs'
import { LoadingState } from '../ui/LoadingState'

const MonetizationDashboard = () => {
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState('30d')
  const [activeTab, setActiveTab] = useState('overview')
  const [monetizationData, setMonetizationData] = useState({
    overview: {
      totalRevenue: 0,
      monthlyRecurring: 0,
      subscribers: 0,
      conversionRate: 0
    },
    revenueData: [],
    subscriptionTiers: [],
    topContent: [],
    paymentMethods: []
  })

  useEffect(() => {
    fetchMonetizationData()
  }, [timeRange])

  const fetchMonetizationData = async () => {
    setLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      const mockData = generateMockMonetizationData()
      setMonetizationData(mockData)
    } catch (error) {
      console.error('Failed to fetch monetization data:', error)
    } finally {
      setLoading(false)
    }
  }

  const generateMockMonetizationData = () => {
    const days = parseInt(timeRange.replace('d', ''))
    const revenueData = []
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      revenueData.push({
        date: date.toISOString().split('T')[0],
        revenue: Math.floor(Math.random() * 1000) + 200,
        subscriptions: Math.floor(Math.random() * 50) + 10,
        oneTime: Math.floor(Math.random() * 300) + 50
      })
    }

    return {
      overview: {
        totalRevenue: 45672.50,
        monthlyRecurring: 12450.00,
        subscribers: 285,
        conversionRate: 3.2
      },
      revenueData,
      subscriptionTiers: [
        { name: 'Basic', price: 9.99, subscribers: 150, revenue: 1498.50, color: '#0088FE' },
        { name: 'Pro', price: 19.99, subscribers: 85, revenue: 1699.15, color: '#00C49F' },
        { name: 'Premium', price: 39.99, subscribers: 50, revenue: 1999.50, color: '#FFBB28' }
      ],
      topContent: [
        { title: 'React Masterclass Series', revenue: 2450.00, views: 12500, conversion: 4.2 },
        { title: 'Advanced TypeScript Guide', revenue: 1890.50, views: 8900, conversion: 3.8 },
        { title: 'Full-Stack Development Course', revenue: 1650.75, views: 11200, conversion: 3.1 },
        { title: 'UI/UX Design Principles', revenue: 1320.25, views: 9800, conversion: 2.9 }
      ],
      paymentMethods: [
        { method: 'Credit Card', percentage: 65, amount: 29687.13 },
        { method: 'PayPal', percentage: 25, amount: 11418.13 },
        { method: 'Bank Transfer', percentage: 10, amount: 4567.25 }
      ]
    }
  }

  const StatCard = ({ title, value, subtitle, icon: Icon, trend, format = 'number', color = 'blue' }) => {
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
                    {format === 'currency' ? '$' : ''}
                    <CountUp 
                      end={value} 
                      duration={2} 
                      separator="," 
                      decimals={format === 'currency' ? 2 : 0}
                    />
                    {format === 'percentage' ? '%' : ''}
                  </p>
                  {trend && (
                    <div className={`flex items-center ml-2 ${
                      trend > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      <TrendingUp className="w-4 h-4" />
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

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'subscriptions', label: 'Subscriptions', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'settings', label: 'Settings', icon: Settings }
  ]

  if (loading) {
    return <LoadingState message="Loading monetization data..." />
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Monetization Dashboard</h1>
          <p className="text-gray-600 mt-1">Track revenue, subscriptions, and growth metrics</p>
        </div>
        <div className="flex gap-4">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="365d">Last year</option>
          </Select>
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
          <Button onClick={fetchMonetizationData}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Revenue"
          value={monetizationData.overview.totalRevenue}
          subtitle="All time"
          icon={DollarSign}
          trend={18.5}
          format="currency"
          color="green"
        />
        <StatCard
          title="Monthly Recurring"
          value={monetizationData.overview.monthlyRecurring}
          subtitle="MRR this month"
          icon={RefreshCw}
          trend={12.3}
          format="currency"
          color="blue"
        />
        <StatCard
          title="Active Subscribers"
          value={monetizationData.overview.subscribers}
          subtitle="Paying customers"
          icon={Users}
          trend={8.7}
          color="purple"
        />
        <StatCard
          title="Conversion Rate"
          value={monetizationData.overview.conversionRate}
          subtitle="Visitor to subscriber"
          icon={Target}
          trend={-1.2}
          format="percentage"
          color="orange"
        />
      </div>

      {/* Tabs */}
      <Tabs activeTab={activeTab} onTabChange={setActiveTab} tabs={tabs} />

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Revenue Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monetizationData.revenueData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`$${value}`, 'Revenue']} />
                    <Line 
                      type="monotone" 
                      dataKey="revenue" 
                      stroke="#0088FE" 
                      strokeWidth={2}
                      dot={{ fill: '#0088FE' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Subscription Tiers */}
          <Card>
            <CardHeader>
              <CardTitle>Subscription Tiers</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={monetizationData.subscriptionTiers}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, subscribers }) => `${name}: ${subscribers}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="subscribers"
                    >
                      {monetizationData.subscriptionTiers.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [value, 'Subscribers']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Top Performing Content */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Top Performing Content</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {monetizationData.topContent.map((content, index) => (
                  <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{content.title}</h3>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <Eye className="w-4 h-4" />
                          {content.views.toLocaleString()} views
                        </span>
                        <span className="flex items-center gap-1">
                          <Target className="w-4 h-4" />
                          {content.conversion}% conversion
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-green-600">
                        ${content.revenue.toFixed(2)}
                      </div>
                      <div className="text-sm text-gray-600">Revenue</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Subscriptions Tab */}
      {activeTab === 'subscriptions' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Subscription Plans */}
          {monetizationData.subscriptionTiers.map((tier, index) => (
            <Card key={index}>
              <CardContent className="p-6">
                <div className="text-center">
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{tier.name}</h3>
                  <div className="text-3xl font-bold text-blue-600 mb-4">
                    ${tier.price}<span className="text-lg text-gray-600">/month</span>
                  </div>
                  
                  <div className="space-y-2 mb-6">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subscribers</span>
                      <span className="font-medium">{tier.subscribers}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Monthly Revenue</span>
                      <span className="font-medium">${tier.revenue.toFixed(2)}</span>
                    </div>
                  </div>
                  
                  <Button className="w-full">
                    Manage Plan
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Payment Methods */}
          <Card>
            <CardHeader>
              <CardTitle>Payment Methods</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {monetizationData.paymentMethods.map((method, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-5 h-5 text-gray-400" />
                      <span className="font-medium">{method.method}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="font-medium">${method.amount.toFixed(2)}</div>
                        <div className="text-sm text-gray-600">{method.percentage}%</div>
                      </div>
                      <div className="w-24 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ width: `${method.percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Subscription vs One-time Revenue */}
          <Card>
            <CardHeader>
              <CardTitle>Revenue Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monetizationData.revenueData.slice(-7)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="subscriptions" stackId="a" fill="#0088FE" />
                    <Bar dataKey="oneTime" stackId="a" fill="#00C49F" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">Stripe Integration</h4>
                  <p className="text-sm text-gray-600">Process payments securely</p>
                </div>
                <Badge variant="success">Connected</Badge>
              </div>
              
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <h4 className="font-medium">PayPal Integration</h4>
                  <p className="text-sm text-gray-600">Alternative payment method</p>
                </div>
                <Badge variant="success">Connected</Badge>
              </div>
              
              <Button className="w-full">
                <Settings className="w-4 h-4 mr-2" />
                Payment Settings
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Subscription Features</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {[
                  { name: 'Free Trial Period', description: '7-day trial for new users' },
                  { name: 'Proration', description: 'Automatic billing adjustments' },
                  { name: 'Dunning Management', description: 'Failed payment recovery' },
                  { name: 'Usage-based Billing', description: 'Charge based on usage metrics' }
                ].map((feature, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <h4 className="font-medium text-sm">{feature.name}</h4>
                      <p className="text-xs text-gray-600">{feature.description}</p>
                    </div>
                    <Badge variant={index < 2 ? 'success' : 'secondary'}>
                      {index < 2 ? 'Active' : 'Pro'}
                    </Badge>
                  </div>
                ))}
              </div>
              
              <Button variant="outline" className="w-full">
                <Zap className="w-4 h-4 mr-2" />
                Upgrade Features
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

export default MonetizationDashboard