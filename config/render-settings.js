export const SETTINGS = {
  quality: 'standard',
  schemaVersion: '1.0',
  outputDir: 'output',
  sampleRate: 48000,
  voiceGain: 1,
  sfxGain: 0.8,
  duckDb: -9,          // how far effects drop while the narration speaks
  loudness: -14,       // LUFS target for the finished file (needs ffmpeg)
};
