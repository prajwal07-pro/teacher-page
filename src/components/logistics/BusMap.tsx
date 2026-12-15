import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bus, MapPin, Signal } from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { COLLECTIONS } from '@/schema/constants';
import { getCampusCenter } from '@/lib/config';
import { toSafeDate } from '@/schema/normalize';

interface BusItem {
  id: string;
  busNumber: string;
  route: string;
  status: string;
  currentLocation?: { lat: number; lng: number } | null;
  lastLocationUpdate?: unknown;
}

const [campusLat, campusLng] = getCampusCenter(import.meta.env);

const BusMap = () => {
  const [buses, setBuses] = useState<BusItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, COLLECTIONS.BUSES),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as any) } as BusItem));
        setBuses(list);
      },
      (err) => {
        console.error('Bus sync error:', err);
      }
    );
    return () => unsubscribe();
  }, []);

  const activeBus = buses[selectedIndex] || buses[0] || null;
  const hasCoords = Boolean(
    activeBus?.currentLocation &&
      typeof activeBus.currentLocation.lat === 'number' &&
      typeof activeBus.currentLocation.lng === 'number'
  );
  const updatedAt = toSafeDate(activeBus?.lastLocationUpdate);
  const gpsFresh = hasCoords && !!updatedAt && Date.now() - updatedAt.getTime() <= 5 * 60_000;
  const isMoving = gpsFresh && String(activeBus?.status || '').toUpperCase() === 'MOVING';

  // Project real lat/lng offset relative to campus center into [20..300, 20..180]
  const busPos = hasCoords && activeBus?.currentLocation
    ? {
        x: Math.max(20, Math.min(300, 160 + (activeBus.currentLocation.lng - campusLng) * 8000)),
        y: Math.max(20, Math.min(180, 100 - (activeBus.currentLocation.lat - campusLat) * 8000)),
      }
    : { x: 160, y: 100 };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="glass-card p-6 h-full flex flex-col"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Logistics: Campus Bus Tracking
          </h3>
          <p className="text-[10px] text-muted-foreground font-mono mt-1">
            LAST SYNC: {updatedAt ? updatedAt.toLocaleTimeString() : 'No GPS signal'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <motion.div
              animate={{ scale: gpsFresh ? [1, 1.2, 1] : 1, opacity: gpsFresh ? 1 : 0.3 }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className={`w-2 h-2 rounded-full ${gpsFresh ? 'bg-success' : 'bg-muted'}`}
            />
            <span className={`text-[10px] font-bold uppercase tracking-widest ${gpsFresh ? 'text-success' : 'text-muted-foreground'}`}>
              {gpsFresh ? 'GPS Live' : hasCoords ? 'GPS Stale' : 'No Signal'}
            </span>
          </div>
          <Signal className={`w-4 h-4 ${gpsFresh ? 'text-primary' : 'text-muted-foreground'}`} />
        </div>
      </div>

      {buses.length > 1 && (
        <div className="flex gap-2 mb-3 flex-wrap">
          {buses.map((b, idx) => (
            <button
              key={b.id}
              onClick={() => setSelectedIndex(idx)}
              className={`text-xs px-2.5 py-1 rounded-md border ${
                idx === selectedIndex
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-white/5 border-white/10 text-muted-foreground'
              }`}
            >
              {b.busNumber}
            </button>
          ))}
        </div>
      )}

      <div className="relative flex-1 rounded-xl overflow-hidden bg-black/40 border border-white/5 min-h-[220px]">
        <svg className="absolute inset-0 w-full h-full opacity-20">
          <line x1="0" y1="100" x2="100%" y2="100" stroke="hsl(var(--primary))" strokeWidth="1" strokeDasharray="4 4" />
          <line x1="160" y1="0" x2="160" y2="100%" stroke="hsl(var(--primary))" strokeWidth="1" strokeDasharray="4 4" />
        </svg>

        {activeBus && hasCoords ? (
          <motion.div
            animate={{ x: busPos.x, y: busPos.y }}
            transition={{ type: 'spring', stiffness: 50, damping: 20 }}
            className="absolute z-10"
          >
            <div className="relative">
              <div className="relative p-2 bg-primary rounded-xl shadow-lg shadow-primary/20 border border-primary-foreground/20">
                <Bus className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="absolute top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/80 backdrop-blur-md px-2 py-1 rounded-md border border-white/10">
                <span className="text-[10px] font-bold text-white uppercase tracking-tighter">
                  {activeBus.busNumber} | {isMoving ? 'MOVING' : 'STOPPED'}
                </span>
              </div>
            </div>
          </motion.div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
            {activeBus ? 'Waiting for driver GPS coordinates...' : 'No buses registered'}
          </div>
        )}

        <div className="absolute right-6 top-6">
          <div className="p-2 bg-success/20 rounded-full border border-success/30" title="Campus Center">
            <MapPin className="w-4 h-4 text-success" />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between pt-4 border-t border-white/5">
        <div className="flex gap-4">
          <div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Active Route</p>
            <p className="text-sm font-semibold text-foreground">{activeBus?.route || 'N/A'}</p>
          </div>
          <div className="border-l border-white/10 pl-4">
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Coordinates</p>
            <p className="text-xs font-mono text-muted-foreground">
              {hasCoords && activeBus?.currentLocation
                ? `${activeBus.currentLocation.lat.toFixed(4)}, ${activeBus.currentLocation.lng.toFixed(4)}`
                : 'Unavailable'}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default BusMap;
