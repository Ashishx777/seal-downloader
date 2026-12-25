const express = require('express');
const { spawn } = require('child_process');
const os = require('os');
const path = require('path');
const fs = require('fs-extra');
const { downloadsDir, thumbsDir, history } = require('../store');
const router = express.Router();

const META = 'SEALMETA ';
const FILE = 'SEALFILE ';

function buildArgs({ id, url, format, quality, audioOnly, tempDir }) {
  const args = [
    // User agent and headers to bypass some restrictions
    '--user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
    '--add-header', 'Accept-Language:en-US,en;q=0.9'
  ];

  if (audioOnly) {
    // yt-dlp calls the .ogg format "vorbis"
    args.push('-f', 'bestaudio/best', '--extract-audio');
    args.push('--audio-format', format === 'ogg' ? 'vorbis' : format || 'mp3');
  } else if (quality === 'worst') {
    args.push('-f', 'bv*[height>0]+ba/b[height>0]/bv*+ba/b', '-S', '+res,+br', '--merge-output-format', 'mp4');
  } else {
    // Merge the best separate video and audio streams. "res" is the smaller
    // dimension, so 1080 also means 1080p for vertical videos. At equal
    // resolution prefer H.264/AAC, which plays everywhere.
    const height = /^\d+$/.test(quality) ? `res:${quality}` : 'res';
    // Formats without a known size cannot be matched to a quality, so they come last
    args.push('-f', 'bv*[height>0]+ba/b[height>0]/bv*+ba/b', '-S', `${height},fps,vcodec:h264,acodec:aac`, '--merge-output-format', 'mp4');
  }

  // Work in a private temp folder so simultaneous downloads cannot clash and
  // unfinished files stay out of the downloads folder
  args.push('-P', `home:${downloadsDir}`, '-P', `temp:${tempDir}`, '-P', `thumbnail:${thumbsDir}`);
  // The id and quality keep different videos and versions from sharing a file name
  const suffix = audioOnly ? ' audio' : '%(height& {}p|)s';
  args.push('-o', `%(title).120B [%(id)s]${suffix}.%(ext)s`);
  args.push('-o', `thumbnail:${id}.%(ext)s`, '--write-thumbnail', '--convert-thumbnails', 'jpg');

  args.push('--print', `before_dl:${META}%(.{title,uploader,thumbnail,duration,extractor_key,webpage_url})j`);
  args.push('--print', `after_move:${FILE}%(filepath)s`);
  args.push('--no-quiet', '--progress', '--newline', '--encoding', 'utf-8', '--no-playlist', url);
  return args;
}

function killTree(child) {
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
  } else {
    child.kill();
  }
}

