export default [
  // Vendored: o bundle Three.js + cena do escritório 3D (escritorio-3d-scene.js)
  // é código gerado/de terceiros, carregado sob demanda — não é fonte escrita à mão.
  { ignores: [".temp/**", ".vercel/**", "escritorio-3d-scene.js"] },
  {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: { ecmaVersion: "latest", sourceType: "module" },
    rules: {
      "constructor-super": "error",
      "for-direction": "error",
      "getter-return": "error",
      "no-async-promise-executor": "error",
      "no-cond-assign": "error",
      "no-const-assign": "error",
      "no-dupe-args": "error",
      "no-dupe-keys": "error",
      "no-duplicate-case": "error",
      "no-fallthrough": "error",
      "no-invalid-regexp": "error",
      "no-unreachable": "error",
      "use-isnan": "error",
      "valid-typeof": "error",
    },
  },
];
