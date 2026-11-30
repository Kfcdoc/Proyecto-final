import { describe, expect, test } from "@jest/globals";
import { transpile } from "../src/transpiler/index.js";

const py = (source) => transpile(source).code;
const expected = (...lines) => `${lines.join("\n")}\n`;

describe("impresiones", () => {
    test("cadena literal", () => {
        expect(py('console.log("Hola mundo");')).toBe(
            expected('print("Hola mundo")')
        );
    });

    test("variable", () => {
        expect(py('let nombre = "Ana";\nconsole.log(nombre);')).toBe(
            expected('nombre = "Ana"', "print(nombre)")
        );
    });

    test("número", () => {
        expect(py("console.log(42);")).toBe(expected("print(42)"));
    });

    test("expresión aritmética", () => {
        expect(py("console.log(2 + 3 * 4);")).toBe(
            expected("print(2 + 3 * 4)")
        );
    });

    test("varios argumentos", () => {
        expect(py('console.log("a", 1, true);')).toBe(
            expected('print("a", 1, True)')
        );
    });

    test("console.log sin argumentos", () => {
        expect(py("console.log();")).toBe(expected("print()"));
    });

    test("llamada anidada", () => {
        expect(
            py(
                [
                    "function doble(x) {",
                    "  return x * 2;",
                    "}",
                    "console.log(doble(3));",
                ].join("\n")
            )
        ).toBe(
            expected(
                "def doble(x):",
                "    return x * 2",
                "print(doble(3))"
            )
        );
    });
});
