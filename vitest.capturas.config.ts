import base from "./vitest.e2e.config";

// `npm run capturas`: refaz as capturas de tela do manifesto (public/capturas/), com o mesmo
// servidor e o mesmo Chrome sem janela dos testes de ponta a ponta.
export default { ...base, test: { ...base.test, include: ["e2e/gerar-capturas.ts"] } };
