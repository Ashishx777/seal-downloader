// Copies the installed yt-dlp, deno, ffmpeg and ffprobe into desktop-bin/ so the
// desktop app can bundle them. Looks on PATH, then in the WinGet package folder.
const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, '..', 'desktop-bin');
const wingetDir = path.join(process.env.LOCALAPPDATA || '', 'Microsoft', 'WinGet', 'Packages');

function wingetFolders() {
  if (!fs.existsSync(wingetDir)) return [];
  const folders = [];
  for (const pkg of fs.readdirSync(wingetDir)) {
    if (!/^(yt-dlp\.|DenoLand\.Deno_|Gyan\.FFmpeg)/i.test(pkg)) continue;
    const root = path.join(wingetDir, pkg);
    folders.push(root);
    for (const sub of fs.readdirSync(root)) folders.push(path.join(root, sub, 'bin'));
  }
  return folders;
}

const searchDirs = [...(process.env.PATH || '').split(path.delimiter), ...wingetFolders()].filter(Boolean);
fs.mkdirSync(outDir, { recursive: true });

for (const tool of ['yt-dlp.exe', 'deno.exe', 'ffmpeg.exe', 'ffprobe.exe']) {
  const source = searchDirs.map((dir) => path.join(dir, tool)).find((file) => fs.existsSync(file));
  if (!source) {
    console.error(`${tool} not found. Install it first, for example with winget.`);
    process.exit(1);
  }
  fs.copyFileSync(source, path.join(outDir, tool));
  console.log(`${tool} <- ${source}`);
}
