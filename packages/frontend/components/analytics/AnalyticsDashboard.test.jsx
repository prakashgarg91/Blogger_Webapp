import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import AnalyticsDashboard from './AnalyticsDashboard'

// Mock recharts components
jest.mock('recharts', () => ({
  AreaChart: ({ children }) => <div data-testid="area-chart">{children}</div>,
  Area: () => <div data-testid="area" />,
  PieChart: ({ children }) => <div data-testid="pie-chart">{children}</div>,
  Pie: () => <div data-testid="pie" />,
  LineChart: ({ children }) => <div data-testid="line-chart">{children}</div>,
  Line: () => <div data-testid="line" />,
  XAxis: () => <div data-testid="x-axis" />,
  YAxis: () => <div data-testid="y-axis" />,
  CartesianGrid: () => <div data-testid="cartesian-grid" />,
  Tooltip: () => <div data-testid="tooltip" />,
  Legend: () => <div data-testid="legend" />,
  ResponsiveContainer: ({ children }) => <div data-testid="responsive-container">{children}</div>,
  Cell: () => <div data-testid="cell" />
}))

// Mock react-countup
jest.mock('react-countup', () => {
  return function CountUp({ end }) {
    return <span>{end}</span>
  }
})

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>
  }
}))

describe('AnalyticsDashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders dashboard header correctly', async () => {
    render(<AnalyticsDashboard />)
    
    await waitFor(() => {
      expect(screen.getByText('Analytics Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Track your blog performance and audience insights')).toBeInTheDocument()
    })
  })

  test('displays loading state initially', () => {
    render(<AnalyticsDashboard />)
    
    expect(screen.getByText('Loading analytics data...')).toBeInTheDocument()
  })

  test('renders KPI cards after loading', async () => {
    render(<AnalyticsDashboard />)
    
    await waitFor(() => {
      expect(screen.getByText('Total Views')).toBeInTheDocument()
      expect(screen.getByText('Total Comments')).toBeInTheDocument()
      expect(screen.getByText('Social Shares')).toBeInTheDocument()
      expect(screen.getByText('Engagement Rate')).toBeInTheDocument()
    }, { timeout: 2000 })
  })

  test('renders real-time activity section', async () => {
    render(<AnalyticsDashboard />)
    
    await waitFor(() => {
      expect(screen.getByText('Real-time Activity')).toBeInTheDocument()
      expect(screen.getByText('Current Visitors')).toBeInTheDocument()
      expect(screen.getByText('Avg Session Duration')).toBeInTheDocument()
      expect(screen.getByText('Bounce Rate')).toBeInTheDocument()
    }, { timeout: 2000 })
  })

  test('renders charts after loading', async () => {
    render(<AnalyticsDashboard />)
    
    await waitFor(() => {
      expect(screen.getByTestId('responsive-container')).toBeInTheDocument()
      expect(screen.getByText('Traffic Trends')).toBeInTheDocument()
      expect(screen.getByText('Audience Demographics')).toBeInTheDocument()
    }, { timeout: 2000 })
  })

  test('renders top performing posts section', async () => {
    render(<AnalyticsDashboard />)
    
    await waitFor(() => {
      expect(screen.getByText('Top Performing Posts')).toBeInTheDocument()
      expect(screen.getByText('Getting Started with React Hooks')).toBeInTheDocument()
    }, { timeout: 2000 })
  })

  test('has accessible time range selector', async () => {
    render(<AnalyticsDashboard />)
    
    await waitFor(() => {
      const timeRangeSelect = screen.getByDisplayValue('Last 7 days')
      expect(timeRangeSelect).toBeInTheDocument()
      expect(timeRangeSelect).toBeEnabled()
    }, { timeout: 2000 })
  })

  test('has accessible blog selector', async () => {
    render(<AnalyticsDashboard />)
    
    await waitFor(() => {
      const blogSelect = screen.getByDisplayValue('All Blogs')
      expect(blogSelect).toBeInTheDocument()
      expect(blogSelect).toBeEnabled()
    }, { timeout: 2000 })
  })

  test('displays performance metrics', async () => {
    render(<AnalyticsDashboard />)
    
    await waitFor(() => {
      expect(screen.getByText('Performance Metrics')).toBeInTheDocument()
      expect(screen.getByText('Page Load Time')).toBeInTheDocument()
      expect(screen.getByText('Bounce Rate')).toBeInTheDocument()
      expect(screen.getByText('Session Duration')).toBeInTheDocument()
      expect(screen.getByText('Pages per Session')).toBeInTheDocument()
    }, { timeout: 2000 })
  })
})