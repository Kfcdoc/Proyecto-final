import { describe, expect, test } from "@jest/globals";
import { transpile } from "../src/transpiler/index.js";

const py = (source) => transpile(source).code;
const expected = (...lines) => `${lines.join("\n")}\n`;

describe("ciclos", () => {
    test("for clásico a range", () => {
        expect(py("for (let i = 0; i < 5; i++) {\n  console.log(i);\n}")).toBe(
            expected("for i in range(5):", "    print(i)")
        );
    });

    test("for con inicio distinto de cero", () => {
        expect(py("for (let i = 1; i <= 3; i++) {\n  console.log(i);\n}")).toBe(
            expected("for i in range(1, 4):", "    print(i)")
        );
    });

    test("for descendente", () => {
        expect(py("for (let i = 10; i > 0; i--) {\n  console.log(i);\n}")).toBe(
            expected("for i in range(10, 0, -1):", "    print(i)")
        );
    });

    test("for con paso distinto de uno", () => {
        expect(py("for (let i = 0; i < 10; i += 2) {\n  console.log(i);\n}")).toBe(
            expected("for i in range(0, 10, 2):", "    print(i)")
        );
    });

    test("for descendente con paso", () => {
        expect(py("for (let i = 10; i > 0; i -= 2) {\n  console.log(i);\n}")).toBe(
            expected("for i in range(10, 0, -2):", "    print(i)")
        );
    });

    test("for con length", () => {
        expect(
            py("for (let i = 0; i < arr.length; i++) {\n  console.log(arr[i]);\n}")
        ).toBe(
            expected("for i in range(len(arr)):", "    print(arr[i])")
        );
    });

    test("for con actualización i = i + paso", () => {
        expect(
            py("for (let i = 0; i < 10; i = i + 2) {\n  console.log(i);\n}")
        ).toBe(expected("for i in range(0, 10, 2):", "    print(i)"));
    });

    test("for no convertible a range usa while", () => {
        expect(py("for (let i = 0; i < n; i *= 2) {\n  console.log(i);\n}")).toBe(
            expected(
                "i = 0",
                "while i < n:",
                "    print(i)",
                "    i *= 2"
            )
        );
    });

    test("for con varias variables usa while", () => {
        expect(
            py("for (let i = 0, j = 10; i < j; i++) {\n  console.log(i);\n}")
        ).toBe(
            expected(
                "i = 0",
                "j = 10",
                "while i < j:",
                "    print(i)",
                "    i += 1"
            )
        );
    });

    test("for infinito", () => {
        expect(py("for (;;) {\n  break;\n}")).toBe(
            expected("while True:", "    break")
        );
    });

    test("while", () => {
        expect(
            py(
                [
                    "let i = 0;",
                    "while (i < 3) {",
                    "  console.log(i);",
                    "  i++;",
                    "}",
                ].join("\n")
            )
        ).toBe(
            expected(
                "i = 0",
                "while i < 3:",
                "    print(i)",
                "    i += 1"
            )
        );
    });

    test("do...while", () => {
        expect(
            py(
                [
                    "let i = 0;",
                    "do {",
                    "  console.log(i);",
                    "  i++;",
                    "} while (i < 3);",
                ].join("\n")
            )
        ).toBe(
            expected(
                "i = 0",
                "__first_iteration = True",
                "while __first_iteration or i < 3:",
                "    __first_iteration = False",
                "    print(i)",
                "    i += 1"
            )
        );
    });

    test("for...of", () => {
        expect(py("for (const fruta of frutas) {\n  console.log(fruta);\n}")).toBe(
            expected("for fruta in frutas:", "    print(fruta)")
        );
    });

    test("for...in", () => {
        expect(
            py("for (const clave in persona) {\n  console.log(clave);\n}")
        ).toBe(expected("for clave in persona:", "    print(clave)"));
    });

    test("break y continue", () => {
        expect(
            py(
                [
                    "for (let i = 0; i < 5; i++) {",
                    "  if (i === 2) {",
                    "    continue;",
                    "  }",
                    "  if (i === 4) {",
                    "    break;",
                    "  }",
                    "  console.log(i);",
                    "}",
                ].join("\n")
            )
        ).toBe(
            expected(
                "for i in range(5):",
                "    if i == 2:",
                "        continue",
                "    if i == 4:",
                "        break",
                "    print(i)"
            )
        );
    });
});
