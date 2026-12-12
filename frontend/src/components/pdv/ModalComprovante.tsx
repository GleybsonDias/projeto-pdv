import { useEffect, useState } from "react";
import {
  buscarDadosEmpresa,
  EMPRESA_PADRAO,
  type DadosEmpresa,
} from "../../services/empresaService";

export interface ItemComprovante {
  nome: string;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
}

export interface DadosComprovante {
  vendaId: number;
  dataHora: string;
  clienteNome?: string | null;
  clienteCpf?: string | null;
  operadorNome?: string | null;
  caixaId?: number | null;
  formaPagamento: string;
  statusPagamento?: string;
  valorTotal: number;
  itens: ItemComprovante[];
}

interface ModalComprovanteProps {
  dados: DadosComprovante;
  onClose: () => void;
  textoBotaoFechar?: string;
}

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor || 0);

const formatarDataHora = (dataIso?: string) => {
  if (!dataIso) return new Date().toLocaleString("pt-BR");
  return new Date(dataIso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

const formatarFormaPagamento = (forma: string) => {
  const mapa: Record<string, string> = {
    DINHEIRO: "Dinheiro",
    PIX: "Pix",
    CARTAO_FISICO: "Cartão (Maquininha)",
    CARTAO_ONLINE: "Cartão (Link Externo)",
    CARTAO_CREDITO: "Cartão de Crédito",
    CARTAO_DEBITO: "Cartão de Débito",
  };
  return mapa[forma] || forma;
};

const escapeHtml = (texto: string) =>
  texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");

export default function ModalComprovante({
  dados,
  onClose,
  textoBotaoFechar = "Fechar",
}: ModalComprovanteProps) {
  const [empresa, setEmpresa] = useState<DadosEmpresa>(EMPRESA_PADRAO);

  useEffect(() => {
    let ativo = true;
    buscarDadosEmpresa()
      .then((info) => {
        if (ativo && info) setEmpresa(info);
      })
      .catch(() => {
        if (ativo) setEmpresa(EMPRESA_PADRAO);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const isCancelada = dados.statusPagamento?.toUpperCase() === "CANCELADA";

  const handleImprimir = () => {
    const linhasItensHtml = dados.itens
      .map(
        (item) => `
          <tr>
            <td style="padding: 4px 0; text-align: left;">
              ${escapeHtml(item.nome)}<br/>
              <span style="font-size: 10px; color: #444;">
                ${item.quantidade}x ${formatarMoeda(item.precoUnitario)}
              </span>
            </td>
            <td style="padding: 4px 0; text-align: right; vertical-align: top; white-space: nowrap;">
              ${formatarMoeda(item.subtotal)}
            </td>
          </tr>
        `,
      )
      .join("");

    const htmlCupom = `
      <!DOCTYPE html>
      <html lang="pt-BR">
        <head>
          <meta charset="UTF-8" />
          <title>Comprovante Venda #${dados.vendaId}</title>
          <style>
            @page {
              margin: 6mm;
            }
            * {
              box-sizing: border-box;
            }
            body {
              margin: 0;
              padding: 0;
              font-family: "Courier New", Courier, monospace;
              color: #000;
              background: #fff;
              font-size: 12px;
              line-height: 1.4;
            }
            .cupom {
              width: 100%;
              max-width: 80mm;
              margin: 0 auto;
            }
            .centro {
              text-align: center;
            }
            .titulo {
              font-size: 16px;
              font-weight: bold;
              margin: 0 0 2px;
            }
            .divisor {
              border: 0;
              border-top: 1px dashed #000;
              margin: 8px 0;
            }
            .aviso-cancelada {
              border: 1px solid #000;
              padding: 4px;
              text-align: center;
              font-weight: bold;
              margin: 8px 0;
            }
            table {
              width: 100%;
              border-collapse: collapse;
            }
            .linha-info {
              display: flex;
              justify-content: space-between;
              gap: 8px;
              font-size: 11px;
            }
            .total {
              display: flex;
              justify-content: space-between;
              font-size: 15px;
              font-weight: bold;
              margin-top: 6px;
            }
            .rodape {
              text-align: center;
              font-size: 11px;
              margin-top: 10px;
            }
          </style>
        </head>
        <body>
          <div class="cupom">
            <div class="centro">
              <p class="titulo">${escapeHtml(empresa.nomeFantasia)}</p>
              ${empresa.razaoSocial ? `<div style="font-size: 11px;">${escapeHtml(empresa.razaoSocial)}</div>` : ""}
              <div style="font-size: 11px;">CNPJ: ${escapeHtml(empresa.cnpj)}</div>
              <div style="font-size: 11px;">${escapeHtml(empresa.endereco)}</div>
              <div style="font-size: 11px;">Tel: ${escapeHtml(empresa.telefone)}</div>
            </div>

            <hr class="divisor" />

            <div class="centro" style="font-weight: bold;">
              COMPROVANTE DE VENDA #${dados.vendaId}
            </div>
            <div class="centro" style="font-size: 10px;">
              DOCUMENTO NÃO FISCAL
            </div>

            ${isCancelada ? `<div class="aviso-cancelada">*** VENDA CANCELADA ***</div>` : ""}

            <hr class="divisor" />

            <div class="linha-info">
              <span>Data/Hora:</span>
              <span>${escapeHtml(formatarDataHora(dados.dataHora))}</span>
            </div>
            <div class="linha-info">
              <span>Caixa:</span>
              <span>#${dados.caixaId ?? "-"}</span>
            </div>
            <div class="linha-info">
              <span>Operador:</span>
              <span>${escapeHtml(dados.operadorNome || "Operador")}</span>
            </div>
            <div class="linha-info">
              <span>Cliente:</span>
              <span>${escapeHtml(dados.clienteNome || "Consumidor Final")}</span>
            </div>
            ${
              dados.clienteCpf
                ? `<div class="linha-info"><span>CPF:</span><span>${escapeHtml(dados.clienteCpf)}</span></div>`
                : ""
            }

            <hr class="divisor" />

            <table>
              <thead>
                <tr style="border-bottom: 1px dashed #000; font-size: 11px;">
                  <th style="text-align: left; padding-bottom: 4px;">ITEM</th>
                  <th style="text-align: right; padding-bottom: 4px;">SUBTOTAL</th>
                </tr>
              </thead>
              <tbody>
                ${linhasItensHtml}
              </tbody>
            </table>

            <hr class="divisor" />

            <div class="total">
              <span>TOTAL</span>
              <span>${formatarMoeda(dados.valorTotal)}</span>
            </div>
            <div class="linha-info" style="margin-top: 4px;">
              <span>Forma de Pagamento:</span>
              <strong>${escapeHtml(formatarFormaPagamento(dados.formaPagamento))}</strong>
            </div>

            <hr class="divisor" />

            <div class="rodape">
              <div>${escapeHtml(empresa.mensagemRodape)}</div>
            </div>
          </div>
        </body>
      </html>
    `;

    const idIframe = "iframe-impressao-comprovante";
    let iframe = document.getElementById(idIframe) as HTMLIFrameElement | null;

    if (!iframe) {
      iframe = document.createElement("iframe");
      iframe.id = idIframe;
      iframe.style.position = "fixed";
      iframe.style.right = "0";
      iframe.style.bottom = "0";
      iframe.style.width = "0";
      iframe.style.height = "0";
      iframe.style.border = "0";
      document.body.appendChild(iframe);
    }

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) return;

    doc.open();
    doc.write(htmlCupom);
    doc.close();

    setTimeout(() => {
      iframe?.contentWindow?.focus();
      iframe?.contentWindow?.print();
    }, 100);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* CABEÇALHO DO MODAL */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              Comprovante da Venda #{dados.vendaId}
            </h2>
            <p className="text-xs text-slate-400">
              Pré-visualização pronta para impressão ou PDF
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* PRÉ-VISUALIZAÇÃO ESTILO CUPOM TÉRMICO */}
        <div className="p-5 overflow-y-auto bg-slate-950/60 flex justify-center">
          <div className="w-full max-w-[320px] bg-[#fffef9] text-slate-900 font-mono text-xs p-5 rounded-lg shadow-xl border border-slate-300">
            <div className="text-center space-y-0.5">
              <p className="text-sm font-bold tracking-wide">
                {empresa.nomeFantasia}
              </p>
              {empresa.razaoSocial && (
                <p className="text-[11px] text-slate-600">
                  {empresa.razaoSocial}
                </p>
              )}
              <p className="text-[11px]">CNPJ: {empresa.cnpj}</p>
              <p className="text-[11px]">{empresa.endereco}</p>
              <p className="text-[11px]">Tel: {empresa.telefone}</p>
            </div>

            <div className="border-t border-dashed border-slate-400 my-3" />

            <div className="text-center">
              <p className="font-bold">COMPROVANTE DE VENDA #{dados.vendaId}</p>
              <p className="text-[10px] text-slate-500">DOCUMENTO NÃO FISCAL</p>
            </div>

            {isCancelada && (
              <div className="my-2 py-1 px-2 border border-red-600 text-red-700 text-center font-bold text-[11px] bg-red-50">
                *** VENDA CANCELADA ***
              </div>
            )}

            <div className="border-t border-dashed border-slate-400 my-3" />

            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Data/Hora:</span>
                <span className="text-right">
                  {formatarDataHora(dados.dataHora)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Caixa:</span>
                <span>#{dados.caixaId ?? "-"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Operador:</span>
                <span className="text-right">
                  {dados.operadorNome || "Operador"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Cliente:</span>
                <span className="text-right">
                  {dados.clienteNome || "Consumidor Final"}
                </span>
              </div>
              {dados.clienteCpf && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-600">CPF:</span>
                  <span>{dados.clienteCpf}</span>
                </div>
              )}
            </div>

            <div className="border-t border-dashed border-slate-400 my-3" />

            <div className="space-y-2">
              <div className="flex justify-between text-[11px] font-bold border-b border-dashed border-slate-300 pb-1">
                <span>ITEM</span>
                <span>SUBTOTAL</span>
              </div>

              {dados.itens.length === 0 ? (
                <p className="text-center text-slate-500 py-2">
                  Sem itens registrados.
                </p>
              ) : (
                dados.itens.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-start gap-2"
                  >
                    <div className="flex-1">
                      <p className="font-semibold leading-tight">{item.nome}</p>
                      <p className="text-[10px] text-slate-600">
                        {item.quantidade}x {formatarMoeda(item.precoUnitario)}
                      </p>
                    </div>
                    <span className="font-semibold whitespace-nowrap">
                      {formatarMoeda(item.subtotal)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-dashed border-slate-400 my-3" />

            <div className="flex justify-between items-center text-sm font-bold">
              <span>TOTAL</span>
              <span className={isCancelada ? "line-through text-red-700" : ""}>
                {formatarMoeda(dados.valorTotal)}
              </span>
            </div>

            <div className="flex justify-between text-[11px] mt-1">
              <span className="text-slate-600">Pagamento:</span>
              <span className="font-bold">
                {formatarFormaPagamento(dados.formaPagamento)}
              </span>
            </div>

            <div className="border-t border-dashed border-slate-400 my-3" />

            <p className="text-center text-[11px] text-slate-600">
              {empresa.mensagemRodape}
            </p>
          </div>
        </div>

        {/* RODAPÉ COM AÇÕES */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors"
          >
            {textoBotaoFechar}
          </button>
          <button
            onClick={handleImprimir}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold transition-colors flex items-center gap-2 shadow-lg shadow-indigo-600/20"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
              />
            </svg>
            Imprimir / Salvar PDF
          </button>
        </div>
      </div>
    </div>
  );
}
