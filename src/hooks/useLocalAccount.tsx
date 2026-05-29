import { useEffect, useState } from 'react';
import {
  getLocalAccount,
  getLocalProfile,
  listLocalProducts,
  subscribeLocalAccount,
  type LocalAccount,
  type LocalProfile,
  type LocalProduct,
} from '@/lib/local-account';

export function useLocalAccount(): LocalAccount | null {
  const [acc, setAcc] = useState<LocalAccount | null>(() => getLocalAccount());
  useEffect(() => subscribeLocalAccount(() => setAcc(getLocalAccount())), []);
  return acc;
}

export function useLocalProfile(): LocalProfile | null {
  const [profile, setProfile] = useState<LocalProfile | null>(() => getLocalProfile());
  useEffect(() => subscribeLocalAccount(() => setProfile(getLocalProfile())), []);
  return profile;
}

export function useLocalProducts(): LocalProduct[] {
  const [items, setItems] = useState<LocalProduct[]>(() => listLocalProducts());
  useEffect(() => subscribeLocalAccount(() => setItems(listLocalProducts())), []);
  return items;
}
