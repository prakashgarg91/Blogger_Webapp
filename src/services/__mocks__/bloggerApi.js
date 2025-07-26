// Mock Blogger API for demo and testing purposes
const delay = (ms = 500) => new Promise(resolve => setTimeout(resolve, ms))

// Mock data
const mockBlogs = [
  {
    id: '1',
    name: 'Tech Insights Blog',
    description: 'Latest trends in technology and software development',
    url: 'https://techinsights.example.com',
    published: '2023-01-15T10:00:00Z',
    updated: '2024-01-15T10:00:00Z',
    posts: { totalItems: 25 },
    pages: { totalItems: 5 },
    locale: { language: 'en', country: 'US' }
  },
  {
    id: '2', 
    name: 'Travel Adventures',
    description: 'Exploring the world one destination at a time',
    url: 'https://traveladventures.example.com',
    published: '2023-03-20T14:30:00Z',
    updated: '2024-01-10T09:15:00Z',
    posts: { totalItems: 42 },
    pages: { totalItems: 8 },
    locale: { language: 'en', country: 'US' }
  },
  {
    id: '3',
    name: 'Cooking Masterclass',
    description: 'Delicious recipes and culinary techniques for food lovers',
    url: 'https://cookingmasterclass.example.com', 
    published: '2023-06-10T08:20:00Z',
    updated: '2023-12-28T16:45:00Z',
    posts: { totalItems: 18 },
    pages: { totalItems: 4 },
    locale: { language: 'en', country: 'US' }
  }
]

const mockPosts = {
  '1': [
    {
      id: 'post1',
      blogId: '1',
      title: 'The Future of AI in Web Development',
      content: '<p>Artificial Intelligence is revolutionizing how we build web applications. From automated code generation to intelligent testing, AI tools are becoming essential for modern developers.</p><p>In this comprehensive guide, we\'ll explore the latest AI technologies and how they\'re transforming the development workflow...</p>',
      url: 'https://techinsights.example.com/ai-web-development',
      published: '2024-01-15T10:00:00Z',
      updated: '2024-01-15T10:00:00Z',
      author: { displayName: 'Tech Writer', url: 'https://example.com/author' },
      labels: ['AI', 'Web Development', 'Technology', 'Programming'],
      status: 'LIVE',
      replies: { totalItems: 12 }
    },
    {
      id: 'post2',
      blogId: '1', 
      title: 'Building Scalable React Applications',
      content: '<p>React has become the go-to framework for building modern web applications. However, as applications grow in complexity, maintaining scalability becomes crucial.</p><p>Learn the best practices for structuring large React applications...</p>',
      url: 'https://techinsights.example.com/scalable-react',
      published: '2024-01-10T14:30:00Z',
      updated: '2024-01-10T14:30:00Z',
      author: { displayName: 'React Expert', url: 'https://example.com/author' },
      labels: ['React', 'JavaScript', 'Frontend', 'Scalability'],
      status: 'LIVE',
      replies: { totalItems: 8 }
    }
  ],
  '2': [
    {
      id: 'post3',
      blogId: '2',
      title: 'Hidden Gems of Southeast Asia',
      content: '<p>Southeast Asia offers incredible destinations beyond the popular tourist spots. Discover these hidden gems that offer authentic cultural experiences and breathtaking natural beauty.</p><p>From secluded beaches to ancient temples...</p>',
      url: 'https://traveladventures.example.com/southeast-asia-gems',
      published: '2024-01-08T09:15:00Z',
      updated: '2024-01-08T09:15:00Z',
      author: { displayName: 'Travel Explorer', url: 'https://example.com/author' },
      labels: ['Travel', 'Southeast Asia', 'Adventure', 'Culture'],
      status: 'LIVE',
      replies: { totalItems: 15 }
    }
  ],
  '3': [
    {
      id: 'post4',
      blogId: '3',
      title: 'Mastering French Pastry Techniques',
      content: '<p>French pastry is an art form that requires precision, patience, and practice. Learn the fundamental techniques that will elevate your baking skills to professional levels.</p><p>We\'ll cover everything from making perfect pâte choux to creating delicate macarons...</p>',
      url: 'https://cookingmasterclass.example.com/french-pastry',
      published: '2024-01-05T16:45:00Z',
      updated: '2024-01-05T16:45:00Z',
      author: { displayName: 'Chef Master', url: 'https://example.com/author' },
      labels: ['Cooking', 'French Cuisine', 'Pastry', 'Baking'],
      status: 'LIVE',
      replies: { totalItems: 6 }
    }
  ]
}

const mockPages = {
  '1': [
    {
      id: 'page1',
      blogId: '1',
      title: 'About Tech Insights',
      content: '<p>Welcome to Tech Insights, your premier destination for cutting-edge technology news and analysis.</p>',
      url: 'https://techinsights.example.com/about',
      published: '2023-01-15T10:00:00Z',
      updated: '2024-01-15T10:00:00Z',
      author: { displayName: 'Tech Writer', url: 'https://example.com/author' },
      status: 'LIVE'
    }
  ],
  '2': [
    {
      id: 'page2', 
      blogId: '2',
      title: 'Travel Tips & Guidelines',
      content: '<p>Essential travel tips and safety guidelines for your next adventure.</p>',
      url: 'https://traveladventures.example.com/travel-tips',
      published: '2023-03-20T14:30:00Z',
      updated: '2024-01-10T09:15:00Z',
      author: { displayName: 'Travel Explorer', url: 'https://example.com/author' },
      status: 'LIVE'
    }
  ],
  '3': [
    {
      id: 'page3',
      blogId: '3', 
      title: 'Recipe Index',
      content: '<p>Browse our complete collection of recipes organized by cuisine and difficulty level.</p>',
      url: 'https://cookingmasterclass.example.com/recipes',
      published: '2023-06-10T08:20:00Z',
      updated: '2023-12-28T16:45:00Z',
      author: { displayName: 'Chef Master', url: 'https://example.com/author' },
      status: 'LIVE'
    }
  ]
}

