// Small JSON files that remember settings and details about downloaded videos.
const fs = require('fs-extra');
const path = require('path');

const downloadsDir = process.env.SEAL_DOWNLOADS_DIR || path.join(__dirname, '../downloads');
const dataDir = process.env.SEAL_DATA_DIR || path.join(__dirname, '../data');
const thumbsDir = path.join(dataDir, 'thumbnails');
fs.ensureDirSync(downloadsDir);
fs.ensureDirSync(thumbsDir);

function jsonFile(name) {
  const file = path.join(dataDir, name);
  let data = {};
  try {
    data = fs.readJsonSync(file);
  } catch {} // missing or damaged: start empty
  return {
    data,
    save() {
      fs.writeJsonSync(`${file}.tmp`, data, { spaces: 2 });
      fs.renameSync(`${file}.tmp`, file);
    }
  };
}

module.exports = {
  downloadsDir,
  thumbsDir,
  history: jsonFile('history.json'), // file name -> video details
  settings: jsonFile('settings.json')
};
