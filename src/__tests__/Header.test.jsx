import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import Header from '../components/Header';

describe('Header', () => {
  it('renders main title and navigation links', () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <Header />
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: /Blogger Manager/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Health Check/i })).toBeInTheDocument();
  });
});
