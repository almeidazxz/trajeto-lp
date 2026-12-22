// Serve fotos de produto recortadas (fundo removido) para o site /italo/.
// A Vercel guarda o resultado em cache, então o recorte roda uma vez só por imagem.
const sharp = require('sharp');

const A = n => `https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/${n}?wid=1000&hei=1000&fmt=png-alpha`;
const AW = n => `https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/${n}?wid=1400&fmt=png-alpha`;
const K = 'https://images.kabum.com.br/produtos/fotos/';
const PM = n => `${K}925356/iphone-17-pro-max-apple-256gb-48mp-tela-6-9-super-retina-xdr-laranja-cosmico_${n}_gg.jpg`;
const PR = n => `${K}sync_mirakl/928976/xlarge/Apple-Iphone-17-Pro-256gb-Azul-intenso_${n}.jpg`;

// chave: [url, limiar de branco para remover (0 = só recortar a transparência)]
const MAP = {
  pm_1: [PM(1757696972), 240], pm_2: [PM(1757696971), 240], pm_3: [PM(1757696970), 240], pm_4: [PM(1757696975), 240],
  p_1: [PR(1787154541), 240], p_2: [PR(1787154545), 240], p_3: [PR(1787154542), 240], p_4: [PR(1787154544), 240],
  pm18: ['https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-18-pro-finish-select-202609-6-9inch-burgundy?wid=2400&hei=2400&fmt=png-alpha', 228],
  pm18_glacier: ['https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-18-pro-finish-select-202609-6-9inch-glacier?wid=2400&hei=2400&fmt=png-alpha', 228],
  pm18_silver: ['https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-18-pro-finish-select-202609-6-9inch-silver?wid=2400&hei=2400&fmt=png-alpha', 228],
  pm18_black: ['https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-18-pro-finish-select-202609-6-9inch-black?wid=2400&hei=2400&fmt=png-alpha', 228],
  p18: ['https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-18-pro-finish-select-202609-6-3inch-burgundy?wid=2400&hei=2400&fmt=png-alpha', 228],
  p18_glacier: ['https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-18-pro-finish-select-202609-6-3inch-glacier?wid=2400&hei=2400&fmt=png-alpha', 228],
  p18_silver: ['https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-18-pro-finish-select-202609-6-3inch-silver?wid=2400&hei=2400&fmt=png-alpha', 228],
  p18_black: ['https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/iphone-18-pro-finish-select-202609-6-3inch-black?wid=2400&hei=2400&fmt=png-alpha', 228],
  imac: [A('imac-blue-selection-hero-202410'), 0],
  mb: [A('macbook-neo-silver-cto-hero-202603'), 0],
  ipad: [A('ipad-2022-hero-blue-wifi-select'), 0],
  ipad_pink: [A('ipad-2022-hero-pink-wifi-select'), 0],
  ipad_yellow: [A('ipad-2022-hero-yellow-wifi-select'), 0],
  ipad_silver: [A('ipad-2022-hero-silver-wifi-select'), 0],
  ultra: [AW('watch-card-40-ultra4-202609_GEO_BR'), 246],
  s11: [AW('watch-card-40-s12-202609_GEO_BR'), 248],
  se: [AW('watch-card-40-se-202609_GEO_BR'), 248],
  app3: [A('MFHP4'), 244],
  ap4: [A('MXP93'), 0],
  pen: [A('MUWA3'), 0],
  tag: [A('MX542'), 0],
  mouse: [A('MXK53'), 0],
  g7x: ['https://s7d1.scene7.com/is/image/canon/3637C001_powershot-g7-x-mark-iii-black_primary?fmt=png-alpha&wid=1000&hei=1000', 0],
};

module.exports = async (req, res) => {
  const k = String((req.query && req.query.k) || '').replace(/\.webp$/, '');
  const item = MAP[k];
  if (!item) { res.statusCode = 404; return res.end('not found'); }
  try {
    const r = await fetch(item[0], { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error('source ' + r.status);
    const src = Buffer.from(await r.arrayBuffer());
    const { data: d, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const W = info.width, H = info.height, thr = item[1];
    if (thr) {
      const bg = i => d[i + 3] < 25 || (d[i] > thr && d[i + 1] > thr && d[i + 2] > thr &&
        Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) < 12);
      const seen = new Uint8Array(W * H), st = [];
      for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
      for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
      while (st.length) {
        const p = st.pop();
        if (seen[p]) continue; seen[p] = 1;
        if (!bg(p * 4)) continue;
        d[p * 4 + 3] = 0;
        const x = p % W, y = (p / W) | 0;
        if (x > 0) st.push(p - 1); if (x < W - 1) st.push(p + 1);
        if (y > 0) st.push(p - W); if (y < H - 1) st.push(p + W);
      }
      for (let p = 0; p < W * H; p++) {
        if (!d[p * 4 + 3]) continue;
        const i = p * 4, x = p % W, y = (p / W) | 0;
        const edge = (x > 0 && !d[i - 1]) || (x < W - 1 && !d[i + 7]) || (y > 0 && !d[i - W * 4 + 3]) || (y < H - 1 && !d[i + W * 4 + 3]);
        if (edge && (d[i] + d[i + 1] + d[i + 2]) / 3 > thr - 25) d[i + 3] = 90;
      }
    }
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (d[(y * W + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < x0) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
    const out = await sharp(d, { raw: { width: W, height: H, channels: 4 } })
      .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
      .resize({ width: 760, height: 760, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 }).toBuffer();
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=31536000, immutable');
    res.end(out);
  } catch (e) {
    res.statusCode = 502; res.end('erro: ' + e.message);
  }
};