const mockComments = {
  'post1': [
    {
      id: 'comment1',
      postId: 'post1',
      content: 'Great article! AI is indeed changing how we develop applications.',
      author: { displayName: 'John Developer', url: 'https://example.com/john' },
      published: '2024-01-16T08:30:00Z',
      updated: '2024-01-16T08:30:00Z',
      status: 'LIVE'
    }
  ]
}

export const bloggerApi = {
  getUserBlogs: async () => {
    await delay()
    return mockBlogs
  },

  getBlogPosts: async (blogId) => {
    await delay()
    return mockPosts[blogId] || []
  },

  getPost: async (blogId, postId) => {
    await delay()
    const posts = mockPosts[blogId] || []
    const post = posts.find(p => p.id === postId)
    if (!post) {
      throw new Error('Post not found')
    }
    return post
  },

  createPost: async (blogId, post) => {
    await delay()
    const newPost = {
      id: `post_${Date.now()}`,
      blogId,
      ...post,
      published: new Date().toISOString(),
      updated: new Date().toISOString(),
      author: { displayName: 'Demo User', url: 'https://example.com/demo' },
      status: 'LIVE',
      replies: { totalItems: 0 },
      url: `https://demo.example.com/${post.title.toLowerCase().replace(/\s+/g, '-')}`
    }
    
    if (!mockPosts[blogId]) {
      mockPosts[blogId] = []
    }
    mockPosts[blogId].unshift(newPost)
    return newPost
  },

  updatePost: async (blogId, postId, post) => {
    await delay()
    const posts = mockPosts[blogId] || []
    const index = posts.findIndex(p => p.id === postId)
    if (index === -1) {
      throw new Error('Post not found')
    }
    
    const updatedPost = {
      ...posts[index],
      ...post,
      updated: new Date().toISOString()
    }
    mockPosts[blogId][index] = updatedPost
    return updatedPost
  },

  deletePost: async (blogId, postId) => {
    await delay()
    const posts = mockPosts[blogId] || []
    const index = posts.findIndex(p => p.id === postId)
    if (index === -1) {
      throw new Error('Post not found')
    }
    mockPosts[blogId].splice(index, 1)
  },

  getBlog: async (blogId) => {
    await delay()
    const blog = mockBlogs.find(b => b.id === blogId)
    if (!blog) {
      throw new Error('Blog not found')
    }
    return blog
  },

  updateBlog: async (blogId, blog) => {
    await delay()
    const index = mockBlogs.findIndex(b => b.id === blogId)
    if (index === -1) {
      throw new Error('Blog not found')
    }
    
    const updatedBlog = {
      ...mockBlogs[index],
      ...blog,
      updated: new Date().toISOString()
    }
    mockBlogs[index] = updatedBlog
    return updatedBlog
  },

  getPostComments: async (blogId, postId) => {
    await delay()
    return mockComments[postId] || []
  },

  updateComment: async (blogId, postId, commentId, comment) => {
    await delay()
    const comments = mockComments[postId] || []
    const index = comments.findIndex(c => c.id === commentId)
    if (index === -1) {
      throw new Error('Comment not found')
    }
    
    const updatedComment = {
      ...comments[index],
      ...comment,
      updated: new Date().toISOString()
    }
    mockComments[postId][index] = updatedComment
    return updatedComment
  },

  deleteComment: async (blogId, postId, commentId) => {
    await delay()
    const comments = mockComments[postId] || []
    const index = comments.findIndex(c => c.id === commentId)
    if (index === -1) {
      throw new Error('Comment not found')
    }
    mockComments[postId].splice(index, 1)
  },

  getBlogPages: async (blogId) => {
    await delay()
    return mockPages[blogId] || []
  },

  getPage: async (blogId, pageId) => {
    await delay()
    const pages = mockPages[blogId] || []
    const page = pages.find(p => p.id === pageId)
    if (!page) {
      throw new Error('Page not found')
    }
    return page
  },

  createPage: async (blogId, page) => {
    await delay()
    const newPage = {
      id: `page_${Date.now()}`,
      blogId,
      ...page,
      published: new Date().toISOString(),
      updated: new Date().toISOString(),
      author: { displayName: 'Demo User', url: 'https://example.com/demo' },
      status: 'LIVE',
      url: `https://demo.example.com/${page.title.toLowerCase().replace(/\s+/g, '-')}`
    }
    
    if (!mockPages[blogId]) {
      mockPages[blogId] = []
    }
    mockPages[blogId].unshift(newPage)
    return newPage
  },

  updatePage: async (blogId, pageId, page) => {
    await delay()
    const pages = mockPages[blogId] || []
    const index = pages.findIndex(p => p.id === pageId)
    if (index === -1) {
      throw new Error('Page not found')
    }
    
    const updatedPage = {
      ...pages[index],
      ...page,
      updated: new Date().toISOString()
    }
    mockPages[blogId][index] = updatedPage
    return updatedPage
  },

  deletePage: async (blogId, pageId) => {
    await delay()
    const pages = mockPages[blogId] || []
    const index = pages.findIndex(p => p.id === pageId)
    if (index === -1) {
      throw new Error('Page not found')
    }
    mockPages[blogId].splice(index, 1)
  }
}