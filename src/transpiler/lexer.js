import { TranspileError } from "./errors.js";

/**
 * Palabras reservadas de JavaScript. Se separan de los identificadores para
 * que el parser pueda reconocer sentencias y expresiones sin ambigüedad.
 */
const KEYWORDS = new Set([
    "let",
    "const",
    "var",
    "function",
    "return",
    "if",
    "else",
    "switch",
    "case",
    "default",
    "break",
    "continue",
    "for",
    "while",
    "do",
    "try",
    "catch",
    "finally",
    "throw",
    "new",
    "true",
    "false",
    "null",
    "undefined",
    "of",
    "in",
    "typeof",
    "instanceof",
    "class",
    "async",
    "await",
    "yield",
    "import",
    "export",
    "delete",
    "void",
    "debugger",
    "with",
    "this",
    "super",
    "extends",
    "static",
    "get",
    "set",
]);

/**
 * Reglas del lexer, en orden de prioridad.
 *
 * - `comment`: comentarios de línea y de bloque; se conservan para convertirlos
 *   en comentarios de Python.
 * - `template`: template literal completo. La regex acepta escapes y saltos de
 *   línea, pero no plantillas anidadas dentro de `${...}`.
 * - `string`: cadenas simples o dobles con escapes.
 * - `number`: decimales, hexadecimales, binarios, octales y notación científica.
 * - `identifier`: nombres de variables/funciones (incluye `$` de JavaScript).
 * - `operator`: operadores de mayor a menor longitud para no partir `===` en `=` y `==`.
 * - `punct`: llaves, paréntesis, corchetes, comas, punto y coma y punto.
 */
const RULES = [
    { type: "comment", regex: /\/\/[^\n]*/y },
    { type: "comment", regex: /\/\*[\s\S]*?\*\//y },
    { type: "template", regex: /`(?:\\[\s\S]|[^\\`])*`/y },
    {
        type: "string",
        regex: /"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/y,
    },
    {
        type: "number",
        regex: /0[xX][0-9a-fA-F]+|0[bB][01]+|0[oO][0-7]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/y,
    },
    { type: "identifier", regex: /[A-Za-z_$][\w$]*/y },
    {
        type: "operator",
        regex: /===|!==|>>>|<<=|>>=|\*\*=|=>|==|!=|<=|>=|&&|\|\||\+\+|--|\+=|-=|\*=|\/=|%=|\*\*|<<|>>|\?\?|\?\.|\.\.\.|[+\-*/%<>=!&|^~?:]/y,
    },
    { type: "punct", regex: /[{}()[\],;.]/y },
];

const WHITESPACE = /\s+/y;

/**
 * Recorre el código fuente y devuelve una lista de tokens con línea y columna.
 * No interpreta el código: solo lo clasifica.
 */
export function tokenize(source, { line = 1, column = 1 } = {}) {
    const tokens = [];
    let index = 0;
    let currentLine = line;
    let lineStart = 0;
    let currentColumn = column;

    const advance = (raw) => {
        const start = index;
        index += raw.length;

        for (let i = 0; i < raw.length; i += 1) {
            if (raw[i] === "\n") {
                currentLine += 1;
                lineStart = start + i + 1;
            }
        }
    };

    const columnAt = (position) =>
        position === 0 ? currentColumn : position - lineStart + 1;

    while (index < source.length) {
        WHITESPACE.lastIndex = index;
        const whitespace = WHITESPACE.exec(source);

        if (whitespace) {
            advance(whitespace[0]);
            continue;
        }

        let matched = false;

        for (const rule of RULES) {
            rule.regex.lastIndex = index;
            const result = rule.regex.exec(source);

            if (!result || result.index !== index) {
                continue;
            }

            const raw = result[0];
            const startLine = currentLine;
            const startColumn = columnAt(index);
            const value = rule.type === "template" ? raw.slice(1, -1) : raw;
            const type =
                rule.type === "identifier" && KEYWORDS.has(raw)
                    ? "keyword"
                    : rule.type;

            tokens.push({
                type,
                value,
                raw,
                line: startLine,
                column: startColumn,
            });

            advance(raw);
            matched = true;
            break;
        }

        if (!matched) {
            const character = source[index];
            const hint =
                character === "`" || character === '"' || character === "'"
                    ? "Cadena sin cerrar"
                    : `Carácter no reconocido: "${character}"`;

            throw new TranspileError(hint, {
                line: currentLine,
                column: columnAt(index),
            });
        }
    }

    tokens.push({
        type: "eof",
        value: "",
        raw: "",
        line: currentLine,
        column: columnAt(index),
    });

    return tokens;
}
