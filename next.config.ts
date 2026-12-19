import type { NextConfig } from "next";

// agentRules: false impede que `next dev` acrescente ao AGENTS.md o bloco de instruções para
// agentes de IA (e remove o bloco, se houver). Documentado no Next instalado:
// node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/agentRules.md
const nextConfig: NextConfig = {
  agentRules: false,
  // os prompts são lidos como arquivo em tempo de execução: sem isto, não iriam para a Vercel
  outputFileTracingIncludes: { "/api/conversa": ["./config/prompts/*.md"] },
};

export default nextConfig;
