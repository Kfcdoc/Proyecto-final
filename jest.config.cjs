module.exports = {
    testEnvironment: "node",
    roots: ["<rootDir>/tests"],
    testMatch: ["**/*.test.js"],
    transform: {},
    moduleFileExtensions: ["js"],
    collectCoverageFrom: ["src/transpiler/**/*.js"],
};
