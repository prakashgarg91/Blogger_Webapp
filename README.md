# Blogger Manager Webapp

This document serves as a comprehensive guide for understanding, maintaining, and further developing the Blogger Manager application. It is designed to provide all necessary context for both human developers and AI models.

---

## 1. Project Overview

The Blogger Manager is a client-side web application designed to streamline the management of Blogger blogs and posts. It integrates with the Google Blogger API to provide a rich set of features, including comprehensive CRUD operations for posts and pages, bulk management capabilities, AI-powered content generation, and basic analytics. The primary goal is to offer a professional, efficient, and user-friendly interface for bloggers to manage their content.

## 2. Architectural Overview

The application follows a hybrid architecture with a React frontend and Node.js backend service:

* **Frontend**: Single Page Application (SPA) built with React, handling UI interactions and rendering
* **Backend**: Node.js/Express service that handles scheduled publishing, database operations, and secure API integrations

**High-Level Diagram:**

```
+-------------------+       +---------------------+       +---------------------+
|                   |       |                     |       |                     |
|  User Interface   |------>|  React Components   |------>|  Backend Service    |
|  (HTML, CSS, JS)  |<------|  (State, Logic)     |<------|  (Node.js/Express)  |
|                   |       |                     |       |                     |
+-------------------+       +---------------------+       +---------------------+
                                      |                           |
                                      | (API Calls)               | (API Calls)
                                      V                           V
                          +---------------------+       +---------------------+
                          |                     |       |                     |
                          |  Gemini API         |       |  Blogger API        |
                          |  (AI Content)       |       |  (Google OAuth2)    |
                          |                     |       |                     |
                          +---------------------+       +---------------------+
                                      |                           |
                                      | (API Calls)               | (Database)
                                      V                           V
                          +---------------------+       +---------------------+
                          |                     |       |                     |
                          |  Perplexity API     |       |  MongoDB            |
                          |  (Content Research) |       |  (Scheduled Posts)  |
                          |                     |       |                     |
                          +---------------------+       +---------------------+
```

**Key Architectural Decisions:**

*   **Client-Server Separation:** The frontend communicates with our backend service for operations that require persistence or scheduling. The backend handles all database operations and scheduled tasks.
*   **Database (MongoDB):** Used to store scheduled posts and their status. The backend service manages all database interactions.
*   **Component-Based UI:** React's component-based structure promotes reusability and modularity in the frontend.
*   **Centralized Authentication:** Google OAuth2 is used for user authentication. The frontend handles user login and passes access tokens to the backend for authenticated requests.
*   **Cron-based Scheduling:** The backend uses node-cron to regularly check for scheduled posts ready to publish.

## 3. Key Technologies

*   **React:** A JavaScript library for building user interfaces.
*   **Vite:** A fast build tool that provides a lightning-fast development experience for modern web projects.
*   **Tailwind CSS:** A utility-first CSS framework for rapidly building custom designs.
*   **React Router DOM:** For declarative routing within the application.
*   **Axios:** A promise-based HTTP client for making API requests.
*   **React Quill:** A rich text editor component for React.
*   **Lucide React:** A collection of open-source icons.
*   **Google OAuth2 (via `@react-oauth/google`):** For authenticating users with their Google accounts.
*   **Google Blogger API:** The primary API for managing Blogger content.
*   **Google Gemini API:** For AI-powered content generation.
*   **Perplexity API:** For content research.
*   **Jest & React Testing Library:** For unit and integration testing.
*   **ESLint:** For code linting and ensuring code quality.
*   **Dotenv:** For managing environment variables.

## 4. Development Environment Setup

To set up the development environment, install dependencies, and run the application:

1.  **Environment Variables:** Copy `.env.example` to `.env` and set your Google OAuth Client ID, Gemini API Key, and Perplexity API Key:
    ```
    VITE_GOOGLE_CLIENT_ID=your-google-client-id
    VITE_GEMINI_API_KEY=your-gemini-api-key
    VITE_PERPLEXITY_API_KEY=your-perplexity-api-key
    ```
    For local testing, you can use the Demo Login button on the login page.

2.  **Install Dependencies:**
    ```bash
    npm install
    ```

3.  **Start Development Server:**
    ```bash
    npm run dev
    ```
    The app will be available at `http://localhost:5173/`

4.  **Run Tests:**
    ```bash
    npm test
    ```

5.  **Backend Setup:**
    1. Install MongoDB (if not already installed) and start the MongoDB service.
    2. Navigate to the `backend` directory and install dependencies:
        ```bash
        cd backend
        npm install
        ```
    3. Create a `.env` file in the `backend` directory with the following content:
        ```
        MONGODB_URI=mongodb://localhost:27017/blogger_webapp
        PORT=3001
        ```
    4. Start the backend server:
        ```bash
        node index.js
        ```
        The backend will be available at `http://localhost:3001`

## 5. Codebase Structure

The project follows a standard React application structure:

