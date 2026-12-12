export interface DadosEmpresa {
  nomeFantasia: string;
  razaoSocial?: string;
  cnpj: string;
  endereco: string;
  telefone: string;
  mensagemRodape: string;
}

export const EMPRESA_PADRAO: DadosEmpresa = {
  nomeFantasia: "PDV SYSTEM",
  razaoSocial: "PDV System Comércio Ltda",
  cnpj: "00.000.000/0001-00",
  endereco: "Endereço da Empresa, 123 - Centro",
  telefone: "(00) 00000-0000",
  mensagemRodape: "Obrigado pela preferência! Volte sempre.",
};

/**
 * Ponto único de integração para o futuro cadastro de empresa.
 * Quando o endpoint GET /api/empresa existir no backend, basta substituir
 * o corpo desta função pela chamada à API (mantendo EMPRESA_PADRAO como fallback).
 */
export async function buscarDadosEmpresa(): Promise<DadosEmpresa> {
  return EMPRESA_PADRAO;
}
