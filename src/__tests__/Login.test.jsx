import React from 'react'
import { render, screen, act } from '@testing-library/react'
import Login from '../components/Login'
import { AuthProvider, useAuth } from '../context/AuthContext'
import * as GoogleOAuth from '@react-oauth/google'

jest.mock('@react-oauth/google', () => ({
  GoogleLogin: ({ onSuccess, onError }) => (
    <button onClick={() => onSuccess({ credential: 'test-token' })}>Sign in with Google</button>
  )
}))

describe('Login', () => {
  it('renders login heading and Google button', () => {
    render(
      <AuthProvider>
        <Login />
      </AuthProvider>
    )
    expect(screen.getByText(/Sign in to Manage Your Blogs/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Sign in with Google/i })).toBeInTheDocument()
  })

  it('sets accessToken and user in context on Google login', () => {
    // Helper component to show context values
    function ShowAuth() {
      const { accessToken, user } = useAuth()
      return (
        <div>
          <span data-testid="token">{accessToken}</span>
          <span data-testid="user">{user ? 'yes' : 'no'}</span>
        </div>
      )
    }
    render(
      <AuthProvider>
        <Login />
        <ShowAuth />
      </AuthProvider>
    )
    const button = screen.getByRole('button', { name: /Sign in with Google/i })
    act(() => {
      button.click()
    })
    expect(screen.getByTestId('token').textContent).toBe('test-token')
    expect(screen.getByTestId('user').textContent).toBe('yes')
  })

  it('shows alert on Google login error', () => {
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {})
    // Custom GoogleLogin mock triggers onError
    const GoogleLoginError = ({ onError }) => (
      <button onClick={() => onError()}>Sign in with Google</button>
    )
    jest.mock('@react-oauth/google', () => ({ GoogleLogin: GoogleLoginError }))
    // Re-import Login to use the new mock
    const LoginWithError = require('../components/Login').default
    render(
      <AuthProvider>
        <LoginWithError />
      </AuthProvider>
    )
    const button = screen.getByRole('button', { name: /Sign in with Google/i })
    act(() => {
      button.click()
    })
    expect(alertSpy).toHaveBeenCalledWith('Login Failed')
    alertSpy.mockRestore()
  })
})
