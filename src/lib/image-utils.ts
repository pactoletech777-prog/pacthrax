export async function compressImage(file: File, maxWidth = 800, quality = 0.7): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      let { width, height } = img;
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => blob ? resolve(blob) : reject(new Error('Compression failed')),
        'image/webp',
        quality
      );
    };
    img.onerror = reject;
    img.src = url;
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// Mots trop génériques : inutiles dans un lien professionnel
const SLUG_STOPWORDS = new Set([
  'la', 'le', 'les', 'de', 'du', 'des', 'et', 'au', 'aux', 'un', 'une', 'l', 'd',
  'the', 'and', 'of', 'sarl', 'sa', 'sas', 'group', 'groupe', 'company', 'cie',
  'entreprise', 'etablissement', 'etablissements', 'ets', 'boutique', 'shop', 'store',
  'business', 'services', 'service', 'production', 'productions', 'prod', 'officiel',
  'official', 'by', 'chez', 'ma', 'mon', 'my',
]);

/**
 * Génère un lien court et professionnel : 2 mots significatifs max, 22 caractères max.
 * Ex. "Pactole Shalom Lens Production" -> "pactole-shalom"
 */
export function shortSlug(text: string, maxLength = 22, maxWords = 2): string {
  const words = slugify(text).split('-').filter(Boolean);
  const meaningful = words.filter((w) => w.length > 1 && !SLUG_STOPWORDS.has(w));
  const source = meaningful.length ? meaningful : words;

  const picked: string[] = [];
  for (const word of source.slice(0, maxWords)) {
    const next = picked.length ? `${picked.join('-')}-${word}` : word;
    if (next.length > maxLength && picked.length) break;
    picked.push(word);
  }
  const slug = picked.join('-').slice(0, maxLength).replace(/-+$/, '');
  return slug || 'boutique';
}


export function formatPrice(price: number): string {
  return new Intl.NumberFormat('fr-FR').format(price) + ' FCFA';
}

export function buildWhatsAppUrl(phone: string, productName: string, price: number, sellerName: string): string {
  const message = `Bonjour ${sellerName}, je souhaite commander ${productName} à ${formatPrice(price)}`;
  const cleanPhone = phone.replace(/\s+/g, '').replace(/^0/, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
