import React, { useEffect, useState } from 'react';
import { CircularProgress, Switch } from '@mui/material';
import {
  AudiotrackOutlined, Check, CodeOutlined, DarkModeOutlined, FavoriteBorder, FolderOutlined, InfoOutlined,
  PersonOutline, SystemUpdateAlt, TuneOutlined
} from '@mui/icons-material';
import { audioFormats, desktop, openLink, qualities, Settings } from '../api';
import { getScheme, paletteNames } from '../theme';
import { ChipRow, PageHeader } from './common';
import SealLogo from './SealLogo';

interface Props {
  onBack: () => void;
  settings: Settings;
  onSettings: (changes: Partial<Settings>) => void;
  dark: boolean;
}

const Row: React.FC<{
  icon: React.ReactNode;
  title: string;
  text?: string;
  onClick?: () => void;
  checked?: boolean;
  busy?: boolean;
}> = ({ icon, title, text, onClick, checked, busy }) => {
  const body = (
    <>
      {icon}
      <span className="grow">
        <span className="row-title">{title}</span>
        {text && <span className="muted">{text}</span>}
      </span>
      {busy && <CircularProgress size={20} />}
    </>
  );
  if (checked !== undefined) {
    return <label className="row clickable">{body}<Switch checked={checked} onChange={onClick} /></label>;
  }
  return onClick
    ? <button type="button" className="row clickable" onClick={onClick} disabled={busy}>{body}</button>
    : <div className="row">{body}</div>;
};

const SettingsPage: React.FC<Props> = ({ onBack, settings, onSettings, dark }) => {
  const [info, setInfo] = useState<{ version: string; downloadsDir: string; ytDlp: string } | null>(null);
  const [updating, setUpdating] = useState(false);
  const [updateText, setUpdateText] = useState('');

  useEffect(() => {
    desktop?.getInfo().then(setInfo);
  }, []);

  const update = async () => {
    setUpdating(true);
    const result = await desktop!.updateYtDlp();
    const lastLine = result.text.split('\n').pop() || '';
    setUpdateText(result.ok ? lastLine : `Update failed: ${lastLine}`);
    setInfo(await desktop!.getInfo());
    setUpdating(false);
  };

  return (
    <>
      <PageHeader title="Settings" onBack={onBack} />

      <h3 className="section">Display</h3>
      <div className="preview">
        <SealLogo size={130} />
        <div className="preview-text">
          <div className="card-title">Video title sample text</div>
          <div className="muted">Video creator sample text</div>
        </div>
        <div className="preview-bar" />
      </div>
      <div className="swatches">
        {paletteNames.map((name) => {
          const s = getScheme(name, dark);
          return (
            <button
              type="button"
              key={name}
              className="swatch"
              aria-label={`${name} colors`}
              aria-pressed={settings.palette === name}
              onClick={() => onSettings({ palette: name })}
            >
              <span style={{ background: `conic-gradient(${s.chip} 25%, ${s.primary} 25% 50%, ${s.accent} 50%)` }}>
                {settings.palette === name && <Check sx={{ fontSize: 18 }} />}
              </span>
            </button>
          );
        })}
      </div>
      <Row
        icon={<DarkModeOutlined />}
        title="Dark theme"
        text={settings.theme === 'system' ? 'Following Windows' : dark ? 'On' : 'Off'}
        checked={dark}
        onClick={() => onSettings({ theme: dark ? 'light' : 'dark' })}
      />

      <h3 className="section">Downloads</h3>
      <Row
        icon={<TuneOutlined />}
        title="Configure before download"
        text="Ask for type and quality each time"
        checked={settings.configure}
        onClick={() => onSettings({ configure: !settings.configure })}
      />
      <Row
        icon={<AudiotrackOutlined />}
        title="Extract audio"
        text="Save only the sound"
        checked={settings.audioOnly}
        onClick={() => onSettings({ audioOnly: !settings.audioOnly })}
      />
      <ChipRow label="Video quality" options={qualities} value={settings.quality} onChange={(quality) => onSettings({ quality })} />
      <ChipRow label="Audio format" options={audioFormats} value={settings.format} onChange={(format) => onSettings({ format })} />

      {desktop && (
        <>
          <h3 className="section">App</h3>
          <Row icon={<FolderOutlined />} title="Download folder" text={info?.downloadsDir} onClick={desktop.openFolder} />
          <Row
            icon={<SystemUpdateAlt />}
            title="Update yt-dlp"
            text={updateText || (info ? `Version ${info.ytDlp}. Update if a site stops working.` : '')}
            busy={updating}
            onClick={update}
          />
        </>
      )}

      <h3 className="section">About</h3>
      <Row icon={<InfoOutlined />} title="Seal Downloader" text={desktop ? `Version ${info?.version || '…'}` : 'Web version'} />
      <Row
        icon={<PersonOutline />}
        title="Made by Ashishx777"
        text="View this project on GitHub"
        onClick={() => openLink('https://github.com/Ashishx777/seal-downloader')}
      />
      <Row
        icon={<FavoriteBorder />}
        title="Original Seal app by JunkFood02"
        text="The idea and design come from Seal for Android"
        onClick={() => openLink('https://github.com/JunkFood02/Seal')}
      />
      <Row
        icon={<CodeOutlined />}
        title="Seal Web App by sh13y"
        text="The code this app started from"
        onClick={() => openLink('https://github.com/sh13y/Seal-Web-App')}
      />
    </>
  );
};

export default SettingsPage;
