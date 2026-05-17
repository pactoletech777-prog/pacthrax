import { useMemo } from 'react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export const COUNTRY_CODES = [
  { code: '+229', flag: '🇧🇯', name: 'Bénin' },
  { code: '+228', flag: '🇹🇬', name: 'Togo' },
  { code: '+225', flag: '🇨🇮', name: "Côte d'Ivoire" },
  { code: '+221', flag: '🇸🇳', name: 'Sénégal' },
  { code: '+223', flag: '🇲🇱', name: 'Mali' },
  { code: '+226', flag: '🇧🇫', name: 'Burkina Faso' },
  { code: '+227', flag: '+227', name: 'Niger' },
  { code: '+224', flag: '🇬🇳', name: 'Guinée' },
  { code: '+233', flag: '🇬🇭', name: 'Ghana' },
  { code: '+234', flag: '🇳🇬', name: 'Nigeria' },
  { code: '+237', flag: '🇨🇲', name: 'Cameroun' },
  { code: '+241', flag: '🇬🇦', name: 'Gabon' },
  { code: '+242', flag: '🇨🇬', name: 'Congo' },
  { code: '+243', flag: '🇨🇩', name: 'RD Congo' },
  { code: '+33', flag: '🇫🇷', name: 'France' },
];

const DEFAULT_CODE = '+229';

/**
 * Normalise un numéro au format E.164 : "+" suivi uniquement de chiffres.
 * Retourne "" si aucun chiffre local n'est fourni.
 */
export function toE164(dial: string, local: string): string {
  const localDigits = (local ?? '').replace(/\D/g, '');
  if (!localDigits) return '';
  const dialDigits = (dial ?? '').replace(/\D/g, '') || DEFAULT_CODE.slice(1);
  // E.164 : max 15 chiffres au total (indicatif inclus)
  const full = `${dialDigits}${localDigits}`.slice(0, 15);
  return `+${full}`;
}

/** Splits a stored full number ("+22997000000") into dial code + local part. */
export function splitPhone(full: string): { dial: string; local: string } {
  if (!full) return { dial: DEFAULT_CODE, local: '' };
  const trimmed = full.trim();
  const match = COUNTRY_CODES.find((c) => trimmed.startsWith(c.code));
  if (match) return { dial: match.code, local: trimmed.slice(match.code.length).replace(/^\s+/, '') };
  return { dial: DEFAULT_CODE, local: trimmed.replace(/^\+?/, '') };
}

interface PhoneInputProps {
  dial: string;
  local: string;
  onDialChange: (v: string) => void;
  onLocalChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}

export function PhoneInput({ dial, local, onDialChange, onLocalChange, placeholder = '97 00 00 00', className = '' }: PhoneInputProps) {
  const current = useMemo(() => COUNTRY_CODES.find((c) => c.code === dial) ?? COUNTRY_CODES[0], [dial]);
  return (
    <div className={`flex gap-2 ${className}`}>
      <Select value={dial} onValueChange={onDialChange}>
        <SelectTrigger className="w-[120px] h-14 rounded-xl text-base">
          <SelectValue>
            <span className="flex items-center gap-1.5">
              <span className="text-lg leading-none">{current.flag}</span>
              <span className="font-medium">{current.code}</span>
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {COUNTRY_CODES.map((c) => (
            <SelectItem key={c.code} value={c.code}>
              <span className="flex items-center gap-2">
                <span className="text-lg leading-none">{c.flag}</span>
                <span className="font-medium">{c.code}</span>
                <span className="text-muted-foreground text-xs">{c.name}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input
        type="tel"
        inputMode="tel"
        placeholder={placeholder}
        value={local}
        onChange={(e) => onLocalChange(e.target.value.replace(/[^\d\s]/g, ''))}
        className="flex-1 h-14 text-lg rounded-xl"
        maxLength={15}
      />
    </div>
  );
}
