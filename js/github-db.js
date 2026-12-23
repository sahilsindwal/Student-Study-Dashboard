const GitHubDB = (() => {
  const CONFIG_KEY = 'sahil_study_gh_config_v1';

  function getLocalDateKey(d = new Date()) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function getConfig() {
    const defaults = {
      owner: 'sahilsindwal',
      repo: 'Student-Study-Dashboard',
      branch: 'main',
      token: ''
    };
    try {
      const saved = JSON.parse(localStorage.getItem(CONFIG_KEY)) || {};
      return {
        owner: (saved.owner || '').trim() || defaults.owner,
        repo: (saved.repo || '').trim() || defaults.repo,
        branch: (saved.branch || '').trim() || defaults.branch,
        token: ''
      };
    } catch {
      return defaults;
    }
  }

  function saveConfig(cfg) {
    localStorage.setItem(CONFIG_KEY, JSON.stringify({
      owner: (cfg.owner || '').trim() || 'sahilsindwal',
      repo: (cfg.repo || '').trim() || 'Student-Study-Dashboard',
      branch: (cfg.branch || '').trim() || 'main'
    }));
  }

  function toBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function fromBase64Utf8(b64) {
    const binary = atob(b64.replace(/\n/g, ''));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  async function getFileSha(cfg, path) {
    const owner = encodeURIComponent((cfg.owner || '').trim());
    const repo = encodeURIComponent((cfg.repo || '').trim());
    const branch = encodeURIComponent((cfg.branch || 'main').trim());
    if (!/^[A-Za-z0-9_.-]+$/.test(cfg.owner || '') || !/^[A-Za-z0-9_.-]+$/.test(cfg.repo || '')) {
      throw new Error('Invalid GitHub owner or repository name.');
    }
    const cleanPath = String(path || '').replace(/^\/+/, '').replace(/\.\./g, '');
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${cleanPath}?ref=${branch}&_t=${Date.now()}`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        Accept: 'application/vnd.github+json'
      }
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GitHub GET failed (${res.status})`);
    const json = await res.json();
    return json.sha;
  }

  async function putFile(cfg, path, contentObj, message) {
    const sha = await getFileSha(cfg, path);
    const owner = encodeURIComponent((cfg.owner || '').trim());
    const repo = encodeURIComponent((cfg.repo || '').trim());
    const cleanPath = String(path || '').replace(/^\/+/, '').replace(/\.\./g, '');
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${cleanPath}`;
    const body = {
      message,
      content: toBase64Utf8(JSON.stringify(contentObj, null, 2)),
      branch: cfg.branch
    };
    if (sha) body.sha = sha;

    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`GitHub PUT failed (${res.status}). Check token permissions and repository path.`);
    }
    return res.json();
  }

  async function pullLatestData(cfg, filePath = 'data/study-data.json') {
    const rawOwner = (cfg.owner || '').trim();
    const rawRepo = (cfg.repo || '').trim();
    if (!/^[A-Za-z0-9_.-]+$/.test(rawOwner) || !/^[A-Za-z0-9_.-]+$/.test(rawRepo)) {
      throw new Error('Invalid GitHub owner or repository name.');
    }
    const owner = encodeURIComponent(rawOwner);
    const repo = encodeURIComponent(rawRepo);
    const cleanPath = (filePath || 'data/study-data.json').replace(/^\/+/, '');
    const branch = (cfg.branch || 'main').trim();
    const encBranch = encodeURIComponent(branch);
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${cleanPath}?ref=${encBranch}&_t=${Date.now()}`;
    const headers = { Accept: 'application/vnd.github+json' };
    if (cfg.token) headers.Authorization = `Bearer ${cfg.token}`;

    try {
      const res = await fetch(apiUrl, { headers, cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json.content) {
          return JSON.parse(fromBase64Utf8(json.content));
        }
        if (json.download_url) {
          const sep = json.download_url.includes('?') ? '&' : '?';
          const dlRes = await fetch(`${json.download_url}${sep}_t=${Date.now()}`, { cache: 'no-store' });
          if (dlRes.ok) return await dlRes.json();
        }
      }
      if (res.status === 404) {
        throw new Error(`File ${cleanPath} not found in ${owner}/${repo} (${branch})`);
      }
      if (!cfg.token) {
        const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${encBranch}/${cleanPath}?_t=${Date.now()}`;
        const rawRes = await fetch(rawUrl, { cache: 'no-store' });
        if (rawRes.ok) return await rawRes.json();
      }
      throw new Error(`Could not load ${cleanPath} (${res.status})`);
    } catch (err) {
      if (!cfg.token && err && err.name === 'TypeError') {
        const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${encBranch}/${cleanPath}?_t=${Date.now()}`;
        const rawRes = await fetch(rawUrl, { cache: 'no-store' });
        if (rawRes.ok) return await rawRes.json();
      }
      throw err;
    }
  }

  async function pushDailySnapshot(cfg, payload, opts = {}) {
    const dateKey = getLocalDateKey();
    const latestPath = (opts.latestPath || 'data/study-data.json').replace(/^\/+/, '');
    const historyDir = (opts.historyDir || 'data/history').replace(/^\/+|\/+$/g, '');
    await putFile(cfg, latestPath, payload, `chore: sync latest study room data (${dateKey})`);
    await putFile(cfg, `${historyDir}/${dateKey}.json`, payload, `chore: save daily study log for ${dateKey}`);
    return { dateKey, latestPath, historyPath: `${historyDir}/${dateKey}.json` };
  }

  return { getConfig, saveConfig, pullLatestData, pushDailySnapshot };
})();
