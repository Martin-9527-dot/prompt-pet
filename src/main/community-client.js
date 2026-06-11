// src/main/community-client.js
// 社区模板 API 客户端

const https = require('https');
const http = require('http');

function request(url, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const u = new (url.startsWith('https') ? require('url').URL : require('url').URL)(url);
    const client = u.protocol === 'https:' ? https : http;

    const options = {
      hostname: u.hostname,
      port: u.port || (u.protocol === 'https:' ? 443 : 80),
      path: u.pathname + u.search,
      method,
      headers: { 'Content-Type': 'application/json' }
    };

    const req = client.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve(data); }
      });
    });

    req.on('error', reject);
    req.setTimeout(8000, () => { req.destroy(); reject(new Error('Request timeout')); });

    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function getTemplates(serverUrl, { sort = 'hot', category, search, limit = 50, offset = 0 } = {}) {
  const params = new URLSearchParams({ sort, limit: String(limit), offset: String(offset) });
  if (category) params.set('category', category);
  if (search) params.set('search', search);
  return request(`${serverUrl}/api/templates?${params.toString()}`);
}

async function submitTemplate(serverUrl, template) {
  return request(`${serverUrl}/api/templates`, 'POST', template);
}

async function incrementUse(serverUrl, templateId) {
  return request(`${serverUrl}/api/templates/${templateId}/use`, 'POST');
}

async function incrementStar(serverUrl, templateId) {
  return request(`${serverUrl}/api/templates/${templateId}/star`, 'POST');
}

async function healthCheck(serverUrl) {
  return request(`${serverUrl}/api/health`);
}

module.exports = { getTemplates, submitTemplate, incrementUse, incrementStar, healthCheck };
