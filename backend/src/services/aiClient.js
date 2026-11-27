import OpenAI from 'openai';

const DEFAULT_OLLAMA_URL = 'http://127.0.0.1:11434/v1';

export function getAiConfig() {
  const baseURL = (process.env.OLLAMA_BASE_URL || DEFAULT_OLLAMA_URL).replace(/\/+$/, '');
  let endpoint;
  try { endpoint = new URL(baseURL); }
  catch { throw new Error('OLLAMA_BASE_URL must be a valid URL.'); }
  if (!['http:', 'https:'].includes(endpoint.protocol)) throw new Error('OLLAMA_BASE_URL must use HTTP or HTTPS.');
  const localHosts = new Set(['localhost', '127.0.0.1', '::1']);
  if (!localHosts.has(endpoint.hostname) && process.env.AI_DATA_SHARING_APPROVED !== 'true') {
    throw new Error('The configured AI endpoint is not local. Set AI_DATA_SHARING_APPROVED=true only after approving source-code sharing with that endpoint.');
  }
  return {
    client: new OpenAI({ baseURL, apiKey: 'ollama' }),
    model: process.env.OLLAMA_MODEL || 'qwen2.5-coder:3b'
  };
}
