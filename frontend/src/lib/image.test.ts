import { describe, expect, it } from 'vitest';
import { fitWithin, isAcceptedImageType, renameExtension } from './image';

describe('fitWithin', () => {
  it('scales the long side down to the limit, keeping the aspect ratio', () => {
    expect(fitWithin(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000, 1600)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(4032, 1816, 1600)).toEqual({ width: 1600, height: 721 });
  });
  it('never upscales', () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(1600, 1600, 1600)).toEqual({ width: 1600, height: 1600 });
  });
  it('defaults to 1600 px', () => {
    expect(fitWithin(3200, 1600)).toEqual({ width: 1600, height: 800 });
  });
  it('handles invalid sizes', () => {
    expect(fitWithin(0, 100)).toEqual({ width: 0, height: 0 });
  });
});

describe('renameExtension', () => {
  it('replaces the extension', () => {
    expect(renameExtension('IMG_0001.HEIC', 'webp')).toBe('IMG_0001.webp');
    expect(renameExtension('tomatoes.final.png', 'jpg')).toBe('tomatoes.final.jpg');
  });
  it('adds an extension when there is none', () => {
    expect(renameExtension('photo', 'webp')).toBe('photo.webp');
    expect(renameExtension('', 'webp')).toBe('photo.webp');
  });
});

describe('isAcceptedImageType', () => {
  it('accepts only JPEG, PNG and WebP', () => {
    expect(isAcceptedImageType('image/jpeg')).toBe(true);
    expect(isAcceptedImageType('image/png')).toBe(true);
    expect(isAcceptedImageType('image/webp')).toBe(true);
    expect(isAcceptedImageType('image/heic')).toBe(false);
    expect(isAcceptedImageType('application/pdf')).toBe(false);
  });
});
