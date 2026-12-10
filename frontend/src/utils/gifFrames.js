// GIF 를 장면(프레임) 이미지들로 풀어 주는 작은 해석기
// - 브라우저의 <img> GIF 재생은 처음부터 다시 재생하거나 특정 장면에서 멈출 수 없어서,
//   앱에서 장면을 직접 꺼내 200ms 마다 바꿔 보여주기 위해 사용
// - 결과: { frames: [장면 이미지 URL...], delays: [ms...] }  (같은 GIF 는 한 번만 받아서 재사용)

const FRAME_SIZE = 256; // 화면에서 캐릭터가 이보다 크게 보이지 않으므로 메모리 절약을 위해 줄임
const cache = new Map(); // url → Promise<{ frames, delays }>

export function loadGifFrames(url) {
  if (!cache.has(url)) {
    const job = fetch(url, { credentials: 'include' })
      .then((res) => {
        if (!res.ok) throw new Error(`GIF 를 받지 못했어요 (${res.status})`);
        return res.arrayBuffer();
      })
      .then((buf) => decodeGif(new Uint8Array(buf)))
      .then(framesToUrls);
    job.catch(() => cache.delete(url)); // 실패하면 다음에 다시 시도
    cache.set(url, job);
  }
  return cache.get(url);
}

// ---------- 해석 ----------
export function decodeGif(b) {
  if (String.fromCharCode(b[0], b[1], b[2]) !== 'GIF') throw new Error('GIF 가 아니에요');
  const width = b[6] | (b[7] << 8);
  const height = b[8] | (b[9] << 8);
  const flags = b[10];
  let p = 13;
  let globalTable = null;
  if (flags & 0x80) {
    const size = 3 * (1 << ((flags & 7) + 1));
    globalTable = b.subarray(p, p + size);
    p += size;
  }

  const canvas = new Uint8ClampedArray(width * height * 4); // 지금까지 합성된 화면 (RGBA)
  const frames = [];
  let gce = { disposal: 0, transparent: -1, delay: 100 };

  const readSubBlocks = () => {
    const parts = [];
    let total = 0;
    while (b[p] !== 0) {
      const len = b[p];
      parts.push(b.subarray(p + 1, p + 1 + len));
      total += len;
      p += len + 1;
    }
    p += 1;
    const out = new Uint8Array(total);
    let o = 0;
    for (const part of parts) { out.set(part, o); o += part.length; }
    return out;
  };

  while (p < b.length) {
    const block = b[p];
    if (block === 0x21) { // 확장 블록
      const label = b[p + 1];
      p += 2;
      if (label === 0xf9) { // 그래픽 제어: 지우는 방식, 투명색, 장면 시간
        const packed = b[p + 1];
        gce = {
          disposal: (packed >> 2) & 7,
          transparent: packed & 1 ? b[p + 4] : -1,
          delay: ((b[p + 2] | (b[p + 3] << 8)) || 10) * 10,
        };
      }
      readSubBlocks();
    } else if (block === 0x2c) { // 장면
      const x = b[p + 1] | (b[p + 2] << 8);
      const y = b[p + 3] | (b[p + 4] << 8);
      const w = b[p + 5] | (b[p + 6] << 8);
      const h = b[p + 7] | (b[p + 8] << 8);
      const f = b[p + 9];
      p += 10;
      let table = globalTable;
      if (f & 0x80) {
        const size = 3 * (1 << ((f & 7) + 1));
        table = b.subarray(p, p + size);
        p += size;
      }
      const interlaced = (f & 0x40) !== 0;
      const minCode = b[p];
      p += 1;
      const indexes = lzwDecode(readSubBlocks(), minCode, w * h);

      const before = gce.disposal === 3 ? canvas.slice() : null;
      drawIndexes(canvas, width, height, indexes, table, gce.transparent, x, y, w, h, interlaced);
      frames.push({ rgba: canvas.slice(), delay: gce.delay });

      // 다음 장면을 그리기 전에 이번 장면 처리
      if (gce.disposal === 2) clearRect(canvas, width, x, y, w, h);
      else if (gce.disposal === 3 && before) canvas.set(before);
      gce = { disposal: 0, transparent: -1, delay: 100 };
    } else {
      break; // 0x3b(끝) 또는 알 수 없는 블록
    }
  }
  return { width, height, frames };
}

