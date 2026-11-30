/**
 * Botón reutilizable con variantes de Bootstrap y estados hover/disabled
 * consistentes con el resto de la aplicación.
 */
const BotonAccion = ({
    children,
    variante = "primary",
    className = "",
    ...props
}) => (
    <button
        type="button"
        className={`btn btn-${variante} ${className}`.trim()}
        {...props}
    >
        {children}
    </button>
);

export default BotonAccion;
