export function pixelRegion(rect, width, height, rounding = 'centres') {
  if (!rect) return { x: 0, y: 0, width, height };
  const round = value => Math.ceil(value - 0.5);
  const x = rounding === 'nearest' ? Math.round(rect.x) : round(rect.x);
  const y = rounding === 'nearest' ? Math.round(rect.y) : round(rect.y);
  const right = rounding === 'nearest' ? x + Math.round(rect.width) : round(rect.x + rect.width);
  const bottom = rounding === 'nearest' ? y + Math.round(rect.height) : round(rect.y + rect.height);
  const clip = (value, limit) => Math.max(0, Math.min(limit, value));
  return {
    x: clip(x, width), y: clip(y, height),
    width: clip(right, width) - clip(x, width), height: clip(bottom, height) - clip(y, height),
  };
}

const zeroCounts = () => ({ exact: 0, colour: 0, aa: 0, below: 0 });

export function comparePixels(a, b, region, pixelmatch, { diff, rows = false } = {}) {
  if (a.width !== b.width || a.height !== b.height) throw new Error('PNG sizes differ. Pass two PNGs of the same size.');
  const classified = new Uint8Array(a.width * a.height * 4);
  // Use the whole image so anti-alias detection can see neighbours across the region edge.
  pixelmatch(a.data, b.data, classified, a.width, a.height, { includeAA: false });
  const counts = zeroCounts();
  const colourRows = [];
  for (let y = region.y; y < region.y + region.height; y++) {
    const row = zeroCounts();
    for (let x = region.x; x < region.x + region.width; x++) {
      const offset = (y * a.width + x) * 4;
      const changed = a.data[offset] !== b.data[offset] || a.data[offset + 1] !== b.data[offset + 1] ||
        a.data[offset + 2] !== b.data[offset + 2] || a.data[offset + 3] !== b.data[offset + 3];
      const colour = classified[offset] === 255 && classified[offset + 2] === 0;
      const kind = colour ? (classified[offset + 1] === 255 ? 'aa' : 'colour') : 'below';
      if (changed) {
        row.exact++;
        row[kind]++;
      }
      if (diff) {
        diff.data.set(changed && kind === 'below' ? [58, 97, 201, 255] :
          classified.subarray(offset, offset + 4), offset);
      }
    }
    for (const key of Object.keys(counts)) counts[key] += row[key];
    if (rows && row.colour > 10) colourRows.push({ y, ...row });
  }
  return { region, ...counts, ...(rows ? { rows: colourRows } : {}) };
}

export function uniformColour(image, region) {
  const offset = (region.y * image.width + region.x) * 4;
  const colour = image.data.readUInt32BE(offset);
  for (let y = region.y; y < region.y + region.height; y++) {
    for (let x = region.x; x < region.x + region.width; x++) {
      if (image.data.readUInt32BE((y * image.width + x) * 4) !== colour) return null;
    }
  }
  return [...image.data.subarray(offset, offset + 4)];
}
