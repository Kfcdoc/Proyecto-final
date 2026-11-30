import { describe, expect, test } from "@jest/globals";
import { transpile } from "../src/transpiler/index.js";

const py = (source) => transpile(source).code;
const expected = (...lines) => `${lines.join("\n")}\n`;

describe("arrays y objetos", () => {
    test("array simple", () => {
        expect(py('const frutas = ["manzana", "pera"];')).toBe(
            expected('frutas = ["manzana", "pera"]')
        );
    });

    test("array anidado", () => {
        expect(py("const matriz = [[1, 2], [3, 4]];")).toBe(
            expected("matriz = [[1, 2], [3, 4]]")
        );
    });

    test("objeto simple", () => {
        expect(py('const persona = { nombre: "Ana", edad: 30 };')).toBe(
            expected('persona = {"nombre": "Ana", "edad": 30}')
        );
    });

    test("objeto anidado", () => {
        expect(
            py(
                'const persona = { nombre: "Ana", direccion: { ciudad: "Madrid" } };'
            )
        ).toBe(
            expected(
                'persona = {"nombre": "Ana", "direccion": {"ciudad": "Madrid"}}'
            )
        );
    });

    test("array de objetos", () => {
        expect(
            py(
                'const productos = [{ nombre: "Cafe", precio: 5 }, { nombre: "Te", precio: 3 }];'
            )
        ).toBe(
            expected(
                'productos = [{"nombre": "Cafe", "precio": 5}, {"nombre": "Te", "precio": 3}]'
            )
        );
    });

    test("push y length", () => {
        expect(
            py(
                [
                    'const frutas = ["manzana"];',
                    'frutas.push("pera");',
                    "console.log(frutas.length);",
                ].join("\n")
            )
        ).toBe(
            expected(
                'frutas = ["manzana"]',
                'frutas.append("pera")',
                "print(len(frutas))"
            )
        );
    });

    test("push con varios elementos", () => {
        expect(py('frutas.push("pera", "uva");')).toBe(
            expected('frutas.extend(["pera", "uva"])')
        );
    });

    test("métodos pop, shift y unshift", () => {
        expect(
            py(
                [
                    "let ultimo = frutas.pop();",
                    "let primero = frutas.shift();",
                    'frutas.unshift("inicio");',
                ].join("\n")
            )
        ).toBe(
            expected(
                "ultimo = frutas.pop()",
                "primero = frutas.pop(0)",
                'frutas.insert(0, "inicio")'
            )
        );
    });

    test("acceso por índice y propiedad", () => {
        expect(
            py(
                [
                    'const persona = { nombre: "Ana", edad: 30 };',
                    "console.log(persona.nombre);",
                    'console.log(persona["edad"]);',
                    'console.log(frutas[0]);',
                ].join("\n")
            )
        ).toBe(
            expected(
                'persona = {"nombre": "Ana", "edad": 30}',
                'print(persona["nombre"])',
                'print(persona["edad"])',
                "print(frutas[0])"
            )
        );
    });

    test("acceso anidado", () => {
        expect(
            py(
                [
                    'const persona = { direccion: { ciudad: "Madrid" } };',
                    "console.log(persona.direccion.ciudad);",
                ].join("\n")
            )
        ).toBe(
            expected(
                'persona = {"direccion": {"ciudad": "Madrid"}}',
                'print(persona["direccion"]["ciudad"])'
            )
        );
    });

    test("claves con comillas y valores booleanos", () => {
        expect(
            py('const datos = { "nombre completo": "Ana", activo: true, nulo: null };')
        ).toBe(
            expected(
                'datos = {"nombre completo": "Ana", "activo": True, "nulo": None}'
            )
        );
    });
});
