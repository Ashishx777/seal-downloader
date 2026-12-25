import React, { useCallback, useEffect, useState } from 'react';
import { Button, CircularProgress, IconButton, InputAdornment, LinearProgress, TextField, useMediaQuery } from '@mui/material';
import {
  Cancel, CancelOutlined, Close, ContentPaste, DoneAll, ErrorOutline, FileDownloadOutlined,
  PlayArrow, SettingsOutlined, SubscriptionsOutlined
} from '@mui/icons-material';
import {
  audioFormats, cancelDownload, desktop, Download, errorText, qualities, Settings, startDownload
} from '../api';
import { ChipRow, isActive, Sheet, statusText, Thumbnail } from './common';
import MiniHome from './MiniHome';
import SealLogo from './SealLogo';

interface Props {
  settings: Settings;
  onSettings: (changes: Partial<Settings>) => void;
  downloads: Download[];
  onDismiss: (id: string) => void;
  openSettings: () => void;
  openDownloads: () => void;
}

const VideoCard: React.FC<{ download: Download; onDismiss: () => void }> = ({ download: d, onDismiss }) => {
  const active = isActive(d);
  return (
    <article className="card">
      <Thumbnail src={d.thumbnail} audio={d.audioOnly}>
        {d.status === 'completed' && desktop && (
          <button type="button" className="play" aria-label="Play" onClick={() => desktop!.openFile(d.filename)}>
            <PlayArrow sx={{ fontSize: 36 }} />
          </button>
        )}
      </Thumbnail>
      <div className="card-body">
        <div className="grow">
          <div className="card-title">{d.title || d.url}</div>
          {d.uploader && <div className="muted">{d.uploader}</div>}
          <div className={d.status === 'error' ? 'status failed' : 'status'}>{statusText(d)}</div>
          {d.error && <div className="error-text"><ErrorOutline fontSize="small" /><span>{d.error}</span></div>}
        </div>
        {active ? (
          <IconButton aria-label="Cancel download" color="inherit" onClick={() => cancelDownload(d.id).catch(() => {})}>
            <CancelOutlined />
          </IconButton>
        ) : (
          <IconButton aria-label="Dismiss" color="inherit" onClick={onDismiss}><Close /></IconButton>
        )}
      </div>
      {active && (
        <LinearProgress
          variant={d.status === 'downloading' ? 'determinate' : 'indeterminate'}
          value={d.progress}
          sx={{ bgcolor: 'transparent' }}
        />
      )}
    </article>
  );
};

const HomePage: React.FC<Props> = ({ settings, onSettings, downloads, onDismiss, openSettings, openDownloads }) => {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const tiny = useMediaQuery('(max-height: 260px)'); // same height as in index.css
  const activeCount = downloads.filter(isActive).length;

  const insert = useCallback((text: string) => {
    // Shared text often has words around the link
    const link = text.match(/https?:\/\/\S+/i);
    if (link) setUrl(link[0]);
    setError(link ? '' : 'There is no link in the copied text');
  }, []);

  // Ctrl+V works anywhere in the window, and so does dropping a link on it
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!(e.target instanceof HTMLInputElement)) insert(e.clipboardData?.getData('text') || '');
    };
    const onDragOver = (e: DragEvent) => e.preventDefault();
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      insert(e.dataTransfer?.getData('text') || '');
    };
    document.addEventListener('paste', onPaste);
    document.addEventListener('dragover', onDragOver);
    document.addEventListener('drop', onDrop);
    return () => {
      document.removeEventListener('paste', onPaste);
      document.removeEventListener('dragover', onDragOver);
      document.removeEventListener('drop', onDrop);
    };
  }, [insert]);

  const paste = async () => {
    try {
      insert(await navigator.clipboard.readText());
    } catch {
      setError('Could not read the clipboard. Press Ctrl+V in the box instead.');
    }
  };

  const start = async () => {
    setSheetOpen(false);
    try {
      await startDownload(url.trim(), settings);
      setUrl('');
      setError('');
    } catch (e) {
      setError(errorText(e));
    }
  };

  const changeUrl = (value: string) => {
    setUrl(value);
    setError('');
  };

  const onDownload = () => {
    if (!/^https?:\/\/.+/i.test(url.trim())) {
      setError(url.trim() ? 'That is not a valid link' : 'Paste a video link first');
    } else if (settings.configure && !tiny) {
      setError('');
      setSheetOpen(true);
    } else {
      start();
    }
  };

  if (tiny) {
    return (
      <MiniHome
        url={url}
        onUrl={changeUrl}
        error={error}
        onPaste={paste}
        onStart={onDownload}
        settings={settings}
        onSettings={onSettings}
        downloads={downloads}
        onDismiss={onDismiss}
      />
    );
  }

  return (
    <>
      <div className="topbar">
        <IconButton onClick={openSettings} aria-label="Settings" color="inherit"><SettingsOutlined /></IconButton>
        <IconButton onClick={openDownloads} aria-label="Downloads" color="inherit"><SubscriptionsOutlined /></IconButton>
      </div>
      <h1 className="home-title">
        Seal
        {activeCount > 0 && <CircularProgress size={18} thickness={5} aria-label="Downloading" />}
      </h1>
      <p className="muted subtitle">
        {activeCount > 1 ? `${activeCount} downloads in progress`
          : activeCount === 1 ? 'Download in progress'
          : 'Download video and audio from the web'}
      </p>

      <div className="linkrow">
        <TextField
          fullWidth
          label="Video link"
          value={url}
          error={Boolean(error)}
          helperText={error}
          onChange={(e) => changeUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onDownload()}
          slotProps={{
            input: {
              endAdornment: url && (
                <InputAdornment position="end">
                  <IconButton aria-label="Clear" onClick={() => setUrl('')} edge="end"><Cancel fontSize="small" /></IconButton>
                </InputAdornment>
              )
            }
          }}
        />

        <div className="fabs">
          <button type="button" className="fab" aria-label="Paste link" title="Paste link" onClick={paste}><ContentPaste /></button>
          <button type="button" className="fab" aria-label="Download" title="Download" onClick={onDownload}><FileDownloadOutlined /></button>
        </div>
      </div>

      {downloads.map((d) => <VideoCard key={d.id} download={d} onDismiss={() => onDismiss(d.id)} />)}

      {downloads.length === 0 && (
        <div className="empty">
          <SealLogo size={150} />
          <p className="muted">Copy a video link, then press paste and download</p>
        </div>
      )}

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} label="Configure before downloading">
        <div className="sheet-intro">
          <DoneAll sx={{ display: 'block', mx: 'auto' }} />
          <h2 className="center">Configure before downloading</h2>
          <p className="muted center">Adjust this download</p>
        </div>
        <ChipRow
          label="Download type"
          options={[['video', 'Video'], ['audio', 'Audio']]}
          value={settings.audioOnly ? 'audio' : 'video'}
          onChange={(v) => onSettings({ audioOnly: v === 'audio' })}
        />
        {settings.audioOnly
          ? <ChipRow label="Audio format" options={audioFormats} value={settings.format} onChange={(format) => onSettings({ format })} />
          : <ChipRow label="Video quality" options={qualities} value={settings.quality} onChange={(quality) => onSettings({ quality })} />}
        <div className="actions">
          <Button variant="outlined" startIcon={<CancelOutlined />} onClick={() => setSheetOpen(false)}>Cancel</Button>
          <Button variant="contained" disableElevation startIcon={<FileDownloadOutlined />} onClick={start}>Download</Button>
        </div>
      </Sheet>
    </>
  );
};

export default HomePage;