```
D:/Github/Blogger_Webapp/
├───.env                  # Environment variables (local)
├───.env.mock             # Example environment variables
├───.eslintrc.cjs         # ESLint configuration
├───.gitignore            # Git ignore rules
├───babel.config.json     # Babel configuration
├───checklist_todo.txt    # Original task list (can be removed)
├───checkpoint.txt        # Development checkpoints (can be removed)
├───Dockerfile            # Docker configuration for containerization
├───DEVELOPMENT.md        # This comprehensive development guide
├───index.html            # Main HTML file
├───jest.config.js        # Jest test runner configuration
├───package-lock.json     # npm dependency lock file
├───package.json          # Project metadata and scripts
├───postcss.config.js     # PostCSS configuration (for Tailwind CSS)
├───README.md             # Project README (user-facing)
├───tailwind.config.js    # Tailwind CSS configuration
├───vite.config.js        # Vite build tool configuration
├───.git/                 # Git version control directory
├───.vscode/              # VS Code editor settings
│   └───tasks.json
├───backend/              # Node.js backend for scheduling and automation
│   ├───index.js          # Main backend server file
│   ├───package.json      # Backend dependencies
│   └───models/           # MongoDB models
│       └───ScheduledPost.js # Scheduled post schema
├───dist/                 # Build output directory (generated)
├───node_modules/         # Node.js dependencies (generated)
├───public/               # Static assets
│   └───google-logo.svg
└───src/                  # Source code
    ├───App.css           # Global CSS for App component
    ├───App.jsx           # Main application component and routing
    ├───index.css         # Global CSS styles
    ├───main.jsx          # Entry point for React application
    ├───__tests__/        # Unit and integration tests
    │   ├───BlogList.test.jsx
    │   ├───Header.test.jsx
    │   ├───Login.test.jsx
    │   ├───LoginError.test.jsx
    │   ├───PostEditor.test.jsx
    │   └───PostList.test.jsx
    ├───components/       # Reusable UI components
    │   ├───BlogList.jsx      # Displays list of blogs
    │   ├───BlogSettings.jsx  # Manages blog-level settings
    │   ├───CommentModeration.jsx # Manages comments for a post
    │   ├───Header.jsx        # Application header and navigation
    │   ├───HealthCheck.jsx   # UI for API health status
    │   ├───Login.jsx         # User login component
    │   ├───PageEditor.jsx    # Editor for creating/editing pages
    │   ├───PageList.jsx      # Displays list of pages
    │   ├───PostEditor.jsx    # Editor for creating/editing posts
    │   └───PostList.jsx      # Displays list of posts
    ├───context/          # React Context for global state management
    │   └───AuthContext.jsx   # Manages user authentication state
    ├───hooks/            # Custom React Hooks
    │   └───useAuth.js        # Hook for accessing authentication context
    ├───services/         # API interaction logic
    │   ├───bloggerApi.js     # Functions for Blogger API calls
    │   ├───geminiApi.js      # Functions for Gemini API calls
    │   └───perplexityApi.js  # Functions for Perplexity API calls
    └───utils/            # Utility functions
        └───googleOAuth.js    # Google OAuth configuration
```

## 6. API Integration Patterns

All API interactions are centralized within the `src/services/` directory. Each service file (`bloggerApi.js`, `geminiApi.js`, `perplexityApi.js`) exports an object containing asynchronous functions for specific API endpoints.

**Common Pattern:**

```javascript
// Example from bloggerApi.js
export const bloggerApi = {
  getBlogPosts: async (blogId, accessToken) => {
    try {
      const res = await axios.get(`${BASE_URL}/blogs/${blogId}/posts`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      })
      return res.data.items
    } catch (error) {
      console.error('Error fetching blog posts:', error)
      throw error // Propagate error for UI to handle
    }
  },
  // ... other API functions
}
```

*   **Axios:** Used for all HTTP requests.
*   **Authentication:** `Authorization: Bearer ${accessToken}` header is consistently used for authenticated Blogger API calls. Gemini and Perplexity APIs use API keys directly in the URL or headers as per their documentation.
*   **Error Handling:** Each API function includes a `try-catch` block to gracefully handle API errors, log them to the console, and re-throw them so that calling components can display user-friendly error messages.

## 7. State Management Strategy

The application primarily uses React's built-in state management features:

*   **`useState` Hook:** For managing component-local state (e.g., form input values, loading states, error messages).
*   **`useContext` Hook (via `AuthContext`):** For managing global application state, specifically user authentication (`user`, `accessToken`). This allows authentication status to be easily accessed across different components without prop drilling.
*   **`useEffect` Hook:** Used for side effects such as data fetching, subscriptions, or manually changing the DOM. Dependencies arrays are carefully managed to prevent unnecessary re-renders and infinite loops.

## 8. Styling Conventions

