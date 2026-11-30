import { TranspileError } from "./errors.js";

/**
 * Precedencia de los operadores ya traducidos a Python. Se usa para poner
 * paréntesis solo cuando el AST lo necesita.
 */
const PY_PRECEDENCE = {
    or: 1,
    and: 2,
    "|": 3,
    "^": 4,
    "&": 5,
    "==": 6,
    "!=": 6,
    "<": 6,
    ">": 6,
    "<=": 6,
    ">=": 6,
    "<<": 7,
    ">>": 7,
    "+": 8,
    "-": 8,
    "*": 9,
    "/": 9,
    "%": 9,
    "**": 10,
};

const ASSOCIATIVE = new Set(["and", "or", "|", "&", "^"]);
const COMPARISONS = new Set(["==", "!=", "<", ">", "<=", ">="]);
const BINARY_OPERATORS = {
    "&&": "and",
    "||": "or",
    "===": "==",
    "!==": "!=",
};

/**
 * Genera código Python a partir del AST. Mantiene un nivel de indentación
 * explícito para que cada bloque use exactamente cuatro espacios.
 */
class PythonGenerator {
    constructor() {
        this.lines = [];
        this.indent = 0;
        this.contexts = [];
    }

    generateProgram(program) {
        for (const statement of program.body) {
            this.generateStatement(statement);
        }

        return this.lines.length ? `${this.lines.join("\n")}\n` : "";
    }

    line(text = "") {
        this.lines.push(`${"    ".repeat(this.indent)}${text}`);
    }

    generateStatements(statements) {
        const meaningful = statements.filter(
            (statement) => statement.type !== "Empty"
        );

        if (!meaningful.length) {
            this.line("pass");
            return;
        }

        const before = this.lines.length;

        for (const statement of meaningful) {
            this.generateStatement(statement);
        }

        if (this.lines.length === before) {
            this.line("pass");
        }
    }

    generateBlock(block) {
        this.indent += 1;
        this.generateStatements(block.body);
        this.indent -= 1;
    }

    generateBody(statement) {
        if (statement.type === "Block") {
            this.generateBlock(statement);
            return;
        }

        this.indent += 1;
        this.generateStatements([statement]);
        this.indent -= 1;
    }

    generateStatement(node) {
        switch (node.type) {
            case "Comment":
                this.generateComment(node);
                return;
            case "Empty":
                return;
            case "Block":
                this.generateBlock(node);
                return;
            case "VariableDeclaration":
                this.generateVariableDeclaration(node);
                return;
            case "FunctionDeclaration":
                this.generateFunctionDeclaration(node);
                return;
            case "If":
                this.generateIf(node);
                return;
            case "Switch":
                this.generateSwitch(node);
                return;
            case "For":
                this.generateFor(node);
                return;
            case "ForOf":
            case "ForIn":
                this.generateForInOf(node);
                return;
            case "While":
                this.generateWhile(node);
                return;
            case "DoWhile":
                this.generateDoWhile(node);
                return;
            case "Try":
                this.generateTry(node);
                return;
            case "Return":
                this.line(
                    node.argument
                        ? `return ${this.genExpression(node.argument)}`
                        : "return"
                );
                return;
            case "Throw":
                this.generateThrow(node);
                return;
            case "Break":
            case "Continue":
                this.generateBreakOrContinue(node);
                return;
            case "ExpressionStatement":
                this.line(this.genExpressionStatement(node.expression));
                return;
            default:
                throw new TranspileError(
                    `Sentencia no soportada: ${node.type}`,
                    { line: node.line }
                );
        }
    }

    generateComment(node) {
        if (!node.block) {
            const text = node.value.slice(2).trim();
            this.line(text ? `# ${text}` : "#");
            return;
        }

        const content = node.value.slice(2, -2);
        const lines = content.split("\n");

        for (const rawLine of lines) {
            const text = rawLine.replace(/^\s*\*?\s?/, "").trimEnd();
            this.line(text ? `# ${text}` : "#");
        }
    }

    generateVariableDeclaration(node) {
        for (const declaration of node.declarations) {
            if (declaration.init?.type === "ArrowFunctionExpression") {
                this.generateArrowFunction(declaration.id, declaration.init);
                continue;
            }

            const value = declaration.init
                ? this.genExpression(declaration.init)
                : "None";
            this.line(`${declaration.id} = ${value}`);
        }
    }

