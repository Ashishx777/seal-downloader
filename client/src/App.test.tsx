import { formatDuration, formatSize, isAudio } from './components/common';

jest.mock('./api', () => ({ imageUrl: (src: string) => src }));

test('formats durations', () => {
  expect(formatDuration(17.55)).toBe('00:18');
  expect(formatDuration(3725)).toBe('1:02:05');
});

test('formats sizes', () => {
  expect(formatSize(253800)).toBe('248 KB');
  expect(formatSize(5.5 * 1024 * 1024)).toBe('5.50 MB');
});

test('recognises audio files', () => {
  expect(isAudio('Song [id] audio.MP3')).toBe(true);
  expect(isAudio('Clip [id] 1080p.mp4')).toBe(false);
});
