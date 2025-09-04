/* eslint-disable react/prop-types */
import React, { createContext, useState, useEffect, useCallback } from 'react'
import axios from 'axios'

export const AuthContext = createContext()

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api'

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [accessToken, setAccessToken] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // Initialize auth state from localStorage
  useEffect(() => {
    const savedToken = localStorage.getItem('accessToken')
    const savedUser = localStorage.getItem('user')
    
    if (savedToken && savedUser) {
      try {
        setAccessToken(savedToken)
        setUser(JSON.parse(savedUser))
        setIsAuthenticated(true)
        validateToken(savedToken)
      } catch (error) {
        console.error('Error restoring auth state:', error)
        logout()
      }
    }
    setIsLoading(false)
  }, [])

  const validateToken = async (token) => {
    try {
      // Validate token with Google OAuth
      const response = await fetch('https://www.googleapis.com/oauth2/v1/userinfo', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      
      if (!response.ok) {
        logout()
        return false
      }
      
      const userInfo = await response.json()
      
      // Update user info if needed
      const updatedUser = {
        ...user,
        id: userInfo.id,
        email: userInfo.email,
        name: userInfo.name,
        picture: userInfo.picture,
        verified_email: userInfo.verified_email
      }
      
      setUser(updatedUser)
      localStorage.setItem('user', JSON.stringify(updatedUser))
      setIsAuthenticated(true)
      return true
    } catch (error) {
      console.error('Token validation failed:', error)
      logout()
      return false
    }
  }

  const login = useCallback(async (token, userInfo = null) => {
    try {
      setIsLoading(true)
      setAccessToken(token)
      localStorage.setItem('accessToken', token)
      
      // If user info not provided, fetch it from Google
      let userData = userInfo
      if (!userData) {
        const response = await fetch('https://www.googleapis.com/oauth2/v1/userinfo', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
        
        if (response.ok) {
          userData = await response.json()
        } else {
          throw new Error('Failed to fetch user information')
        }
      }
      
      setUser(userData)
      localStorage.setItem('user', JSON.stringify(userData))
      setIsAuthenticated(true)
      
      // Set default authorization header for axios
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
      
      return { success: true, user: userData }
    } catch (error) {
      console.error('Login failed:', error)
      logout()
      return { success: false, error: error.message }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    setAccessToken(null)
    setIsAuthenticated(false)
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    
    // Remove authorization header
    delete axios.defaults.headers.common['Authorization']
  }, [])

  const refreshToken = useCallback(async () => {
    if (!accessToken) return false
    return await validateToken(accessToken)
  }, [accessToken])

  // Set up axios interceptor for token management
  useEffect(() => {
    if (accessToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`
    }

    // Request interceptor to add token
    const requestInterceptor = axios.interceptors.request.use(
      (config) => {
        if (accessToken && !config.headers.Authorization) {
          config.headers.Authorization = `Bearer ${accessToken}`
        }
        return config
      },
      (error) => Promise.reject(error)
    )

    // Response interceptor to handle auth errors
    const responseInterceptor = axios.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401 && accessToken) {
          // Token might be expired, try to validate/refresh
          const isValid = await validateToken(accessToken)
          if (!isValid) {
            logout()
            return Promise.reject(new Error('Authentication expired'))
          }
        }
        return Promise.reject(error)
      }
    )

    return () => {
      axios.interceptors.request.eject(requestInterceptor)
      axios.interceptors.response.eject(responseInterceptor)
    }
  }, [accessToken, logout])

  const contextValue = {
    user,
    setUser,
    accessToken,
    setAccessToken,
    isLoading,
    isAuthenticated,
    login,
    logout,
    refreshToken,
    validateToken
  }

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}
