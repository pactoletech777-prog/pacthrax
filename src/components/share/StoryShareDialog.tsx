import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Download, Share2 } from 'lucide-react';
import { formatPrice } from '@/lib/image-utils';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: { id: string; name: string; price: number; image_url?: string | null };
  shop: { business_name: string; slug?: string | null };
}

async function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function StoryShareDialog({ open, onOpenChange, product, shop }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) { setDataUrl(null); return; }
    let cancel = false;
    (async () => {
      setBusy(true);
      const W = 1080, H = 1920;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d')!;
      // Background gradient violet -> dark
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#3a1d6e');
      grad.addColorStop(1, '#0d0a1f');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Product image area
      const padX = 80;
      const imgY = 260;
      const imgSize = W - padX * 2;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      roundRect(ctx, padX, imgY, imgSize, imgSize, 48);
      ctx.fill();
      if (product.image_url) {
        const img = await loadImage(product.image_url);
        if (img) {
          ctx.save();
          roundRect(ctx, padX, imgY, imgSize, imgSize, 48);
          ctx.clip();
          const scale = Math.max(imgSize / img.width, imgSize / img.height);
          const sw = img.width * scale, sh = img.height * scale;
          ctx.drawImage(img, padX + (imgSize - sw) / 2, imgY + (imgSize - sh) / 2, sw, sh);
          ctx.restore();
        }
      }

      // Shop name top
      ctx.fillStyle = '#FFD86B';
      ctx.font = 'bold 56px Montserrat, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(shop.business_name, W / 2, 160);

      // Product name
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 72px Montserrat, system-ui, sans-serif';
      const name = product.name.length > 28 ? product.name.slice(0, 27) + '…' : product.name;
      ctx.fillText(name, W / 2, imgY + imgSize + 140);

      // Price pill
      ctx.font = 'bold 88px Montserrat, system-ui, sans-serif';
      ctx.fillStyle = '#FFD86B';
      ctx.fillText(formatPrice(product.price), W / 2, imgY + imgSize + 280);

      // Footer link
      const link = shop.slug ? `pacthrax.store/${shop.slug}` : 'pacthrax.store';
      ctx.font = '500 38px Montserrat, system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText('Commandez sur PACTHRAX STORE', W / 2, H - 200);
      ctx.font = 'bold 44px Montserrat, system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(link, W / 2, H - 140);

      if (cancel) return;
      const url = c.toDataURL('image/jpeg', 0.85);
      setDataUrl(url);
      if (canvasRef.current) {
        const dctx = canvasRef.current.getContext('2d')!;
        canvasRef.current.width = W; canvasRef.current.height = H;
        dctx.drawImage(c, 0, 0);
      }
      setBusy(false);
    })();
    return () => { cancel = true; };
  }, [open, product, shop]);

  const handleShare = async () => {
    if (!dataUrl) return;
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `${product.name}.jpg`, { type: 'image/jpeg' });
      const nav = navigator as Navigator & { canShare?: (data: { files: File[] }) => boolean; share?: (data: { files: File[]; title?: string }) => Promise<void> };
      if (nav.canShare && nav.share && nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], title: product.name });
        return;
      }
    } catch {/* fallback below */}
    handleDownload();
  };

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${product.name}.jpg`;
    a.click();
    toast.success('Image téléchargée');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm mx-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>Partager comme story</DialogTitle>
        </DialogHeader>
        <div className="aspect-[9/16] w-full rounded-xl overflow-hidden bg-muted">
          {dataUrl ? (
            <img src={dataUrl} alt="Aperçu story" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground text-sm">
              {busy ? 'Création de l\'image…' : 'Aperçu indisponible'}
            </div>
          )}
        </div>
        <canvas ref={canvasRef} className="hidden" />
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={handleDownload} disabled={!dataUrl} className="gap-2">
            <Download className="w-4 h-4" /> Enregistrer
          </Button>
          <Button onClick={handleShare} disabled={!dataUrl} className="gap-2">
            <Share2 className="w-4 h-4" /> Partager
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground text-center leading-snug">
          Postez l'image sur WhatsApp Status, TikTok ou Instagram pour attirer vos clients.
        </p>
      </DialogContent>
    </Dialog>
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
