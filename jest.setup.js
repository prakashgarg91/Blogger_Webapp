// Jest setup file to mock import.meta.env
Object.defineProperty(global, 'import', {
  value: {
    meta: { env: { VITE_GOOGLE_CLIENT_ID: 'test-client-id', VITE_GEMINI_API_KEY: 'test-api-key' } },
  },
  writable: true,
});

global.import = {
  meta: { env: { VITE_GOOGLE_CLIENT_ID: 'test-client-id', VITE_GEMINI_API_KEY: 'test-api-key' } },
};
