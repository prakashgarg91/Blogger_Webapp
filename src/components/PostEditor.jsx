import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { bloggerApi } from '../services/bloggerApi'

export default function PostEditor() {
  const { blogId, postId } = useParams()
  const { accessToken } = useAuth()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(!!postId)

  useEffect(() => {
    if (postId) {
      bloggerApi.getPost(blogId, postId, accessToken).then(post => {
        setTitle(post.title)
        setContent(post.content)
        setLoading(false)
      })
    }
  }, [blogId, postId, accessToken])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const post = { title, content }
    if (postId) {
      await bloggerApi.updatePost(blogId, postId, post, accessToken)
    } else {
      await bloggerApi.createPost(blogId, post, accessToken)
    }
    navigate(`/blog/${blogId}/posts`)
  }

  if (loading) return <div>Loading post...</div>

  return (
    <form onSubmit={handleSubmit} className="max-w-xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">{postId ? 'Edit Post' : 'New Post'}</h2>
      <input
        className="w-full border p-2 mb-4"
        placeholder="Title"
        value={title}
        onChange={e => setTitle(e.target.value)}
        required
      />
      <textarea
        className="w-full border p-2 mb-4 min-h-[200px]"
        placeholder="Content"
        value={content}
        onChange={e => setContent(e.target.value)}
        required
      />
      <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">
        {postId ? 'Update' : 'Create'}
      </button>
    </form>
  )
}
