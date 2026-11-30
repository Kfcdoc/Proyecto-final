import { TranspileError } from "./errors.js";
import { tokenize } from "./lexer.js";

/**
 * Precedencia de operadores binarios de JavaScript. Los números más altos se
 * agrupan primero. `**` es asociativo por la derecha; el resto por la izquierda.
 */
const BINARY_PRECEDENCE = {
    "||": 1,
    "&&": 2,
    "|": 3,
    "^": 4,
    "&": 5,
    "==": 6,
    "!=": 6,
    "===": 6,
    "!==": 6,
    "<": 7,
    ">": 7,
    "<=": 7,
    ">=": 7,
    "<<": 8,
    ">>": 8,
    "+": 9,
    "-": 9,
    "*": 10,
    "/": 10,
    "%": 10,
    "**": 11,
};

const ASSIGNMENT_OPERATORS = new Set([
    "=",
    "+=",
    "-=",
    "*=",
    "/=",
    "%=",
    "**=",
    "<<=",
    ">>=",
]);

const UNSUPPORTED_STATEMENTS = {
    class: "Las clases no están soportadas",
    async: "async/await no está soportado",
    await: "async/await no está soportado",
    import: "Los módulos import/export no están soportados",
    export: "Los módulos import/export no están soportados",
    yield: "Los generadores no están soportados",
    debugger: "La sentencia debugger no está soportada",
    with: "La sentencia with no está soportada",
};

/**
 * Convierte la lista de tokens en un AST sencillo. El parser es de descenso
 * recursivo: cada función reconoce una sentencia o un nivel de expresión.
 */
class Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.pos = 0;
    }

    peek(offset = 0) {
        return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
    }

    next() {
        const token = this.peek();
        this.pos += 1;
        return token;
    }

    is(value) {
        return this.peek().value === value;
    }

    isEof() {
        return this.peek().type === "eof";
    }

    match(value) {
        return this.is(value) ? this.next() : null;
    }

    expect(value, message) {
        if (!this.is(value)) {
            this.error(message || `Se esperaba "${value}"`);
        }
        return this.next();
    }

    expectIdentifier(message) {
        const token = this.peek();

        if (token.type !== "identifier") {
            this.error(message || "Se esperaba un identificador");
        }

        return this.next();
    }

    error(message, token = this.peek()) {
        throw new TranspileError(message, {
            line: token.line,
            column: token.column,
        });
    }

    parseProgram() {
        const body = [];

        while (!this.isEof()) {
            body.push(this.parseStatement());
        }

        return { type: "Program", body, line: 1 };
    }

    parseStatement() {
        const token = this.peek();

        if (token.type === "comment") {
            this.next();
            return {
                type: "Comment",
                value: token.value,
                block: token.value.startsWith("/*"),
                line: token.line,
            };
        }

        if (this.match(";")) {
            return { type: "Empty", line: token.line };
        }

        if (this.match("{")) {
            return this.parseBlockAfterOpen(token);
        }

        if (token.type === "keyword") {
            switch (token.value) {
                case "let":
                case "const":
                case "var":
                    return this.parseVariableDeclaration();
                case "function":
                    return this.parseFunctionDeclaration();
                case "if":
                    return this.parseIf();
                case "switch":
                    return this.parseSwitch();
                case "for":
                    return this.parseFor();
                case "while":
                    return this.parseWhile();
                case "do":
                    return this.parseDoWhile();
                case "try":
                    return this.parseTry();
                case "return":
                    return this.parseReturn();
                case "throw":
                    return this.parseThrow();
                case "break":
                    return this.parseBreakOrContinue("Break");
                case "continue":
                    return this.parseBreakOrContinue("Continue");
                case "else":
                case "case":
                case "default":
                case "catch":
                case "finally":
                    this.error(`"${token.value}" no puede aparecer aquí`);
                    break;
                default:
                    if (UNSUPPORTED_STATEMENTS[token.value]) {
                        this.error(UNSUPPORTED_STATEMENTS[token.value]);
                    }
                    break;
            }
        }

        const expression = this.parseExpression();
        this.match(";");

        return {
            type: "ExpressionStatement",
            expression,
            line: expression.line,
        };
    }

    parseBlockAfterOpen(openToken) {
        const body = [];

        while (!this.is("}") && !this.isEof()) {
            body.push(this.parseStatement());
        }

        this.expect("}", 'Se esperaba "}" para cerrar el bloque');

        return { type: "Block", body, line: openToken.line };
    }

    parseBlock() {
        const openToken = this.expect("{", 'Se esperaba "{"');
        return this.parseBlockAfterOpen(openToken);
    }

    parseVariableDeclaration(consumeSemicolon = true) {
        const kindToken = this.next();
        const declarations = [];

        do {
            if (this.is("{") || this.is("[")) {
                this.error("La desestructuración no está soportada");
            }

            const identifier = this.expectIdentifier(
                "Se esperaba el nombre de la variable"
            );
            let init = null;

            if (this.match("=")) {
                init = this.parseAssignment();
            }

            declarations.push({
                id: identifier.value,
                init,
                line: identifier.line,
            });
        } while (this.match(","));

        if (consumeSemicolon) {
            this.match(";");
        }

        return {
            type: "VariableDeclaration",
            kind: kindToken.value,
            declarations,
            line: kindToken.line,
        };
    }

    parseFunctionDeclaration() {
        const start = this.next();
        const name = this.expectIdentifier(
            "Se esperaba el nombre de la función"
        );
        const params = this.parseParameterNames();
        const body = this.parseBlock();

        return {
            type: "FunctionDeclaration",
            name: name.value,
            params,
            body,
            line: start.line,
        };
    }

    parseParameterNames() {
        this.expect("(", 'Se esperaba "(" en los parámetros');
        const params = [];

        if (!this.is(")")) {
            do {
                if (this.is("...")) {
                    this.error("El operador rest no está soportado");
                }

                const param = this.expectIdentifier(
                    "Se esperaba el nombre de un parámetro"
                );
                params.push(param.value);
            } while (this.match(",") && !this.is(")"));
        }

        this.expect(")", 'Se esperaba ")" en los parámetros');
        return params;
    }

    parseIf() {
        const start = this.next();
        this.expect("(", 'Se esperaba "(" después de if');
        const test = this.parseExpression();
        this.expect(")", 'Se esperaba ")" después de la condición');
        const consequent = this.parseStatement();
        let alternate = null;

        if (this.match("else")) {
            alternate = this.parseStatement();
        }

        return {
            type: "If",
            test,
            consequent,
            alternate,
            line: start.line,
        };
    }

    parseSwitch() {
        const start = this.next();
        this.expect("(", 'Se esperaba "(" después de switch');
        const discriminant = this.parseExpression();
        this.expect(")", 'Se esperaba ")" después de switch');
        this.expect("{", 'Se esperaba "{" en switch');

        const cases = [];
        let defaultCase = null;

        while (!this.is("}") && !this.isEof()) {
            if (this.match("case")) {
                const test = this.parseExpression();
                this.expect(":", 'Se esperaba ":" después de case');
                const consequent = [];

                while (
                    !this.is("case") &&
                    !this.is("default") &&
                    !this.is("}") &&
                    !this.isEof()
                ) {
                    consequent.push(this.parseStatement());
                }

                cases.push({ test, consequent, line: test.line });
                continue;
            }

            if (this.match("default")) {
                if (defaultCase) {
                    this.error("switch no puede tener más de un default");
                }

                this.expect(":", 'Se esperaba ":" después de default');
                const consequent = [];

                while (
                    !this.is("case") &&
                    !this.is("default") &&
                    !this.is("}") &&
                    !this.isEof()
                ) {
                    consequent.push(this.parseStatement());
                }

                defaultCase = { consequent, line: start.line };
                continue;
            }

            this.error('Se esperaba "case" o "default" dentro de switch');
        }

        this.expect("}", 'Se esperaba "}" para cerrar switch');

        return {
            type: "Switch",
            discriminant,
            cases,
            defaultCase,
            line: start.line,
        };
    }

    parseFor() {
        const start = this.next();
        this.expect("(", 'Se esperaba "(" después de for');

        let init = null;

        if (!this.is(";")) {
            if (this.is("let") || this.is("const") || this.is("var")) {
                init = this.parseVariableDeclaration(false);
            } else {
                init = this.parseExpression();
            }
        }

        if (this.match("of")) {
            const right = this.parseExpression();
            this.expect(")", 'Se esperaba ")" después de for...of');
            const body = this.parseStatement();

            return {
                type: "ForOf",
                left: init,
                right,
                body,
                line: start.line,
            };
        }

        if (this.match("in")) {
            const right = this.parseExpression();
            this.expect(")", 'Se esperaba ")" después de for...in');
            const body = this.parseStatement();

            return {
                type: "ForIn",
                left: init,
                right,
                body,
                line: start.line,
            };
        }

        this.expect(";", 'Se esperaba ";" después del inicializador de for');
        const test = this.is(";") ? null : this.parseExpression();
        this.expect(";", 'Se esperaba ";" después de la condición de for');
        const update = this.is(")") ? null : this.parseExpression();
        this.expect(")", 'Se esperaba ")" después de for');
        const body = this.parseStatement();

        return {
            type: "For",
            init,
            test,
            update,
            body,
            line: start.line,
        };
    }

    parseWhile() {
        const start = this.next();
        this.expect("(", 'Se esperaba "(" después de while');
        const test = this.parseExpression();
        this.expect(")", 'Se esperaba ")" después de while');
        const body = this.parseStatement();

        return { type: "While", test, body, line: start.line };
    }

    parseDoWhile() {
        const start = this.next();
        const body = this.parseStatement();
        this.expect("while", 'Se esperaba "while" después de do');
        this.expect("(", 'Se esperaba "(" después de while');
        const test = this.parseExpression();
        this.expect(")", 'Se esperaba ")" después de while');
        this.match(";");

        return { type: "DoWhile", body, test, line: start.line };
    }

    parseTry() {
        const start = this.next();
        const block = this.parseBlock();
        let handler = null;
        let param = null;
        let finalizer = null;

        if (this.match("catch")) {
            if (this.match("(")) {
                param = this.expectIdentifier(
                    "Se esperaba el nombre del error en catch"
                ).value;
                this.expect(")", 'Se esperaba ")" después de catch');
            }

            handler = this.parseBlock();
        }

        if (this.match("finally")) {
            finalizer = this.parseBlock();
        }

        if (!handler && !finalizer) {
            this.error("try debe tener catch o finally");
        }

        return {
            type: "Try",
            block,
            handler,
            param,
            finalizer,
            line: start.line,
        };
    }

    parseReturn() {
        const start = this.next();
        let argument = null;

        if (!this.is(";") && !this.is("}") && !this.isEof()) {
            argument = this.parseExpression();
        }

        this.match(";");

        return { type: "Return", argument, line: start.line };
    }

    parseThrow() {
        const start = this.next();
        const argument = this.parseExpression();
        this.match(";");

        return { type: "Throw", argument, line: start.line };
    }

    parseBreakOrContinue(type) {
        const start = this.next();
        this.match(";");

        return { type, line: start.line };
    }

    parseExpression() {
        return this.parseAssignment();
    }

    parseAssignment() {
        const left = this.parseConditional();
        const token = this.peek();

        if (!ASSIGNMENT_OPERATORS.has(token.value)) {
            return left;
        }

        this.next();

        if (left.type !== "Identifier" && left.type !== "MemberExpression") {
            this.error("El lado izquierdo de la asignación no es válido", token);
        }

        const right = this.parseAssignment();

        return {
            type: "AssignmentExpression",
            operator: token.value,
            left,
            right,
            line: token.line,
        };
    }

    parseConditional() {
        const test = this.parseBinary(1);

        if (!this.match("?")) {
            return test;
        }

        const consequent = this.parseAssignment();
        this.expect(":", 'Se esperaba ":" en la expresión ternaria');
        const alternate = this.parseAssignment();

        return {
            type: "ConditionalExpression",
            test,
            consequent,
            alternate,
            line: test.line,
        };
    }

    parseBinary(minPrecedence) {
        let left = this.parseUnary();

        while (true) {
            const token = this.peek();
            const precedence = BINARY_PRECEDENCE[token.value];

            if (precedence === undefined || precedence < minPrecedence) {
                break;
            }

            this.next();
            const nextMin = token.value === "**" ? precedence : precedence + 1;
            const right = this.parseBinary(nextMin);

            left = {
                type: "BinaryExpression",
                operator: token.value,
                left,
                right,
                line: token.line,
            };
        }

        return left;
    }

    parseUnary() {
        const token = this.peek();

        if (["!", "-", "+", "~"].includes(token.value)) {
            this.next();
            return {
                type: "UnaryExpression",
                operator: token.value,
                argument: this.parseUnary(),
                prefix: true,
                line: token.line,
            };
        }

        if (["++", "--"].includes(token.value)) {
            this.next();
            return {
                type: "UpdateExpression",
                operator: token.value,
                argument: this.parseUnary(),
                prefix: true,
                line: token.line,
            };
        }

        if (token.value === "typeof" || token.value === "void" || token.value === "delete") {
            this.error(`El operador "${token.value}" no está soportado`);
        }

        return this.parsePostfix();
    }

    parsePostfix() {
        let expression = this.parseCallMember();

        while (this.is("++") || this.is("--")) {
            const token = this.next();
            expression = {
                type: "UpdateExpression",
                operator: token.value,
                argument: expression,
                prefix: false,
                line: token.line,
            };
        }

        return expression;
    }

    parseCallMember() {
        let expression = this.parsePrimary();

        while (true) {
            if (this.match(".")) {
                const property = this.peek();

                if (
                    property.type !== "identifier" &&
                    property.type !== "keyword"
                ) {
                    this.error("Se esperaba el nombre de una propiedad");
                }

                this.next();
                expression = {
                    type: "MemberExpression",
                    object: expression,
                    property: {
                        type: "Identifier",
                        name: property.value,
                        line: property.line,
                    },
                    computed: false,
                    line: property.line,
                };
                continue;
            }

            if (this.match("[")) {
                const property = this.parseExpression();
                this.expect("]", 'Se esperaba "]"');
                expression = {
                    type: "MemberExpression",
                    object: expression,
                    property,
                    computed: true,
                    line: property.line,
                };
                continue;
            }

            if (this.match("(")) {
                const args = [];

                if (!this.is(")")) {
                    do {
                        if (this.is("...")) {
                            this.error("El operador spread no está soportado");
                        }

                        args.push(this.parseAssignment());
                    } while (this.match(",") && !this.is(")"));
                }

                this.expect(")", 'Se esperaba ")" en la llamada');
                expression = {
                    type: "CallExpression",
                    callee: expression,
                    arguments: args,
                    line: expression.line,
                };
                continue;
            }

            break;
        }

        return expression;
    }

    parsePrimary() {
        const token = this.peek();

        if (token.type === "number") {
            this.next();
            return {
                type: "NumericLiteral",
                raw: token.raw,
                value: Number(token.raw),
                line: token.line,
            };
        }

        if (token.type === "string") {
            this.next();
            return { type: "StringLiteral", raw: token.raw, line: token.line };
        }

        if (token.type === "template") {
            this.next();
            return this.parseTemplate(token);
        }

        if (token.type === "identifier") {
            this.next();

            if (this.is("=>")) {
                this.next();
                return this.parseArrowBody([token.value], token.line);
            }

            return { type: "Identifier", name: token.value, line: token.line };
        }

        if (token.type === "keyword") {
            switch (token.value) {
                case "true":
                case "false":
                    this.next();
                    return {
                        type: "BooleanLiteral",
                        value: token.value === "true",
                        line: token.line,
                    };
                case "null":
                case "undefined":
                    this.next();
                    return { type: "NullLiteral", line: token.line };
                case "new":
                    return this.parseNewExpression();
                case "function":
                    this.error("Las funciones como expresión no están soportadas");
                    break;
                case "this":
                case "super":
                    this.error(`"${token.value}" no está soportado`);
                    break;
                default:
                    if (UNSUPPORTED_STATEMENTS[token.value]) {
                        this.error(UNSUPPORTED_STATEMENTS[token.value]);
                    }
                    break;
            }
        }

        if (this.is("(")) {
            if (this.isArrowAhead()) {
                const start = this.peek();
                const params = this.parseParameterNames();
                this.expect("=>", 'Se esperaba "=>"');
                return this.parseArrowBody(params, start.line);
            }

            this.next();
            const expression = this.parseExpression();
            this.expect(")", 'Se esperaba ")"');
            return expression;
        }

        if (this.match("[")) {
            return this.parseArrayLiteral(token);
        }

        if (this.match("{")) {
            return this.parseObjectLiteral(token);
        }

        this.error(`Token inesperado: "${token.value || token.type}"`);
    }

    isArrowAhead() {
        if (!this.is("(")) {
            return false;
        }

        let index = this.pos + 1;

        if (this.tokens[index]?.value === ")") {
            return this.tokens[index + 1]?.value === "=>";
        }

        while (true) {
            const token = this.tokens[index];

            if (!token || token.type !== "identifier") {
                return false;
            }

            index += 1;

            if (this.tokens[index]?.value === ",") {
                index += 1;
                continue;
            }

            if (this.tokens[index]?.value === ")") {
                return this.tokens[index + 1]?.value === "=>";
            }

            return false;
        }
    }

    parseArrowBody(params, line) {
        if (this.is("{")) {
            return {
                type: "ArrowFunctionExpression",
                params,
                body: this.parseBlock(),
                expression: false,
                line,
            };
        }

        return {
            type: "ArrowFunctionExpression",
            params,
            body: this.parseAssignment(),
            expression: true,
            line,
        };
    }

    parseArrayLiteral(startToken) {
        const elements = [];

        while (!this.is("]") && !this.isEof()) {
            if (this.is("...")) {
                this.error("El operador spread no está soportado");
            }

            elements.push(this.parseAssignment());

            if (!this.match(",")) {
                break;
            }
        }

        this.expect("]", 'Se esperaba "]" para cerrar el array');

        return {
            type: "ArrayExpression",
            elements,
            line: startToken.line,
        };
    }

    parseObjectLiteral(startToken) {
        const properties = [];

        while (!this.is("}") && !this.isEof()) {
            if (this.is("...")) {
                this.error("El operador spread no está soportado");
            }

            const keyToken = this.peek();
            let key;

            if (keyToken.type === "identifier" || keyToken.type === "keyword") {
                key = keyToken.value;
                this.next();
            } else if (keyToken.type === "string") {
                key = keyToken.raw;
                this.next();
            } else if (keyToken.type === "number") {
                key = keyToken.raw;
                this.next();
            } else if (keyToken.value === "[") {
                this.error("Las claves calculadas no están soportadas");
            } else {
                this.error("Se esperaba una clave de objeto");
            }

            this.expect(":", 'Se esperaba ":" en la propiedad del objeto');
            const value = this.parseAssignment();
            properties.push({ key, value, line: keyToken.line });

            if (!this.match(",")) {
                break;
            }
        }

        this.expect("}", 'Se esperaba "}" para cerrar el objeto');

        return {
            type: "ObjectExpression",
            properties,
            line: startToken.line,
        };
    }

    parseNewExpression() {
        const start = this.next();
        let callee = this.parsePrimary();

        while (this.match(".")) {
            const property = this.expectIdentifier(
                "Se esperaba el nombre de una propiedad"
            );
            callee = {
                type: "MemberExpression",
                object: callee,
                property: {
                    type: "Identifier",
                    name: property.value,
                    line: property.line,
                },
                computed: false,
                line: property.line,
            };
        }

        const args = [];

        if (this.match("(")) {
            if (!this.is(")")) {
                do {
                    args.push(this.parseAssignment());
                } while (this.match(",") && !this.is(")"));
            }

            this.expect(")", 'Se esperaba ")" en new');
        }

        return {
            type: "NewExpression",
            callee,
            arguments: args,
            line: start.line,
        };
    }

    parseTemplate(token) {
        const parts = splitTemplate(token.value, token.line);
        const quasis = [];
        const expressions = [];

        for (const part of parts) {
            if (part.type === "text") {
                quasis.push(part.value);
                continue;
            }

            const tokens = tokenize(part.source, { line: token.line });
            const parser = new Parser(tokens);
            const expression = parser.parseExpression();

            if (!parser.isEof()) {
                parser.error("Expresión no válida dentro del template literal");
            }

            expressions.push(expression);
        }

        return {
            type: "TemplateLiteral",
            quasis,
            expressions,
            line: token.line,
        };
    }
}

