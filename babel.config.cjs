module.exports = {
    presets: [
        [
            "@babel/preset-env",
            {
                targets: "defaults",
                modules: false,
            },
        ],
        [
            "@babel/preset-react",
            {
                runtime: "automatic",
                // Fuerza el runtime de producción (jsx) también en el build.
                // Sin esto, Babel puede emitir jsxDEV y la app no monta.
                development: false,
            },
        ],
    ],
};
