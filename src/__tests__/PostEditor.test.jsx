/* eslint-disable react/prop-types */
import React from 'react';
jest.mock('../services/aiService');
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import PostEditor from '../components/PostEditor';

jest.mock('react-quill', () => {
  const ReactQuill = ({ value, onChange }) => (
    <div
      data-testid="quill-editor"
      dangerouslySetInnerHTML={{ __html: value }}
      onChange={e => onChange(e.target.innerHTML)}
    />
  );
  return ReactQuill;
});

jest.mock('../services/bloggerApi', () => ({
  bloggerApi: {
    getPost: jest.fn(() => Promise.resolve({ title: 'Edit Title', content: 'Edit Content' })),
    updatePost: jest.fn(() => Promise.resolve()),
    createPost: jest.fn(() => Promise.resolve()),
  },
}));

describe('PostEditor', () => {
  it('renders new post form and submits', async () => {
    render(
      <MemoryRouter
        initialEntries={['/blog/123/post/new']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AuthProvider>
          <Routes>
            <Route path="/blog/:blogId/post/new" element={<PostEditor />} />
            <Route path="/blog/:blogId/posts" element={<div>Posts</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText(/New Post/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Title/i), { target: { value: 'My Post' } });
    const editor = screen.getByTestId('quill-editor');
    fireEvent.change(editor, { target: { innerHTML: '<p>Hello world</p>' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Post/i }));
    await waitFor(() => {
      expect(require('../services/bloggerApi').bloggerApi.createPost).toHaveBeenCalled();
    });
  });
});
