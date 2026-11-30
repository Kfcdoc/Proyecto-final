import { describe, expect, test } from "@jest/globals";
import { transpile } from "../src/transpiler/index.js";

const py = (source) => transpile(source).code;
const expected = (...lines) => `${lines.join("\n")}\n`;

describe("variables y tipos", () => {
    test("let, const y var", () => {
        expect(
            py(
                [
                    'let nombre = "Ana";',
                    "const edad = 30;",
                    "var activo = true;",
                ].join("\n")
            )
        ).toBe(
            expected(
                'nombre = "Ana"',
                "edad = 30",
                "activo = True"
            )
        );
    });

    test("variable sin inicializar", () => {
        expect(py("let vacio;")).toBe(expected("vacio = None"));
    });

    test("null y undefined", () => {
        expect(py("let nulo = null;\nlet indefinido = undefined;")).toBe(
            expected("nulo = None", "indefinido = None")
        );
    });

    test("booleanos", () => {
        expect(py("let si = true;\nlet no = false;")).toBe(
            expected("si = True", "no = False")
        );
    });

    test("cadenas y números", () => {
        expect(py("let texto = 'hola';\nlet pi = 3.14;")).toBe(
            expected("texto = 'hola'", "pi = 3.14")
        );
    });

    test("declaración múltiple", () => {
        expect(py("let a = 1, b = 2;")).toBe(expected("a = 1", "b = 2"));
    });

    test("reasignación y operadores compuestos", () => {
        expect(py("let x = 1;\nx = 5;\nx += 2;")).toBe(
            expected("x = 1", "x = 5", "x += 2")
        );
    });
});
