(() => {
  'use strict';

  const BUCKET = 'shafi-apk';
  const RELEASE_PATH = 'release.json';
  const FREE_MAX_BYTES = 50 * 1024 * 1024;

  const byId = (id) => document.getElementById(id);
  const config = window.SHAFI_CONFIG || {};
  const configured = Boolean(
    config.supabaseUrl &&
    config.supabaseKey &&
    !config.supabaseUrl.includes('PASTE_') &&
    !config.supabaseKey.includes('PASTE_')
  );

  byId('year').textContent = new Date().getFullYear();

  let client = null;
  if (configured && window.supabase?.createClient) {
    client = window.supabase.createClient(config.supabaseUrl, config.supabaseKey);
  }

  const setText = (id, value) => { byId(id).textContent = value; };
  const formatBytes = (bytes) => {
    if (!Number.isFinite(Number(bytes)) || Number(bytes) <= 0) return '—';
    const units = ['B', 'KB', 'MB', 'GB'];
    let value = Number(bytes);
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
    return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
  };
  const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(date);
  };
  const publicUrl = (path) => {
    const { data } = client.storage.from(BUCKET).getPublicUrl(path);
    return data.publicUrl;
  };

  // Use the regular Storage upload for small files and resumable TUS uploads
  // for APKs larger than 6 MB, with visible progress and retry support.
  async function uploadApk(file, filePath, onProgress) {
    if (file.size <= 6 * 1024 * 1024) {
      const { error } = await client.storage.from(BUCKET).upload(filePath, file, {
        cacheControl: '0',
        contentType: 'application/vnd.android.package-archive',
        upsert: false
      });
      if (error) throw error;
      onProgress(100);
      return;
    }

    if (!window.tus?.Upload) {
      throw new Error('Resumable uploader could not load. Refresh the page and try again.');
    }
    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    const session = sessionData?.session;
    if (!session?.access_token) throw new Error('Your admin session expired. Sign in again.');

    let projectId;
    try {
      projectId = new URL(config.supabaseUrl).hostname.split('.')[0];
    } catch (_error) {
      throw new Error('The Supabase Project URL in config.js is not valid.');
    }

    await new Promise((resolve, reject) => {
      const upload = new window.tus.Upload(file, {
        endpoint: `https://${projectId}.storage.supabase.co/storage/v1/upload/resumable`,
        retryDelays: [0, 3000, 5000, 10000, 20000],
        headers: {
          authorization: `Bearer ${session.access_token}`,
          apikey: config.supabaseKey,
        },
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        chunkSize: 6 * 1024 * 1024,
        metadata: {
          bucketName: BUCKET,
          objectName: filePath,
          contentType: 'application/vnd.android.package-archive',
          cacheControl: '0'
        },
        onError: reject,
        onProgress: (uploaded, total) => onProgress(Math.min(100, Math.round((uploaded / total) * 100))),
        onSuccess: resolve
      });

      upload.findPreviousUploads().then((previousUploads) => {
        if (previousUploads.length) upload.resumeFromPreviousUpload(previousUploads[0]);
        upload.start();
      }).catch(reject);
    });
  }

  async function loadRelease() {
    if (!client) {
      setText('release-status', 'Website setup is not connected yet.');
      setText('release-version', 'Not connected');
      setText('release-notes', 'The site owner needs to add the Supabase project details in config.js.');
      return;
    }
    try {
      const url = `${publicUrl(RELEASE_PATH)}?v=${Date.now()}`;
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error('No published release found.');
      const release = await response.json();
      if (!release || !release.fileName || !release.version) throw new Error('Release information is incomplete.');

      setText('release-status', `Latest release · ${release.version}`);
      setText('release-version', release.version);
      setText('release-size', formatBytes(release.size));
      setText('release-date', formatDate(release.uploadedAt));
      setText('release-notes', release.notes || 'A new SHAFI release is ready.');
      const download = byId('download-button');
      const stamp = encodeURIComponent(release.uploadedAt || Date.now());
      const filePath = typeof release.filePath === 'string' && release.filePath.startsWith('releases/') && release.filePath.toLowerCase().endsWith('.apk')
        ? release.filePath
        : '';
      if (!filePath) throw new Error('The release file path is invalid.');
      download.href = `${publicUrl(filePath)}?download=1&v=${stamp}`;
      download.classList.remove('is-disabled');
      download.removeAttribute('aria-disabled');
      download.innerHTML = 'Download APK <span aria-hidden="true">↓</span>';
      byId('download-hint').textContent = `${release.fileName} · ${formatBytes(release.size)} · Android APK`;
    } catch (_error) {
      setText('release-status', 'No APK has been published yet.');
      setText('release-version', 'Coming soon');
      setText('release-size', '—');
      setText('release-date', '—');
      setText('release-notes', 'The next SHAFI release will appear here as soon as it is published.');
      byId('download-button').href = '#download';
      byId('download-button').classList.add('is-disabled');
      byId('download-button').setAttribute('aria-disabled', 'true');
      byId('download-button').innerHTML = 'No release yet <span aria-hidden="true">↓</span>';
      byId('download-hint').textContent = 'The download button will appear when SHAFI publishes an APK.';
    }
  }

  const loginForm = byId('login-form');
  const uploadArea = byId('upload-area');
  const configWarning = byId('config-warning');
  const loginButton = byId('login-button');
  const adminMessage = byId('admin-message');

  if (!configured) {
    configWarning.hidden = false;
    loginButton.disabled = true;
    loginButton.style.opacity = '.5';
  }

  function showAdminSession(session) {
    const signedIn = Boolean(session?.user);
    loginForm.hidden = signedIn;
    uploadArea.hidden = !signedIn;
    if (signedIn) setText('signed-in-email', session.user.email || 'Admin signed in');
    if (!signedIn) adminMessage.textContent = '';
  }

  function setMessage(message, isError = false) {
    adminMessage.textContent = message;
    adminMessage.classList.toggle('error', isError);
  }

  if (client) {
    client.auth.getSession().then(({ data }) => showAdminSession(data.session));
    client.auth.onAuthStateChange((_event, session) => showAdminSession(session));
  }

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!client) return;
    loginButton.disabled = true;
    loginButton.textContent = 'Signing in…';
    try {
      const { error } = await client.auth.signInWithPassword({
        email: byId('admin-email').value.trim(),
        password: byId('admin-password').value
      });
      if (error) throw error;
    } catch (error) {
      window.alert(`Sign-in failed: ${error.message}`);
    } finally {
      loginButton.disabled = false;
      loginButton.innerHTML = 'Sign in <span>→</span>';
    }
  });

  byId('logout-button').addEventListener('click', async () => {
    if (client) await client.auth.signOut();
  });

  byId('apk-file').addEventListener('change', () => {
    const file = byId('apk-file').files?.[0];
    setText('file-label', file ? `${file.name} · ${formatBytes(file.size)}` : 'Choose your .apk file');
  });

  byId('upload-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!client) return;
    const file = byId('apk-file').files?.[0];
    const version = byId('version-input').value.trim();
    const notes = byId('notes-input').value.trim();
    const publishButton = byId('publish-button');

    if (!file) return setMessage('Choose an APK file first.', true);
    if (!file.name.toLowerCase().endsWith('.apk')) return setMessage('Only .apk files can be published.', true);
    if (file.size > FREE_MAX_BYTES) return setMessage('This file is larger than 50 MB. The Supabase Free plan limit is 50 MB per file.', true);
    if (!version) return setMessage('Enter a version name, for example 1.0.0.', true);

    publishButton.disabled = true;
    publishButton.textContent = 'Uploading APK…';
    setMessage('Uploading the APK. Keep this page open until publishing finishes.');

    try {
      const releaseFilePath = `releases/shafi-${Date.now()}.apk`;
      await uploadApk(file, releaseFilePath, (percentage) => {
        setMessage(`Uploading APK: ${percentage}%\nPlease keep this page open.`);
      });

      publishButton.textContent = 'Publishing release details…';
      const release = {
        appName: 'SHAFI Calculator',
        version,
        fileName: file.name,
        filePath: releaseFilePath,
        size: file.size,
        uploadedAt: new Date().toISOString(),
        notes
      };
      const releaseBlob = new Blob([JSON.stringify(release, null, 2)], { type: 'application/json' });
      const { error: jsonError } = await client.storage.from(BUCKET).upload(RELEASE_PATH, releaseBlob, {
        cacheControl: '0',
        contentType: 'application/json',
        upsert: true
      });
      if (jsonError) throw jsonError;

      setMessage('Published successfully! The public SHAFI page now shows this release.');
      byId('upload-form').reset();
      setText('file-label', 'Choose your .apk file');
      await loadRelease();
    } catch (error) {
      setMessage(`Upload failed: ${error.message || 'Unknown error'}`, true);
    } finally {
      publishButton.disabled = false;
      publishButton.innerHTML = 'Publish release <span>↑</span>';
    }
  });

  loadRelease();
})();
