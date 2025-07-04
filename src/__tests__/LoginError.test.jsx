/* eslint-disable react/prop-types */
jest.mock('../utils/googleOAuth')
import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import Login from '../components/Login'

describe('Login (error case)', () => {
  it('renders Google login link', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <Login />
        </AuthProvider>
      </MemoryRouter>
    )
    expect(screen.getByRole('link', { name: /Sign in with Google/i })).toBeInTheDocument()
  })
})
