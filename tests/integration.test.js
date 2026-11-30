import { describe, expect, test } from "@jest/globals";
import { transpile } from "../src/transpiler/index.js";

const py = (source) => transpile(source).code;
const expected = (...lines) => `${lines.join("\n")}\n`;

describe("integración", () => {
    test("programa completo", () => {
        const source = [
            "// Calcula totales",
            "const productos = [",
            '  { nombre: "Cafe", precio: 5 },',
            '  { nombre: "Te", precio: 3 }',
            "];",
            "",
            "function calcularTotal(lista) {",
            "  let total = 0;",
            "  for (let i = 0; i < lista.length; i++) {",
            "    total += lista[i].precio;",
            "  }",
            "  return total;",
            "}",
            "",
            "const total = calcularTotal(productos);",
            "console.log(`Total: ${total}`);",
            "",
            "switch (total) {",
            "  case 8:",
            '    console.log("Total esperado");',
            "    break;",
            "  default:",
            '    console.log("Otro total");',
            "}",
            "",
            "try {",
            "  if (total > 0) {",
            '    console.log("Compra valida");',
            "  }",
            "} catch (error) {",
            "  console.log(error);",
            "}",
        ].join("\n");

        expect(py(source)).toBe(
            expected(
                "# Calcula totales",
                'productos = [{"nombre": "Cafe", "precio": 5}, {"nombre": "Te", "precio": 3}]',
                "def calcularTotal(lista):",
                "    total = 0",
                "    for i in range(len(lista)):",
                '        total += lista[i]["precio"]',
                "    return total",
                "total = calcularTotal(productos)",
                'print(f"Total: {total}")',
                "if total == 8:",
                '    print("Total esperado")',
                "else:",
                '    print("Otro total")',
                "try:",
                "    if total > 0:",
                '        print("Compra valida")',
                "except Exception as error:",
                "    print(error)"
            )
        );
    });

    test("la salida usa cuatro espacios y no tabs", () => {
        const code = py(
            [
                "function f(x) {",
                "  if (x > 0) {",
                "    for (let i = 0; i < x; i++) {",
                "      console.log(i);",
                "    }",
                "  }",
                "}",
            ].join("\n")
        );

        expect(code).not.toContain("\t");
        expect(code).toContain("    if x > 0:");
        expect(code).toContain("        for i in range(x):");
        expect(code).toContain("            print(i)");
    });

    test("no se usa eval ni Function en la salida", () => {
        const code = py('console.log("hola");');

        expect(code).not.toMatch(/\beval\b/);
        expect(code).not.toMatch(/\bFunction\b/);
    });
});
