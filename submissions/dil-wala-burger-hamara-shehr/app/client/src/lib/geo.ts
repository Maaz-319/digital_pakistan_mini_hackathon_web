import { useCallback, useEffect, useRef, useState } from 'react';

export type Geo =
  | { state: 'idle' | 'locating' }
  | { state: 'ok'; lat: number; lng: number; accuracy: number }
  | { state: 'error'; reason: 'denied' | 'unavailable' | 'timeout' | 'unsupported' | 'insecure' };

export const GEO_ERROR: Record<Extract<Geo, { state: 'error' }>['reason'], string> = {
  denied: 'Location permission is off. Allow location for this site in your browser settings, then try again.',
  unavailable: 'Your device could not find its location. Turn on location services, or move near a window.',
  timeout: 'Finding your location took too long. Please try again.',
  unsupported: 'This browser cannot share your location.',
  insecure: 'Browsers share location only on secure (https) sites or on localhost.',
};

/** Reads the device position with the Geolocation API. It never invents or falls back to a default position. */
export function useGeolocation(auto: boolean) {
  const [geo, setGeo] = useState<Geo>({ state: 'idle' });
  const run = useRef(0);
  const locate = useCallback(() => {
    const id = ++run.current;
    if (!window.isSecureContext) return setGeo({ state: 'error', reason: 'insecure' });
    if (!navigator.geolocation) return setGeo({ state: 'error', reason: 'unsupported' });
    setGeo({ state: 'locating' });
    navigator.geolocation.getCurrentPosition(
      (p) => id === run.current && setGeo({ state: 'ok', lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) => id === run.current && setGeo({ state: 'error', reason: e.code === e.PERMISSION_DENIED ? 'denied' : e.code === e.TIMEOUT ? 'timeout' : 'unavailable' }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }, []);
  useEffect(() => {
    if (auto) locate();
    return () => void run.current++;
  }, [auto, locate]);
  return { geo, locate };
}
