import React from 'react';
import { Close, ContentPaste, ErrorOutline, FileDownloadOutlined } from '@mui/icons-material';
import { audioFormats, cancelDownload, desktop, Download, qualities, Settings } from '../api';
import { isActive, statusText, Thumbnail } from './common';

interface Props {
  url: string;
  onUrl: (url: string) => void;
  error: string;
  onPaste: () => void;
  onStart: () => void;
  settings: Settings;
  onSettings: (changes: Partial<Settings>) => void;
  downloads: Download[];
  onDismiss: (id: string) => void;
}

// The whole home page in a window about 200 pixels high
const MiniHome: React.FC<Props> = ({
  url, onUrl, error, onPaste, onStart, settings, onSettings, downloads, onDismiss
}) => {
  const active = downloads.filter(isActive);
  const current = active[0] || downloads[0];
  const others = active.length - 1;

  return (
    <div className="mini">
      <div className={`mini-link${error ? ' invalid' : ''}`}>
        <input
          type="text"
          aria-label="Video link"
          placeholder="Paste a video link"
          value={url}
          onChange={(e) => onUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onStart()}
        />
        {url && (
          <button type="button" aria-label="Clear" title="Clear" onClick={() => onUrl('')}><Close sx={{ fontSize: 18 }} /></button>
        )}
        <button type="button" className="mini-paste" aria-label="Paste link" title="Paste link" onClick={onPaste}>
          <ContentPaste sx={{ fontSize: 20 }} />
        </button>
      </div>

      <div className="mini-row">
        {/* A native menu can open past the edge of this small window */}
        <select
          aria-label="Quality"
          value={settings.audioOnly ? `audio:${settings.format}` : `video:${settings.quality}`}
          onChange={(e) => {
            const [type, value] = e.target.value.split(':');
            onSettings(type === 'audio' ? { audioOnly: true, format: value } : { audioOnly: false, quality: value });
          }}
        >
          <optgroup label="Video">
            {qualities.map(([key, text]) => <option key={key} value={`video:${key}`}>Video · {text}</option>)}
          </optgroup>
          <optgroup label="Audio">
            {audioFormats.map(([key, text]) => <option key={key} value={`audio:${key}`}>Audio · {text}</option>)}
          </optgroup>
        </select>
        <button type="button" className="mini-download" aria-label="Download" onClick={onStart}>
          <FileDownloadOutlined sx={{ fontSize: 20 }} />Download
        </button>
      </div>

      {error ? (
        <div className="mini-status failed" role="alert"><ErrorOutline fontSize="small" /><span className="grow">{error}</span></div>
      ) : current ? (
        <div className="mini-status" title={current.error || current.title || current.url}>
          <button
            type="button"
            className="mini-open"
            disabled={current.status !== 'completed' || !desktop}
            onClick={() => desktop?.openFile(current.filename)}
          >
            <Thumbnail src={current.thumbnail} audio={current.audioOnly} iconSize={20} />
            <span className="grow">
              <span className="mini-title">{current.title || current.url}</span>
              <span className={current.status === 'error' ? 'mini-detail failed' : 'mini-detail'}>
                {current.status === 'completed' && desktop ? 'Done · click to open' : statusText(current)}
                {others > 0 && ` · ${others} more`}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="mini-close"
            aria-label={isActive(current) ? 'Cancel download' : 'Dismiss'}
            title={isActive(current) ? 'Cancel download' : 'Dismiss'}
            onClick={() => (isActive(current) ? cancelDownload(current.id).catch(() => {}) : onDismiss(current.id))}
          >
            <Close sx={{ fontSize: 18 }} />
          </button>
          {isActive(current) && <span className="mini-progress" style={{ width: `${current.progress}%` }} />}
        </div>
      ) : (
        <div className="mini-status hint">Copy a link in any app, then press paste</div>
      )}
    </div>
  );
};

export default MiniHome;
