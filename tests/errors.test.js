import { describe, expect, test } from "@jest/globals";
import {
    transpile,
    MAX_INPUT_LENGTH,
} from "../src/transpiler/index.js";

const py = (source) => transpile(source).code;
const expected = (...lines) => `${lines.join("\n")}\n`;

const getError = (source) => {
    try {
        py(source);
    } catch (error) {
        return error;
    }

    throw new Error("Se esperaba un error de transpilación");
};

describe("try / catch / finally", () => {
    test("try, catch y finally", () => {
        expect(
            py(
                [
                    "try {",
                    '  console.log("a");',
                    "} catch (error) {",
                    "  console.log(error);",
                    "} finally {",
                    '  console.log("fin");',
                    "}",
                ].join("\n")
            )
        ).toBe(
            expected(
                "try:",
                '    print("a")',
                "except Exception as error:",
                "    print(error)",
                "finally:",
                '    print("fin")'
            )
        );
    });

    test("catch sin parámetro", () => {
        expect(
            py('try {\n  console.log("a");\n} catch {\n  console.log("b");\n}')
        ).toBe(
            expected(
                "try:",
                '    print("a")',
                "except Exception:",
                '    print("b")'
            )
        );
    });

    test("try / finally", () => {
        expect(
            py('try {\n  console.log("a");\n} finally {\n  console.log("b");\n}')
        ).toBe(
            expected(
                "try:",
                '    print("a")',
                "finally:",
                '    print("b")'
            )
        );
    });

    test("throw con new Error", () => {
        expect(py('throw new Error("Fallo");')).toBe(
            expected('raise Exception("Fallo")')
        );
    });

    test("throw con cadena", () => {
        expect(py('throw "Fallo";')).toBe(
            expected('raise Exception("Fallo")')
        );
    });

    test("try anidado", () => {
        expect(
            py(
                [
                    "try {",
                    "  try {",
                    '    throw new Error("x");',
                    "  } catch (e) {",
                    "    console.log(e);",
                    "  }",
                    "} catch (e) {",
                    "  console.log(e);",
                    "}",
                ].join("\n")
            )
        ).toBe(
            expected(
                "try:",
                "    try:",
                '        raise Exception("x")',
                "    except Exception as e:",
                "        print(e)",
                "except Exception as e:",
                "    print(e)"
            )
        );
    });
});

describe("errores de sintaxis y validación", () => {
    test("código vacío", () => {
        expect(getError("").code).toBe("EMPTY");
        expect(getError("   \n  ").code).toBe("EMPTY");
    });

    test("límite de tamaño", () => {
        const error = getError("a".repeat(MAX_INPUT_LENGTH + 1));
        expect(error.code).toBe("LIMIT");
        expect(error.message).toMatch(/límite/i);
    });

    test("llave sin cerrar indica la línea", () => {
        const error = getError("let x = 1;\nif (true) {");
        expect(error.line).toBe(2);
        expect(error.message).toMatch(/Falta cerrar "\{"/);
    });

    test("paréntesis sin cerrar", () => {
        const error = getError('console.log("x";');
        expect(error.line).toBe(1);
        expect(error.message).toMatch(/Falta cerrar "\("/);
    });

    test("corchete sin cerrar", () => {
        const error = getError("const a = [1, 2;");
        expect(error.line).toBe(1);
        expect(error.message).toMatch(/Falta cerrar "\["/);
    });

    test("cadena sin cerrar en la línea correcta", () => {
        const error = getError('let x = 1;\nconsole.log("x);');
        expect(error.line).toBe(2);
        expect(error.message).toMatch(/Cadena sin cerrar/);
    });

    test("comentario sin cerrar", () => {
        const error = getError("/* comentario\nsin fin");
        expect(error.line).toBe(1);
        expect(error.message).toMatch(/Comentario sin cerrar/);
    });

    test("clase no soportada", () => {
        const error = getError("let x = 1;\nclass Persona {}");
        expect(error.line).toBe(2);
        expect(error.code).toBe("UNSUPPORTED");
        expect(error.message).toMatch(/clases/i);
    });

    test.each([
        ["async", "async function f() {}"],
        ["await", "await f();"],
        ["import", 'import x from "x";'],
        ["export", "export const x = 1;"],
        ["new Date", "const d = new Date();"],
        ["typeof", "const t = typeof x;"],
        ["spread", "const y = ...arr;"],
        ["optional chaining", "const y = a?.b;"],
        ["nullish", "const y = a ?? b;"],
        ["destructuring", "const { a } = obj;"],
        ["console.error", 'console.error("x");'],
        ["regex", "const r = /abc/g;"],
        ["desplazamiento sin signo", "const x = a >>> b;"],
        ["eval", 'eval("x");'],
        ["NaN", "const x = NaN;"],
    ])("construcción no soportada: %s", (_, source) => {
        const error = getError(source);
        expect(error.code).toBe("UNSUPPORTED");
        expect(error.line).toBe(1);
    });

    test("new Error sí está permitido", () => {
        expect(py('const error = new Error("x");')).toBe(
            expected('error = Exception("x")')
        );
    });
});