function lzwDecode(data, minCode, pixelCount) {
  const out = new Uint8Array(pixelCount);
  const clear = 1 << minCode;
  const eoi = clear + 1;
  const prefix = new Int16Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4097);
  let codeSize = minCode + 1;
  let next = eoi + 1;
  let old = -1;
  let first = 0;
  let bits = 0;
  let datum = 0;
  let o = 0;
  for (let i = 0; i < clear; i++) { prefix[i] = -1; suffix[i] = i; }

  for (let i = 0; i < data.length && o < pixelCount;) {
    while (bits < codeSize && i < data.length) { datum |= data[i++] << bits; bits += 8; }
    if (bits < codeSize) break;
    const code = datum & ((1 << codeSize) - 1);
    datum >>= codeSize;
    bits -= codeSize;

    if (code === clear) { codeSize = minCode + 1; next = eoi + 1; old = -1; continue; }
    if (code === eoi) break;
    if (old === -1) { out[o++] = suffix[code]; old = code; first = code; continue; }

    let sp = 0;
    let c = code;
    if (code >= next) { stack[sp++] = first; c = old; }
    while (c >= clear) { stack[sp++] = suffix[c]; c = prefix[c]; }
    first = suffix[c];
    stack[sp++] = first;
    while (sp > 0 && o < pixelCount) out[o++] = stack[--sp];

    if (next < 4096) {
      prefix[next] = old;
      suffix[next] = first;
      next++;
      if (next === 1 << codeSize && codeSize < 12) codeSize++;
    }
    old = code;
  }
  return out;
}

function drawIndexes(canvas, width, height, indexes, table, transparent, x, y, w, h, interlaced) {
  const rows = interlaced ? interlaceOrder(h) : null;
  for (let r = 0; r < h; r++) {
    const row = rows ? rows[r] : r;
    const cy = y + row;
    if (cy >= height) continue;
    for (let c = 0; c < w; c++) {
      const cx = x + c;
      if (cx >= width) continue;
      const idx = indexes[r * w + c];
      if (idx === transparent) continue;
      const d = (cy * width + cx) * 4;
      canvas[d] = table[idx * 3];
      canvas[d + 1] = table[idx * 3 + 1];
      canvas[d + 2] = table[idx * 3 + 2];
      canvas[d + 3] = 255;
    }
  }
}

function interlaceOrder(h) {
  const order = [];
  for (const [start, step] of [[0, 8], [4, 8], [2, 4], [1, 2]]) {
    for (let r = start; r < h; r += step) order.push(r);
  }
  return order;
}

function clearRect(canvas, width, x, y, w, h) {
  for (let r = y; r < y + h; r++) {
    canvas.fill(0, (r * width + x) * 4, (r * width + x + w) * 4);
  }
}

// ---------- 장면 → 이미지 URL ----------
async function framesToUrls({ width, height, frames }) {
  const full = document.createElement('canvas');
  full.width = width;
  full.height = height;
  const small = document.createElement('canvas');
  const scale = Math.min(1, FRAME_SIZE / Math.max(width, height));
  small.width = Math.round(width * scale);
  small.height = Math.round(height * scale);
  const fctx = full.getContext('2d');
  const sctx = small.getContext('2d');

  const urls = [];
  for (const frame of frames) {
    fctx.putImageData(new ImageData(frame.rgba, width, height), 0, 0);
    sctx.clearRect(0, 0, small.width, small.height);
    sctx.drawImage(full, 0, 0, small.width, small.height);
    const blob = await new Promise((resolve) => small.toBlob(resolve, 'image/png'));
    urls.push(URL.createObjectURL(blob));
  }
  return { frames: urls, delays: frames.map((f) => f.delay) };
}
