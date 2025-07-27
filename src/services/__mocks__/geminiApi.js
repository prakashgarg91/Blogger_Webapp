export const GEMINI_MODELS = {
  'gemini-1.5-flash': 'Gemini 1.5 Flash (Fast & Efficient)',
  'gemini-1.5-pro': 'Gemini 1.5 Pro (High Quality)',
  'gemini-1.0-pro': 'Gemini 1.0 Pro (Stable)',
};

export const geminiApi = {
  generateContent: async (_prompt, _model = null) => 'mocked content',
  getSelectedModel: () => 'gemini-1.5-flash',
  setSelectedModel: (_model) => {},
  getAvailableModels: () => GEMINI_MODELS,
};
