import { TranspileError } from "./errors.js";

/** Límites para evitar bloquear la interfaz con entradas enormes. */
export const MAX_INPUT_LENGTH = 50000;
export const MAX_LINES = 2000;

/**
 * Construcciones que el transpilador no sabe traducir. Se buscan sobre una
 * copia del código con cadenas y comentarios enmascarados para no dar falsos
 * positivos.
 */
const UNSUPPORTED_RULES = [
    {
        pattern: /\bclass\s+[A-Za-z_$][\w$]*/g,
        message: "Las clases no están soportadas",
    },
    {
        pattern: /\basync\b/g,
        message: "async/await no está soportado",
    },
    {
        pattern: /\bawait\b/g,
        message: "async/await no está soportado",
    },
    {
        pattern: /\bimport\b/g,
        message: "Los módulos import/export no están soportados",
    },
    {
        pattern: /\bexport\b/g,
        message: "Los módulos import/export no están soportados",
    },
    {
        pattern: /\byield\b/g,
        message: "Los generadores no están soportados",
    },
    {
        pattern: /\bnew\s+(?!Error\b)[A-Za-z_$][\w$]*/g,
        message: "Solo se admite new Error() como construcción con new",
    },
    {
        pattern: />>>/g,
        message: "El operador >>> no está soportado",
    },
    {
        pattern: /\btypeof\b/g,
        message: "El operador typeof no está soportado",
    },
    {
        pattern: /\binstanceof\b/g,
        message: "El operador instanceof no está soportado",
    },
    {
        pattern: /\bdelete\b/g,
        message: "El operador delete no está soportado",
    },
    {
        pattern: /\bvoid\b/g,
        message: "El operador void no está soportado",
    },
    {
        pattern: /\bthis\b/g,
        message: "this no está soportado",
    },
    {
        pattern: /\bsuper\b/g,
        message: "super no está soportado",
    },
    {
        pattern: /\bdebugger\b/g,
        message: "La sentencia debugger no está soportada",
    },
    {
        pattern: /\bwith\b/g,
        message: "La sentencia with no está soportada",
    },
    {
        pattern: /\beval\s*\(/g,
        message: "eval() no está permitido",
    },
    {
        pattern: /\bFunction\s*\(/g,
        message: "El constructor Function no está permitido",
    },
    {
        pattern: /\?\./g,
        message: "El encadenamiento opcional ?. no está soportado",
    },
    {
        pattern: /\?\?/g,
        message: "El operador nullish ?? no está soportado",
    },
    {
        pattern: /\.\.\./g,
        message: "El operador spread/rest no está soportado",
    },
    {
        pattern: /\b(?:let|const|var)\s*[[{]/g,
        message: "La desestructuración no está soportada",
    },
    {
        pattern: /\bconsole\s*\.\s*(?!log\b)[A-Za-z_$][\w$]*/g,
        message: "Solo console.log() está soportado",
    },
    {
        pattern: /\b(?:NaN|Infinity)\b/g,
        message: "NaN e Infinity no están soportados",
    },
    {
        pattern: /(?:^|[=(,:;]|\breturn)\s*\/(?![/*])(?:\\.|[^/\\\n])+\/[gimsuy]*/g,
        message: "Los literales de expresión regular no están soportados",
    },
];

const OPENING = new Set(["{", "(", "["]);
const CLOSING = { "}": "{", ")": "(", "]": "[" };

/**
 * Valida la estructura del código antes de tokenizarlo. Devuelve todos los
 * errores encontrados para que la interfaz pueda mostrarlos con su línea.
 */
export function validate(source) {
    const errors = [];

    if (typeof source !== "string") {
        return {
            valid: false,
            errors: [
                {
                    line: 1,
                    column: 1,
                    message: "El código debe ser texto",
                    code: "TYPE",
                },
            ],
        };
    }

    if (source.length > MAX_INPUT_LENGTH) {
        errors.push({
            line: 1,
            column: 1,
            message: `El código supera el límite de ${MAX_INPUT_LENGTH} caracteres`,
            code: "LIMIT",
        });
    }

    if (source.split("\n").length > MAX_LINES) {
        errors.push({
            line: 1,
            column: 1,
            message: `El código supera el límite de ${MAX_LINES} líneas`,
            code: "LIMIT",
        });
    }

    const { masked, structureErrors } = maskSource(source);
    errors.push(...structureErrors);

    for (const rule of UNSUPPORTED_RULES) {
        rule.pattern.lastIndex = 0;
        let match = rule.pattern.exec(masked);

        while (match) {
            errors.push({
                line: lineOf(masked, match.index),
                column: columnOf(masked, match.index),
                message: rule.message,
                code: "UNSUPPORTED",
            });

            if (match.index === rule.pattern.lastIndex) {
                rule.pattern.lastIndex += 1;
            }

            match = rule.pattern.exec(masked);
        }
    }

    const unique = new Map();

    for (const error of errors) {
        const key = `${error.line}:${error.column}:${error.message}`;
        if (!unique.has(key)) {
            unique.set(key, error);
        }
    }

    const sorted = [...unique.values()].sort(
        (a, b) => a.line - b.line || a.column - b.column
    );

    return { valid: sorted.length === 0, errors: sorted };
}

/**
 * Recorre el código carácter a carácter para comprobar delimitadores y
 * cadenas/comentarios sin cerrar. Al mismo tiempo construye `masked`, una copia
 * del mismo tamaño donde el contenido de cadenas y comentarios son espacios.
 */
function maskSource(source) {
    const masked = source.split("");
    const stack = [];
    const structureErrors = [];
    let state = "normal";
    let quote = "";
    let stringStartLine = 1;
    let commentStartLine = 1;
    let line = 1;
    let index = 0;

    const mask = (position) => {
        if (source[position] !== "\n") {
            masked[position] = " ";
        }
    };

    while (index < source.length) {
        const character = source[index];
        const next = source[index + 1];

        if (state === "normal") {
            if (character === "/" && next === "/") {
                mask(index);
                mask(index + 1);
                index += 2;
                state = "lineComment";
                continue;
            }

            if (character === "/" && next === "*") {
                mask(index);
                mask(index + 1);
                index += 2;
                state = "blockComment";
                commentStartLine = line;
                continue;
            }

            if (character === '"' || character === "'") {
                mask(index);
                stringStartLine = line;
                quote = character;
                state = "string";
                index += 1;
                continue;
            }

            if (character === "`") {
                mask(index);
                stringStartLine = line;
                state = "template";
                index += 1;
                continue;
            }

            if (OPENING.has(character)) {
                stack.push({ character, line });
            } else if (CLOSING[character]) {
                const expected = CLOSING[character];

                if (!stack.length) {
                    structureErrors.push({
                        line,
                        column: columnOf(source, index),
                        message: `Se encontró "${character}" sin abrir`,
                        code: "SYNTAX",
                    });
                } else {
                    const top = stack.pop();

                    if (top.character !== expected) {
                        structureErrors.push({
                            line,
                            column: columnOf(source, index),
                            message: `Se encontró "${character}" pero se esperaba cerrar "${top.character}"`,
                            code: "SYNTAX",
                        });
                    }
                }
            }

            if (character === "\n") {
                line += 1;
            }

            index += 1;
            continue;
        }

        if (state === "lineComment") {
            if (character === "\n") {
                state = "normal";
                line += 1;
            } else {
                mask(index);
            }

            index += 1;
            continue;
        }

        if (state === "blockComment") {
            if (character === "*" && next === "/") {
                mask(index);
                mask(index + 1);
                index += 2;
                state = "normal";
                continue;
            }

            if (character === "\n") {
                line += 1;
            } else {
                mask(index);
            }

            index += 1;
            continue;
        }

        if (state === "string") {
            if (character === "\\") {
                mask(index);

                if (index + 1 < source.length) {
                    mask(index + 1);
                    index += 2;
                } else {
                    index += 1;
                }

                continue;
            }

            if (character === quote) {
                mask(index);
                state = "normal";
                index += 1;
                continue;
            }

            if (character === "\n") {
                structureErrors.push({
                    line: stringStartLine,
                    column: 1,
                    message: "Cadena sin cerrar",
                    code: "SYNTAX",
                });
                state = "normal";
                line += 1;
                index += 1;
                continue;
            }

            mask(index);
            index += 1;
            continue;
        }

        // state === "template"
        if (character === "\\") {
            mask(index);

            if (index + 1 < source.length) {
                mask(index + 1);
                index += 2;
            } else {
                index += 1;
            }

            continue;
        }

        if (character === "`") {
            mask(index);
            state = "normal";
            index += 1;
            continue;
        }

        if (character === "\n") {
            line += 1;
        } else {
            mask(index);
        }

        index += 1;
    }

    if (state === "string" || state === "template") {
        structureErrors.push({
            line: stringStartLine,
            column: 1,
            message: "Cadena sin cerrar",
            code: "SYNTAX",
        });
    }

    if (state === "blockComment") {
        structureErrors.push({
            line: commentStartLine,
            column: 1,
            message: "Comentario sin cerrar",
            code: "SYNTAX",
        });
    }

    for (const opening of stack) {
        structureErrors.push({
            line: opening.line,
            column: 1,
            message: `Falta cerrar "${opening.character}"`,
            code: "SYNTAX",
        });
    }

    return { masked: masked.join(""), structureErrors };
}

function lineOf(text, position) {
    let line = 1;

    for (let index = 0; index < position && index < text.length; index += 1) {
        if (text[index] === "\n") {
            line += 1;
        }
    }

    return line;
}

function columnOf(text, position) {
    const lastNewline = text.lastIndexOf("\n", position - 1);
    return position - lastNewline;
}

/**
 * Lanza el primer error de validación. Se usa desde `transpile()`.
 */
export function assertValid(source) {
    const result = validate(source);

    if (!result.valid) {
        const first = result.errors[0];
        throw new TranspileError(first.message, {
            line: first.line,
            column: first.column,
            code: first.code,
        });
    }

    return result;
}
