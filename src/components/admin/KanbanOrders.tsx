import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, Clock3, MapPin, Search, Truck } from 'lucide-react';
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
  focusNewOrdersSignal?: number;
};

type StatusFilter = 'todos' | 'nuevos' | 'cocina' | 'camino' | 'completados' | 'cancelados' | 'historial';
type StatusStyle = { label: string; badge: string; card: string };

const statusStyles: Record<Pedido['estado'], StatusStyle> = {
  pendiente: { label: 'PENDIENTE', badge: 'bg-orange-600 text-white', card: 'border-amber-400 bg-yellow-100 border-l-orange-600' },
  en_preparacion: { label: 'EN COCINA', badge: 'bg-orange-800 text-white', card: 'border-orange-300 bg-orange-50 border-l-orange-700' },
  en_camino: { label: 'EN CAMINO', badge: 'bg-blue-700 text-white', card: 'border-blue-300 bg-blue-50 border-l-blue-700' },
  completado: { label: 'COMPLETADO', badge: 'bg-green-700 text-white', card: 'border-green-300 bg-green-50 border-l-green-700' },
  entregado: { label: 'ENTREGADO', badge: 'bg-green-700 text-white', card: 'border-green-300 bg-green-50 border-l-green-700' },
  cancelado: { label: 'CANCELADO', badge: 'bg-red-700 text-white', card: 'border-red-300 bg-red-50 border-l-red-700' },
};

const statusFilters: Array<{ key: StatusFilter; label: string }> = [
  { key: 'todos', label: 'Todos' },
  { key: 'nuevos', label: 'Nuevos' },
  { key: 'cocina', label: 'En cocina' },
  { key: 'camino', label: 'En camino' },
  { key: 'completados', label: 'Completados' },
  { key: 'cancelados', label: 'Cancelados' },
  { key: 'historial', label: 'Historial' },
];

const filterOrdersByStatus = (order: Pedido, filter: StatusFilter) => {
  if (filter === 'todos') return true;
  if (filter === 'nuevos') return order.estado === 'pendiente';
  if (filter === 'cocina') return order.estado === 'en_preparacion';
  if (filter === 'camino') return order.estado === 'en_camino';
  if (filter === 'completados') return order.estado === 'completado' || order.estado === 'entregado';
  if (filter === 'cancelados') return order.estado === 'cancelado';
  return order.estado === 'completado' || order.estado === 'entregado' || order.estado === 'cancelado';
};

const isToday = (createdAt: string) => {
  const date = new Date(createdAt);
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
};

const getNextAction = (order: Pedido) => {
  if (order.estado === 'pendiente') return { label: 'ACEPTAR PEDIDO', icon: ArrowRight, tone: 'bg-green-700 hover:bg-green-800', next: 'en_preparacion' as const };
  if (order.estado === 'en_preparacion') return { label: 'MARCAR EN CAMINO', icon: Truck, tone: 'bg-blue-700 hover:bg-blue-800', next: null };
  if (order.estado === 'en_camino') return { label: 'ENTREGADO', icon: CheckCircle2, tone: 'bg-green-700 hover:bg-green-800', next: 'entregado' as const };
  return null;
};

