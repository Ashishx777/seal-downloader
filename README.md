# Seal Downloader

A Windows desktop app (and local web app) for downloading video and audio with [yt-dlp](https://github.com/yt-dlp/yt-dlp). The design follows the [Seal Android app](https://github.com/JunkFood02/Seal) by JunkFood02, and the code is based on [Seal Web App](https://github.com/sh13y/Seal-Web-App) by sh13y. It is not affiliated with either project.

## Credits

This desktop version is made by **[Ashishx777](https://github.com/Ashishx777)**. All credit for the original work goes to its creators:

- **[JunkFood02](https://github.com/JunkFood02)** created [Seal](https://github.com/JunkFood02/Seal), the Android app whose idea and design this project follows.
- **[sh13y](https://github.com/sh13y)** created [Seal Web App](https://github.com/sh13y/Seal-Web-App), the code this project started from.
- The **[yt-dlp](https://github.com/yt-dlp/yt-dlp)** team makes the download engine.

<p>
  <img src="docs/home.png" alt="Main window" height="420">
  <img src="docs/mini.png" alt="Mini window" width="360">
</p>

## Desktop app

Download the installer from [Releases](../../releases/latest). It is not code-signed, so Windows may show an "unknown publisher" warning.

- Seal-style interface with four color themes and dark mode
- Mini window that floats above other apps, for pasting links while you browse
- Video up to the best available quality, or audio as MP3, M4A, FLAC, WAV or OGG
- Downloads library with thumbnails and filters
- Only reachable from your own PC

Build the Windows installer (needs Node.js, and yt-dlp, Deno and ffmpeg installed, for example with winget):

```bash
npm run install:all
npm run desktop:build
```

The installer appears in `dist/`. It bundles yt-dlp, Deno and ffmpeg, so the PC it is installed on needs nothing else. Use `npm run desktop` to run the app without packaging it.

The bundled programs keep their own licenses, listed in [licenses](licenses/README.md).

## Web version

On Windows, build once with `npm run build`, then double-click `start-windows.cmd`. The sections below describe the original web app setup.

## Features

### 🎥 Video/Audio Downloading
- Download videos from 1000+ supported sites including YouTube, Vimeo, TikTok, and more
- Audio-only downloads with format selection (MP3, M4A, FLAC, etc.)
- Video quality selection (4K, 1080p, 720p, etc.)
- Real-time download progress tracking

### 🎛️ Advanced Options
- Multiple format support
- Quality presets and custom settings
- Playlist support (coming soon)
- Custom output templates (coming soon)

### 🔄 Real-time Updates
- Live download progress with Socket.IO
- Real-time status updates
- Error reporting and handling

### 📱 Modern UI
- Responsive Material Design interface
- Dark/light theme support (coming soon)
- Mobile-friendly design
- Intuitive user experience

### 📁 File Management
- Download history with file details
- File size and creation date tracking
- Easy file deletion
- Organized downloads folder

## Tech Stack

### Backend
- **Node.js** with Express.js
- **Socket.IO** for real-time communication
- **yt-dlp** as the download engine
- **Helmet** for security
- **CORS** for cross-origin requests
- **Morgan** for logging

### Frontend
- **React 18** with TypeScript
- **Material-UI (MUI)** for components
- **Socket.IO Client** for real-time updates
- **Axios** for HTTP requests
- **Emotion** for styling

## Prerequisites

Before running this application, make sure you have:

1. **Node.js** (v16 or higher)
2. **npm** or **yarn**
3. **yt-dlp** installed and available in PATH

### Installing yt-dlp

#### On Ubuntu/Debian:
```bash
sudo apt update
sudo apt install yt-dlp
```

#### On macOS:
```bash
brew install yt-dlp
```

#### On Windows:
Download from [yt-dlp releases](https://github.com/yt-dlp/yt-dlp/releases) and add to PATH.

## Installation

1. **Clone or navigate to the project directory:**
```bash
cd "Seal Web App"
```

2. **Install root dependencies:**
```bash
npm install
```

3. **Install all dependencies (root + client):**
```bash
npm run install:all
```

## Development

### Start the development server:
```bash
npm run dev
```

This will start:
- Backend server on `http://localhost:5000`
- Frontend development server on `http://localhost:3000`

### Start servers individually:

**Backend only:**
```bash
npm run server:dev
```

**Frontend only:**
```bash
npm run client:dev
```

## Production

### Build the application:
```bash
npm run build
```

### Start production server:
```bash
npm start
```

The production server will serve the built React app and API on the same port (5000).

## API Endpoints

### Download Endpoints
- `POST /api/download` - Start a download
- `GET /api/download/list` - Get list of downloaded files
- `DELETE /api/download/:filename` - Delete a downloaded file

### Information Endpoints
- `GET /api/info?url=<video_url>` - Get video information
- `GET /api/info/playlist?url=<playlist_url>` - Get playlist information

### Format Endpoints
- `GET /api/formats?url=<video_url>` - Get available formats
- `GET /api/formats/quality-presets` - Get quality presets

## Socket.IO Events

### Client → Server
- `connection` - Client connects
- `disconnect` - Client disconnects

### Server → Client
- `download-start` - Download started
- `download-progress` - Download progress update
- `download-complete` - Download completed
- `download-error` - Download error occurred

## Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
PORT=5000
NODE_ENV=development
```

### Download Directory

Downloads are saved to `./downloads/` by default. The directory is automatically created if it doesn't exist.

## Supported Sites

This application supports the same sites as yt-dlp, including:

- YouTube (videos, playlists, channels)
- Vimeo
- TikTok
- Instagram
- Twitter
- Facebook
- Twitch
- And 1000+ more sites

For a complete list, run: `yt-dlp --list-extractors`

## Security Considerations

- Input validation for URLs
- File path sanitization
- CORS configuration
- Helmet security headers
- No arbitrary command execution

## Troubleshooting

### Common Issues

1. **yt-dlp not found:**
   - Ensure yt-dlp is installed and in your PATH
   - Test with: `yt-dlp --version`

2. **Permission errors:**
   - Check write permissions for the downloads directory
   - Run with appropriate user permissions

3. **Download failures:**
   - Check if the URL is supported
   - Verify internet connectivity
   - Some sites may require authentication

### Debug Mode

Enable debug logging by setting:
```bash
DEBUG=seal-web-app:* npm run dev
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the WTFPL - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- **[JunkFood02/Seal](https://github.com/JunkFood02/Seal)** - This project's idea and core functionality are based on this excellent Android application
- **yt-dlp** team for the powerful download engine
- **Material-UI** for the beautiful components
- **React** and **Node.js** communities

## Support

If you encounter any issues or have questions:

1. Check the [troubleshooting section](#troubleshooting)
2. Search existing issues
3. Create a new issue with detailed information

---

**Note:** This application is for personal use only. Please respect copyright laws and terms of service of the platforms you download content from.
