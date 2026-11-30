import { describe, expect, test } from "@jest/globals";
import {
    validate,
    transpile,
    MAX_INPUT_LENGTH,
    MAX_LINES,
} from "../src/transpiler/index.js";

describe("validador", () => {
    test("código válido", () => {
        expect(validate('console.log("Hola");')).toEqual({
            valid: true,
            errors: [],
        });
    });

    test("texto vacío es válido para validate", () => {
        expect(validate("")).toEqual({ valid: true, errors: [] });
    });

    test("texto vacío falla al transpilar", () => {
        expect(() => transpile("")).toThrow(/vacío/i);
    });

    test("llaves desbalanceadas", () => {
        const result = validate("if (a) {\n  console.log(1);");
        expect(result.valid).toBe(false);
        expect(result.errors[0].line).toBe(1);
        expect(result.errors[0].message).toMatch(/Falta cerrar/);
    });

    test("paréntesis desbalanceados", () => {
        const result = validate("console.log(1;");
        expect(result.valid).toBe(false);
        expect(result.errors[0].message).toMatch(/Falta cerrar "\("/);
    });

    test("corchetes desbalanceados", () => {
        const result = validate("const a = [1, 2;");
        expect(result.valid).toBe(false);
        expect(result.errors[0].message).toMatch(/Falta cerrar "\["/);
    });

    test("cierre sin apertura", () => {
        const result = validate("console.log(1));");
        expect(result.valid).toBe(false);
        expect(result.errors[0].message).toMatch(/sin abrir/);
    });

    test("delimitador incorrecto", () => {
        const result = validate("const a = (1];");
        expect(result.valid).toBe(false);
        expect(result.errors[0].message).toMatch(/se esperaba cerrar/);
    });

    test("cadena sin cerrar", () => {
        const result = validate('let x = 1;\nconsole.log("x);');
        expect(result.valid).toBe(false);
        expect(result.errors[0].line).toBe(2);
    });

    test("comentario sin cerrar", () => {
        const result = validate("/* hola");
        expect(result.valid).toBe(false);
        expect(result.errors[0].line).toBe(1);
    });

    test("las llaves dentro de cadenas no cuentan", () => {
        expect(validate('console.log("}");')).toEqual({
            valid: true,
            errors: [],
        });
    });

    test("las llaves dentro de comentarios no cuentan", () => {
        expect(validate("// }\nconsole.log(1);")).toEqual({
            valid: true,
            errors: [],
        });
    });

    test("las llaves dentro de templates no cuentan", () => {
        expect(validate("const x = `} ${nombre}`;")).toEqual({
            valid: true,
            errors: [],
        });
    });

    test("palabras no soportadas dentro de cadenas no se marcan", () => {
        expect(validate('console.log("class async await");')).toEqual({
            valid: true,
            errors: [],
        });
    });

    test("palabras no soportadas dentro de comentarios no se marcan", () => {
        expect(validate("// class async await\nconsole.log(1);")).toEqual({
            valid: true,
            errors: [],
        });
    });

    test("new Error está permitido", () => {
        expect(validate('throw new Error("x");')).toEqual({
            valid: true,
            errors: [],
        });
    });

    test("la división no se confunde con regex", () => {
        expect(validate("const x = a / b;")).toEqual({
            valid: true,
            errors: [],
        });
    });

    test("regex literal se detecta", () => {
        const result = validate("const r = /abc/g;");
        expect(result.valid).toBe(false);
        expect(result.errors[0].message).toMatch(/expresión regular/i);
    });

    test("optional chaining se detecta", () => {
        const result = validate("const x = a?.b;");
        expect(result.valid).toBe(false);
        expect(result.errors[0].message).toMatch(/encadenamiento opcional/i);
    });

    test("nullish se detecta", () => {
        const result = validate("const x = a ?? b;");
        expect(result.valid).toBe(false);
        expect(result.errors[0].message).toMatch(/nullish/i);
    });

    test("spread se detecta", () => {
        const result = validate("const x = [...arr];");
        expect(result.valid).toBe(false);
        expect(result.errors[0].message).toMatch(/spread/i);
    });

    test("eval se rechaza", () => {
        const result = validate('eval("x");');
        expect(result.valid).toBe(false);
        expect(result.errors[0].message).toMatch(/eval/i);
    });

    test("límite de caracteres", () => {
        const result = validate("a".repeat(MAX_INPUT_LENGTH + 1));
        expect(result.valid).toBe(false);
        expect(result.errors[0].code).toBe("LIMIT");
    });

    test("límite de líneas", () => {
        const result = validate("a\n".repeat(MAX_LINES + 1));
        expect(result.valid).toBe(false);
        expect(result.errors[0].code).toBe("LIMIT");
    });

    test("varios errores se ordenan por línea", () => {
        const result = validate(
            "if (a) {\nclass X {}\nconsole.log(1;"
        );
        expect(result.valid).toBe(false);
        expect(result.errors.length).toBeGreaterThanOrEqual(2);
        expect(result.errors[0].line).toBeLessThanOrEqual(
            result.errors[result.errors.length - 1].line
        );
    });
});