    generateArrowFunction(name, node) {
        this.line(`def ${name}(${node.params.join(", ")}):`);
        this.indent += 1;

        if (node.expression) {
            this.line(`return ${this.genExpression(node.body)}`);
        } else {
            this.generateStatements(node.body.body);
        }

        this.indent -= 1;
    }

    generateFunctionDeclaration(node) {
        this.line(`def ${node.name}(${node.params.join(", ")}):`);
        this.generateBlock(node.body);
    }

    generateIf(node, keyword = "if") {
        this.line(`${keyword} ${this.genExpression(node.test)}:`);
        this.generateBody(node.consequent);

        if (!node.alternate) {
            return;
        }

        if (node.alternate.type === "If") {
            this.generateIf(node.alternate, "elif");
            return;
        }

        this.line("else:");
        this.generateBody(node.alternate);
    }

    generateSwitch(node) {
        const subject = this.genExpression(node.discriminant);

        if (!node.cases.length) {
            if (node.defaultCase) {
                this.contexts.push("switch");
                this.generateStatements(node.defaultCase.consequent);
                this.contexts.pop();
            } else {
                this.line("pass");
            }
            return;
        }

        node.cases.forEach((switchCase, index) => {
            this.line(
                `${index === 0 ? "if" : "elif"} ${subject} == ${this.genExpression(
                    switchCase.test
                )}:`
            );
            this.contexts.push("switch");
            this.generateBody({ type: "Block", body: switchCase.consequent });
            this.contexts.pop();
        });

        if (node.defaultCase) {
            this.line("else:");
            this.contexts.push("switch");
            this.generateBody({ type: "Block", body: node.defaultCase.consequent });
            this.contexts.pop();
        }
    }

    generateFor(node) {
        const range = this.tryBuildRange(node);

        if (range) {
            this.line(`for ${range.variable} in ${range.expression}:`);
            this.contexts.push("loop");
            this.generateBody(node.body);
            this.contexts.pop();
            return;
        }

        if (node.init) {
            if (node.init.type === "VariableDeclaration") {
                this.generateVariableDeclaration(node.init);
            } else {
                this.line(this.genExpressionStatement(node.init));
            }
        }

        this.line(
            `while ${node.test ? this.genExpression(node.test) : "True"}:`
        );
        this.indent += 1;
        this.contexts.push("loop");
        this.generateStatements(this.blockStatements(node.body));

        if (node.update) {
            this.line(this.genExpressionStatement(node.update));
        }

        this.contexts.pop();
        this.indent -= 1;
    }

    tryBuildRange(node) {
        if (
            !node.init ||
            node.init.type !== "VariableDeclaration" ||
            node.init.declarations.length !== 1
        ) {
            return null;
        }

        const declaration = node.init.declarations[0];

        if (!declaration.init || !node.test || !node.update) {
            return null;
        }

        if (
            node.test.type !== "BinaryExpression" ||
            node.test.left.type !== "Identifier" ||
            node.test.left.name !== declaration.id
        ) {
            return null;
        }

        const direction = this.rangeDirection(node.update, declaration.id);

        if (!direction) {
            return null;
        }

        const operator = node.test.operator;
        const positive = direction.step !== `-1` && !direction.negative;

        if (positive && operator !== "<" && operator !== "<=") {
            return null;
        }

        if (!positive && operator !== ">" && operator !== ">=") {
            return null;
        }

        let stop = this.genExpression(node.test.right);

        if (operator === "<=" || operator === ">=") {
            const adjustment = operator === "<=" ? 1 : -1;

            if (node.test.right.type === "NumericLiteral") {
                stop = String(Number(node.test.right.raw) + adjustment);
            } else {
                stop = `${stop} ${adjustment > 0 ? "+" : "-"} 1`;
            }
        }

        const start = this.genExpression(declaration.init);
        const step = direction.step;

        if (start === "0" && step === "1" && operator === "<") {
            return { variable: declaration.id, expression: `range(${stop})` };
        }

        if (start === "0" && step === "1" && operator === "<=") {
            return { variable: declaration.id, expression: `range(${stop})` };
        }

        if (step === "1") {
            return {
                variable: declaration.id,
                expression: `range(${start}, ${stop})`,
            };
        }

        return {
            variable: declaration.id,
            expression: `range(${start}, ${stop}, ${step})`,
        };
    }

