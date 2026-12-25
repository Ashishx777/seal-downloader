import React, { useEffect, useState } from 'react';
import { Button, IconButton } from '@mui/material';
import { DeleteOutline, FolderOpenOutlined, Link as LinkIcon, MoreVert, PlayArrow } from '@mui/icons-material';
import { desktop, errorText, getFiles, LibraryFile, openLink, removeFile } from '../api';
import { Chip, formatDuration, formatSize, isAudio, PageHeader, Sheet, Thumbnail } from './common';
import SealLogo from './SealLogo';

const DownloadsPage: React.FC<{ onBack: () => void; finishedCount: number }> = ({ onBack, finishedCount }) => {
  const [files, setFiles] = useState<LibraryFile[] | null>(null);
  const [error, setError] = useState('');
  const [type, setType] = useState('');
  const [source, setSource] = useState('');
  const [selected, setSelected] = useState<LibraryFile | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // finishedCount changes when a download completes
  useEffect(() => {
    getFiles().then(setFiles).catch((e) => {
      setFiles([]);
      setError(errorText(e));
    });
  }, [finishedCount]);

  const openSheet = (file: LibraryFile) => {
    setSelected(file);
    setConfirming(false);
    setSheetOpen(true);
  };
  const activate = (file: LibraryFile) => (desktop ? desktop.openFile(file.name) : openSheet(file));

  const remove = async () => {
    if (!selected) return;
    try {
      await removeFile(selected.name);
      setFiles((all) => (all || []).filter((f) => f.name !== selected.name));
      setError('');
    } catch (e) {
      setError(errorText(e));
    }
    setSheetOpen(false);
  };

  const all = files || [];
  const sources = Array.from(new Set(all.map((f) => f.source).filter(Boolean))) as string[];
  const shown = all.filter(
    (f) => (!type || (type === 'audio') === isAudio(f.name)) && (!source || f.source === source)
  );

  return (
    <>
      <PageHeader
        title="Downloads"
        onBack={onBack}
        action={desktop && (
          <IconButton aria-label="Open downloads folder" title="Open downloads folder" color="inherit" onClick={desktop.openFolder}>
            <FolderOpenOutlined />
          </IconButton>
        )}
      />
      {all.length > 0 && (
        <div className="chips filters">
          <Chip selected={type === 'audio'} onClick={() => setType(type === 'audio' ? '' : 'audio')}>Audio</Chip>
          <Chip selected={type === 'video'} onClick={() => setType(type === 'video' ? '' : 'video')}>Video</Chip>
          {sources.length > 0 && <span className="divider" />}
          {sources.map((s) => (
            <Chip key={s} selected={source === s} onClick={() => setSource(source === s ? '' : s)}>{s}</Chip>
          ))}
        </div>
      )}
      {error && <p className="failed">{error}</p>}

      <ul className="library">
        {shown.map((f) => (
          <li key={f.name}>
            <button type="button" className="library-main" onClick={() => activate(f)}>
              <Thumbnail src={f.thumbnail} audio={isAudio(f.name)}>
                {f.duration ? <span className="duration">{formatDuration(f.duration)}</span> : null}
              </Thumbnail>
              <span className="library-text">
                <span className="card-title">{f.title || f.name}</span>
                {f.uploader && <span className="muted">{f.uploader}</span>}
                <span className="muted">{formatSize(f.size)} · {f.name.split('.').pop()?.toUpperCase()}</span>
              </span>
            </button>
            <IconButton aria-label={`More options for ${f.title || f.name}`} color="inherit" onClick={() => openSheet(f)}>
              <MoreVert />
            </IconButton>
          </li>
        ))}
      </ul>
      {files && shown.length === 0 && !error && (
        <div className="empty">
          <SealLogo size={150} />
          <p className="muted">{all.length ? 'Nothing matches these filters' : 'Your downloads will show up here'}</p>
        </div>
      )}

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} label="Download details">
        {selected && (
          <>
            <h2>{selected.title || selected.name}</h2>
            {selected.uploader && <p className="muted">{selected.uploader}</p>}
            <p className="muted file-name">{selected.name}</p>
            {selected.url && (
              <button type="button" className="link" onClick={() => openLink(selected.url!)}>
                <LinkIcon fontSize="small" /><span>{selected.url}</span>
              </button>
            )}
            {confirming ? (
              <>
                <p>{desktop ? 'Move this file to the Recycle Bin?' : 'Delete this file? This cannot be undone.'}</p>
                <div className="actions">
                  <Button variant="outlined" onClick={() => setConfirming(false)}>Keep</Button>
                  <Button variant="contained" color="error" disableElevation startIcon={<DeleteOutline />} onClick={remove}>Remove</Button>
                </div>
              </>
            ) : (
              <div className="actions">
                <Button variant="outlined" startIcon={<DeleteOutline />} onClick={() => setConfirming(true)}>Remove</Button>
                {desktop && (
                  <>
                    <Button variant="outlined" startIcon={<FolderOpenOutlined />} onClick={() => desktop!.showFile(selected.name)}>
                      Show in folder
                    </Button>
                    <Button variant="contained" disableElevation startIcon={<PlayArrow />} onClick={() => desktop!.openFile(selected.name)}>
                      Open
                    </Button>
                  </>
                )}
              </div>
            )}
          </>
        )}
      </Sheet>
    </>
  );
};

export default DownloadsPage;
