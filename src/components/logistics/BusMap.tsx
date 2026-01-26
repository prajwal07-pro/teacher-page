import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bus, MapPin, Navigation, Signal } from 'lucide-react';
import { rtdb } from '@/lib/firebase';
import { ref, onValue } from 'firebase/database';

const BusMap = () => {
  const [busPos, setBusPos] = useState({ x: 50, y: 180 });
  const [lastUpdate, setLastUpdate] = useState<string>('Syncing...');
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const busRef = ref(rtdb, 'bus_location');
    const unsubscribe = onValue(busRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        // Assuming coordinates are normalized 0-100 or specific pixels
        setBusPos({
          x: data.x || 50,
          y: data.y || 180
        });
        setLastUpdate(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        setIsConnected(true);
      }
    });

    return () => unsubscribe();
  }, []);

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
          <p className="text-[10px] text-muted-foreground font-mono mt-1">LAST SYNC: {lastUpdate}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <motion.div
              animate={{ scale: isConnected ? [1, 1.2, 1] : 1, opacity: isConnected ? 1 : 0.3 }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className={`w-2 h-2 rounded-full ${isConnected ? 'bg-success' : 'bg-muted'}`}
            />
            <span className={`text-[10px] font-bold uppercase tracking-widest ${isConnected ? 'text-success' : 'text-muted-foreground'}`}>
              {isConnected ? 'Signal Live' : 'Offline'}
            </span>
          </div>
          <Signal className={`w-4 h-4 ${isConnected ? 'text-primary' : 'text-muted-foreground'}`} />
        </div>
      </div>

      {/* Map Content */}
      <div className="relative flex-1 rounded-xl overflow-hidden bg-black/40 border border-white/5 min-h-[220px]">
        {/* Route Line Geometry */}
        <svg className="absolute inset-0 w-full h-full opacity-30">
          <motion.path
            d="M 40 200 Q 100 150, 180 180 T 280 120 T 360 80"
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="3"
            strokeDasharray="12 6"
            strokeLinecap="round"
          />
        </svg>

        {/* Live Bus Marker */}
        <motion.div
          animate={{ x: busPos.x, y: busPos.y }}
          transition={{ type: 'spring', stiffness: 50, damping: 20 }}
          className="absolute z-10"
        >
          <div className="relative">
            <motion.div
              animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0.1, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute -inset-4 bg-primary/40 rounded-full blur-lg"
            />
            <div className="relative p-2 bg-primary rounded-xl shadow-lg shadow-primary/20 border border-primary-foreground/20">
              <Bus className="w-5 h-5 text-primary-foreground" />
            </div>
            {/* Tooltip */}
            <div className="absolute top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-black/80 backdrop-blur-md px-2 py-1 rounded-md border border-white/10">
              <span className="text-[10px] font-bold text-white uppercase tracking-tighter">CB-204 | Moving</span>
            </div>
          </div>
        </motion.div>

        {/* Destination Node */}
        <div className="absolute right-10 top-16">
          <div className="relative">
            <div className="absolute -inset-6 bg-success/10 rounded-full blur-xl animate-pulse" />
            <div className="p-2 bg-success/20 rounded-full border border-success/30">
              <MapPin className="w-5 h-5 text-success" />
            </div>
          </div>
        </div>
      </div>

      {/* Fleet Details */}
      <div className="mt-4 flex items-center justify-between pt-4 border-t border-white/5">
        <div className="flex gap-4">
          <div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Active Route</p>
            <p className="text-sm font-semibold text-foreground">A-Sector → Admin</p>
          </div>
          <div className="border-l border-white/10 pl-4">
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Est. Presence</p>
            <p className="text-sm font-semibold text-success">6 Mins</p>
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="neo-button p-2"
        >
          <Navigation className="w-5 h-5 text-primary" />
        </motion.button>
      </div>
    </motion.div>
  );
};

export default BusMap;
