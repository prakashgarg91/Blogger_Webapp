import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Dashboard from '../components/Dashboard'
import { AuthProvider } from '../context/AuthContext'

describe('Dashboard', () => {
  it('renders welcome message and button', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <Dashboard />
        </AuthProvider>
      </MemoryRouter>
    )
    expect(screen.getByText(/Welcome to Blogger Manager/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /View Blogs/i })).toBeInTheDocument()
  })
})
