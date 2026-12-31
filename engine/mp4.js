// minimal MP4 (H.264 track + optional AAC track, moov before mdat)
export function mp4(samples, avcC, w, h, fps, sound) {
  const u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32BE(x >>> 0, i * 4)); return b; };
  const u16 = (...v) => { const b = Buffer.alloc(v.length * 2); v.forEach((x, i) => b.writeUInt16BE(x, i * 2)); return b; };
  const box = (type, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([u32(body.length + 8), Buffer.from(type), body]); };
  const full = (type, flags, ...parts) => box(type, u32(flags), ...parts);
  const n = samples.length, scale = fps * 1000, dur = n * 1000;
  const matrix = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
  const keys = samples.map((s, i) => s.key ? i + 1 : 0).filter(Boolean);
  const moov = offset => box('moov',
    full('mvhd', 0, u32(0, 0, scale, dur, 0x10000), u16(0x100, 0), u32(0, 0), matrix, u32(0, 0, 0, 0, 0, 0, 3)),
    box('trak',
      full('tkhd', 3, u32(0, 0, 1, 0, dur, 0, 0), u16(0, 0, 0, 0), matrix, u32(w << 16, h << 16)),
      box('mdia',
        full('mdhd', 0, u32(0, 0, scale, dur), u16(0x55c4, 0)),
        full('hdlr', 0, u32(0), Buffer.from('vide'), u32(0, 0, 0), Buffer.from('video\0')),
        box('minf', full('vmhd', 1, u16(0, 0, 0, 0)), box('dinf', full('dref', 0, u32(1), full('url ', 1))),
          box('stbl',
            full('stsd', 0, u32(1), box('avc1', Buffer.alloc(6), u16(1), Buffer.alloc(16), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), Buffer.alloc(32), u16(24, 0xffff), box('avcC', avcC))),
            full('stts', 0, u32(1, n, 1000)),
            full('stss', 0, u32(keys.length, ...keys)),
            full('stsc', 0, u32(1, 1, n, 1)),
            full('stsz', 0, u32(0, n, ...samples.map(s => s.data.length))),
            full('stco', 0, u32(1, offset)))))), ...(sound ? [soundTrak(offset + samples.reduce((a, s) => a + s.data.length, 0))] : []));
  function soundTrak(offset) {
    const c = sound.frames.length, ticks = c * 1024, ms = Math.round(ticks / sound.rate * scale);
    const d = (tag, ...p) => { const b = Buffer.concat(p); return Buffer.concat([Buffer.from([tag, b.length]), b]); };
    const esds = full('esds', 0, d(3, u16(2), Buffer.from([0]), d(4, Buffer.from([0x40, 0x15, 0, 0, 0]), u32(128000, 128000), d(5, sound.asc)), d(6, Buffer.from([2]))));
    return box('trak',
      full('tkhd', 3, u32(0, 0, 2, 0, ms, 0, 0), u16(0, 1, 0x100, 0), matrix, u32(0, 0)),
      box('mdia',
        full('mdhd', 0, u32(0, 0, sound.rate, ticks), u16(0x55c4, 0)),
        full('hdlr', 0, u32(0), Buffer.from('soun'), u32(0, 0, 0), Buffer.from('audio\0')),
        box('minf', full('smhd', 0, u16(0, 0)), box('dinf', full('dref', 0, u32(1), full('url ', 1))),
          box('stbl',
            full('stsd', 0, u32(1), box('mp4a', Buffer.alloc(6), u16(1), u32(0, 0), u16(2, 16, 0, 0), u32(sound.rate * 65536), esds)),
            full('stts', 0, u32(1, c, 1024)),
            full('stsc', 0, u32(1, 1, c, 1)),
            full('stsz', 0, u32(0, c, ...sound.frames.map(f => f.length))),
            full('stco', 0, u32(1, offset))))));
  }
  const ftyp = box('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomiso2avc1mp41'));
  const data = Buffer.concat([...samples.map(s => s.data), ...(sound ? sound.frames : [])]);
  const head = moov(0).length + ftyp.length + 8;
  return Buffer.concat([ftyp, moov(head), u32(data.length + 8), Buffer.from('mdat'), data]);
}
