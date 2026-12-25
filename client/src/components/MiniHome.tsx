import React from 'react';
import { Close, ContentPaste, ErrorOutline, FileDownloadOutlined } from '@mui/icons-material';
import { audioFormats, cancelDownload, desktop, Download, qualities, Settings } from '../api';
import { isActive, statusText, Thumbnail } from './common';
import SealLogo from './SealLogo';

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

const MiniDownload: React.FC<{ download: Download; onDismiss: () => void }> = ({ download: d, onDismiss }) => {
  const active = isActive(d);
  const closeLabel = active ? 'Cancel download' : 'Dismiss';
  return (
    <div className="mini-status" title={d.error || d.title || d.url}>
      <button
        type="button"
        className="mini-open"
        disabled={d.status !== 'completed' || !desktop}
        onClick={() => desktop?.openFile(d.filename)}
      >
        <Thumbnail src={d.thumbnail} audio={d.audioOnly} iconSize={20} />
        <span className="grow">
          <span className="mini-title">{d.title || d.url}</span>
          <span className={d.status === 'error' ? 'mini-detail failed' : 'mini-detail'}>
            {d.status === 'completed' && desktop ? 'Done · click to open' : statusText(d)}
          </span>
        </span>
      </button>
      <button
        type="button"
        className="mini-close"
        aria-label={closeLabel}
        title={closeLabel}
        onClick={() => (active ? cancelDownload(d.id).catch(() => {}) : onDismiss())}
      >
        <Close sx={{ fontSize: 18 }} />
      </button>
      {active && <span className="mini-progress" style={{ width: `${d.progress}%` }} />}
    </div>
  );
};

// The home page for small windows
const MiniHome: React.FC<Props> = ({
  url, onUrl, error, onPaste, onStart, settings, onSettings, downloads, onDismiss
}) => {
  // Running downloads first. A taller window shows more of the list.
  const list = [...downloads.filter(isActive), ...downloads.filter((d) => !isActive(d))];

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

      {error && (
        <div className="mini-status failed" role="alert"><ErrorOutline fontSize="small" /><span className="grow">{error}</span></div>
      )}
      {list.length > 0 && (
        <div className="mini-list">
          {list.map((d) => <MiniDownload key={d.id} download={d} onDismiss={() => onDismiss(d.id)} />)}
        </div>
      )}
      {!error && list.length === 0 && (
        <div className="mini-hint">
          <SealLogo size={96} />
          <span>Copy a link in any app, then press paste</span>
        </div>
      )}
    </div>
  );
};

export default MiniHome;
