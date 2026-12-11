import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

interface Comparison {
  readonly ratio: number;
  readonly diff: PNG;
}

const padTo = (png: PNG, size: { width: number; height: number }) => {
  if (png.width === size.width && png.height === size.height) {
    return png;
  }
  const padded = new PNG(size);
  PNG.bitblt(png, padded, 0, 0, png.width, png.height, 0, 0);
  return padded;
};

export const comparePngs = (base: PNG, head: PNG): Comparison => {
  const size = {
    width: Math.max(base.width, head.width),
    height: Math.max(base.height, head.height),
  };
  const diff = new PNG(size);
  const pixels = pixelmatch(
    padTo(base, size).data,
    padTo(head, size).data,
    diff.data,
    size.width,
    size.height,
    { threshold: 0.1 },
  );
  return { ratio: pixels / (size.width * size.height), diff };
};

export const isBlank = (png: PNG): boolean => {
  const first = png.data.readUInt32BE(0);
  return Array.from({ length: png.width * png.height }, (_, index) => index * 4).every(
    (offset) => png.data.readUInt32BE(offset) === first,
  );
};
