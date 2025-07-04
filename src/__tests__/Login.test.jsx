/* eslint-disable react/prop-types */
import React from 'react'
import { render, screen, act } from '@testing-library/react'
import Login from '../components/Login'
import { AuthProvider, useAuth } from '../context/AuthContext'

// Configurable mock
let mockShouldError = false;
jest.mock('@react-oauth/google', () => ({
  GoogleLogin: ({ onSuccess, onError }) => (
    <button onClick={() => {
      if (mockShouldError) {
        onError();
      } else {
        onSuccess({ credential: 'test-token' });
      }
    }}>Sign in with Google</button>
  )
}));

describe('Login', () => {
  // Reset mock before each test
  beforeEach(() => {
    mockShouldError = false;
  });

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
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    mockShouldError = true; // Configure mock to throw an error

    render(
      <AuthProvider>
        <Login />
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