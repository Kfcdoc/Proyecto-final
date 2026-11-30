import path from "node:path";
import { fileURLToPath } from "node:url";
import webpack from "webpack";
import HtmlWebpackPlugin from "html-webpack-plugin";
import CopyWebpackPlugin from "copy-webpack-plugin";
import dotenv from "dotenv";

// Carga las variables del archivo .env (si existe) antes de compilar.
dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Valor por defecto para que la app funcione aunque no exista .env.
const API_URL =
    process.env.VITE_API_URL || "https://rickandmortyapi.com/api/character";

// GitHub Pages sirve el sitio desde /<repositorio>/, no desde la raíz.
const PUBLIC_PATH = "/Proyecto-final/";

export default (env, argv) => {
    const isProduction = argv.mode === "production";

    return {
        mode: isProduction ? "production" : "development",
        entry: path.resolve(__dirname, "src/main.jsx"),
        output: {
            path: path.resolve(__dirname, "dist"),
            filename: "assets/[name].[contenthash:8].js",
            publicPath: isProduction ? PUBLIC_PATH : "/",
            clean: true,
        },
        resolve: {
            extensions: [".js", ".jsx"],
        },
        module: {
            rules: [
                {
                    test: /\.jsx?$/,
                    exclude: /node_modules/,
                    use: "babel-loader",
                },
                {
                    test: /\.css$/,
                    use: ["style-loader", "css-loader"],
                },
                {
                    test: /\.(png|jpe?g|gif|svg|webp)$/i,
                    type: "asset/resource",
                    generator: { filename: "assets/[name].[contenthash:8][ext]" },
                },
            ],
        },
        plugins: [
            new HtmlWebpackPlugin({
                template: path.resolve(__dirname, "index.html"),
            }),
            new CopyWebpackPlugin({
                patterns: [{ from: path.resolve(__dirname, "public"), to: "." }],
            }),
            new webpack.DefinePlugin({
                "process.env.VITE_API_URL": JSON.stringify(API_URL),
            }),
        ],
        devServer: {
            static: {
                directory: path.resolve(__dirname, "public"),
            },
            historyApiFallback: true,
            hot: true,
            port: Number(process.env.PORT) || 3000,
            open: false,
        },
        devtool: isProduction ? false : "source-map",
        performance: { hints: false },
        stats: "minimal",
    };
};
