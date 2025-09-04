module.exports = {
  rootDir: 'packages/frontend',
  testEnvironment: 'jsdom',
  transform: {
    '^.+\.(js|jsx)
: ['babel-jest', {
      presets: ['@babel/preset-env', '@babel/preset-react'],
      plugins: ['babel-plugin-transform-import-meta'],
    }],
  },
  moduleNameMapper: {
    '\.(css|less|scss|sass)
: 'identity-obj-proxy',
  },
  setupFilesAfterEnv: ['@testing-library/jest-dom', './jest.setup.js'],
};
