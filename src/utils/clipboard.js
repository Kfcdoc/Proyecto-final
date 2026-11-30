/**
 * Copia texto al portapapeles. Usa la API moderna cuando está disponible y,
 * si falla o no existe (contextos no seguros), recurre a un textarea temporal.
 */
export async function copiarTexto(texto) {
    if (!texto) {
        throw new Error("No hay código para copiar.");
    }

    if (navigator.clipboard?.writeText) {
        try {
            await navigator.clipboard.writeText(texto);
            return;
        } catch {
            // Se intenta el fallback clásico antes de rendirse.
        }
    }

    const textarea = document.createElement("textarea");
    textarea.value = texto;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";

    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, texto.length);

    let copiado;

    try {
        copiado = document.execCommand("copy");
    } finally {
        document.body.removeChild(textarea);
    }

    if (!copiado) {
        throw new Error(
            "No se pudo copiar el código. Selecciónalo y cópialo manualmente."
        );
    }
}
