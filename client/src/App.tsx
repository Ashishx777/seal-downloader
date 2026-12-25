import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline, useMediaQuery } from '@mui/material';
import { io } from 'socket.io-client';
import { buildTheme, getScheme } from './theme';
import { defaultSettings, desktop, Download, getSettings, saveSettings, serverUrl, Settings } from './api';
import HomePage from './components/HomePage';
import DownloadsPage from './components/DownloadsPage';
import SettingsPage from './components/SettingsPage';
import TitleBar from './components/TitleBar';

type Page = 'home' | 'downloads' | 'settings';

function App() {
  const [page, setPage] = useState<Page>('home');
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [downloads, setDownloads] = useState<Download[]>([]);

  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const dark = settings.theme === 'system' ? systemDark : settings.theme === 'dark';
  const scheme = getScheme(settings.palette, dark);
  const theme = useMemo(() => buildTheme(scheme, dark), [scheme, dark]);

  useEffect(() => {
    getSettings().then((saved) => setSettings((s) => ({ ...s, ...saved }))).catch(() => {});
  }, []);

  useEffect(() => {
    for (const [name, color] of Object.entries(scheme)) {
      document.documentElement.style.setProperty(`--${name}`, color);
    }
    document.documentElement.style.setProperty('--error', theme.palette.error.main);
    document.documentElement.style.colorScheme = theme.palette.mode;
    desktop?.setTitleBar(scheme.text);
  }, [scheme, theme]);

  useEffect(() => {
    const socket = serverUrl ? io(serverUrl) : io();
    const update = (download: Download) =>
      setDownloads((all) =>
        all.some((d) => d.id === download.id)
          ? all.map((d) => (d.id === download.id ? download : d))
          : [download, ...all]
      );
    ['download-start', 'download-progress', 'download-complete', 'download-error'].forEach((event) =>
      socket.on(event, update)
    );
    return () => {
      socket.close();
    };
  }, []);

  const changeSettings = useCallback((changes: Partial<Settings>) => {
    setSettings((s) => ({ ...s, ...changes }));
    saveSettings(changes).catch(() => {});
  }, []);

  const goHome = useCallback(() => setPage('home'), []);
  const finishedCount = downloads.filter((d) => d.status === 'completed').length;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {desktop && (
        <TitleBar
          isHome={page === 'home'}
          goHome={goHome}
          openSettings={() => setPage('settings')}
          openDownloads={() => setPage('downloads')}
        />
      )}
      <main className="page" key={page}>
        {page === 'home' && (
          <HomePage
            settings={settings}
            onSettings={changeSettings}
            downloads={downloads}
            onDismiss={(id) => setDownloads((all) => all.filter((d) => d.id !== id))}
            openSettings={() => setPage('settings')}
            openDownloads={() => setPage('downloads')}
          />
        )}
        {page === 'downloads' && <DownloadsPage onBack={goHome} finishedCount={finishedCount} />}
        {page === 'settings' && (
          <SettingsPage onBack={goHome} settings={settings} onSettings={changeSettings} dark={dark} />
        )}
      </main>
    </ThemeProvider>
  );
}

export default App;
