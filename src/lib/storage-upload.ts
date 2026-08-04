import { supabase } from '@/integrations/supabase/client';
import { logError } from '@/lib/error-log';

/**
 * Les règles de sécurité du stockage exigent que chaque fichier soit rangé
 * dans un dossier portant l'identifiant du vendeur : `<user_id>/<fichier>`.
 * Toute autre convention est rejetée par le backend (bug déjà rencontré).
 */
export function buildUserStoragePath(userId: string, fileName: string): string {
  if (!userId) throw new Error('userId requis pour l’upload');
  const clean = fileName.replace(/^\/+/, '');
  return `${userId}/${clean}`;
}

export function isOwnedStoragePath(userId: string, path: string): boolean {
  return path.startsWith(`${userId}/`) && path.split('/').length >= 2;
}

export interface UploadUserImageOptions {
  bucket: 'product-images' | 'seller-logos' | 'banners';
  userId: string;
  fileName: string;
  file: Blob;
  upsert?: boolean;
  contentType?: string;
}

/** Upload une image dans le dossier personnel du vendeur et retourne l'URL publique. */
export async function uploadUserImage({
  bucket,
  userId,
  fileName,
  file,
  upsert = false,
  contentType = 'image/webp',
}: UploadUserImageOptions): Promise<string> {
  const path = buildUserStoragePath(userId, fileName);
  const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert, contentType });
  if (error) {
    logError('upload', error, { details: { bucket, path, size: (file as File)?.size } });
    throw error;
  }
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  if (!data?.publicUrl) {
    logError('upload', 'URL publique introuvable après upload', { details: { bucket, path } });
  }
  return data.publicUrl;
}
