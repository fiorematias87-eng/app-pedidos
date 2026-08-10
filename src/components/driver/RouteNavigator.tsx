import React from 'react';

type RouteNavigatorProps = {
  direccion?: string | null;
  entre_calles?: string | null;
};

const RouteNavigator: React.FC<RouteNavigatorProps> = ({ direccion, entre_calles }) => {
    return (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3">
            <h2 className="text-sm font-semibold text-white">Navegación</h2>
            {direccion ? (
                <div className="mt-2 text-sm text-slate-300">
                    <p className="font-semibold">📍 {direccion}</p>
                    {entre_calles ? <p className="text-xs text-slate-400">Entre calles: {entre_calles}</p> : null}
                </div>
            ) : (
                <p className="mt-2 text-xs text-slate-500">Seleccioná un pedido para ver la ruta</p>
            )}
        </div>
    );
};

export default RouteNavigator;