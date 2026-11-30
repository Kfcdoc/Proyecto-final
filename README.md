# Proyecto 2 — Login + Transpilador JavaScript → Python

Aplicación web de una sola página (SPA) construida con **React 19**, empaquetada con **Webpack 5** y compilada con **Babel 8**. Conserva el sistema de sesión original (Context API + `useReducer` + `localStorage`, rutas públicas/privadas, React Hook Form y SweetAlert2) y añade una vista privada `/transpilador` que convierte código **JavaScript a Python** sin ejecutarlo, mediante un analizador propio por etapas (lexer → parser → generador).

---

## Tecnologías utilizadas

| Tecnología | Uso en el proyecto |
| --- | --- |
| **React 19** | Componentes e interfaz de usuario |
| **Webpack 5** | Servidor de desarrollo y empaquetado de producción |
| **Babel 8** | Transpilación de JSX y JavaScript moderno |
| **Jest 30** | Pruebas unitarias del transpilador (entorno Node) |
| **React Router DOM 7** | Navegación SPA, parámetros dinámicos y rutas protegidas |
| **React Hook Form 7** | Validación de los formularios de login y registro |
| **SweetAlert2** | Alertas del login, registro y cierre de sesión |
| **Bootstrap 5** | Diseño responsivo y componentes visuales |
| **ESLint 10** | Análisis estático |

---

## Requisitos

- Node.js 20 o superior (probado con Node 24).
- npm 10 o superior.

---

## Instalación

```bash
git clone https://github.com/Kfcdoc/Login.git
cd Login
npm install
```

### Variables de entorno

Copia el archivo de ejemplo y ajusta la URL si lo necesitas:

```bash
cp .env.example .env
```

```env
VITE_API_URL=https://rickandmortyapi.com/api/character
```

Webpack lee el archivo `.env` al arrancar y reemplaza `process.env.VITE_API_URL` en el código mediante `DefinePlugin`. Si el archivo no existe, se usa la URL pública de Rick and Morty como respaldo, por lo que la aplicación funciona sin configuración adicional.

### Comandos disponibles

| Comando | Descripción |
| --- | --- |
| `npm start` | Servidor de desarrollo en `http://localhost:3000` (o el puerto indicado en `PORT`) |
| `npm run build` | Compilación optimizada para producción en `dist/` |
| `npm test` | Ejecuta la suite de Jest del transpilador |
| `npm run lint` | Ejecuta ESLint sobre todo el proyecto |

Si el puerto 3000 está ocupado, puedes iniciar en otro puerto:

```bash
PORT=3100 npm start
```

---

## Estructura del proyecto

```text
Login/
├── .env.example                     # Ejemplo de variable de entorno
├── index.html                       # Documento base; Webpack inyecta el bundle
├── package.json                     # Dependencias y scripts
├── webpack.config.js                # Configuración de Webpack y dev server
├── babel.config.cjs                 # Presets de Babel (env + React)
├── jest.config.cjs                  # Configuración de Jest (entorno Node)
├── eslint.config.js                 # Reglas de ESLint
├── public/                          # Archivos estáticos copiados a dist/
├── tests/                           # Pruebas Jest por categoría
│   ├── prints.test.js
│   ├── variables.test.js
│   ├── functions.test.js
│   ├── control-flow.test.js
│   ├── loops.test.js
│   ├── data-structures.test.js
│   ├── strings.test.js
│   ├── operators.test.js
│   ├── errors.test.js
│   ├── validator.test.js
│   └── integration.test.js
└── src/
    ├── main.jsx                     # Punto de entrada: <Provider> + <App />
    ├── index.css                    # Estilos globales
    ├── assets/
    │   ├── App.jsx                  # Definición de rutas
    │   ├── routes/
    │   │   ├── RutasPrivadas.jsx    # Solo usuarios autenticados
    │   │   └── RutasPublicas.jsx    # Solo usuarios sin sesión
    │   └── pages/
    │       ├── Login.jsx            # Inicio de sesión
    │       ├── Register.jsx         # Registro de usuario
    │       ├── Home.jsx             # Inicio y personaje de la API
    │       ├── Usuarios.jsx         # Vista con parámetro :nombre
    │       ├── Transpilador.jsx     # Vista principal del transpilador
    │       └── Error.jsx            # Página 404
    ├── components/
    │   ├── Alertas.jsx              # Pila de alertas propias
    │   ├── BotonAccion.jsx          # Botón reutilizable con variantes
    │   └── useAlertas.js            # Hook de alertas con auto-cierre
    ├── context/
    │   ├── type.js                  # Constantes de acciones
    │   ├── Contexto.jsx             # Contexto de React
    │   ├── MiReducer.jsx            # Reducer de sesión
    │   └── Provider.jsx             # Estado global, login() y cerrar_sesion()
    ├── styles/
    │   └── transpilador.css         # Estilos de la vista del transpilador
    ├── transpiler/
    │   ├── errors.js                # TranspileError con línea y columna
    │   ├── lexer.js                 # Tokenizador
    │   ├── parser.js                # Parser recursivo y AST
    │   ├── generator.js             # Generación de Python
    │   ├── validator.js             # Validaciones previas
    │   └── index.js                 # API pública: transpile()
    └── utils/
        └── clipboard.js             # Copiado al portapapeles con respaldo
```

