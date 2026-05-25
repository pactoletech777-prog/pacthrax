import { useEffect, useState } from 'react';
import { isBackendAvailable, subscribeBackendStatus } from '@/lib/backend-status';

export function useBackendAvailable(): boolean {
  const [available, setAvailable] = useState(isBackendAvailable());
  useEffect(() => {
    setAvailable(isBackendAvailable());
    return subscribeBackendStatus(setAvailable);
  }, []);
  return available;
}
