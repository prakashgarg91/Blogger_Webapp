import React, { useEffect } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { setUser, setAccessToken } = useAuth()

  useEffect(() => {
    // Optionally, handle auto-login or check session
  }, [])

  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <h1 className="text-3xl font-bold mb-6">Sign in to Manage Your Blogs</h1>
      <GoogleLogin
        onSuccess={credentialResponse => {
          setAccessToken(credentialResponse.credential)
          setUser({}) // You can fetch user info if needed
        }}
        onError={() => {
          alert('Login Failed')
        }}
      />
    </div>
  )
}
