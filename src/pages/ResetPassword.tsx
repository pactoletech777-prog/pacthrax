import { useState } from 'react';
import { useNavigate } from 'react-router';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async () => {
    if (password.length < 8) { toast.error('8 caractères minimum'); return; }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) { toast.error('Lien expiré ou mot de passe refusé, recommence'); return; }
    toast.success('Mot de passe mis à jour');
    navigate('/dashboard');
  };

  return (
    <main className="min-h-screen bg-background flex items-center px-6">
      <div className="w-full max-w-sm mx-auto space-y-4">
        <h1 className="text-2xl font-bold text-foreground">Nouveau mot de passe</h1>
        <label htmlFor="new-pw" className="text-sm font-medium text-foreground">Mot de passe</label>
        <Input id="new-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-14 rounded-xl" />
        <Button onClick={submit} disabled={loading} className="w-full h-14 rounded-xl">
          {loading ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
      </div>
    </main>
  );
}
