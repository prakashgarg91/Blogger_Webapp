import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import PostList from '../components/PostList'
import { AuthProvider } from '../context/AuthContext'

jest.mock('../services/bloggerApi', () => ({
  bloggerApi: {
    getBlogPosts: jest.fn(() => Promise.resolve([
      { id: '1', title: 'Test Post 1' },
      { id: '2', title: 'Test Post 2' }
    ])),
    getPostComments: jest.fn(() => Promise.resolve([]))
  }
}))

jest.mock('../services/geminiApi', () => ({
  geminiApi: {
    generateContent: jest.fn(() => Promise.resolve('mocked AI content')),
    getSelectedModel: jest.fn(() => 'gemini-1.5-flash'),
    setSelectedModel: jest.fn(),
    getAvailableModels: jest.fn(() => ({
      'gemini-1.5-flash': 'Gemini 1.5 Flash (Fast & Efficient)',
      'gemini-1.5-pro': 'Gemini 1.5 Pro (High Quality)',
      'gemini-1.0-pro': 'Gemini 1.0 Pro (Stable)',
    }))
  }
}))

describe('PostList', () => {
  it('renders loading and then post links', async () => {
    render(
      <MemoryRouter initialEntries={["/blog/123/posts"]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <Routes>
            <Route path="/blog/:blogId/posts" element={<PostList />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    )
    expect(screen.getByText(/Loading posts/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByText('Test Post 1')).toBeInTheDocument()
      expect(screen.getByText('Test Post 2')).toBeInTheDocument()
    })
  })
})
