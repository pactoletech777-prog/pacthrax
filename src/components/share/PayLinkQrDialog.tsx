import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { QrCodeCard } from '@/components/referral/QrCodeCard';
import { QrCode } from 'lucide-react';

interface PACTHRAX STOREQrDialogProps {
  publicUrl: string;
  businessName?: string;
  trigger?: React.ReactNode;
  variant?: 'default' | 'outline' | 'ghost';
  className?: string;
}

export function PACTHRAX STOREQrDialog({
  publicUrl,
  businessName,
  trigger,
  variant = 'outline',
  className,
}: PACTHRAX STOREQrDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant={variant} className={className}>
            <QrCode className="w-4 h-4 mr-2" /> QR code
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>QR code de ta boutique</DialogTitle>
          <DialogDescription>
            Les clients scannent ce code pour ouvrir directement ta boutique PACTHRAX STORE.
          </DialogDescription>
        </DialogHeader>
        <div className="py-2">
          <QrCodeCard url={publicUrl} />
          <p className="text-center text-xs text-muted-foreground mt-3 px-2">
            {businessName || publicUrl}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
