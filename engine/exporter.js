// H.264 + AAC encoding in the browser; chunks are pulled by render.mjs.
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };

export function createExporter({ canvas, frame, width, height, fps, bitrate }) {
  let chunks = [], encoder, desc = null, failed = null;
  const codec = width * height * fps > 1920 * 1088 * 31 ? 'avc1.64002a' : 'avc1.640028';
  async function start() {
    const cfg = { codec, width, height, bitrate, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality' };
    if (!(await VideoEncoder.isConfigSupported(cfg)).supported) return `H.264 ${width}x${height} at ${fps} fps is not supported by this browser`;
    encoder = new VideoEncoder({ output: (c, meta) => { if (meta?.decoderConfig?.description) desc = b64(new Uint8Array(meta.decoderConfig.description)); const u = new Uint8Array(c.byteLength); c.copyTo(u); chunks.push({ key: c.type === 'key', data: b64(u) }); }, error: e => { failed = String(e); } });
    encoder.configure(cfg); return 'ok';
  }
  const take = () => { const r = chunks; chunks = []; return { chunks: r, desc, err: failed }; };
  async function frames(a, b) {
    for (let i = a; i < b; i++) {
      frame(i);
      const f = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close();
      while (encoder.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 2));
    }
    return take();
  }
  async function finish() { await encoder.flush(); return take(); }
  async function audio(pcm, rate) {
    const list = []; let d = null, err = null;
    const cfg = { codec: 'mp4a.40.2', sampleRate: rate, numberOfChannels: 2, bitrate: 160000 };
    if (!(await AudioEncoder.isConfigSupported(cfg)).supported) return { err: 'AAC encoding is not supported by this browser' };
    const a = new AudioEncoder({ output: (c, meta) => { if (meta?.decoderConfig?.description) d = b64(new Uint8Array(meta.decoderConfig.description)); const u = new Uint8Array(c.byteLength); c.copyTo(u); list.push(b64(u)); }, error: e => { err = String(e); } });
    a.configure(cfg);
    for (let i = 0; i < pcm.length; i += 2 * rate) { const part = pcm.slice(i, i + 2 * rate); a.encode(new AudioData({ format: 'f32', sampleRate: rate, numberOfFrames: part.length / 2, numberOfChannels: 2, timestamp: Math.round(i * 5e5 / rate), data: part })); }
    await a.flush(); return { chunks: list, desc: d, err };
  }
  return { start, frames, finish, audio };
}
