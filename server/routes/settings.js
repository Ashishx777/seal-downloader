const express = require('express');
const { settings } = require('../store');
const router = express.Router();

const allowed = {
  palette: ['green', 'teal', 'blue', 'purple'],
  theme: ['system', 'light', 'dark'],
  audioOnly: [true, false],
  quality: ['best', '2160', '1440', '1080', '720', '480', '360', 'worst'],
  format: ['mp3', 'm4a', 'wav', 'flac', 'ogg', 'best'],
  configure: [true, false]
};

router.get('/', (req, res) => res.json(settings.data));

router.put('/', (req, res) => {
  for (const [key, value] of Object.entries(req.body || {})) {
    if (Object.hasOwn(allowed, key) && allowed[key].includes(value)) settings.data[key] = value;
  }
  settings.save();
  res.json(settings.data);
});

module.exports = router;
