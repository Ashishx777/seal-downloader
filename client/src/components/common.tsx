import React, { useEffect, useState } from 'react';
import { Drawer, IconButton } from '@mui/material';
import { ArrowBack, AudiotrackOutlined, Check, MovieOutlined } from '@mui/icons-material';
import { Download, imageUrl } from '../api';

// Windows this short show the mini layout (MiniHome.tsx)
export const MINI_QUERY = '(max-height: 430px)';

export const isActive = (d: Download) => ['starting', 'downloading', 'processing'].includes(d.status);

export const statusText = (d: Download) => {
  switch (d.status) {
    case 'starting': return 'Fetching video info…';
    case 'downloading': return `${Math.round(d.progress)}%${d.detail ? ` · ${d.detail}` : ''}`;
    case 'processing': return d.audioOnly ? 'Converting audio…' : 'Finishing up…';
    case 'completed': return 'Download complete';
    case 'canceled': return 'Canceled';
    default: return 'Download failed';
  }
};

export const Chip: React.FC<{ selected: boolean; onClick: () => void; children: React.ReactNode }> = ({
  selected, onClick, children
}) => (
  <button type="button" className={`chip${selected ? ' selected' : ''}`} aria-pressed={selected} onClick={onClick}>
    {selected && <Check sx={{ fontSize: 18 }} />}
    {children}
  </button>
);

export const ChipRow: React.FC<{
  label: string;
  options: string[][];
  value: string;
  onChange: (value: string) => void;
}> = ({ label, options, value, onChange }) => (
  <section aria-label={label}>
    <h3 className="section">{label}</h3>
    <div className="chips">
      {options.map(([key, text]) => (
        <Chip key={key} selected={key === value} onClick={() => onChange(key)}>{text}</Chip>
      ))}
    </div>
  </section>
);

export const Sheet: React.FC<{ open: boolean; onClose: () => void; label: string; children: React.ReactNode }> = ({
  open, onClose, label, children
}) => (
  <Drawer
    anchor="bottom"
    open={open}
    onClose={onClose}
    slotProps={{ paper: { className: 'sheet', role: 'dialog', 'aria-label': label } }}
  >
    <div className="handle" />
    {children}
  </Drawer>
);

export const PageHeader: React.FC<{ title: string; onBack: () => void; action?: React.ReactNode }> = ({
  title, onBack, action
}) => {
  useEffect(() => {
    // Escape goes back, unless it is closing a bottom sheet
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('.sheet')) onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);
  return (
    <header>
      <div className="topbar">
        <IconButton onClick={onBack} aria-label="Back" color="inherit"><ArrowBack /></IconButton>
        {action}
      </div>
      <h1>{title}</h1>
    </header>
  );
};

export const Thumbnail: React.FC<{ src: string; audio: boolean; iconSize?: number; children?: React.ReactNode }> = ({
  src, audio, iconSize = 36, children
}) => {
  const [failed, setFailed] = useState('');
  const Icon = audio ? AudiotrackOutlined : MovieOutlined;
  return (
    <div className="thumb">
      {src && failed !== src
        ? <img src={imageUrl(src)} alt="" onError={() => setFailed(src)} />
        : <Icon sx={{ fontSize: iconSize, opacity: 0.5 }} />}
      {children}
    </div>
  );
};

export const isAudio = (name: string) => /\.(mp3|m4a|aac|wav|flac|ogg|opus)$/i.test(name);

export function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / 1024 / 1024;
  return mb < 1024 ? `${mb.toFixed(2)} MB` : `${(mb / 1024).toFixed(2)} GB`;
}

export function formatDuration(total: number) {
  const t = Math.round(total);
  const pad = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(t % 60)}` : `${pad(m)}:${pad(t % 60)}`;
}
