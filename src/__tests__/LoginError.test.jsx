/* eslint-disable react/prop-types */
import React from 'react'
import { render, screen, act } from '@testing-library/react'
import { AuthProvider } from '../context/AuthContext'

// Mock GoogleLogin to trigger onError
jest.mock('@react-oauth/google', () => ({
  GoogleLogin: ({ onError }) => (
    <button onClick={() => onError()}>Sign in with Google</button>
  )
}))

const Login = require('../components/Login').default

describe('Login (error case)', () => {
  it('shows alert on Google login error', () => {
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {})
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