/**
 * Separa un template literal en texto plano y expresiones `${...}`. Se lleva
 * un contador de llaves para respetar objetos dentro de la interpolación.
 */
function splitTemplate(raw, line) {
    const parts = [];
    let text = "";

    for (let index = 0; index < raw.length; index += 1) {
        const character = raw[index];

        if (character === "\\") {
            text += character;

            if (index + 1 < raw.length) {
                text += raw[index + 1];
                index += 1;
            }

            continue;
        }

        if (character === "$" && raw[index + 1] === "{") {
            if (text) {
                parts.push({ type: "text", value: text });
                text = "";
            }

            index += 2;
            let depth = 1;
            let expression = "";
            let quote = null;

            while (index < raw.length && depth > 0) {
                const current = raw[index];

                if (quote) {
                    expression += current;

                    if (current === "\\" && index + 1 < raw.length) {
                        expression += raw[index + 1];
                        index += 1;
                    } else if (current === quote) {
                        quote = null;
                    }
                } else if (
                    current === '"' ||
                    current === "'" ||
                    current === "`"
                ) {
                    quote = current;
                    expression += current;
                } else if (current === "{") {
                    depth += 1;
                    expression += current;
                } else if (current === "}") {
                    depth -= 1;

                    if (depth > 0) {
                        expression += current;
                    }
                } else {
                    expression += current;
                }

                index += 1;
            }

            if (depth !== 0) {
                throw new TranspileError(
                    "Interpolación sin cerrar en template literal",
                    { line }
                );
            }

            parts.push({ type: "expr", source: expression });
            index -= 1;
            continue;
        }

        text += character;
    }

    if (text || parts.length === 0 || parts.at(-1).type === "expr") {
        parts.push({ type: "text", value: text });
    }

    return parts;
}

export function parse(tokens) {
    return new Parser(tokens).parseProgram();
}
