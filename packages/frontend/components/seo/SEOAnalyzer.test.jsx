import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import SEOAnalyzer from './SEOAnalyzer'

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>
  }
}))

describe('SEOAnalyzer', () => {
  const mockProps = {
    postContent: '<h1>Test Title</h1><p>This is test content with some keywords.</p>',
    postTitle: 'Test Blog Post Title',
    postUrl: 'https://example.com/test-post'
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('renders SEO analyzer header correctly', () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    expect(screen.getByText('SEO Analyzer')).toBeInTheDocument()
    expect(screen.getByText('Optimize your content for search engines')).toBeInTheDocument()
  })

  test('displays loading state during analysis', () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    expect(screen.getByText('Analyzing SEO performance...')).toBeInTheDocument()
  })

  test('renders tab navigation', async () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('SEO Analysis')).toBeInTheDocument()
      expect(screen.getByText('Meta Tags')).toBeInTheDocument()
      expect(screen.getByText('Social Preview')).toBeInTheDocument()
      expect(screen.getByText('Recommendations')).toBeInTheDocument()
    }, { timeout: 2500 })
  })

  test('displays SEO score after analysis', async () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('SEO Score')).toBeInTheDocument()
    }, { timeout: 2500 })
  })

  test('shows SEO analysis checks', async () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    await waitFor(() => {
      expect(screen.getByText('Title Length')).toBeInTheDocument()
      expect(screen.getByText('Meta Description')).toBeInTheDocument()
      expect(screen.getByText('Heading Structure')).toBeInTheDocument()
      expect(screen.getByText('Keyword Density')).toBeInTheDocument()
    }, { timeout: 2500 })
  })

  test('allows switching to meta tags tab', async () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    await waitFor(() => {
      const metaTab = screen.getByText('Meta Tags')
      fireEvent.click(metaTab)
      
      expect(screen.getByText('Basic Meta Tags')).toBeInTheDocument()
      expect(screen.getByText('Open Graph Tags')).toBeInTheDocument()
      expect(screen.getByText('Twitter Cards')).toBeInTheDocument()
    }, { timeout: 2500 })
  })

  test('meta tags form has proper inputs', async () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    await waitFor(() => {
      const metaTab = screen.getByText('Meta Tags')
      fireEvent.click(metaTab)
      
      expect(screen.getByLabelText('Meta Title')).toBeInTheDocument()
      expect(screen.getByLabelText('Meta Description')).toBeInTheDocument()
      expect(screen.getByLabelText('Keywords')).toBeInTheDocument()
    }, { timeout: 2500 })
  })

  test('allows switching to social preview tab', async () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    await waitFor(() => {
      const previewTab = screen.getByText('Social Preview')
      fireEvent.click(previewTab)
      
      expect(screen.getByText('Facebook Preview')).toBeInTheDocument()
      expect(screen.getByText('Twitter Preview')).toBeInTheDocument()
    }, { timeout: 2500 })
  })

  test('shows recommendations tab', async () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    await waitFor(() => {
      const recommendationsTab = screen.getByText('Recommendations')
      fireEvent.click(recommendationsTab)
      
      expect(screen.getByText('SEO Recommendations')).toBeInTheDocument()
    }, { timeout: 2500 })
  })

  test('has re-analyze button', async () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    await waitFor(() => {
      const reAnalyzeButton = screen.getByText('Re-analyze Content')
      expect(reAnalyzeButton).toBeInTheDocument()
      expect(reAnalyzeButton).toBeEnabled()
    }, { timeout: 2500 })
  })

  test('updates meta title input', async () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    await waitFor(() => {
      const metaTab = screen.getByText('Meta Tags')
      fireEvent.click(metaTab)
      
      const titleInput = screen.getByLabelText('Meta Title')
      fireEvent.change(titleInput, { target: { value: 'New SEO Title' } })
      
      expect(titleInput.value).toBe('New SEO Title')
    }, { timeout: 2500 })
  })

  test('character counter works for meta description', async () => {
    render(<SEOAnalyzer {...mockProps} />)
    
    await waitFor(() => {
      const metaTab = screen.getByText('Meta Tags')
      fireEvent.click(metaTab)
      
      const descInput = screen.getByLabelText('Meta Description')
      fireEvent.change(descInput, { target: { value: 'Test description' } })
      
      expect(screen.getByText('16/160 characters')).toBeInTheDocument()
    }, { timeout: 2500 })
  })

  test('handles empty content gracefully', async () => {
    render(<SEOAnalyzer postContent="" postTitle="" />)
    
    await waitFor(() => {
      expect(screen.getByText('SEO Score')).toBeInTheDocument()
    }, { timeout: 2500 })
  })
})