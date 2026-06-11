// src/main/api-client.js
const https = require('https');
const http = require('http');
const { URL } = require('url');

/**
 * 调用 DeepSeek API
 */
async function callDeepSeek(apiKey, model, messages) {
  const body = JSON.stringify({
    model: model || 'deepseek-chat',
    messages: messages,
    temperature: 0.7,
    max_tokens: 2048
  });

  return makeHttpsRequest({
    hostname: 'api.deepseek.com',
    path: '/chat/completions',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    }
  }, body);
}

/**
 * 调用 Claude API（支持代理）
 */
async function callClaude(apiKey, model, messages, proxyUrl) {
  const body = JSON.stringify({
    model: model || 'claude-sonnet-4-6',
    max_tokens: 2048,
    messages: messages
  });

  const options = {
    hostname: 'api.anthropic.com',
    path: '/v1/messages',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    }
  };

  if (proxyUrl) {
    return makeProxiedRequest(proxyUrl, options, body);
  }
  return makeHttpsRequest(options, body);
}

function makeHttpsRequest(options, body) {
  return new Promise((resolve, reject) => {
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 400) {
          try {
            const err = JSON.parse(data);
            reject(new Error(err.error?.message || `HTTP ${res.statusCode}`));
          } catch {
            reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 200)}`));
          }
          return;
        }
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error('Failed to parse response'));
        }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function makeProxiedRequest(proxyUrl, targetOptions, body) {
  return new Promise((resolve, reject) => {
    const proxy = new URL(proxyUrl);
    const connector = proxy.protocol === 'https:' ? https : http;

    const req = connector.request({
      hostname: proxy.hostname,
      port: proxy.port,
      path: `https://${targetOptions.hostname}${targetOptions.path}`,
      method: 'POST',
      headers: {
        ...targetOptions.headers,
        'Host': targetOptions.hostname
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

/**
 * 统一 API 调用入口
 */
async function callAI(config, messages) {
  const { engine, deepseekKey, claudeKey, claudeProxy, model } = config.api || {};

  if (engine === 'claude') {
    if (!claudeKey) throw new Error('Claude API Key 未设置，请在设置中配置');
    const result = await callClaude(claudeKey, model || 'claude-sonnet-4-6', messages, claudeProxy);
    return result.content[0].text;
  }

  // 默认 DeepSeek
  if (!deepseekKey) throw new Error('DeepSeek API Key 未设置，请在设置中配置');
  const result = await callDeepSeek(deepseekKey, model || 'deepseek-chat', messages);
  return result.choices[0].message.content;
}

module.exports = { callAI };
