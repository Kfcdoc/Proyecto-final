import { describe, expect, test } from "@jest/globals";
import { transpile } from "../src/transpiler/index.js";

const py = (source) => transpile(source).code;
const expected = (...lines) => `${lines.join("\n")}\n`;

describe("funciones", () => {
    test("declaración sin argumentos", () => {
        expect(
            py('function saludar() {\n  console.log("Hola");\n}')
        ).toBe(
            expected("def saludar():", '    print("Hola")')
        );
    });

    test("declaración con argumentos", () => {
        expect(
            py(
                'function saludar(nombre) {\n  console.log("Hola " + nombre);\n}'
            )
        ).toBe(
            expected(
                "def saludar(nombre):",
                '    print("Hola " + nombre)'
            )
        );
    });

    test("función con return", () => {
        expect(py("function sumar(a, b) {\n  return a + b;\n}")).toBe(
            expected("def sumar(a, b):", "    return a + b")
        );
    });

    test("función sin return", () => {
        expect(
            py('function avisar() {\n  console.log("Listo");\n}')
        ).toBe(expected("def avisar():", '    print("Listo")'));
    });

    test("return sin valor", () => {
        expect(py("function nada() {\n  return;\n}")).toBe(
            expected("def nada():", "    return")
        );
    });

    test("función vacía", () => {
        expect(py("function vacia() {}")).toBe(
            expected("def vacia():", "    pass")
        );
    });

    test("arrow function de expresión", () => {
        expect(py("const doble = (x) => x * 2;")).toBe(
            expected("def doble(x):", "    return x * 2")
        );
    });

    test("arrow function de un parámetro", () => {
        expect(py("const incrementar = x => x + 1;")).toBe(
            expected("def incrementar(x):", "    return x + 1")
        );
    });

    test("arrow function con bloque", () => {
        expect(py("const cuadrado = (n) => {\n  return n * n;\n};")).toBe(
            expected("def cuadrado(n):", "    return n * n")
        );
    });

    test("funciones mixtas que se llaman entre sí", () => {
        expect(
            py(
                [
                    "function cuadrado(n) {",
                    "  return n * n;",
                    "}",
                    "function sumaCuadrados(a, b) {",
                    "  return cuadrado(a) + cuadrado(b);",
                    "}",
                    "console.log(sumaCuadrados(2, 3));",
                ].join("\n")
            )
        ).toBe(
            expected(
                "def cuadrado(n):",
                "    return n * n",
                "def sumaCuadrados(a, b):",
                "    return cuadrado(a) + cuadrado(b)",
                "print(sumaCuadrados(2, 3))"
            )
        );
    });

    test("función con condicional anidado", () => {
        expect(
            py(
                [
                    "function clasificar(edad) {",
                    "  if (edad >= 18) {",
                    '    return "mayor";',
                    "  }",
                    '  return "menor";',
                    "}",
                ].join("\n")
            )
        ).toBe(
            expected(
                "def clasificar(edad):",
                "    if edad >= 18:",
                '        return "mayor"',
                '    return "menor"'
            )
        );
    });
});
