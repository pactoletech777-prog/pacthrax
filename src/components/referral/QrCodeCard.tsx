import { useEffect, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, QrCode } from 'lucide-react';

export function QrCodeCard({ url }: { url: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const QR = await import('qrcode');
      if (cancelled || !canvasRef.current) return;
      await QR.toCanvas(canvasRef.current, url, {
        width: 240,
        margin: 1,
        color: { dark: '#1a0b2e', light: '#ffffff' },
      });
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [url]);

  const download = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = 'pacthrax-qr.png';
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  return (
    <Card className="border-primary/30 bg-gradient-to-br from-primary/5 to-accent/5">
      <CardContent className="p-5 flex flex-col items-center gap-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground self-start">
          <QrCode className="w-4 h-4 text-primary" /> Mon QR code
        </div>
        <div className="rounded-2xl bg-white p-3 shadow-lg ring-1 ring-primary/20">
          <canvas ref={canvasRef} className="block" />
        </div>
        <Button onClick={download} variant="outline" disabled={!ready} className="w-full rounded-xl gap-2">
          <Download className="w-4 h-4" /> Télécharger le QR
        </Button>
      </CardContent>
    </Card>
  );
}