---

## Cómo funciona la aplicación

### Autenticación

La sesión se guarda en `localStorage` bajo la clave `usuario` y se comparte con Context API + `useReducer`:

- `login(sesion)` guarda el usuario y despacha `type.login`.
- `cerrar_sesion()` elimina la sesión y despacha `type.logout`.
- `RutasPrivadas` redirige a `/login` si no hay usuario.
- `RutasPublicas` redirige a `/transpilador` si ya hay sesión.

Al iniciar sesión o registrarse se muestra una alerta de SweetAlert2 y, al confirmarla, se navega a `/transpilador`.

### Rutas

| Ruta | Tipo | Componente | Descripción |
| --- | --- | --- | --- |
| `/` | Privada | `Home` | Inicio, personaje destacado y enlace al transpilador |
| `/personaje/:id` | Privada | `Home` | Personaje de la API según `:id` |
| `/usuario/:nombre` | Privada | `Usuarios` | Muestra el parámetro `:nombre` |
| `/transpilador` | Privada | `Transpilador` | Herramienta JavaScript → Python |
| `/login` | Pública | `Login` | Formulario de inicio de sesión |
| `/registro` | Pública | `Register` | Formulario de registro |
| `*` | Cualquiera | `Error` | Página 404 |

> En GitHub Pages estas rutas se resuelven con hash: `#/login`, `#/transpilador`, etc. En desarrollo local funciona igual porque el enrutador es el mismo.

---

## El transpilador

### Arquitectura por etapas

`src/transpiler/index.js` expone `transpile(source)` y orquesta cuatro pasos independientes:

1. **Validación** (`validator.js`): comprueba límites, delimitadores, cadenas/comentarios sin cerrar y construcciones no soportadas. Los mensajes incluyen la línea del error.
2. **Lexer** (`lexer.js`): convierte el texto en tokens con línea y columna. Reconoce números, cadenas, templates, identificadores, palabras clave, operadores y comentarios.
3. **Parser** (`parser.js`): analiza los tokens con descenso recursivo y construye un AST. Aplica precedencia y asociatividad de operadores.
4. **Generador** (`generator.js`): recorre el AST y produce Python con indentación de **4 espacios**, sin ejecutar nunca el código del usuario.

No se usa `eval()`, `Function()` ni ninguna forma de ejecución dinámica. La salida se muestra con `value`/`textContent` en un `textarea` de solo lectura.

### Construcciones soportadas