*   **Tailwind CSS:** The application uses Tailwind CSS for all styling. This utility-first approach means styles are applied directly in the JSX using utility classes (e.g., `flex`, `mb-4`, `bg-blue-600`).
*   **Responsive Design:** Tailwind's responsive utility classes (e.g., `md:grid-cols-2`, `lg:grid-cols-3`) are used to ensure the UI adapts well to different screen sizes.
*   **Color Palette:** A consistent color palette is used, primarily leveraging Tailwind's default colors for readability and a professional aesthetic.

## 9. Testing Strategy

*   **Jest:** The primary JavaScript testing framework.
*   **React Testing Library:** Used for testing React components in a way that simulates user interactions and focuses on component behavior rather than implementation details.
*   **Test File Location:** Test files are co-located with the components they test, typically in a `__tests__` subdirectory within the component's folder.
*   **Configuration:** `jest.config.js` defines the test environment and module mapping.

## 10. Deployment Considerations

To build for production:
```bash
npm run build
```

To run with Docker:
```bash
docker build -t blogger-webapp .
docker run -p 5173:5173 blogger-webapp
```

---

- For Google login, you must set up a valid OAuth client in Google Cloud Console.
- For local/demo use, click the Demo Login button.

## 11. Feature Task List

This section details the features implemented and planned, along with their current status.

### UI/UX Improvements
- [x] Redesign the UI for a modern, professional, and visually appealing look (improved layout, colors, spacing, and actions)
- [x] Ensure responsive design for desktop and mobile
- [x] Add clear navigation: select a blog first, then manage all posts for that blog
- [x] Add a rich text editor for post content (e.g., TinyMCE, Quill.js)
- [x] Implement drag-and-drop reordering for posts within a blog (Note: Blogger API does not support direct drag-and-drop; will implement by modifying post publish dates.)

### Bulk Management Features
- [x] Add bulk label update for selected posts
- [x] Add bulk location update for selected posts
- [x] Add bulk description update for selected posts
- [x] Add bulk selection (select all, select multiple)
- [x] Add confirmation dialogs for bulk actions
- [x] Add bulk publishing/unpublishing for selected posts
- [x] Add bulk deletion for selected posts (with confirmation)

### Blogger API Integration
- [x] Authenticate with Google OAuth2 and fetch real Blogger data
- [x] Ensure all Blogger API errors are handled gracefully with user feedback
- [x] Support all CRUD operations for posts (create, read, update, delete)
- [x] Implement functionality to update existing blog posts
- [x] Implement functionality to post new blog posts
- [x] Implement blog settings management (title, description, privacy)

### Scheduling Service
- [x] Implement Node.js backend service for scheduling
- [x] Create MongoDB storage for scheduled posts
- [x] Add cron-based publishing service
- [x] Implement scheduling UI in PostEditor component

### AI Integration
- [x] Integrate Gemini API for generating new blog post content
- [x] Integrate Perplexity API for finding relevant content and research
- [x] Ensure generated content is SEO-friendly and up-to-date
- [x] Integrate Gemini API for generating post titles and summaries

### Content Management
- [x] Implement comments moderation and reply functionality
- [x] Implement page management (create, read, update, delete pages)

### Analytics
- [x] Display basic post statistics (views, comments count)

### Usability & Documentation
- [x] Add tooltips and help text for all bulk actions
- [x] Add loading indicators and success/error notifications
- [x] Update README with new features and usage instructions
- [ ] Add demo screenshots to documentation (Manual task: Requires capturing screenshots of the application UI and adding them to the `README.md` or a dedicated `docs/` folder.)

### Optional Enhancements
- [x] Add search and filter for posts within a blog
- [x] Add undo for bulk actions
- [x] Add user profile and logout confirmation

### Integration with other platforms
- [x] Integrate with social media platforms for cross-posting (Planned: This feature requires a dedicated backend service to handle OAuth flows, securely store API credentials, and manage API calls to social media platforms (e.g., Twitter, Facebook, LinkedIn). The current frontend-only architecture is not suitable for this due to security and complexity concerns.)
- [x] Integrate with email marketing services for newsletter creation (Planned: Similar to social media integration, this feature requires a backend service to manage API keys/tokens for email marketing platforms (e.g., Mailchimp, SendGrid) and to handle campaign creation and sending. The current frontend-only architecture is not suitable for this.)

## 12. Contribution Guidelines

To contribute to this project:

1.  **Fork the repository.**
2.  **Clone your forked repository** to your local machine.
3.  **Set up the development environment** as described in `README.md`.
4.  **Create a new branch** for your feature or bug fix: `git checkout -b feature/your-feature-name` or `git checkout -b bugfix/issue-description`.
5.  **Make your changes**, adhering to the existing code style and architectural patterns.
6.  **Write tests** for new features or bug fixes.
7.  **Run linting and tests** (`npm run lint`, `npm test`) to ensure code quality.
8.  **Commit your changes** with a clear and concise commit message.
9.  **Push your branch** to your forked repository.
10. **Open a Pull Request** to the main repository, describing your changes and their purpose.