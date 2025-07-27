import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PostList from '../components/PostList';
import { AuthProvider } from '../context/AuthContext';

jest.mock('../services/aiService');

jest.mock('../services/bloggerApi', () => ({
  bloggerApi: {
    getBlogPosts: jest.fn(() =>
      Promise.resolve([
        { id: '1', title: 'Test Post 1' },
        { id: '2', title: 'Test Post 2' },
      ])
    ),
    getPostComments: jest.fn(() => Promise.resolve([])),
  },
}));

describe('PostList', () => {
  it('renders loading and then post links', async () => {
    render(
      <MemoryRouter
        initialEntries={['/blog/123/posts']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AuthProvider>
          <Routes>
            <Route path="/blog/:blogId/posts" element={<PostList />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/Loading posts/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Test Post 1')).toBeInTheDocument();
      expect(screen.getByText('Test Post 2')).toBeInTheDocument();
    });
  });
});