| Categoría | JavaScript | Python generado |
| --- | --- | --- |
| Impresión | `console.log("Hola");` | `print("Hola")` |
| Variables | `let x = 1;` `const y = 2;` `var z = 3;` | `x = 1` `y = 2` `z = 3` |
| Sin inicializar | `let x;` | `x = None` |
| Tipos | `true`, `false`, `null`, `undefined` | `True`, `False`, `None`, `None` |
| Aritmética | `+ - * / % **` | Igual |
| Comparación | `=== !== == != < > <= >=` | `== != == != < > <= >=` |
| Lógicos | `&& \|\| !` | `and or not` |
| Asignación compuesta | `+= -= *= /= %=` | Igual |
| Incremento | `x++` `x--` | `x += 1` `x -= 1` |
| Ternario | `a ? b : c` | `b if a else c` |
| Funciones | `function f(a, b) { return a + b; }` | `def f(a, b):` + `return a + b` |
| Arrow functions | `const f = (x) => x * 2;` | `def f(x):` + `return x * 2` |
| Condicionales | `if / else if / else` | `if / elif / else` |
| Switch | `switch (x) { case 1: ... break; default: ... }` | `if / elif / else` |
| For clásico | `for (let i = 0; i < 5; i++)` | `for i in range(5):` |
| For con paso | `for (let i = 0; i < 10; i += 2)` | `for i in range(0, 10, 2):` |
| For descendente | `for (let i = 10; i > 0; i--)` | `for i in range(10, 0, -1):` |
| For sobre `.length` | `for (let i = 0; i < a.length; i++)` | `for i in range(len(a)):` |
| For no convertible | `for (let i = 0; i < n; i *= 2)` | Bloque `while` equivalente |
| For infinito | `for (;;)` | `while True:` |
| While | `while (x < 3)` | `while x < 3:` |
| Do...while | `do { ... } while (x < 3);` | `while` con bandera `__first_iteration` |
| For...of | `for (const x of lista)` | `for x in lista:` |
| For...in | `for (const k in objeto)` | `for k in objeto:` (claves del diccionario) |
| Break / continue | `break;` `continue;` | `break` `continue` |
| Arrays | `[1, 2, 3]`, anidados | `[1, 2, 3]` |
| Objetos | `{ nombre: "Ana", edad: 30 }` | `{"nombre": "Ana", "edad": 30}` |
| Acceso | `obj.prop`, `obj["prop"]`, `arr[0]` | `obj["prop"]`, `obj["prop"]`, `arr[0]` |
| push | `arr.push(x)` / `arr.push(a, b)` | `arr.append(x)` / `arr.extend([a, b])` |
| pop / shift | `arr.pop()`, `arr.shift()` | `arr.pop()`, `arr.pop(0)` |
| unshift | `arr.unshift(x)` | `arr.insert(0, x)` |
| length | `arr.length` | `len(arr)` |
| Concatenación | `"Hola " + nombre` | `"Hola " + nombre` |
| Templates | `` `Hola ${nombre}` `` | `f"Hola {nombre}"` |
| Try / catch / finally | `try { } catch (e) { } finally { }` | `try:` / `except Exception as e:` / `finally:` |
| Throw | `throw new Error("x");` / `throw "x";` | `raise Exception("x")` |
| Comentarios | `// línea` y `/* bloque */` | `# línea` y `# bloque` |

### Validaciones

Antes de tokenizar se comprueba:

- **Vacío**: `transpile("")` lanza un error con código `EMPTY`.
- **Límites**: máximo 50 000 caracteres y 2 000 líneas (`LIMIT`).
- **Llaves, paréntesis y corchetes**: apertura/cierre y anidamiento correcto, ignorando cadenas y comentarios.
- **Cadenas y comentarios sin cerrar**: se informa la línea donde comenzaron.
- **Construcciones no soportadas**: clases, `async`/`await`, `import`/`export`, `yield`, `new` (salvo `new Error`), `typeof`, `instanceof`, `delete`, `void`, `this`, `super`, `debugger`, `with`, `eval`, `Function`, `?.`, `??`, `...`, desestructuración, `console.*` distinto de `log`, `NaN`, `Infinity`, `>>>` y expresiones regulares literales.

Cada error incluye `line`, `column`, `code` y un mensaje en español.

### Interfaz

- Dos paneles responsivos (JavaScript y Python) con tipografía monoespaciada.
- Contador de caracteres y límite visible.
- Botones **Transpilar**, **Limpiar** y **Copiar código resultante**, con estados hover y disabled.
- Alertas propias de tipo `success`, `error`, `warning` e `info`: se apilan, se cierran solas a los 4,5 segundos y también pueden cerrarse manualmente. No se usa `alert()`.
- El resultado se muestra en un `textarea` de solo lectura y el copiado usa la Clipboard API con respaldo mediante `textarea` temporal.

---

## Pruebas

La suite cubre cada categoría del transpilador y los errores de validación:

```bash
npm test
```

Resultado esperado: **11 suites y 139 pruebas aprobadas**.

También puedes verificar el estilo y la compilación:

```bash
npm run lint
npm run build
```

---

## Despliegue en GitHub Pages

El proyecto se publica en:

```text
https://kfcdoc.github.io/Proyecto-final/
```

La compilación de producción usa `publicPath = "/Proyecto-final/"` en `webpack.config.js`, de modo que el HTML, el bundle y los archivos estáticos se cargan desde la subcarpeta del repositorio.

El enrutador usa **HashRouter**, por lo que las rutas viajan en el hash y no necesitan un `404.html` ni reglas de reescritura en el servidor:

- `https://kfcdoc.github.io/Proyecto-final/#/login`
- `https://kfcdoc.github.io/Proyecto-final/#/transpilador`

El workflow `.github/workflows/deploy.yml` se ejecuta al hacer push a `main` o manualmente desde **Actions**. Realiza `npm ci`, `npm run build`, publica `dist/` como artefacto de Pages y despliega con `actions/deploy-pages`.

El build **no depende de `.env`**: `webpack.config.js` usa `https://rickandmortyapi.com/api/character` como respaldo cuando `VITE_API_URL` no está definida. No se sube ningún secreto ni archivo `.env`.

Si el repositorio cambia de nombre, actualiza `PUBLIC_PATH` en `webpack.config.js` para que coincida con la nueva subcarpeta.

---

## Flujo de prueba recomendado

1. Ejecuta `npm start` y abre `http://localhost:3000` (o el puerto configurado).
2. Sin sesión, la aplicación redirige a `/login`.
3. Entra a **Regístrate**, crea una cuenta y confirma la alerta: serás enviado a `/transpilador`.
4. Escribe JavaScript, por ejemplo:

   ```javascript
   const frutas = ["manzana", "pera"];
   frutas.push("uva");

   function listar(lista) {
     for (const fruta of lista) {
       console.log(`Fruta: ${fruta}`);
     }
   }

   listar(frutas);
   console.log(frutas.length);
   ```

5. Pulsa **Transpilar** y revisa el panel de Python.
6. Prueba **Copiar código resultante**, **Limpiar** y provoca errores (por ejemplo `if (true) {`) para ver las alertas con la línea del error.
7. Vuelve a **Inicio** o pulsa **Cerrar sesión** para comprobar la navegación.

---

## Limitaciones conocidas

El transpilador es una herramienta educativa, no un compilador completo. No soporta:

- **Clases** ni programación orientada a objetos (`class`, `this`, `super`, herencia).
- **Asincronía**: `async`/`await`, promesas, `setTimeout`, `fetch`.
- **Módulos**: `import`/`export`.
- **Generadores**: `yield`, `function*`.
- **Constructores** distintos de `new Error` (`new Date`, `new Map`, etc.).
- **Desestructuración** de arrays u objetos y **spread/rest** (`...`).
- **Encadenamiento opcional** (`?.`) y **nullish coalescing** (`??`).
- **Expresiones regulares** literales y los métodos de `RegExp`.
- **`typeof`**, `instanceof`, `delete`, `void`, `debugger`, `with`, `eval`, `Function`.
- **`NaN`** e **`Infinity`**.
- **`console`** más allá de `console.log` (`error`, `warn`, `table`, etc.).
- **Métodos de array y string** distintos de `push`, `pop`, `shift`, `unshift` y `length` (por ejemplo `map`, `filter`, `reduce`, `slice`, `split`, `join`, `toUpperCase`).
- **`for...in` sobre arrays**: en Python itera claves del diccionario, no índices.
- **Hoisting**: las funciones deben declararse antes de usarse.
- **`switch` con fall-through**: se traduce a `if/elif/else`; cada `case` es excluyente y `break` se ignora.
- **Coerción de tipos de JavaScript**: la concatenación de cadena y número puede requerir ajustes manuales en Python.
- **Operadores** `>>>` y comportamientos específicos de bit a bit con números de 32 bits.
- **Objetos como claves** o comportamientos avanzados de `this`.

Además, el código generado es una traducción estructural: no se ejecuta ni se valida con un intérprete de Python, por lo que conviene revisarlo antes de usarlo.