    rangeDirection(update, variableName) {
        if (
            update.type === "UpdateExpression" &&
            update.argument.type === "Identifier" &&
            update.argument.name === variableName
        ) {
            if (update.operator === "++") {
                return { step: "1", negative: false };
            }

            if (update.operator === "--") {
                return { step: "-1", negative: true };
            }
        }

        if (
            update.type === "AssignmentExpression" &&
            update.left.type === "Identifier" &&
            update.left.name === variableName
        ) {
            if (update.operator === "+=") {
                return {
                    step: this.genExpression(update.right),
                    negative: false,
                };
            }

            if (update.operator === "-=") {
                return {
                    step: `-${this.parenthesize(update.right)}`,
                    negative: true,
                };
            }

            if (update.operator === "=" && update.right.type === "BinaryExpression") {
                const binary = update.right;

                if (
                    binary.left.type === "Identifier" &&
                    binary.left.name === variableName &&
                    (binary.operator === "+" || binary.operator === "-")
                ) {
                    const step = this.genExpression(binary.right);
                    return {
                        step: binary.operator === "+" ? step : `-${this.parenthesize(binary.right)}`,
                        negative: binary.operator === "-",
                    };
                }
            }
        }

        return null;
    }

    parenthesize(node) {
        const code = this.genExpression(node);
        return expressionPrecedence(node) < 100 ? `(${code})` : code;
    }

    generateForInOf(node) {
        const name = this.loopVariable(node.left);
        this.line(`for ${name} in ${this.genExpression(node.right)}:`);
        this.contexts.push("loop");
        this.generateBody(node.body);
        this.contexts.pop();
    }

    loopVariable(left) {
        if (left?.type === "Identifier") {
            return left.name;
        }

        if (
            left?.type === "VariableDeclaration" &&
            left.declarations.length === 1 &&
            !left.declarations[0].init
        ) {
            return left.declarations[0].id;
        }

        throw new TranspileError(
            "El bucle for...of/for...in solo admite una variable simple",
            { line: left?.line || 1 }
        );
    }

    generateWhile(node) {
        this.line(`while ${this.genExpression(node.test)}:`);
        this.contexts.push("loop");
        this.generateBody(node.body);
        this.contexts.pop();
    }

    generateDoWhile(node) {
        this.line("__first_iteration = True");
        this.line(
            `while __first_iteration or ${this.genExpression(node.test)}:`
        );
        this.indent += 1;
        this.contexts.push("loop");
        this.line("__first_iteration = False");
        this.generateStatements(this.blockStatements(node.body));
        this.contexts.pop();
        this.indent -= 1;
    }

    generateTry(node) {
        this.line("try:");
        this.generateBody(node.block);

        if (node.handler) {
            this.line(
                node.param
                    ? `except Exception as ${node.param}:`
                    : "except Exception:"
            );
            this.generateBody(node.handler);
        }

        if (node.finalizer) {
            this.line("finally:");
            this.generateBody(node.finalizer);
        }
    }

    generateThrow(node) {
        const argument = node.argument;

        if (
            argument.type === "NewExpression" &&
            argument.callee.type === "Identifier" &&
            argument.callee.name === "Error"
        ) {
            const args = argument.arguments
                .map((item) => this.genExpression(item))
                .join(", ");
            this.line(`raise Exception(${args})`);
            return;
        }

        this.line(`raise Exception(${this.genExpression(argument)})`);
    }

    generateBreakOrContinue(node) {
        if (node.type === "Break" && this.contexts.at(-1) === "switch") {
            return;
        }

        this.line(node.type === "Break" ? "break" : "continue");
    }

    blockStatements(statement) {
        return statement.type === "Block" ? statement.body : [statement];
    }

    genExpressionStatement(node) {
        if (node.type === "UpdateExpression") {
            return this.genUpdateStatement(node);
        }

        if (node.type === "AssignmentExpression") {
            return this.genAssignment(node);
        }

        return this.genExpression(node);
    }

    genUpdateStatement(node) {
        const target = this.genLValue(node.argument);
        return `${target} ${node.operator === "++" ? "+=" : "-="} 1`;
    }

    genAssignment(node) {
        const left = this.genLValue(node.left);

        if (node.right.type === "ArrowFunctionExpression") {
            throw new TranspileError(
                "La arrow function debe asignarse con let/const/var",
                { line: node.line }
            );
        }

        return `${left} ${node.operator} ${this.genExpression(node.right)}`;
    }

