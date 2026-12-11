import { PNG } from 'pngjs';

import { comparePngs, isBlank } from './image';

type Rgb = readonly [number, number, number];

const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

const image = (size: { width: number; height: number }, paint: (index: number) => Rgb) => {
  const png = new PNG(size);
  png.data = Buffer.from(
    Array.from({ length: size.width * size.height }, (_, index) => [...paint(index), 255]).flat(),
  );
  return png;
};

const solid = (size: { width: number; height: number }, rgb: Rgb) => image(size, () => rgb);

describe('comparePngs', () => {
  it('finds no difference between equal images', () => {
    const size = { width: 4, height: 4 };

    expect(comparePngs(solid(size, WHITE), solid(size, WHITE)).ratio).toBe(0);
  });

  it('gives the share of pixels that differ', () => {
    const size = { width: 4, height: 4 };
    const oneBlack = image(size, (index) => (index === 0 ? BLACK : WHITE));

    expect(comparePngs(solid(size, WHITE), oneBlack).ratio).toBe(1 / 16);
  });

  it('compares images of different sizes on the larger canvas', () => {
    const result = comparePngs(
      solid({ width: 4, height: 4 }, WHITE),
      solid({ width: 4, height: 8 }, WHITE),
    );

    expect(result.diff.height).toBe(8);
    expect(result.ratio).toBe(0.5);
  });
});

describe('isBlank', () => {
  it('is true when every pixel is the same colour', () => {
    expect(isBlank(solid({ width: 3, height: 3 }, WHITE))).toBe(true);
  });

  it('is false when any pixel differs', () => {
    const size = { width: 3, height: 3 };

    expect(isBlank(image(size, (index) => (index === 8 ? BLACK : WHITE)))).toBe(false);
  });
});
