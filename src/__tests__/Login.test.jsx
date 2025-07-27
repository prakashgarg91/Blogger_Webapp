import React from 'react'
jest.mock('../utils/googleOAuth')
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import Login from '../components/Login'

describe('Login', () => {
  it('renders login heading and Google link', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <Login />
        </AuthProvider>
      </MemoryRouter>
    )
    expect(screen.getByText(/Sign in to your blogger management platform/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Sign in with Google/i })).toBeInTheDocument()
  })
})