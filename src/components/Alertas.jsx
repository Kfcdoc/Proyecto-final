const TIPOS = {
    success: {
        clase: "alert-success",
        icono: "✓",
        titulo: "Éxito",
    },
    error: {
        clase: "alert-danger",
        icono: "✕",
        titulo: "Error",
    },
    warning: {
        clase: "alert-warning",
        icono: "!",
        titulo: "Advertencia",
    },
    info: {
        clase: "alert-info",
        icono: "i",
        titulo: "Información",
    },
};

/**
 * Pila de alertas propias de la vista. No usa alert() nativo ni ventanas
 * modales: cada alerta vive dentro del DOM y se puede cerrar manualmente.
 */
const Alertas = ({ alertas, onCerrar }) => {
    if (!alertas.length) {
        return null;
    }

    return (
        <div className="alerta-stack" aria-live="polite" aria-atomic="false">
            {alertas.map((alerta) => {
                const config = TIPOS[alerta.tipo] || TIPOS.info;

                return (
                    <div
                        key={alerta.id}
                        className={`alert ${config.clase} alerta-item d-flex align-items-start gap-2 shadow-sm`}
                        role="alert"
                    >
                        <span
                            className="alerta-icono"
                            aria-hidden="true"
                        >
                            {config.icono}
                        </span>
                        <div className="flex-grow-1">
                            <strong className="d-block small">
                                {alerta.titulo || config.titulo}
                            </strong>
                            <span className="small">{alerta.mensaje}</span>
                        </div>
                        <button
                            type="button"
                            className="btn-close ms-1"
                            aria-label="Cerrar alerta"
                            onClick={() => onCerrar(alerta.id)}
                        />
                    </div>
                );
            })}
        </div>
    );
};

export default Alertas;