    genLValue(node) {
        if (node.type === "Identifier") {
            return node.name;
        }

        if (node.type === "MemberExpression") {
            return this.genMember(node);
        }

        throw new TranspileError("Destino de asignación no válido", {
            line: node.line,
        });
    }

    genExpression(node) {
        switch (node.type) {
            case "NumericLiteral":
                return node.raw;
            case "StringLiteral":
                return node.raw;
            case "BooleanLiteral":
                return node.value ? "True" : "False";
            case "NullLiteral":
                return "None";
            case "Identifier":
                return node.name;
            case "TemplateLiteral":
                return this.genTemplate(node);
            case "ArrayExpression":
                return `[${node.elements
                    .map((element) => this.genExpression(element))
                    .join(", ")}]`;
            case "ObjectExpression":
                return this.genObject(node);
            case "BinaryExpression":
                return this.genBinary(node);
            case "UnaryExpression":
                return this.genUnary(node);
            case "ConditionalExpression":
                return `${this.genExpression(node.consequent)} if ${this.genExpression(
                    node.test
                )} else ${this.genExpression(node.alternate)}`;
            case "CallExpression":
                return this.genCall(node);
            case "MemberExpression":
                return this.genMember(node);
            case "NewExpression":
                return this.genNew(node);
            case "UpdateExpression":
                throw new TranspileError(
                    "Los operadores ++/-- solo se admiten como sentencia o en for",
                    { line: node.line }
                );
            case "AssignmentExpression":
                throw new TranspileError(
                    "La asignación solo se admite como sentencia",
                    { line: node.line }
                );
            case "ArrowFunctionExpression":
                throw new TranspileError(
                    "La arrow function debe asignarse con let/const/var",
                    { line: node.line }
                );
            default:
                throw new TranspileError(
                    `Expresión no soportada: ${node.type}`,
                    { line: node.line }
                );
        }
    }

    genBinary(node) {
        const operator = BINARY_OPERATORS[node.operator] || node.operator;
        const precedence = PY_PRECEDENCE[operator];

        if (precedence === undefined) {
            throw new TranspileError(
                `Operador no soportado: ${node.operator}`,
                { line: node.line }
            );
        }

        const left = this.genChild(node.left, precedence, "left", operator);
        const right = this.genChild(node.right, precedence, "right", operator);

        return `${left} ${operator} ${right}`;
    }

    genChild(child, parentPrecedence, side, parentOperator) {
        const code = this.genExpression(child);
        const childPrecedence = expressionPrecedence(child);
        let needsParens = childPrecedence < parentPrecedence;

        if (childPrecedence === parentPrecedence) {
            if (side === "right" && !ASSOCIATIVE.has(parentOperator)) {
                needsParens = true;
            }

            if (parentOperator === "**" && side === "left") {
                needsParens = true;
            }

            if (
                COMPARISONS.has(parentOperator) &&
                child.type === "BinaryExpression" &&
                COMPARISONS.has(
                    BINARY_OPERATORS[child.operator] || child.operator
                )
            ) {
                needsParens = true;
            }
        }

        return needsParens ? `(${code})` : code;
    }

    genUnary(node) {
        if (node.operator === "!") {
            const operand = this.genExpression(node.argument);
            const needsParens =
                node.argument.type === "BinaryExpression" ||
                node.argument.type === "ConditionalExpression";
            return needsParens ? `not (${operand})` : `not ${operand}`;
        }

        if (["-", "+", "~"].includes(node.operator)) {
            const operand = this.genExpression(node.argument);
            const needsParens =
                node.argument.type === "BinaryExpression" ||
                node.argument.type === "ConditionalExpression";
            return `${node.operator}${needsParens ? `(${operand})` : operand}`;
        }

        throw new TranspileError(
            `Operador unario no soportado: ${node.operator}`,
            { line: node.line }
        );
    }