function OrderDetails({
  order,
  repartidores,
  selectedDriver,
  getAssignedDriverName,
  handleAdvanceStatus,
  handleAssignAndSend,
  setAssignDriverSelection,
  showRestore,
}: {
  order: Pedido;
  repartidores: Repartidor[];
  selectedDriver: string;
  getAssignedDriverName: (order: Pedido) => string;
  handleAdvanceStatus: KanbanOrdersProps['handleAdvanceStatus'];
  handleAssignAndSend: KanbanOrdersProps['handleAssignAndSend'];
  setAssignDriverSelection: KanbanOrdersProps['setAssignDriverSelection'];
  showRestore: boolean;
}) {
  return (
    <div className="space-y-3 border-t border-slate-200 px-3 py-3 text-left sm:px-4">
      <div className="flex items-start gap-2 text-sm text-slate-800">
        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
        <div className="min-w-0">
          <p className="break-words font-medium">{order.cliente_direccion || 'Retiro en el local'}</p>
          {order.entre_calles ? <p className="mt-0.5 text-xs text-slate-600">Entre calles: {order.entre_calles}</p> : null}
          {order.cliente_telefono ? <a href={`tel:${order.cliente_telefono}`} className="mt-0.5 inline-block text-xs font-semibold text-blue-700">{order.cliente_telefono}</a> : null}
        </div>
      </div>

      {order.notas ? <p className="rounded-lg border border-amber-400 bg-yellow-100 px-3 py-2 text-sm font-semibold text-amber-950">📝 {order.notas}</p> : null}

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
        {order.items?.length ? order.items.map((item, index) => {
          const itemDetails = item as typeof item & {
            descripcion?: string | null;
            foto?: string | null;
            imagen?: string | null;
            img?: string | null;
            notas?: string | null;
            observaciones?: string | null;
            producto?: { descripcion?: string | null; imagen?: string | null; imagen_url?: string | null; foto?: string | null };
          };
          const imageUrl = item.imagen_url || itemDetails.imagen || itemDetails.foto || itemDetails.img || itemDetails.producto?.imagen_url || itemDetails.producto?.imagen || itemDetails.producto?.foto;
          const notes = itemDetails.notas || itemDetails.observaciones;
          const description = itemDetails.descripcion || itemDetails.producto?.descripcion;
          return (
            <div key={`${order.id}-${index}`} className="flex min-w-0 items-center gap-2 px-3 py-2 text-sm">
              {imageUrl ? <img src={imageUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-contain" /> : null}
              <div className="min-w-0 flex-1">
                <p className="break-words text-slate-800"><strong className="mr-1 text-slate-950">{item.cantidad || 1}×</strong>{item.nombre || 'Producto'}</p>
                {description ? <p className="mt-0.5 break-words text-xs text-slate-600">{description}</p> : null}
                {notes ? <p className="mt-0.5 break-words rounded bg-yellow-100 px-2 py-1 text-xs font-semibold text-amber-950">Nota: {notes}</p> : null}
              </div>
              <span className="shrink-0 font-semibold text-slate-900">{new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(Number(item.precio || 0) * Number(item.cantidad || 1))}</span>
            </div>
          );
        }) : <p className="px-3 py-2 text-sm text-slate-600">Sin productos cargados</p>}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {order.origen === 'whatsapp' ? <span className="font-semibold text-green-700">Origen: WhatsApp</span> : null}
        <span>Subtotal: {new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(Number(order.subtotal || 0))}</span>
        <span>Pago: {order.metodo_pago === 'efectivo' ? 'Efectivo' : 'Transferencia'}</span>
        <span>Envío: {new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(Number(order.costo_envio || 0))}</span>
        {order.metodo_pago === 'efectivo' && order.paga_con ? <span>Paga con: {new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(Number(order.paga_con))}</span> : null}
        {order.metodo_pago === 'efectivo' && order.paga_con ? <span>Cambio: {new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(Math.max(0, Number(order.paga_con) - order.total))}</span> : null}
        {order.estado === 'en_camino' ? <span>Repartidor: {getAssignedDriverName(order)}</span> : null}
      </div>

      {order.estado === 'en_preparacion' ? (
        <label className="block text-xs font-semibold text-slate-700">
          Asignar repartidor
          <select
            value={selectedDriver}
            onChange={(event) => {
              const value = event.target.value;
              setAssignDriverSelection((previous) => ({ ...previous, [order.id]: value }));
              if (value) void handleAssignAndSend(order, value);
            }}
            className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="">Seleccionar repartidor</option>
            {repartidores.map((driver) => <option key={driver.id} value={driver.id}>{driver.nombre}</option>)}
          </select>
        </label>
      ) : null}

      {order.estado === 'pendiente' || order.estado === 'en_preparacion' ? (
        <button
          type="button"
          onClick={() => {
            if (window.confirm(`¿Cancelar el pedido de ${order.cliente_nombre}?`)) {
              void handleAdvanceStatus(order, 'cancelado');
            }
          }}
          className="min-h-10 rounded-lg border border-red-600 bg-white px-3 py-1.5 text-sm font-bold text-red-700 hover:bg-red-50"
        >
          Cancelar pedido
        </button>
      ) : null}
      {showRestore ? (
        <button
          type="button"
          onClick={() => void handleAdvanceStatus(order, 'en_preparacion')}
          className="min-h-10 rounded-lg border border-slate-400 bg-white px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          Restaurar a cocina
        </button>
      ) : null}
    </div>
  );
}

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
  focusNewOrdersSignal = 0,
}: KanbanOrdersProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [dateFilter, setDateFilter] = useState<'hoy' | 'todos'>('hoy');
  const [search, setSearch] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (focusNewOrdersSignal > 0) {
      setDateFilter('todos');
      setSearch('');
      setStatusFilter('nuevos');
      setExpandedOrderId(null);
    }
  }, [focusNewOrdersSignal]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return [...orders]
      .filter((order) => dateFilter === 'todos' || isToday(order.created_at))
      .filter((order) => filterOrdersByStatus(order, statusFilter))
      .filter((order) => !query || order.cliente_nombre.toLocaleLowerCase().includes(query) || order.id.toLocaleLowerCase().includes(query))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }, [dateFilter, orders, search, statusFilter]);

  const columns = [
    { key: 'pendiente', label: 'Nuevos', orders: filteredOrders.filter((order) => order.estado === 'pendiente'), tone: 'border-orange-600 bg-orange-600' },
    { key: 'en_preparacion', label: 'En Cocina', orders: filteredOrders.filter((order) => order.estado === 'en_preparacion'), tone: 'border-orange-800 bg-orange-800' },
    { key: 'en_camino', label: 'En Camino', orders: filteredOrders.filter((order) => order.estado === 'en_camino'), tone: 'border-blue-700 bg-blue-700' },
    { key: 'completado', label: 'Completados', orders: filteredOrders.filter((order) => order.estado === 'completado' || order.estado === 'entregado'), tone: 'border-green-700 bg-green-700' },
    ...(filteredOrders.some((order) => order.estado === 'cancelado')
      ? [{ key: 'cancelado', label: 'Cancelados', orders: filteredOrders.filter((order) => order.estado === 'cancelado'), tone: 'border-red-700 bg-red-700' }]
      : []),
  ];

  const runPrimaryAction = (order: Pedido) => {
    const action = getNextAction(order);
    if (!action) return;
    if (action.next) {
      void handleAdvanceStatus(order, action.next);
    } else {
      void handleQuickAssign(order);
    }
  };

  const renderOrderContents = (order: Pedido, compact = false) => {
    const status = statusStyles[order.estado];
    const createdTime = new Date(order.created_at).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

    return (
      <span className={compact ? 'grid min-w-0 grid-cols-[2.4rem_minmax(0,1fr)_auto] grid-rows-2 items-center gap-x-1 gap-y-1 px-2 py-2 text-left' : 'flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 px-3 py-3 text-left'}>
          <span className={`shrink-0 text-[10px] font-bold text-slate-600 sm:text-xs ${compact ? 'col-start-1 row-start-1' : ''}`}>#{order.id.slice(0, 5)}</span>
          <span className={`min-w-0 truncate font-bold text-slate-950 ${compact ? 'col-start-2 row-start-1 text-xs' : 'flex-1 basis-24 text-sm'}`}>{order.cliente_nombre}</span>
          <span className={`shrink-0 font-extrabold text-black ${compact ? 'col-start-3 row-start-1 text-[11px]' : 'text-sm'}`}>{formatCurrency(order.total)}</span>
          <span data-order-status-badge className={`shrink-0 rounded-full px-1.5 py-1 text-center font-extrabold leading-none text-white ${compact ? 'col-span-2 col-start-1 row-start-2 max-w-[5.2rem] text-[9px] sm:text-[10px]' : 'text-[10px]' } ${status.badge}`}>{status.label}</span>
          <span className={`flex shrink-0 items-center gap-0.5 text-[10px] font-medium text-slate-600 ${compact ? 'col-start-3 row-start-2 justify-end' : ''}`}><Clock3 className="h-3 w-3" />{createdTime}{compact ? <ChevronDown className={`ml-0.5 h-3 w-3 transition ${expandedOrderId === order.id ? 'rotate-180' : ''}`} /> : null}</span>
          {!compact ? <span className="ml-auto shrink-0 text-xs text-slate-500">{getTimeElapsed(order.created_at)}</span> : null}
      </span>
    );
  };

  const renderDetails = (order: Pedido) => (
    <OrderDetails
      order={order}
      repartidores={repartidores}
      selectedDriver={order.repartidor_id || assignDriverSelection[order.id] || ''}
      getAssignedDriverName={getAssignedDriverName}
      handleAdvanceStatus={handleAdvanceStatus}
      handleAssignAndSend={handleAssignAndSend}
      setAssignDriverSelection={setAssignDriverSelection}
      showRestore={statusFilter === 'historial' && (order.estado === 'completado' || order.estado === 'entregado')}
    />
  );

  const renderPrimaryAction = (order: Pedido, compact = false) => {
    const action = getNextAction(order);
    if (!action) return null;
    return (
      <button
        type="button"
        data-primary-action
        data-compact-action={compact ? '' : undefined}
        onClick={() => runPrimaryAction(order)}
        className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-extrabold text-white transition ${action.tone} ${compact ? 'h-11 w-11 min-h-0 p-0' : 'w-full sm:text-sm'}`}
        aria-label={`${action.label}: ${order.cliente_nombre}`}
        title={action.label}
      >
        <action.icon className="h-4 w-4 shrink-0" />
        {!compact ? action.label : null}
      </button>
    );
  };

  return (
    <div className="space-y-3">
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex shrink-0 rounded-xl bg-slate-100 p-1">
            {(['hoy', 'todos'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setDateFilter(filter)}
                className={`min-h-10 rounded-lg px-3 text-sm font-bold ${dateFilter === filter ? 'bg-slate-700 text-white' : 'text-slate-600 hover:bg-white'}`}
              >
                {filter === 'hoy' ? 'Hoy' : 'Todos'}
              </button>
            ))}
          </div>
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nombre o N° de pedido"
              aria-label="Buscar pedidos por nombre o número"
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {statusFilters.map((filter) => {
            const count = orders.filter((order) => filterOrdersByStatus(order, filter.key)).length;
            const active = statusFilter === filter.key;
            const style = filter.key === 'nuevos' ? 'bg-orange-600' : filter.key === 'cocina' ? 'bg-orange-800' : filter.key === 'camino' ? 'bg-blue-700' : filter.key === 'completados' ? 'bg-green-700' : filter.key === 'cancelados' ? 'bg-red-700' : filter.key === 'historial' ? 'bg-slate-600' : 'bg-slate-700';
            return (
              <button
                key={filter.key}
                type="button"
                onClick={() => setStatusFilter(filter.key)}
                className={`min-h-9 rounded-full px-3 py-1.5 text-xs font-bold transition ${active ? `${style} text-white` : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
              >
                {filter.label}<span className={`ml-1.5 ${active ? 'text-white' : 'text-slate-500'}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between px-1 text-sm text-slate-700">
        <span className="font-semibold">{filteredOrders.length} {filteredOrders.length === 1 ? 'pedido' : 'pedidos'}</span>
        {dateFilter === 'hoy' ? <span className="text-xs text-slate-500">Mostrando pedidos de hoy</span> : null}
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
          No hay pedidos que coincidan con estos filtros.
        </div>
      ) : null}

      <div className="space-y-1.5 lg:hidden">
        <AnimatePresence initial={false}>
          {filteredOrders.map((order) => {
            const status = statusStyles[order.estado];
            const isExpanded = expandedOrderId === order.id;
            return (
              <motion.article
                key={order.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className={`overflow-hidden rounded-xl border border-l-[6px] shadow-sm ${status.card} ${order.estado === 'pendiente' ? 'ring-2 ring-orange-400/40' : ''}`}
              >
                <div className={`grid min-w-0 items-center ${getNextAction(order) ? 'grid-cols-[minmax(0,1fr)_2.75rem]' : 'grid-cols-1'}`}>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                    className="min-h-0 min-w-0 text-left"
                  >
                    {renderOrderContents(order, true)}
                  </button>
                  {getNextAction(order) ? <div className="flex h-full items-center justify-center border-l border-slate-200/80">{renderPrimaryAction(order, true)}</div> : null}
                </div>
                {isExpanded ? renderDetails(order) : null}
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>

      {filteredOrders.length > 0 ? (
        <div className="hidden items-start gap-3 lg:grid lg:grid-cols-2 xl:grid-cols-4">
          {columns.map((column) => (
            <section key={column.key} className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm">
              <header className={`flex items-center justify-between px-3 py-3 text-sm font-extrabold text-white ${column.tone}`}>
                <h3>{column.label}</h3>
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs text-white">{column.orders.length}</span>
              </header>
              <div className="space-y-2 p-2">
                {column.orders.length ? column.orders.map((order) => {
                  const action = getNextAction(order);
                  return (
                    <article key={order.id} data-order-card className={`overflow-hidden rounded-xl border border-l-[6px] shadow-sm ${statusStyles[order.estado].card} ${order.estado === 'pendiente' ? 'ring-2 ring-orange-400/40' : ''}`}>
                      {renderOrderContents(order)}
                      {action ? <div className="px-3 pb-3">{renderPrimaryAction(order)}</div> : null}
                      {renderDetails(order)}
                      {order.estado === 'completado' || order.estado === 'entregado' ? (
                        <div className="flex items-center gap-2 px-3 pb-3 text-sm font-bold text-green-800"><CheckCircle2 className="h-4 w-4" />Pedido entregado</div>
                      ) : null}
                    </article>
                  );
                }) : <p className="rounded-lg bg-white px-3 py-4 text-center text-xs text-slate-500">Sin pedidos</p>}
              </div>
            </section>
          ))}
        </div>
      ) : null}
    </div>
  );
}
