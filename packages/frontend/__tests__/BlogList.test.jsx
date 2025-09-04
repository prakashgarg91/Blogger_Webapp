import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import BlogList from '../components/BlogList'
import { AuthProvider } from '../context/AuthContext'

jest.mock('../services/bloggerApi', () => ({
  bloggerApi: {
    getUserBlogs: jest.fn(() => Promise.resolve([
      { id: '1', name: 'Test Blog 1', posts: { totalItems: 5 } },
      { id: '2', name: 'Test Blog 2', posts: { totalItems: 8 } }
    ]))
  }
}))

describe('BlogList', () => {
  it('renders loading and then blog links', async () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <BlogList />
        </AuthProvider>
      </MemoryRouter>
    )
    expect(screen.getByText(/Loading your blogs/i)).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.getByText('Test Blog 1')).toBeInTheDocument()
      expect(screen.getByText('Test Blog 2')).toBeInTheDocument()
    })
  })
})
