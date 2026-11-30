import { describe, expect, test } from "@jest/globals";
import { transpile } from "../src/transpiler/index.js";

const py = (source) => transpile(source).code;
const expected = (...lines) => `${lines.join("\n")}\n`;

describe("cadenas y concatenación", () => {
    test("concatenación con +", () => {
        expect(
            py('const nombre = "Ana";\nconsole.log("Hola " + nombre);')
        ).toBe(
            expected(
                'nombre = "Ana"',
                'print("Hola " + nombre)'
            )
        );
    });

    test("template literal con variable", () => {
        expect(py('console.log(`Hola ${nombre}`);')).toBe(
            expected('print(f"Hola {nombre}")')
        );
    });

    test("template literal con expresión", () => {
        expect(py('console.log(`Suma: ${1 + 2}`);')).toBe(
            expected('print(f"Suma: {1 + 2}")')
        );
    });

    test("template literal sin interpolación", () => {
        expect(py("console.log(`Hola`);")).toBe(expected('print("Hola")'));
    });

    test("llaves literales dentro de template", () => {
        expect(py('console.log(`Llaves { ${nombre} }`);')).toBe(
            expected('print(f"Llaves {{ {nombre} }}")')
        );
    });

    test("template multilínea", () => {
        expect(py("console.log(`Hola\nmundo`);")).toBe(
            expected('print("Hola\\nmundo")')
        );
    });

    test("interpolación escapada", () => {
        expect(py("console.log(`\\${nombre}`);")).toBe(
            expected('print("${nombre}")')
        );
    });

    test("asignación de template", () => {
        expect(py("const mensaje = `Hola ${nombre}!`;")).toBe(
            expected('mensaje = f"Hola {nombre}!"')
        );
    });

    test("template con operación anidada", () => {
        expect(py("console.log(`Resultado: ${1 + 2 * 3}`);")).toBe(
            expected('print(f"Resultado: {1 + 2 * 3}")')
        );
    });
});
