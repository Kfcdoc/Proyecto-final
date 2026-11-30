import { TranspileError } from "./errors.js";
import { tokenize } from "./lexer.js";
import { parse } from "./parser.js";
import { generate } from "./generator.js";
import {
    assertValid,
    validate,
    MAX_INPUT_LENGTH,
    MAX_LINES,
} from "./validator.js";

/**
 * Orquesta el transpilador completo:
 * validación estructural → tokenización → AST → generación de Python.
 */
export function transpile(source) {
    if (typeof source !== "string" || source.trim() === "") {
        throw new TranspileError(
            "El código está vacío. Escribe algo de JavaScript.",
            { code: "EMPTY" }
        );
    }

    assertValid(source);

    const tokens = tokenize(source);
    const ast = parse(tokens);

    return {
        code: generate(ast),
        warnings: [],
    };
}

export {
    TranspileError,
    tokenize,
    parse,
    generate,
    validate,
    MAX_INPUT_LENGTH,
    MAX_LINES,
};
