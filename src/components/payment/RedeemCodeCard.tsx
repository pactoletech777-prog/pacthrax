import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  KeyRound,
  ScanLine,
  Sparkles,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Ban,
  ShieldAlert,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useRedeemActivationCode } from '@/hooks/useActivationCodes';

type FeedbackKind = 'idle' | 'loading' | 'success' | 'invalid' | 'expired' | 'used' | 'revoked' | 'ratelimit' | 'already' | 'auth' | 'error';

interface Feedback {
  kind: FeedbackKind;
  title: string;
  hint?: string;
}

function classifyError(msg: string): Feedback {
  const m = (msg || '').toLowerCase();
  if (m.includes('déjà utilisé') || m.includes('deja utilise')) {
    return { kind: 'used', title: 'Ce code a déjà été utilisé', hint: 'Chaque code ne peut servir qu\'une seule fois. Demande un nouveau code au support.' };
  }
  if (m.includes('expiré') || m.includes('expire')) {
    return { kind: 'expired', title: 'Ce code a expiré', hint: 'La validité du code est dépassée. Contacte le support pour en recevoir un nouveau.' };
  }
  if (m.includes('révoqué') || m.includes('revoque')) {
    return { kind: 'revoked', title: 'Ce code a été annulé', hint: 'Le code a été révoqué par l\'administrateur. Demande-en un autre.' };
  }
  if (m.includes('inconnu') || m.includes('invalide')) {
    return { kind: 'invalid', title: 'Code invalide', hint: 'Vérifie les 8 chiffres et réessaie. Attention aux confusions 0/O et 1/l.' };
  }
  if (m.includes('trop de tentatives')) {
    return { kind: 'ratelimit', title: 'Trop de tentatives', hint: 'Patiente une minute avant de réessayer.' };
  }
  if (m.includes('déjà activée') || m.includes('deja activee')) {
    return { kind: 'already', title: 'Boutique déjà activée', hint: 'Ton compte est déjà débloqué, tu peux accéder au tableau de bord.' };
  }
  if (m.includes('not authenticated')) {
    return { kind: 'auth', title: 'Session expirée', hint: 'Reconnecte-toi puis réessaie.' };
  }
  return { kind: 'error', title: 'Vérification impossible', hint: msg || 'Une erreur est survenue. Réessaie dans quelques secondes.' };
}

function FeedbackBanner({ fb }: { fb: Feedback }) {
  if (fb.kind === 'idle') return null;

  const map: Record<FeedbackKind, { icon: any; cls: string; iconCls: string }> = {
    idle:      { icon: Loader2, cls: '', iconCls: '' },
    loading:   { icon: Loader2, cls: 'border-primary/40 bg-primary/5 text-foreground', iconCls: 'text-primary animate-spin' },
    success:   { icon: CheckCircle2, cls: 'border-emerald-500/40 bg-emerald-500/10 text-foreground', iconCls: 'text-emerald-500' },
    invalid:   { icon: XCircle, cls: 'border-destructive/40 bg-destructive/10 text-foreground', iconCls: 'text-destructive' },
    expired:   { icon: Clock, cls: 'border-amber-500/40 bg-amber-500/10 text-foreground', iconCls: 'text-amber-600' },
    used:      { icon: Ban, cls: 'border-destructive/40 bg-destructive/10 text-foreground', iconCls: 'text-destructive' },
    revoked:   { icon: ShieldAlert, cls: 'border-destructive/40 bg-destructive/10 text-foreground', iconCls: 'text-destructive' },
    ratelimit: { icon: Clock, cls: 'border-amber-500/40 bg-amber-500/10 text-foreground', iconCls: 'text-amber-600' },
    already:   { icon: CheckCircle2, cls: 'border-emerald-500/40 bg-emerald-500/10 text-foreground', iconCls: 'text-emerald-500' },
    auth:      { icon: AlertTriangle, cls: 'border-destructive/40 bg-destructive/10 text-foreground', iconCls: 'text-destructive' },
    error:     { icon: AlertTriangle, cls: 'border-destructive/40 bg-destructive/10 text-foreground', iconCls: 'text-destructive' },
  };
  const { icon: Icon, cls, iconCls } = map[fb.kind];

  return (
    <div
      role={fb.kind === 'loading' ? 'status' : fb.kind === 'success' || fb.kind === 'already' ? 'status' : 'alert'}
      aria-live={fb.kind === 'loading' ? 'polite' : 'assertive'}
      className={`rounded-xl border p-3 flex items-start gap-3 ${cls}`}
    >
      <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${iconCls}`} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold leading-tight">{fb.title}</p>
        {fb.hint && <p className="text-xs opacity-80 mt-1 leading-snug">{fb.hint}</p>}
      </div>
    </div>
  );
}

export function RedeemCodeCard({ onSuccess }: { onSuccess?: () => void }) {
  const [params, setParams] = useSearchParams();
  const [code, setCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>({ kind: 'idle', title: '' });
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const redeem = useRedeemActivationCode();

  const isLoading = redeem.isPending || feedback.kind === 'loading';
  const isSuccess = feedback.kind === 'success' || feedback.kind === 'already';

  useEffect(() => {
    const c = params.get('code');
    if (c) setCode(formatDisplay(c));
  }, [params]);

  const formatDisplay = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, 8);
    return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
  };

  const handleChange = (v: string) => {
    setCode(formatDisplay(v));
    // reset feedback when the user starts editing again (except success)
    if (feedback.kind !== 'idle' && feedback.kind !== 'success' && feedback.kind !== 'already') {
      setFeedback({ kind: 'idle', title: '' });
    }
  };

  const submit = async (raw?: string) => {
    const val = (raw ?? code).replace(/\D/g, '');
    if (val.length !== 8) {
      setFeedback({
        kind: 'invalid',
        title: 'Code incomplet',
        hint: 'Saisis les 8 chiffres du code au format XXXX-XXXX.',
      });
      return;
    }
    setFeedback({ kind: 'loading', title: 'Vérification du code en cours…', hint: 'Merci de patienter quelques secondes.' });
    try {
      await redeem.mutateAsync(val);
      setFeedback({
        kind: 'success',
        title: 'Boutique activée 🎉',
        hint: 'Tu vas être redirigé vers ton tableau de bord.',
      });
      toast.success('Boutique activée 🎉', { duration: 4000 });
      params.delete('code');
      setParams(params, { replace: true });
      setTimeout(() => onSuccess?.(), 900);
    } catch (e: any) {
      const fb = classifyError(e?.message ?? '');
      setFeedback(fb);
      toast.error(fb.title);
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
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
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

  const canSubmit = useMemo(
    () => !isLoading && !isSuccess && code.replace(/\D/g, '').length === 8,
    [isLoading, isSuccess, code],
  );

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
          disabled={isLoading || isSuccess}
          aria-invalid={['invalid', 'expired', 'used', 'revoked', 'error', 'ratelimit'].includes(feedback.kind)}
        />

        <FeedbackBanner fb={feedback} />

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            className="h-12 rounded-xl gap-2"
            onClick={scanning ? stopScan : startScan}
            disabled={isLoading || isSuccess}
          >
            <ScanLine className="w-4 h-4" />
            {scanning ? 'Arrêter' : 'Scanner QR'}
          </Button>
          <Button
            className="h-12 rounded-xl gap-2"
            onClick={() => submit()}
            disabled={!canSubmit}
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {isLoading ? 'Vérification…' : isSuccess ? 'Activé ✓' : 'Débloquer'}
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
