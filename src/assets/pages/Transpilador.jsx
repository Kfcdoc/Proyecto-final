import { useContext, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import Contexto from "../../context/Contexto";
import Alertas from "../../components/Alertas";
import BotonAccion from "../../components/BotonAccion";
import useAlertas from "../../components/useAlertas";
import { MAX_INPUT_LENGTH, transpile } from "../../transpiler/index.js";
import { copiarTexto } from "../../utils/clipboard";
import "../../styles/transpilador.css";

const EJEMPLO = 'console.log("Hola mundo");';

const Transpilador = () => {
    const { usuario, cerrar_sesion } = useContext(Contexto);
    const navegar = useNavigate();
    const areaEntrada = useRef(null);
    const [entrada, setEntrada] = useState("");
    const [salida, setSalida] = useState("");
    const [copiado, setCopiado] = useState(false);
    const { alertas, notificar, cerrar, limpiar } = useAlertas();

    const nombreUsuario =
        typeof usuario === "string"
            ? usuario
            : usuario?.nombre || usuario?.usuario || usuario?.email;

    const puedeTranspilar = entrada.trim().length > 0;
    const puedeCopiar = salida.length > 0;

    const handleEntradaChange = (event) => {
        setEntrada(event.target.value);
        setSalida("");
        setCopiado(false);
    };

    const handleTranspilar = () => {
        limpiar();

        if (!puedeTranspilar) {
            notificar(
                "warning",
                "Escribe código JavaScript antes de transpilar.",
                "Campo vacío"
            );
            return;
        }

        try {
            const resultado = transpile(entrada);
            setSalida(resultado.code);
            setCopiado(false);
            notificar(
                "success",
                "El código se tradujo a Python correctamente.",
                "Transpilación completada"
            );
        } catch (error) {
            setSalida("");
            setCopiado(false);

            if (error.code === "EMPTY") {
                notificar("warning", error.message, "Campo vacío");
                return;
            }

            const titulo =
                error.code === "UNSUPPORTED"
                    ? "Construcción no soportada"
                    : error.code === "LIMIT"
                      ? "Límite excedido"
                      : "Error de sintaxis";

            notificar("error", error.message, titulo);
        }
    };

    const handleLimpiar = () => {
        setEntrada("");
        setSalida("");
        setCopiado(false);
        limpiar();
        areaEntrada.current?.focus();
    };

    const handleCopiar = async () => {
        try {
            await copiarTexto(salida);
            setCopiado(true);
            notificar(
                "success",
                "El código Python está en el portapapeles.",
                "Copiado"
            );
        } catch (error) {
            notificar(
                "error",
                error.message || "No se pudo copiar el código.",
                "Error al copiar"
            );
        }
    };

    const handleCerrarSesion = () => {
        Swal.fire({
            title: "¿Cerrar sesión?",
            text: "Se cerrará tu sesión actual.",
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Sí, cerrar sesión",
            cancelButtonText: "Cancelar",
            confirmButtonColor: "#249b91",
            cancelButtonColor: "#6c757d",
        }).then((resultado) => {
            if (resultado.isConfirmed) {
                cerrar_sesion();
                navegar("/login", { replace: true });
            }
        });
    };

    return (
        <div className="transpilador-page">
            <div className="container-xxl">
                <header className="card transpilador-header border-0 rounded-4 p-4 mb-4">
                    <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
                        <div>
                            <span className="badge text-bg-light border mb-2">
                                Herramienta
                            </span>
                            <h1 className="h3 fw-bold mb-1">
                                Transpilador JavaScript → Python
                            </h1>
                            <p className="text-muted small mb-0">
                                Convierte código JavaScript en Python sin
                                ejecutarlo.
                                {nombreUsuario
                                    ? ` Sesión de ${nombreUsuario}.`
                                    : ""}
                            </p>
                        </div>
                        <div className="d-flex flex-wrap gap-2">
                            <NavLink
                                to="/"
                                className="btn btn-outline-secondary btn-sm px-3"
                            >
                                Inicio
                            </NavLink>
                            <BotonAccion
                                variante="outline-danger"
                                className="btn-sm px-3"
                                onClick={handleCerrarSesion}
                            >
                                Cerrar sesión
                            </BotonAccion>
                        </div>
                    </div>
                </header>

                <Alertas alertas={alertas} onCerrar={cerrar} />

                <div className="row g-4">
                    <div className="col-12 col-lg-6">
                        <section className="card code-panel border-0 rounded-4 h-100">
                            <div className="panel-head d-flex align-items-center justify-content-between gap-2">
                                <div className="d-flex align-items-center gap-2">
                                    <span className="panel-badge panel-badge-js">
                                        JS
                                    </span>
                                    <label
                                        htmlFor="codigo-js"
                                        className="fw-semibold mb-0"
                                    >
                                        JavaScript
                                    </label>
                                </div>
                                <span className="small text-muted">
                                    {entrada.length.toLocaleString("es-MX")} /{" "}
                                    {MAX_INPUT_LENGTH.toLocaleString("es-MX")}
                                </span>
                            </div>
                            <textarea
                                id="codigo-js"
                                ref={areaEntrada}
                                className="code-textarea"
                                value={entrada}
                                onChange={handleEntradaChange}
                                maxLength={MAX_INPUT_LENGTH}
                                placeholder={EJEMPLO}
                                spellCheck={false}
                                autoCapitalize="off"
                                autoCorrect="off"
                                wrap="off"
                                aria-describedby="ayuda-js"
                            />
                            <p
                                id="ayuda-js"
                                className="panel-foot small text-muted mb-0"
                            >
                                Escribe JavaScript. El código no se ejecuta en
                                el navegador.
                            </p>
                        </section>
                    </div>

                    <div className="col-12 col-lg-6">
                        <section className="card code-panel border-0 rounded-4 h-100">
                            <div className="panel-head d-flex align-items-center justify-content-between gap-2">
                                <div className="d-flex align-items-center gap-2">
                                    <span className="panel-badge panel-badge-py">
                                        PY
                                    </span>
                                    <label
                                        htmlFor="codigo-python"
                                        className="fw-semibold mb-0"
                                    >
                                        Python
                                    </label>
                                </div>
                                <span className="small text-muted">
                                    {puedeCopiar
                                        ? "Resultado listo"
                                        : "Sin resultado"}
                                </span>
                            </div>
                            <textarea
                                id="codigo-python"
                                className="code-textarea code-output"
                                value={salida}
                                readOnly
                                placeholder="El código Python equivalente aparecerá aquí..."
                                spellCheck={false}
                                wrap="off"
                                aria-describedby="ayuda-python"
                            />
                            <p
                                id="ayuda-python"
                                className="panel-foot small text-muted mb-0"
                            >
                                Salida generada. Puedes copiarla y revisarla.
                            </p>
                        </section>
                    </div>
                </div>

                <div className="d-flex flex-wrap gap-2 mt-4">
                    <BotonAccion
                        className="px-4"
                        onClick={handleTranspilar}
                    >
                        Transpilar
                    </BotonAccion>
                    <BotonAccion
                        variante="outline-secondary"
                        className="px-4"
                        onClick={handleLimpiar}
                        disabled={!entrada && !salida}
                    >
                        Limpiar
                    </BotonAccion>
                    <BotonAccion
                        variante="outline-primary"
                        className="px-4"
                        onClick={handleCopiar}
                        disabled={!puedeCopiar}
                    >
                        {copiado ? "¡Copiado!" : "Copiar código resultante"}
                    </BotonAccion>
                </div>

                <p className="small text-muted mt-3 mb-0">
                    Admite impresiones, variables, funciones, condicionales,
                    switch, ciclos, arrays, objetos, templates, operadores y
                    try/catch. La validación indica la línea del error.
                </p>
            </div>
        </div>
    );
};

export default Transpilador;
