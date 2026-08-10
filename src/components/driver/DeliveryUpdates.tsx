import React, { useEffect, useRef, useState } from 'react';

interface DeliveryUpdate {
  orderId: string;
  status: string;
  estimatedDeliveryTime: string;
}

const DeliveryUpdates: React.FC = () => {
  const [updates, setUpdates] = useState<DeliveryUpdate[]>([]);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const fetchUpdates = async () => {
      try {
        const response = await fetch('/api/delivery-updates');
        const data = await response.json();
        setUpdates(data || []);
      } catch {
        setUpdates([]);
      }
    };

    fetchUpdates();
    const interval = setInterval(fetchUpdates, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      <h2 className="text-sm font-semibold text-white">Actualizaciones</h2>
      <div ref={carouselRef} className="mt-2 flex overflow-x-auto gap-3 pb-2 snap-x snap-mandatory scrollbar-none">
        {updates.length ? updates.map((u, i) => (
          <div key={u.orderId} className="w-[70vw] md:w-[300px] flex-shrink-0 snap-center rounded-xl border border-slate-800 bg-slate-900/80 p-3">
            <p className="text-xs text-slate-400">Pedido #{u.orderId}</p>
            <p className="mt-1 font-semibold text-white">{u.status}</p>
            <p className="text-xs text-slate-400">ETA: {u.estimatedDeliveryTime}</p>
          </div>
        )) : (
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3 text-xs text-slate-400">Sin actualizaciones</div>
        )}
      </div>
    </div>
  );
};

export default DeliveryUpdates;