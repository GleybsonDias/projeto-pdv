import { useEffect, useState } from "react";
import { api } from "../../services/api";

interface FormaPagamentoResumo {
  formaPagamento: string;
  total: number;
  quantidade: number;
}

interface CaixaResumo {
  caixaId: number;
  operadorNome: string;
  dataAbertura: string;
  status: string;
  saldoInicial: number;
  quantidadeVendas: number;
  faturamentoTotal: number;
  totalDinheiro: number;
  saldoEsperadoGaveta: number;
  vendasPorFormaPagamento: FormaPagamentoResumo[];
}

interface ModalFecharCaixaProps {
  caixaId: number;
  onClose: () => void;
  onConfirmarFechamento: () => Promise<void>;
  processando: boolean;
}

const formatarMoeda = (valor: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor || 0);

const formatarDataHora = (dataIso?: string) => {
  if (!dataIso) return "-";
  return new Date(dataIso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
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

export default function ModalFecharCaixa({
  caixaId,
  onClose,
  onConfirmarFechamento,
  processando,
}: ModalFecharCaixaProps) {
  const [resumo, setResumo] = useState<CaixaResumo | null>(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const carregarResumo = async () => {
      try {
        setLoading(true);
        const resp = await api.get<CaixaResumo>(
          `/api/caixas/${caixaId}/resumo`,
        );
        setResumo(resp.data);
      } catch (err) {
        console.error("Erro ao carregar resumo do caixa:", err);
        setErro("Não foi possível carregar o resumo financeiro do turno.");
      } finally {
        setLoading(false);
      }
    };
    carregarResumo();
  }, [caixaId]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        {/* CABEÇALHO */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">
              Fechamento de Caixa #{caixaId}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Confira os valores do turno antes de encerrar o caixa.
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={processando}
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

        {/* CORPO */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {loading ? (
            <div className="py-12 text-center text-slate-400 text-sm">
              Calculando fechamento do turno...
            </div>
          ) : erro || !resumo ? (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm">
              {erro || "Erro ao carregar resumo."}
            </div>
          ) : (
            <>
              {/* INFO DO TURNO */}
              <div className="grid grid-cols-2 gap-3 bg-slate-950/60 border border-slate-800 rounded-xl p-4 text-xs">
                <div>
                  <span className="text-slate-500 block">Operador</span>
                  <span className="text-slate-200 font-semibold text-sm">
                    {resumo.operadorNome}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Aberto em</span>
                  <span className="text-slate-200 font-semibold text-sm">
                    {formatarDataHora(resumo.dataAbertura)}
                  </span>
                </div>
              </div>

              {/* RESUMO PRINCIPAL */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-4">
                  <span className="text-xs text-slate-400 block">
                    Saldo Inicial (Troco)
                  </span>
                  <span className="text-lg font-bold text-white mt-1 block">
                    {formatarMoeda(resumo.saldoInicial)}
                  </span>
                </div>
                <div className="bg-slate-800/40 border border-slate-700/60 rounded-xl p-4">
                  <span className="text-xs text-slate-400 block">
                    Faturamento ({resumo.quantidadeVendas}{" "}
                    {resumo.quantidadeVendas === 1 ? "venda" : "vendas"})
                  </span>
                  <span className="text-lg font-bold text-indigo-400 mt-1 block">
                    {formatarMoeda(resumo.faturamentoTotal)}
                  </span>
                </div>
              </div>

              {/* DETALHAMENTO POR FORMA DE PAGAMENTO */}
              <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                  Vendas por Forma de Pagamento
                </h3>
                {resumo.vendasPorFormaPagamento.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    Nenhuma venda realizada neste turno.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {resumo.vendasPorFormaPagamento.map((item) => (
                      <div
                        key={item.formaPagamento}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-slate-300">
                          {formatarFormaPagamento(item.formaPagamento)}{" "}
                          <span className="text-xs text-slate-500">
                            ({item.quantidade}x)
                          </span>
                        </span>
                        <span className="font-semibold text-white">
                          {formatarMoeda(item.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* VALOR ESPERADO EM GAVETA */}
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400 block">
                    Esperado em Gaveta (Dinheiro)
                  </span>
                  <span className="text-xs text-slate-400">
                    Saldo inicial ({formatarMoeda(resumo.saldoInicial)}) +
                    Dinheiro ({formatarMoeda(resumo.totalDinheiro)})
                  </span>
                </div>
                <span className="text-2xl font-bold text-emerald-400">
                  {formatarMoeda(resumo.saldoEsperadoGaveta)}
                </span>
              </div>
            </>
          )}
        </div>

        {/* RODAPÉ */}
        <div className="p-5 bg-slate-950/50 border-t border-slate-800 flex justify-end gap-3">
          <button
            onClick={onClose}
            disabled={processando}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirmarFechamento}
            disabled={processando || loading || !!erro}
            className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {processando ? "Fechando caixa..." : "Confirmar Fechamento"}
          </button>
        </div>
      </div>
    </div>
  );
}
