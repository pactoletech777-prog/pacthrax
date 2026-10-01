import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Share2, Link2 } from 'lucide-react';
import { toast } from 'sonner';

export function ReferralCard({ url, code }: { url: string; code: string }) {
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    toast.success('Lien copié !');
  };
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Rejoins-moi sur PACTHRAX STORE',
          text: 'Crée ta boutique en ligne gratuitement avec mon code 🎁',
          url,
        });
      } catch {
        /* dismissed */
      }
    } else {
      copy();
    }
  };
  return (
    <Card className="border-primary/30 bg-gradient-to-br from-primary/10 via-background to-accent/10">
      <CardContent className="p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Link2 className="w-4 h-4 text-primary" /> Mon lien de parrainage
        </div>
        <div className="rounded-xl bg-background border border-primary/20 p-3 break-all text-xs font-mono text-foreground">
          {url}
        </div>
        <div className="text-xs text-muted-foreground">
          Code : <span className="font-bold text-primary">{code}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={copy} variant="outline" className="rounded-xl gap-2">
            <Copy className="w-4 h-4" /> Copier
          </Button>
          <Button onClick={share} className="rounded-xl gap-2 bg-accent text-accent-foreground hover:bg-accent/90">
            <Share2 className="w-4 h-4" /> Partager
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
