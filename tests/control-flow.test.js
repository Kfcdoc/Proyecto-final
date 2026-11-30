import { describe, expect, test } from "@jest/globals";
import { transpile } from "../src/transpiler/index.js";

const py = (source) => transpile(source).code;
const expected = (...lines) => `${lines.join("\n")}\n`;

describe("estructuras de control", () => {
    test("if simple", () => {
        expect(py('if (activo) {\n  console.log("si");\n}')).toBe(
            expected("if activo:", '    print("si")')
        );
    });

    test("if / else", () => {
        expect(
            py(
                [
                    'if (edad >= 18) {',
                    '  console.log("mayor");',
                    "} else {",
                    '  console.log("menor");',
                    "}",
                ].join("\n")
            )
        ).toBe(
            expected(
                "if edad >= 18:",
                '    print("mayor")',
                "else:",
                '    print("menor")'
            )
        );
    });

    test("if / else if / else", () => {
        expect(
            py(
                [
                    "if (edad >= 18) {",
                    '  console.log("Mayor");',
                    "} else if (edad >= 13) {",
                    '  console.log("Adolescente");',
                    "} else {",
                    '  console.log("Niño");',
                    "}",
                ].join("\n")
            )
        ).toBe(
            expected(
                "if edad >= 18:",
                '    print("Mayor")',
                "elif edad >= 13:",
                '    print("Adolescente")',
                "else:",
                '    print("Niño")'
            )
        );
    });

    test("if anidado", () => {
        expect(
            py(
                [
                    "if (a) {",
                    "  if (b) {",
                    '    console.log("ambos");',
                    "  }",
                    "}",
                ].join("\n")
            )
        ).toBe(
            expected(
                "if a:",
                "    if b:",
                '        print("ambos")'
            )
        );
    });

    test("switch con default y break", () => {
        expect(
            py(
                [
                    "switch (dia) {",
                    "  case 1:",
                    '    console.log("Lunes");',
                    "    break;",
                    "  case 2:",
                    '    console.log("Martes");',
                    "    break;",
                    "  default:",
                    '    console.log("Otro");',
                    "}",
                ].join("\n")
            )
        ).toBe(
            expected(
                "if dia == 1:",
                '    print("Lunes")',
                "elif dia == 2:",
                '    print("Martes")',
                "else:",
                '    print("Otro")'
            )
        );
    });

    test("switch sin default", () => {
        expect(
            py(
                [
                    "switch (estado) {",
                    "  case \"ok\":",
                    '    console.log("bien");',
                    "    break;",
                    "}",
                ].join("\n")
            )
        ).toBe(
            expected(
                'if estado == "ok":',
                '    print("bien")'
            )
        );
    });

    test("switch con cuerpo vacío y break", () => {
        expect(
            py("switch (x) {\n  case 1:\n    break;\n}")
        ).toBe(expected("if x == 1:", "    pass"));
    });

    test("switch solo con default", () => {
        expect(
            py('switch (x) {\n  default:\n    console.log("otro");\n    break;\n}')
        ).toBe(expected('print("otro")'));
    });

    test("ternario", () => {
        expect(py("let estado = activo ? 1 : 0;")).toBe(
            expected("estado = 1 if activo else 0")
        );
    });
});
