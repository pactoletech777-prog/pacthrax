import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { KeyRound, ScanLine, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useRedeemActivationCode } from '@/hooks/useActivationCodes';

export function RedeemCodeCard({ onSuccess }: { onSuccess?: () => void }) {
  const [params, setParams] = useSearchParams();
  const [code, setCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const redeem = useRedeemActivationCode();

  // Prefill from ?code=
  useEffect(() => {
    const c = params.get('code');
    if (c) {
      setCode(formatDisplay(c));
    }
  }, [params]);

  const formatDisplay = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, 8);
    return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
  };

  const handleChange = (v: string) => setCode(formatDisplay(v));

  const submit = async (raw?: string) => {
    const val = (raw ?? code).replace(/\D/g, '');
    if (val.length !== 8) {
      toast.error('Le code doit avoir 8 chiffres');
      return;
    }
    try {
      await redeem.mutateAsync(val);
      toast.success('Boutique activée 🎉', { duration: 4000 });
      // remove ?code=
      params.delete('code');
      setParams(params, { replace: true });
      onSuccess?.();
    } catch (e: any) {
      toast.error(e?.message ?? 'Code invalide');
    }
  };

  const stopScan = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setScanning(false);
  };

  const startScan = async () => {
    try {
      setScanning(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const detector = 'BarcodeDetector' in window
        ? new (window as any).BarcodeDetector({ formats: ['qr_code'] })
        : null;

      const tick = async () => {
        if (!videoRef.current || !streamRef.current) return;
        try {
          if (detector) {
            const codes = await detector.detect(videoRef.current);
            if (codes && codes.length > 0) {
              const raw: string = codes[0].rawValue || '';
              const match = raw.match(/code=(\d{8})/) || raw.match(/(\d{8})/);
              if (match) {
                stopScan();
                const c = match[1];
                setCode(`${c.slice(0, 4)}-${c.slice(4)}`);
                submit(c);
                return;
              }
            }
          }
        } catch {}
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
      if (!detector) {
        toast.info("Scanner QR non supporté sur ce navigateur — saisis le code à la main");
      }
    } catch {
      toast.error("Impossible d'accéder à la caméra");
      stopScan();
    }
  };

  useEffect(() => () => stopScan(), []);

  return (
    <Card className="border-primary/40 bg-gradient-to-br from-primary/10 to-accent/5">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Badge className="bg-primary text-primary-foreground gap-1">
            <Sparkles className="w-3 h-3" /> Déblocage instantané
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-primary" />
          <p className="font-semibold text-foreground">J'ai reçu un code d'activation</p>
        </div>
        <p className="text-xs text-muted-foreground -mt-2">
          Colle le code à 8 chiffres reçu après ton paiement MoMo pour débloquer immédiatement ta boutique.
        </p>

        <Input
          placeholder="XXXX-XXXX"
          value={code}
          onChange={(e) => handleChange(e.target.value)}
          className="h-14 text-center text-2xl font-mono tracking-[0.3em]"
          inputMode="numeric"
          autoComplete="one-time-code"
        />

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-12 rounded-xl gap-2"
            onClick={scanning ? stopScan : startScan}
          >
            <ScanLine className="w-4 h-4" />
            {scanning ? 'Arrêter' : 'Scanner QR'}
          </Button>
          <Button
            className="h-12 rounded-xl"
            onClick={() => submit()}
            disabled={redeem.isPending || code.replace(/\D/g, '').length !== 8}
          >
            {redeem.isPending ? 'Vérification…' : 'Débloquer'}
          </Button>
        </div>

        {scanning && (
          <div className="rounded-xl overflow-hidden bg-black aspect-video">
            <video ref={videoRef} className="w-full h-full object-cover" playsInline muted />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
