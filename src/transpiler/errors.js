/**
 * Error controlado del transpilador. Siempre incluye la línea para que la
 * interfaz pueda señalar exactamente dónde está el problema.
 */
export class TranspileError extends Error {
    constructor(message, { line = 1, column = 1, code = "SYNTAX" } = {}) {
        super(`Línea ${line}: ${message}`);
        this.name = "TranspileError";
        this.detail = message;
        this.line = line;
        this.column = column;
        this.code = code;
    }
}
