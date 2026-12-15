// Minimal reader for the .zip that iPhone WhatsApp exports create.
// Finds the first .txt file and inflates it with the browser's built-in
// DecompressionStream. No libraries, nothing leaves the device.

export async function textFromZip(buffer) {
  const v = new DataView(buffer);
  let eocd = -1;
  for (let i = buffer.byteLength - 22; i >= Math.max(0, buffer.byteLength - 65557); i--) {
    if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Not a zip file');
  const count = v.getUint16(eocd + 10, true);
  let p = v.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) break;
    const method = v.getUint16(p + 10, true);
    const size = v.getUint32(p + 20, true);
    const nameLen = v.getUint16(p + 28, true), extraLen = v.getUint16(p + 30, true), commentLen = v.getUint16(p + 32, true);
    const local = v.getUint32(p + 42, true);
    const name = dec.decode(new Uint8Array(buffer, p + 46, nameLen));
    entries.push({ name, method, size, local });
    p += 46 + nameLen + extraLen + commentLen;
  }
  const txt = entries.find((e) => /_chat\.txt$/i.test(e.name)) || entries.find((e) => /\.txt$/i.test(e.name));
  if (!txt) throw new Error('No chat text file inside the zip');
  const lp = txt.local;
  const start = lp + 30 + v.getUint16(lp + 26, true) + v.getUint16(lp + 28, true);
  const data = new Uint8Array(buffer, start, txt.size);
  if (txt.method === 0) return dec.decode(data);
  if (txt.method !== 8) throw new Error('Unsupported zip compression');
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return await new Response(stream).text();
}
