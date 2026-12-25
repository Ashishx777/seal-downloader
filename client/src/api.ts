import axios from 'axios';
import { PaletteName } from './theme';

export const serverUrl = process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5000';

// Local thumbnails are server paths, remote ones are full links
export const imageUrl = (src: string) => (src.startsWith('/') ? serverUrl + src : src);

export interface Download {
  id: string;
  url: string;
  audioOnly: boolean;
  status: 'starting' | 'downloading' | 'processing' | 'completed' | 'canceled' | 'error';
  progress: number;
  detail: string;
  filename: string;
  title: string;
  uploader: string;
  thumbnail: string;
  error: string | null;
}

export interface LibraryFile {
  name: string;
  size: number;
  createdAt: string;
  thumbnail: string;
  title?: string;
  uploader?: string;
  duration?: number;
  source?: string;
  url?: string;
}

export interface Settings {
  palette: PaletteName;
  theme: 'system' | 'light' | 'dark';
  audioOnly: boolean;
  quality: string;
  format: string;
  configure: boolean;
}

export const defaultSettings: Settings = {
  palette: 'green',
  theme: 'system',
  audioOnly: false,
  quality: 'best',
  format: 'mp3',
  configure: true
};

export const qualities = [
  ['best', 'Best'], ['2160', '4K'], ['1440', '1440p'], ['1080', '1080p'],
  ['720', '720p'], ['480', '480p'], ['360', '360p'], ['worst', 'Smallest']
];
export const audioFormats = [
  ['mp3', 'MP3'], ['m4a', 'M4A'], ['flac', 'FLAC'], ['wav', 'WAV'], ['ogg', 'OGG'], ['best', 'Original']
];

export interface View {
  mini: boolean;
  onTop: boolean;
}

// Provided by electron/preload.js, so missing in a normal browser
interface Desktop {
  showFile(name: string): void;
  openFile(name: string): void;
  openFolder(): void;
  openLink(url: string): void;
  getView(): Promise<View>;
  setMini(on: boolean): Promise<View>;
  setOnTop(on: boolean): Promise<View>;
  getInfo(): Promise<{ version: string; downloadsDir: string; ytDlp: string }>;
  updateYtDlp(): Promise<{ ok: boolean; text: string }>;
  setTitleBar(symbolColor: string): void;
}
export const desktop = (window as any).sealDesktop as Desktop | undefined;

export const openLink = (url: string) =>
  desktop ? desktop.openLink(url) : window.open(url, '_blank', 'noopener');

const api = axios.create({ baseURL: `${serverUrl}/api` });

export const errorText = (error: any): string =>
  error?.response?.data?.error || 'Seal could not reach its download service. Try restarting the app.';

export const getSettings = async () => (await api.get('/settings')).data as Partial<Settings>;
export const saveSettings = (changes: Partial<Settings>) => api.put('/settings', changes);
export const getFiles = async () => (await api.get('/download/list')).data as LibraryFile[];
export const removeFile = (name: string) => api.delete(`/download/${encodeURIComponent(name)}`);
export const cancelDownload = (id: string) => api.post(`/download/cancel/${id}`);
export const startDownload = (url: string, options: Pick<Settings, 'audioOnly' | 'quality' | 'format'>) =>
  api.post('/download', { url, ...options });
