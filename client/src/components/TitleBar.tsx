import React, { useEffect, useState } from 'react';
import { OpenInFull, PictureInPictureAlt, PushPin, PushPinOutlined } from '@mui/icons-material';
import { desktop, View } from '../api';
import SealLogo from './SealLogo';

// Drag area with the window tools. Windows draws minimise, maximise and close beside it.
const TitleBar: React.FC<{ onMini: () => void }> = ({ onMini }) => {
  const [view, setView] = useState<View>({ mini: false, onTop: false });

  useEffect(() => {
    desktop!.getView().then(setView);
  }, []);

  const toggleMini = async () => {
    if (!view.mini) onMini();
    setView(await desktop!.setMini(!view.mini));
  };
  const pinLabel = view.onTop ? 'Stop keeping on top' : 'Keep on top of other windows';
  const miniLabel = view.mini ? 'Back to full size' : 'Mini window';

  return (
    <div className="titlebar">
      <SealLogo size={20} />
      <span className="titlebar-name">Seal</span>
      {!view.mini && (
        <button
          type="button"
          aria-label={pinLabel}
          title={pinLabel}
          aria-pressed={view.onTop}
          onClick={async () => setView(await desktop!.setOnTop(!view.onTop))}
        >
          {view.onTop ? <PushPin sx={{ fontSize: 17 }} /> : <PushPinOutlined sx={{ fontSize: 17 }} />}
        </button>
      )}
      <button type="button" aria-label={miniLabel} title={miniLabel} onClick={toggleMini}>
        {view.mini ? <OpenInFull sx={{ fontSize: 16 }} /> : <PictureInPictureAlt sx={{ fontSize: 17 }} />}
      </button>
    </div>
  );
};

export default TitleBar;