// POST /api/download
router.post('/', async (req, res) => {
  const { url, format, quality, audioOnly } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }
  // Basic URL validation - let yt-dlp handle specific format validation
  if (!/^https?:\/\/.+/i.test(url)) {
    return res.status(400).json({ error: 'That is not a valid link. It should start with http:// or https://' });
  }

  const io = req.app.get('socketio');
  const activeDownloads = req.app.get('activeDownloads');
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const tempDir = path.join(os.tmpdir(), `seal-${id}`);
  const info = {
    id, url, audioOnly: Boolean(audioOnly), status: 'starting', progress: 0, detail: '',
    filename: '', title: '', uploader: '', thumbnail: '', error: null
  };
  let meta = {};
  let lastError = '';
  let streams = 1; // video and audio are often separate downloads
  let stream = 0;

  const ytdlp = spawn('yt-dlp', buildArgs({ id, url, format, quality, audioOnly, tempDir }), { windowsHide: true });
  ytdlp.downloadId = id;
  ytdlp.tempDir = tempDir; // lets the desktop app clean up if it quits mid-download
  activeDownloads.add(ytdlp);
  io.emit('download-start', info);

  const onLine = (line) => {
    if (line.startsWith(META)) {
      try {
        meta = JSON.parse(line.slice(META.length));
      } catch {
        return;
      }
      info.title = meta.title || '';
      info.uploader = meta.uploader || '';
      info.thumbnail = meta.thumbnail || '';
      io.emit('download-progress', info);
      return;
    }
    if (line.startsWith(FILE)) {
      info.filename = path.basename(line.slice(FILE.length).trim());
      return;
    }
    const formats = line.match(/Downloading 1 format\(s\): (\S+)/);
    if (formats) streams = formats[1].split('+').length;
    if (line.startsWith('[download] Destination:')) stream += 1;
    if (/^\[(Merger|ExtractAudio|VideoConvertor)\]/.test(line)) {
      info.status = 'processing';
      info.detail = '';
      io.emit('download-progress', info);
    }
    const progress = line.match(/^\[download\]\s+(\d+(?:\.\d+)?)%/);
    if (progress) {
      const done = Math.max(stream, 1) - 1 + parseFloat(progress[1]) / 100;
      info.progress = Math.max(info.progress, Math.min(100, (done / Math.max(streams, stream)) * 100));
      info.status = 'downloading';
      const speed = line.match(/at\s+(\d\S*)(?:.*ETA (\d\S*))?/);
      if (speed) info.detail = speed[1] + (speed[2] ? ` · ${speed[2]} left` : '');
      io.emit('download-progress', info);
    }
  };

  ytdlp.stdout.setEncoding('utf8');
  ytdlp.stderr.setEncoding('utf8');
  let pending = '';
  ytdlp.stdout.on('data', (data) => {
    const lines = (pending + data).split(/\r?\n/);
    pending = lines.pop();
    lines.forEach(onLine);
  });
  // yt-dlp also prints harmless warnings here, so only the exit code decides failure
  ytdlp.stderr.on('data', (data) => {
    console.error('yt-dlp stderr:', data);
    const errors = data.match(/^ERROR: .+/gm);
    if (errors) lastError = errors[errors.length - 1].slice('ERROR: '.length);
  });

  let finished = false;
  const finish = (code) => {
    if (finished) return;
    finished = true;
    if (pending) onLine(pending);
    activeDownloads.delete(ytdlp);
    fs.remove(tempDir).catch(() => {});
    const thumb = path.join(thumbsDir, `${id}.jpg`);
    info.detail = '';
    if (code === 0 && info.filename) {
      info.status = 'completed';
      info.progress = 100;
      const old = history.data[info.filename];
      if (old && old.id !== id) fs.remove(path.join(thumbsDir, `${old.id}.jpg`)).catch(() => {});
      history.data[info.filename] = {
        id,
        title: meta.title,
        uploader: meta.uploader,
        duration: meta.duration,
        source: meta.extractor_key,
        url: meta.webpage_url || url
      };
      history.save();
      if (fs.existsSync(thumb)) info.thumbnail = `/api/download/thumbnail/${id}`;
      io.emit('download-complete', info);
    } else {
      fs.remove(thumb).catch(() => {});
      info.status = ytdlp.canceled ? 'canceled' : 'error';
      info.error = ytdlp.canceled ? null : lastError || `yt-dlp stopped with code ${code}`;
      io.emit('download-error', info);
    }
  };
  ytdlp.on('error', (error) => {
    lastError = `Could not run yt-dlp: ${error.message}`;
    finish(-1);
  });
  ytdlp.on('close', finish);

  res.json({ success: true, downloadId: id, message: 'Download started' });
});

// POST /api/download/cancel/:id - Stop a running download
router.post('/cancel/:id', (req, res) => {
  const child = [...req.app.get('activeDownloads')].find((c) => c.downloadId === req.params.id);
  if (!child) return res.status(404).json({ error: 'That download is not running' });
  child.canceled = true;
  killTree(child);
  res.json({ success: true });
});

// GET /api/download/thumbnail/:id
router.get('/thumbnail/:id', (req, res) => {
  if (!/^[\w-]+$/.test(req.params.id)) return res.sendStatus(400);
  res.sendFile(`${req.params.id}.jpg`, { root: thumbsDir, maxAge: '30d' }, (err) => {
    if (err && !res.headersSent) res.sendStatus(404);
  });
});

// GET /api/download/list - List downloaded files, newest first
router.get('/list', async (req, res) => {
  try {
    const names = await fs.readdir(downloadsDir);
    const files = await Promise.all(names.map(async (name) => {
      const stats = await fs.stat(path.join(downloadsDir, name)).catch(() => null);
      if (!stats || !stats.isFile() || name === 'desktop.ini') return null;
      const details = history.data[name] || {};
      const hasThumb = details.id && fs.existsSync(path.join(thumbsDir, `${details.id}.jpg`));
      return {
        ...details,
        name,
        size: stats.size,
        createdAt: stats.birthtime,
        modifiedAt: stats.mtime,
        thumbnail: hasThumb ? `/api/download/thumbnail/${details.id}` : ''
      };
    }));
    res.json(files.filter(Boolean).sort((a, b) => b.createdAt - a.createdAt));
  } catch (error) {
    console.error('Error listing files:', error);
    res.status(500).json({ error: 'Failed to list files' });
  }
});

// DELETE /api/download/:filename - Delete a downloaded file
router.delete('/:filename', async (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(downloadsDir, filename);

    // Security check - only files directly inside the downloads directory
    if (path.dirname(filePath) !== path.resolve(downloadsDir)) {
      return res.status(400).json({ error: 'Invalid file path' });
    }

    // The desktop app moves files to the Recycle Bin instead
    const remove = req.app.get('removeFile') || fs.remove;
    if (await fs.pathExists(filePath)) await remove(filePath);
    if (history.data[filename]) {
      await fs.remove(path.join(thumbsDir, `${history.data[filename].id}.jpg`));
      delete history.data[filename];
      history.save();
    }
    res.json({ success: true, message: 'File deleted successfully' });
  } catch (error) {
    console.error('Error deleting file:', error);
    res.status(500).json({ error: 'Failed to delete file' });
  }
});

module.exports = router;
