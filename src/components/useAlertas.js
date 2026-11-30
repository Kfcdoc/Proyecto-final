import { useCallback, useEffect, useRef, useState } from "react";

let nextAlertId = 0;

/**
 * Hook de alertas propias. Cada alerta se cierra sola después de `duracion`
 * milisegundos o cuando el usuario pulsa su botón de cierre.
 */
export default function useAlertas(duracion = 4500) {
    const [alertas, setAlertas] = useState([]);
    const timers = useRef(new Map());

    const cerrar = useCallback((id) => {
        const timer = timers.current.get(id);

        if (timer) {
            clearTimeout(timer);
            timers.current.delete(id);
        }

        setAlertas((actuales) => actuales.filter((alerta) => alerta.id !== id));
    }, []);

    const limpiar = useCallback(() => {
        for (const timer of timers.current.values()) {
            clearTimeout(timer);
        }

        timers.current.clear();
        setAlertas([]);
    }, []);

    const notificar = useCallback(
        (tipo, mensaje, titulo = "") => {
            const id = ++nextAlertId;
            const alerta = { id, tipo, mensaje, titulo };

            setAlertas((actuales) => [...actuales.slice(-3), alerta]);

            if (duracion > 0) {
                timers.current.set(
                    id,
                    setTimeout(() => cerrar(id), duracion)
                );
            }

            return id;
        },
        [cerrar, duracion]
    );

    useEffect(() => {
        const pendientes = timers.current;

        return () => {
            for (const timer of pendientes.values()) {
                clearTimeout(timer);
            }
            pendientes.clear();
        };
    }, []);

    return { alertas, notificar, cerrar, limpiar };
}
