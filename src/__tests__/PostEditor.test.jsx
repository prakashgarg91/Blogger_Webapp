import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import PostEditor from '../components/PostEditor'
import { AuthProvider } from '../context/AuthContext'

jest.mock('../services/bloggerApi', () => ({
  bloggerApi: {
    getPost: jest.fn(() => Promise.resolve({ title: 'Edit Title', content: 'Edit Content' })),
    updatePost: jest.fn(() => Promise.resolve()),
    createPost: jest.fn(() => Promise.resolve())
  }
}))

describe('PostEditor', () => {
  it('renders new post form and submits', async () => {
    render(
      <MemoryRouter initialEntries={["/blog/123/post/new"]}>
        <AuthProvider>
          <Routes>
            <Route path="/blog/:blogId/post/new" element={<PostEditor />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    )
    expect(screen.getByText(/New Post/i)).toBeInTheDocument()
    fireEvent.change(screen.getByPlaceholderText(/Title/i), { target: { value: 'My Post' } })
    fireEvent.change(screen.getByPlaceholderText(/Content/i), { target: { value: 'Hello world' } })
    fireEvent.click(screen.getByRole('button', { name: /Create/i }))
    await waitFor(() => {
      expect(require('../services/bloggerApi').bloggerApi.createPost).toHaveBeenCalled()
    })
  })
})
