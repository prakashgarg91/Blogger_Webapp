import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { bloggerApi } from '../services/bloggerApi'

export default function PostList() {
  const { blogId } = useParams()
  const { accessToken } = useAuth()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchPosts() {
      setLoading(true)
      try {
        const data = await bloggerApi.getBlogPosts(blogId, accessToken)
        setPosts(data)
      } catch (e) {
        alert('Failed to fetch posts')
      }
      setLoading(false)
    }
    fetchPosts()
  }, [blogId, accessToken])

  if (loading) return <div>Loading posts...</div>

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Posts</h2>
      <Link to={`/blog/${blogId}/post/new`} className="mb-4 inline-block bg-blue-600 text-white px-4 py-2 rounded">New Post</Link>
      <ul>
        {posts.map(post => (
          <li key={post.id} className="mb-2">
            <Link to={`/blog/${blogId}/post/${post.id}/edit`} className="text-blue-600 hover:underline">
              {post.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
