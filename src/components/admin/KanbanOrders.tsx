import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock3, RotateCcw, Truck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Pedido, Repartidor } from '../../types/delivery';

type KanbanOrdersProps = {
  orders: Pedido[];
  repartidores: Repartidor[];
  getTimeElapsed: (createdAt: string) => string;
  getAssignedDriverName: (order: Pedido) => string;
  handleAdvanceStatus: (order: Pedido, nextState: Pedido['estado']) => Promise<void>;
  handleAssignAndSend: (order: Pedido, driverId: string) => Promise<void>;
  handleQuickAssign: (order: Pedido) => Promise<void>;
  formatCurrency: (value: number) => string;
  assignDriverSelection: Record<string, string>;
  setAssignDriverSelection: React.Dispatch<React.SetStateAction<Record<string, string>>>;
};

type TabKey = 'nuevos' | 'cocina' | 'camino' | 'completados' | 'historial';

type TabConfig = {
  key: TabKey;
  label: string;
  filter: (order: Pedido) => boolean;
  activeClass: string;
};

export default function KanbanOrders({
  orders,
  repartidores,
  getTimeElapsed,
  getAssignedDriverName,
  handleAdvanceStatus,
  handleAssignAndSend,
  handleQuickAssign,
  formatCurrency,
  assignDriverSelection,
  setAssignDriverSelection,
}: KanbanOrdersProps) {
  const [activeTab, setActiveTab] = useState<TabKey>('nuevos');

  const getDelayBadge = (createdAt: string) => {
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));

    if (minutes < 10) {
      return {
        label: `${minutes}m`,
        className: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
      };
    }

    if (minutes < 20) {
      return {
        label: `${minutes}m`,
        className: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
      };
    }

    return {
      label: `${minutes}m`,
      className: 'border-rose-500/40 bg-rose-500/15 text-rose-200',
    };
  };

  const tabs: TabConfig[] = useMemo(
    () => [
      {
        key: 'nuevos',
        label: '📥 Nuevos',
        filter: (order) => order.estado === 'pendiente',
        activeClass: 'bg-orange-600 text-white',
      },
      {
        key: 'cocina',
        label: '🍳 En Cocina',
        filter: (order) => order.estado === 'en_preparacion',
        activeClass: 'bg-orange-700 text-white',
      },
      {
        key: 'camino',
        label: '🛵 En Camino',
        filter: (order) => order.estado === 'en_camino',
        activeClass: 'bg-blue-700 text-white',
      },
      {
        key: 'completados',
        label: '✅ Completados',
        filter: (order) => order.estado === 'completado' || order.estado === 'entregado',
        activeClass: 'bg-green-700 text-white',
      },
      {
        key: 'historial',
        label: '🕘 Historial',
        filter: (order) => order.estado === 'completado' || order.estado === 'entregado' || order.estado === 'cancelado',
        activeClass: 'bg-slate-600 text-white',
      },
    ],
    []
  );

  const visibleOrders = useMemo(() => {
    const activeConfig = tabs.find((tab) => tab.key === activeTab);
    if (!activeConfig) return [];
    return [...orders.filter(activeConfig.filter)].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [activeTab, orders, tabs]);

  const isKitchenTab = activeTab === 'cocina';
  const isHistoryTab = activeTab === 'historial';

  return (
    <div className="space-y-3">
      <div className="sticky top-16 z-20 rounded-2xl border border-slate-200 bg-white/95 p-2.5 shadow-sm backdrop-blur sm:p-3">
        <div className="flex gap-2 overflow-x-auto pb-0.5">
          {tabs.map((tab) => {
            const count = orders.filter(tab.filter).length;
            const isActive = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                }}
                className={`min-h-11 shrink-0 rounded-full px-3 py-2 text-sm font-bold transition ${isActive ? tab.activeClass : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
              >
                {tab.label}
                <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-white text-slate-700'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        {visibleOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
            No hay pedidos en esta pestaña.
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 px-1">
              <p className="text-sm font-semibold text-slate-700">{visibleOrders.length} {visibleOrders.length === 1 ? 'pedido' : 'pedidos'}</p>
            </div>

            <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">
              <AnimatePresence initial={false} mode="popLayout">
                {visibleOrders.map((order) => {
              const selectedDriver = order.repartidor_id || assignDriverSelection[order.id] || '';
              const isPending = order.estado === 'pendiente';
              const isInKitchen = order.estado === 'en_preparacion';
              const delayBadge = getDelayBadge(order.created_at);
              const statusValue = order.estado as string;
              const statusLabel = statusValue === 'pendiente'
                ? 'PENDIENTE'
                : statusValue === 'en_preparacion'
                  ? 'EN PREPARACIÓN'
                  : statusValue === 'en_camino'
                    ? 'EN CAMINO'
                    : statusValue === 'cancelado'
                      ? 'CANCELADO'
                      : statusValue === 'entregado'
                        ? 'ENTREGADO'
                        : 'COMPLETADO';
              const statusTone = statusValue === 'pendiente'
                ? 'border-amber-400 bg-yellow-200 border-l-orange-600'
                : statusValue === 'en_preparacion'
                  ? 'border-orange-300 bg-orange-50 border-l-orange-600'
                  : statusValue === 'cancelado'
                    ? 'border-red-300 bg-red-50 border-l-red-600'
                    : statusValue === 'en_camino'
                      ? 'border-blue-300 bg-blue-50 border-l-blue-600'
                      : 'border-green-300 bg-green-50 border-l-green-600';
              const statusBadgeTone = statusValue === 'pendiente'
                ? 'bg-orange-600 text-white'
                : statusValue === 'en_preparacion'
                  ? 'bg-orange-800 text-white'
                  : statusValue === 'cancelado'
                    ? 'bg-red-700 text-white'
                    : statusValue === 'en_camino'
                      ? 'bg-blue-700 text-white'
                      : 'bg-green-700 text-white';
              const primaryAction = isPending
                ? { label: 'Pasar a Cocina', run: () => handleAdvanceStatus(order, 'en_preparacion') }
                : isInKitchen
                  ? { label: 'Marcar como Enviado', run: () => handleQuickAssign(order) }
                  : order.estado === 'en_camino'
                    ? { label: 'Marcar entregado', run: () => handleAdvanceStatus(order, 'completado') }
                    : isHistoryTab && order.estado !== 'cancelado'
                      ? { label: 'Restaurar a cocina', run: () => handleAdvanceStatus(order, 'en_preparacion') }
                      : null;
              const primaryActionTone = isPending
                ? 'bg-green-700 hover:bg-green-800'
                : isInKitchen
                  ? 'bg-blue-700 hover:bg-blue-800'
                  : isHistoryTab
                    ? 'bg-slate-700 hover:bg-slate-800'
                    : 'bg-green-700 hover:bg-green-800';

              return (
                <motion.article
                  key={order.id}
                  data-order-card
                  layout="position"
                  initial={{ opacity: 0, x: 48 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -56 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 30, opacity: { duration: 0.18 } }}
                  whileTap={{ scale: 0.995 }}
                  className={`relative w-full min-w-0 overflow-hidden rounded-2xl border border-l-[6px] p-4 shadow-sm shadow-slate-900/10 transition-colors sm:p-5 ${statusTone}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-lg font-bold leading-tight text-slate-950">{order.cliente_nombre}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span>#{order.id?.slice(0, 8)}</span>
                        {order.origen === 'whatsapp' ? <span className="font-semibold text-green-700">WhatsApp</span> : null}
                        <span className={`rounded-full border px-2 py-0.5 font-semibold ${delayBadge.className}`}>{delayBadge.label}</span>
                      </div>
                      <p className="mt-1 break-words text-xs text-slate-700">{order.cliente_telefono} · {order.cliente_direccion || 'Retiro'}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-extrabold text-center ${statusBadgeTone}`}>{statusLabel}</span>
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-3 border-b border-slate-300 pb-3">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-600">Total del pedido</p>
                      <p className="mt-0.5 text-2xl font-extrabold leading-tight text-black">{formatCurrency(order.total)}</p>
                    </div>
                    <span className="pb-1 text-xs text-slate-600">{order.items?.length || 0} productos</span>
                  </div>

                  {order.notas ? <p className="mt-3 max-w-full whitespace-normal break-words rounded-xl border border-amber-400 bg-yellow-100 px-3 py-2 text-xs font-semibold text-amber-950">📝 {order.notas}</p> : null}

                  <div className="mt-3">
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-700">Detalle del pedido</p>
                    <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                      {order.items?.length ? order.items.map((it, i) => {
                        const imageUrl = it.imagen_url || (it as any).imagen || (it as any).foto || (it as any).img || (it as any).producto?.imagen_url || (it as any).producto?.imagen || (it as any).producto?.foto || null;
                        const notes = (it as any).notas || (it as any).observaciones || null;
                        const name = it.nombre || 'Producto';
                        const description = (it as any).descripcion || (it as any).producto?.descripcion || null;
                        const quantity = it.cantidad || 1;
                        const itemTotal = Number(it.precio || 0) * Number(quantity);
                        return (
                          <div key={`${order.id}-${i}`} className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5">
                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-300 bg-slate-50 p-1">
                              <img
                                src={imageUrl || 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27400%27 height=%27250%27%3E%3Crect width=%27400%27 height=%27250%27 fill=%27%23222%27/%3E%3Ctext x=%2750%25%27 y=%2750%25%27 dominant-baseline=%27middle%27 text-anchor=%27middle%27 font-size=%2720%27 fill=%27%23aaa%27%3ESin imagen%3C/text%3E%3C/svg%3E'}
                                alt={name}
                                className="h-full w-full object-contain"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27400%27 height=%27250%27%3E%3Crect width=%27400%27 height=%27250%27 fill=%27%23222%27/%3E%3Ctext x=%2750%25%27 y=%2750%25%27 dominant-baseline=%27middle%27 text-anchor=%27middle%27 font-size=%2720%27 fill=%27%23aaa%27%3ESin imagen%3C/text%3E%3C/svg%3E';
                                }}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
                                <span className="shrink-0 text-xs font-bold text-blue-700">{quantity}x</span>
                                <span className="min-w-0 break-words text-sm font-bold leading-snug text-slate-950">{name}</span>
                                <span className="shrink-0 text-sm font-semibold text-slate-900">- {formatCurrency(itemTotal)}</span>
                              </div>
                              {description ? <p className="mt-1 whitespace-normal break-words text-xs leading-relaxed text-slate-700">{description}</p> : null}
                              {notes ? <p className="mt-1 whitespace-normal break-words rounded-lg bg-yellow-100 px-2 py-1 text-[11px] font-semibold text-amber-950">Nota: {notes}</p> : null}
                            </div>
                          </div>
                        );
                      }) : (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-sm text-slate-600">
                          Sin productos cargados
                        </div>
                      )}
                    </div>
                  </div>

                  {order.estado === 'en_camino' ? (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-blue-300 bg-blue-100 px-3 py-2 text-sm font-semibold text-blue-900">
                      <Truck className="h-4 w-4" />
                      {getAssignedDriverName(order)}
                      <span className="ml-auto flex items-center gap-1 text-xs"><Clock3 className="h-3 w-3" /> En camino</span>
                    </div>
                  ) : null}

                  {isKitchenTab ? (
                    <select
                      value={selectedDriver}
                      onChange={(e) => {
                        const value = e.target.value;
                        setAssignDriverSelection((prev) => ({ ...prev, [order.id]: value }));
                        if (value) {
                          void handleAssignAndSend(order, value);
                        }
                      }}
                      className="mt-3 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200"
                    >
                      <option value="">Asignar repartidor</option>
                      {repartidores.map((driver) => (
                        <option key={driver.id} value={driver.id}>{driver.nombre}</option>
                      ))}
                    </select>
                  ) : null}

                  {order.estado === 'completado' || order.estado === 'entregado' ? (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-green-300 bg-green-100 px-3 py-2 text-sm font-semibold text-green-900">
                      <CheckCircle2 className="h-4 w-4" /> Completado
                    </div>
                  ) : null}

                  {primaryAction ? (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => void primaryAction.run()}
                        className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-base font-extrabold text-white transition ${primaryActionTone}`}
                      >
                        {isPending ? <ArrowRight className="h-4 w-4" /> : isKitchenTab ? <Truck className="h-4 w-4" /> : isHistoryTab ? <RotateCcw className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                        {primaryAction.label}
                      </button>
                      {!isHistoryTab ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`¿Cancelar el pedido de ${order.cliente_nombre}?`)) {
                              void handleAdvanceStatus(order, 'cancelado');
                            }
                          }}
                          className="min-h-12 rounded-xl border-2 border-red-600 bg-white px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-50"
                        >
                          <X className="mr-1 inline h-4 w-4" />
                          Cancelar
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </motion.article>
              );
                })}
              </AnimatePresence>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
