const urlInput = document.getElementById('source-url');
const loadButton = document.getElementById('load-button');
const statusMessage = document.getElementById('status-message');
const downloadLink = document.getElementById('download-link');
const examples = document.querySelectorAll('.example');

// Playlist state
let currentPlaylist = null;
let currentPlaylistIndex = 0;

const typeMap = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  ogv: 'video/ogg',
  ogg: 'video/ogg',
  mov: 'video/quicktime',
};

function getYoutubeId(url) {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();

    if (host === 'youtu.be') {
      return parsed.pathname.slice(1);
    }

    if (host.includes('youtube.com')) {
      const params = parsed.searchParams;
      if (params.has('v')) {
        return params.get('v');
      }

      const pathParts = parsed.pathname.split('/').filter(Boolean);
      const embedIndex = pathParts.indexOf('embed');
      if (embedIndex !== -1 && pathParts[embedIndex + 1]) {
        return pathParts[embedIndex + 1];
      }
    }
  }
  catch (error) {
    return null;
  }

  return null;
}

function getYoutubePlaylistId(url) {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();

    if (host.includes('youtube.com') || host.includes('music.youtube.com')) {
      const params = parsed.searchParams;
      if (params.has('list')) {
        return params.get('list');
      }
    }
  }
  catch (error) {
    return null;
  }

  return null;
}

function getExtension(url) {
  try {
    const parsed = new URL(url.trim());
    const pathname = parsed.pathname;
    const match = pathname.match(/\.([a-z0-9]+)$/i);
    return match ? match[1].toLowerCase() : null;
  }
  catch (error) {
    return null;
  }
}

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle('error', isError);
}

function getSourceFromUrl(url) {
  const trimmedUrl = url.trim();
  if (!trimmedUrl) {
    return null;
  }

  // Check for YouTube playlist
  const playlistId = getYoutubePlaylistId(trimmedUrl);
  if (playlistId) {
    return {
      type: 'playlist',
      playlistId: playlistId,
      provider: 'youtube',
    };
  }

  const youtubeId = getYoutubeId(trimmedUrl);
  if (youtubeId) {
    return {
      type: 'video',
      sources: [
        {
          src: youtubeId,
          provider: 'youtube',
        },
      ],
    };
  }

  const ext = getExtension(trimmedUrl);
  if (ext) {
    if (!typeMap[ext]) {
      return null;
    }

    return {
      type: 'video',
      sources: [
        {
          src: trimmedUrl,
          type: typeMap[ext],
        },
      ],
    };
  }

  // For URLs without extensions, try to load as video
  // This handles cases like:
  // - Google Drive download links (very long URLs without extension)
  // - Streaming URLs from various services
  // - Direct video URLs that don't follow standard naming conventions
  return {
    type: 'video',
    sources: [
      {
        src: trimmedUrl,
        type: 'video/mp4',
      },
    ],
  };
}

function updateDownloadLink(source) {
  if (!source || source.type === 'video' && source.sources?.[0]?.provider === 'youtube') {
    downloadLink.hidden = true;
    return;
  }

  const currentSource = source.sources?.[0];
  if (currentSource && currentSource.src) {
    downloadLink.href = currentSource.src;
    downloadLink.hidden = false;
  }
}

function loadMedia(url) {
  const source = getSourceFromUrl(url);
  if (!source) {
    setStatus('Please enter a valid video URL.', true);
    return;
  }

  try {
    if (source.type === 'playlist') {
      // Plyr doesn't natively support playlists
      // For full playlist support, you'd need to:
      // 1. Use YouTube Data API to fetch playlist items
      // 2. Create custom playlist UI
      // 3. Handle navigation between videos
      setStatus(`YouTube playlist detected (ID: ${source.playlistId}). Playlist support is detected but not fully implemented yet.`, false);
      currentPlaylist = source;
      return; // Don't try to load the playlist yet
    } else {
      player.source = source;
      setStatus('Loaded successfully. You can play the video now.');
      currentPlaylist = null;
    }

    updateDownloadLink(source);
    window.localStorage.setItem('web-player-url', url.trim());
  }
  catch (error) {
    setStatus('Unable to load this source. Check the URL and try another one.', true);
    downloadLink.hidden = true;
  }
}

const player = new Plyr('#player', {
  controls: [
    'play-large',
    'play',
    'progress',
    'current-time',
    'mute',
    'volume',
    'settings',
    'fullscreen',
  ],
  tooltips: { controls: true },
  captions: { active: true },
});

document.addEventListener('DOMContentLoaded', () => {
  const savedUrl = window.localStorage.getItem('web-player-url');
  if (savedUrl) {
    urlInput.value = savedUrl;
    loadMedia(savedUrl);
  }

  loadButton.addEventListener('click', () => {
    const url = urlInput.value;
    if (!url) {
      setStatus('Enter a YouTube, playlist, or direct video URL before loading.', true);
      return;
    }

    setStatus('Loading source...', false);
    loadMedia(url);
  });

  examples.forEach((button) => {
    button.addEventListener('click', () => {
      const url = button.dataset.url;
      urlInput.value = url;
      setStatus('Loading example source...', false);
      loadMedia(url);
    });
  });
});
