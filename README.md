# Blogger Webapp

## Features

- **Blogger API Integration**: Authenticate with Google OAuth2 to manage your Blogger blogs and posts.
- **Post Management**: Create, read, update, and delete blog posts.
- **AI-Powered Content Generation (Gemini API)**: Generate blog post content using the Gemini API.
- **Content Research (Perplexity API)**: Find relevant content and research using the Perplexity API.

## Setup

1. Copy `.env.example` to `.env` and set your Google OAuth Client ID, Gemini API Key, and Perplexity API Key:
   ```
   VITE_GOOGLE_CLIENT_ID=your-google-client-id
   VITE_GEMINI_API_KEY=your-gemini-api-key
   VITE_PERPLEXITY_API_KEY=your-perplexity-api-key
   ```
   For local testing, you can use the Demo Login button on the login page.

2. Install dependencies:
   ```
   npm install
   ```

3. Start the development server:
   ```
   npm run dev
   ```
   The app will be available at http://localhost:5173/

4. Run tests:
   ```
   npm test
   ```

## Production Build

To build for production:
```
npm run build
```

## Docker (Optional)

To run with Docker:
```
docker build -t blogger-webapp .
docker run -p 5173:5173 blogger-webapp
```

---

- For Google login, you must set up a valid OAuth client in Google Cloud Console.
- For local/demo use, click the Demo Login button.