    genCall(node) {
        const args = node.arguments.map((argument) => this.genExpression(argument));

        if (
            node.callee.type === "MemberExpression" &&
            !node.callee.computed
        ) {
            const property = node.callee.property.name;
            const object = this.genExpression(node.callee.object);

            if (
                node.callee.object.type === "Identifier" &&
                node.callee.object.name === "console"
            ) {
                if (property !== "log") {
                    throw new TranspileError(
                        `console.${property}() no está soportado; usa console.log()`,
                        { line: node.line }
                    );
                }

                return `print(${args.join(", ")})`;
            }

            if (property === "push") {
                if (!args.length) {
                    throw new TranspileError(
                        "push() requiere al menos un argumento",
                        { line: node.line }
                    );
                }

                if (args.length === 1) {
                    return `${object}.append(${args[0]})`;
                }

                return `${object}.extend([${args.join(", ")}])`;
            }

            if (property === "pop" && args.length === 0) {
                return `${object}.pop()`;
            }

            if (property === "shift" && args.length === 0) {
                return `${object}.pop(0)`;
            }

            if (property === "unshift" && args.length === 1) {
                return `${object}.insert(0, ${args[0]})`;
            }

            throw new TranspileError(
                `El método ${property}() no está soportado`,
                { line: node.line }
            );
        }

        return `${this.genExpression(node.callee)}(${args.join(", ")})`;
    }

    genMember(node) {
        if (!node.computed && node.property.name === "length") {
            return `len(${this.genExpression(node.object)})`;
        }

        const object = this.genExpression(node.object);

        if (node.computed) {
            return `${object}[${this.genExpression(node.property)}]`;
        }

        return `${object}[${JSON.stringify(node.property.name)}]`;
    }

    genObject(node) {
        const properties = node.properties.map((property) => {
            const key = this.objectKey(property.key);
            return `${key}: ${this.genExpression(property.value)}`;
        });

        return `{${properties.join(", ")}}`;
    }

    objectKey(key) {
        if (/^[A-Za-z_$][\w$]*$/.test(key)) {
            return JSON.stringify(key);
        }

        if (/^['"]/.test(key) || /^\d/.test(key)) {
            return key;
        }

        return JSON.stringify(key);
    }

    genNew(node) {
        if (
            node.callee.type === "Identifier" &&
            node.callee.name === "Error"
        ) {
            return `Exception(${node.arguments
                .map((argument) => this.genExpression(argument))
                .join(", ")})`;
        }

        throw new TranspileError(
            "Solo se admite new Error() como construcción con new",
            { line: node.line }
        );
    }

    genTemplate(node) {
        const expressions = node.expressions;
        const quasis = node.quasis;

        if (!expressions.length) {
            return `"${escapeTemplateText(quasis[0] || "", false)}"`;
        }

        let content = "";

        for (let index = 0; index < expressions.length; index += 1) {
            content += escapeTemplateText(quasis[index] || "", true);
            content += `{${this.genExpression(expressions[index])}}`;
        }

        content += escapeTemplateText(
            quasis[expressions.length] || "",
            true
        );

        return `f"${content}"`;
    }
}

/**
 * Escapa el texto de un template literal para que sea válido en Python.
 * En f-strings las llaves se duplican; en cadenas normales no.
 */
function escapeTemplateText(text, escapeBraces) {
    let result = "";

    for (let index = 0; index < text.length; index += 1) {
        const character = text[index];

        if (character === "\\") {
            const next = text[index + 1];

            if (next === "`" || next === "$") {
                result += next;
                index += 1;
            } else {
                result += character;

                if (next !== undefined) {
                    result += next;
                    index += 1;
                }
            }

            continue;
        }

        if (character === "\n") {
            result += "\\n";
            continue;
        }

        if (character === "\r") {
            result += "\\r";
            continue;
        }

        if (character === "\t") {
            result += "\\t";
            continue;
        }

        if (character === '"') {
            result += '\\"';
            continue;
        }

        if (escapeBraces && character === "{") {
            result += "{{";
            continue;
        }

        if (escapeBraces && character === "}") {
            result += "}}";
            continue;
        }

        result += character;
    }

    return result;
}

function expressionPrecedence(node) {
    switch (node.type) {
        case "BinaryExpression": {
            const operator = BINARY_OPERATORS[node.operator] || node.operator;
            return PY_PRECEDENCE[operator] ?? 0;
        }
        case "UnaryExpression":
            return node.operator === "!" ? 2.5 : 10.5;
        case "ConditionalExpression":
            return 0.5;
        case "AssignmentExpression":
        case "ArrowFunctionExpression":
            return 0;
        default:
            return 100;
    }
}

export function generate(ast) {
    return new PythonGenerator().generateProgram(ast);
}
