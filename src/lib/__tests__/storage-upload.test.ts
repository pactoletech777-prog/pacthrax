import { describe, it, expect, vi, beforeEach } from 'vitest';

const uploadMock = vi.fn();
const getPublicUrlMock = vi.fn();

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    storage: {
      from: (bucket: string) => ({
        upload: (...args: unknown[]) => uploadMock(bucket, ...args),
        getPublicUrl: (path: string) => getPublicUrlMock(bucket, path),
      }),
    },
  },
}));

import { buildUserStoragePath, isOwnedStoragePath, uploadUserImage } from '../storage-upload';

describe('storage-upload', () => {
  beforeEach(() => {
    uploadMock.mockReset().mockResolvedValue({ error: null });
    getPublicUrlMock.mockReset().mockImplementation((bucket: string, path: string) => ({
      data: { publicUrl: `https://cdn.test/${bucket}/${path}` },
    }));
  });

  it('range toujours le fichier dans le dossier du vendeur', () => {
    expect(buildUserStoragePath('user-1', 'logo.webp')).toBe('user-1/logo.webp');
    expect(buildUserStoragePath('user-1', '/photo.webp')).toBe('user-1/photo.webp');
  });

  it('refuse un upload sans identifiant vendeur', () => {
    expect(() => buildUserStoragePath('', 'logo.webp')).toThrow();
  });

  it('détecte un chemin non conforme aux règles de sécurité', () => {
    expect(isOwnedStoragePath('user-1', 'user-1/logo.webp')).toBe(true);
    expect(isOwnedStoragePath('user-1', 'logo.webp')).toBe(false);
    expect(isOwnedStoragePath('user-1', 'user-2/logo.webp')).toBe(false);
  });

  it('upload le logo dans seller-logos et retourne une URL publique', async () => {
    const file = new Blob(['x'], { type: 'image/webp' });
    const url = await uploadUserImage({
      bucket: 'seller-logos',
      userId: 'user-1',
      fileName: 'logo.webp',
      file,
      upsert: true,
    });
    expect(uploadMock).toHaveBeenCalledWith('seller-logos', 'user-1/logo.webp', file, {
      upsert: true,
      contentType: 'image/webp',
    });
    expect(url).toBe('https://cdn.test/seller-logos/user-1/logo.webp');
  });

  it('upload une photo produit dans product-images', async () => {
    const file = new Blob(['x'], { type: 'image/webp' });
    await uploadUserImage({ bucket: 'product-images', userId: 'u2', fileName: '123.webp', file });
    expect(uploadMock).toHaveBeenCalledWith('product-images', 'u2/123.webp', file, {
      upsert: false,
      contentType: 'image/webp',
    });
  });

  it('propage une erreur backend', async () => {
    uploadMock.mockResolvedValue({ error: new Error('storage down') });
    await expect(
      uploadUserImage({ bucket: 'banners', userId: 'u', fileName: 'a.webp', file: new Blob(['x']) }),
    ).rejects.toThrow('storage down');
  });
});
