import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { toast } from 'sonner';
import { Phone, ArrowRight, ShoppingBag } from 'lucide-react';

export default function Login() {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const sendOtp = async () => {
    if (phone.length < 8) {
      toast.error('Entrez un numéro valide');
      return;
    }
    setLoading(true);
    const fullPhone = phone.startsWith('+') ? phone : `+229${phone}`;
    const { error } = await supabase.auth.signInWithOtp({ phone: fullPhone });
    setLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      setStep('otp');
      toast.success('Code envoyé par SMS !');
    }
  };

  const verifyOtp = async () => {
    if (otp.length !== 6) return;
    setLoading(true);
    const fullPhone = phone.startsWith('+') ? phone : `+229${phone}`;
    const { error } = await supabase.auth.verifyOtp({ phone: fullPhone, token: otp, type: 'sms' });
    setLoading(false);
    if (error) {
      toast.error('Code invalide, réessayez');
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-8">
        {/* Logo */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary">
            <ShoppingBag className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">PayLink</h1>
          <p className="text-muted-foreground text-lg">
            Crée ta boutique en 2 minutes
          </p>
        </div>

        {step === 'phone' ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Numéro de téléphone</label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input
                  type="tel"
                  placeholder="+229 97 00 00 00"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-11 h-14 text-lg rounded-xl"
                />
              </div>
            </div>
            <Button
              onClick={sendOtp}
              disabled={loading}
              className="w-full h-14 text-lg rounded-xl gap-2"
              size="lg"
            >
              {loading ? 'Envoi...' : 'Recevoir le code'}
              <ArrowRight className="w-5 h-5" />
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-center text-muted-foreground">
              Entrez le code reçu par SMS
            </p>
            <div className="flex justify-center">
              <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot key={i} index={i} className="w-12 h-14 text-xl" />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            <Button
              onClick={verifyOtp}
              disabled={loading || otp.length !== 6}
              className="w-full h-14 text-lg rounded-xl"
              size="lg"
            >
              {loading ? 'Vérification...' : 'Confirmer'}
            </Button>
            <button
              onClick={() => { setStep('phone'); setOtp(''); }}
              className="w-full text-center text-sm text-muted-foreground underline"
            >
              Changer de numéro
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
