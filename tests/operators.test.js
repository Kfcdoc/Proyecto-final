import { describe, expect, test } from "@jest/globals";
import { transpile } from "../src/transpiler/index.js";

const py = (source) => transpile(source).code;
const expected = (...lines) => `${lines.join("\n")}\n`;

describe("operadores y comentarios", () => {
    test("&&, || y !", () => {
        expect(
            py(
                [
                    "if (a && b || c) {",
                    '  console.log("ok");',
                    "}",
                    "if (!activo) {",
                    '  console.log("no");',
                    "}",
                ].join("\n")
            )
        ).toBe(
            expected(
                "if a and b or c:",
                '    print("ok")',
                "if not activo:",
                '    print("no")'
            )
        );
    });

    test("agrupación lógica", () => {
        expect(py("if ((a || b) && c) {}")).toBe(
            expected("if (a or b) and c:", "    pass")
        );
    });

    test("negación de una expresión", () => {
        expect(py("if (!(a && b)) {}")).toBe(
            expected("if not (a and b):", "    pass")
        );
    });

    test("igualdad estricta y no estricta", () => {
        expect(
            py(
                [
                    "if (a === b) {}",
                    "if (a !== b) {}",
                    "if (a == b) {}",
                    "if (a != b) {}",
                ].join("\n")
            )
        ).toBe(
            expected(
                "if a == b:",
                "    pass",
                "if a != b:",
                "    pass",
                "if a == b:",
                "    pass",
                "if a != b:",
                "    pass"
            )
        );
    });

    test("++ y -- como sentencia", () => {
        expect(py("let x = 1;\nx++;\nx--;")).toBe(
            expected("x = 1", "x += 1", "x -= 1")
        );
    });

    test("operadores compuestos", () => {
        expect(py("x += 1;\nx -= 2;\nx *= 3;\nx /= 4;\nx %= 5;")).toBe(
            expected(
                "x += 1",
                "x -= 2",
                "x *= 3",
                "x /= 4",
                "x %= 5"
            )
        );
    });

    test("precedencia aritmética", () => {
        expect(py("console.log((1 + 2) * 3);")).toBe(
            expected("print((1 + 2) * 3)")
        );
        expect(py("console.log(1 + 2 * 3);")).toBe(
            expected("print(1 + 2 * 3)")
        );
    });

    test("módulo y potencia", () => {
        expect(py("console.log(10 % 3);\nconsole.log(2 ** 3);")).toBe(
            expected("print(10 % 3)", "print(2 ** 3)")
        );
    });

    test("operadores bit a bit", () => {
        expect(py("console.log(a & b | c);")).toBe(
            expected("print(a & b | c)")
        );
    });

    test("ternario anidado", () => {
        expect(py("let x = a ? b : c ? d : e;")).toBe(
            expected("x = b if a else d if c else e")
        );
    });

    test("comentarios de línea y bloque", () => {
        expect(
            py(
                [
                    "// saludo",
                    'console.log("Hola"); // fin',
                    "/* bloque",
                    "   de comentarios */",
                ].join("\n")
            )
        ).toBe(
            expected(
                "# saludo",
                'print("Hola")',
                "# fin",
                "# bloque",
                "# de comentarios"
            )
        );
    });

    test("comentario dentro de un bloque", () => {
        expect(
            py("if (activo) {\n  // dentro\n  console.log(1);\n}")
        ).toBe(
            expected(
                "if activo:",
                "    # dentro",
                "    print(1)"
            )
        );
    });
});
