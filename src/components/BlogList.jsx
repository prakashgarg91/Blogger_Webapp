import React, { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { bloggerApi } from '../services/bloggerApi'
import { Link } from 'react-router-dom'

export default function BlogList() {
  const { accessToken } = useAuth()
  const [blogs, setBlogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState([])
  const [selectAll, setSelectAll] = useState(false)
  const [fetchingPosts, setFetchingPosts] = useState(false)
  const [fetchedPosts, setFetchedPosts] = useState({})

  useEffect(() => {
    async function fetchBlogs() {
      setLoading(true)
      console.log('Fetching blogs with accessToken:', accessToken)
      try {
        const data = await bloggerApi.getUserBlogs(accessToken)
        console.log('Fetched blogs:', data)
        setBlogs(data)
      } catch (e) {
        console.error('Failed to fetch blogs', e)
        alert('Failed to fetch blogs')
      }
      setLoading(false)
    }
    fetchBlogs()
  }, [accessToken])

  useEffect(() => {
    if (selectAll) {
      setSelected(blogs.map(blog => blog.id))
    } else if (selected.length === blogs.length && blogs.length > 0) {
      setSelectAll(true)
    } else if (selected.length === 0) {
      setSelectAll(false)
    }
  }, [selectAll, blogs])

  const handleSelect = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(bid => bid !== id) : [...prev, id])
  }

  const handleSelectAll = () => {
    setSelectAll(!selectAll)
    setSelected(!selectAll ? blogs.map(blog => blog.id) : [])
  }

  const handleFetchPosts = async () => {
    setFetchingPosts(true)
    const results = {}
    for (const blogId of selected) {
      try {
        const posts = await bloggerApi.getBlogPosts(blogId, accessToken)
        results[blogId] = posts
        console.log(`Fetched posts for blog ${blogId}:`, posts)
      } catch (e) {
        results[blogId] = { error: true, message: e.message }
        console.error(`Failed to fetch posts for blog ${blogId}`, e)
      }
    }
    setFetchedPosts(results)
    setFetchingPosts(false)
  }

  if (loading) {
    console.log('BlogList loading...')
    return <div>Loading blogs...</div>
  }

  console.log('BlogList rendered, blogs:', blogs)
  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Your Blogs</h2>
      <div className="mb-2">
        <label>
          <input type="checkbox" checked={selectAll} onChange={handleSelectAll} /> Select All
        </label>
      </div>
      <ul>
        {blogs.map(blog => (
          <li key={blog.id} className="mb-2 flex items-center">
            <input
              type="checkbox"
              checked={selected.includes(blog.id)}
              onChange={() => handleSelect(blog.id)}
              className="mr-2"
            />
            <Link to={`/blog/${blog.id}/posts`} className="text-blue-600 hover:underline">
              {blog.name}
            </Link>
          </li>
        ))}
      </ul>
      {selected.length > 0 && (
        <div className="mt-4 p-2 bg-blue-50 border rounded">
          <strong>{selected.length}</strong> blog(s) selected for bulk actions.
          <button
            className="ml-4 px-3 py-1 bg-blue-600 text-white rounded disabled:opacity-50"
            onClick={handleFetchPosts}
            disabled={fetchingPosts}
          >
            {fetchingPosts ? 'Fetching...' : 'Fetch Posts'}
          </button>
        </div>
      )}
      {Object.keys(fetchedPosts).length > 0 && (
        <div className="mt-4">
          <h3 className="font-bold">Fetched Posts Summary:</h3>
          <ul>
            {Object.entries(fetchedPosts).map(([blogId, posts]) => (
              <li key={blogId}>
                Blog <strong>{blogId}</strong>: {Array.isArray(posts) ? posts.length + ' posts' : 'Error fetching posts'}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
