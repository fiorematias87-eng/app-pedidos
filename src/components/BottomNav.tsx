type Props = {
  active: string
  onChange: (tab: string) => void
}

export default function BottomNav({ active, onChange }: Props) {
  const items = [
    { id: 'inicio', label: 'Inicio', icon: '🏠' },
    { id: 'pedidos', label: 'Pedidos', icon: '🧾' },
    { id: 'productos', label: 'Productos', icon: '🍔' },
    { id: 'ventas', label: 'Ventas', icon: '💰' },
    { id: 'mas', label: 'Más', icon: '⋯' },
  ]
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.08)] md:hidden pb-[env(safe-area-inset-bottom)]">
      <div className="flex justify-around py-2">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onChange(item.id)}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg min-w-[60px] ${active === item.id ? 'text-green-600 font-bold' : 'text-gray-500'}`}
          >
            <span className="text-[22px] leading-none">{item.icon}</span>
            <span className="text-[11px]">{item.label}</span>
            {active === item.id && <span className="w-6 h-1 bg-green-600 rounded-full mt-0.5" />}
          </button>
        ))}
      </div>
    </nav>
  )
}
