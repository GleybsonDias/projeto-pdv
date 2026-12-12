import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { api } from "../services/api";
import ModalComprovante, {
  type DadosComprovante,
} from "../components/pdv/ModalComprovante";

interface Cliente {
  id: number;
  nome: string;
  cpf?: string;
}

interface Usuario {
  id: number;
  nome: string;
}

interface Caixa {
  id: number;
  usuario?: Usuario;
}

interface Venda {
  id: number;
  caixa?: Caixa;
  cliente?: Cliente | null;
  valorTotal: number;
  formaPagamento: string;
  statusPagamento: string;
  criadoEm: string;
}

interface ItemVendaDTO {
  id: number;
  produtoId: number;
  produtoNome: string;
  codigoBarras: string;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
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
    CARTAO_FISICO: "Cartão (Físico)",
    CARTAO_ONLINE: "Cartão (Online)",
    CARTAO_CREDITO: "Cartão de Crédito",
    CARTAO_DEBITO: "Cartão de Débito",
  };
  return mapa[forma] || forma;
};

export default function Vendas() {
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  // Filtros
  const [busca, setBusca] = useState("");
  const [filtroPagamento, setFiltroPagamento] = useState("TODOS");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  // Modal de detalhes da venda
  const [vendaSelecionada, setVendaSelecionada] = useState<Venda | null>(null);
  const [itensVenda, setItensVenda] = useState<ItemVendaDTO[]>([]);
  const [loadingItens, setLoadingItens] = useState(false);

  // Modal de cancelamento
  const [vendaParaCancelar, setVendaParaCancelar] = useState<Venda | null>(
    null,
  );
  const [cancelando, setCancelando] = useState(false);

  // Modal de comprovante (reimpressão)
  const [comprovanteVenda, setComprovanteVenda] =
    useState<DadosComprovante | null>(null);
  const [carregandoReciboId, setCarregandoReciboId] = useState<number | null>(
    null,
  );

  const carregarVendas = async () => {
    try {
      setLoading(true);
      setErro("");
      const resp = await api.get<Venda[]>("/api/vendas");
      const ordenadas = [...resp.data].sort(
        (a, b) =>
          new Date(b.criadoEm || 0).getTime() -
          new Date(a.criadoEm || 0).getTime(),
      );
      setVendas(ordenadas);
    } catch (err) {
      console.error("Erro ao carregar histórico de vendas:", err);
      setErro("Não foi possível carregar o histórico de vendas.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarVendas();
  }, []);

  const abrirDetalhesVenda = async (venda: Venda) => {
    setVendaSelecionada(venda);
    setItensVenda([]);
    try {
      setLoadingItens(true);
      const resp = await api.get<ItemVendaDTO[]>(
        `/api/vendas/${venda.id}/itens`,
      );
      setItensVenda(resp.data);
    } catch (err) {
      console.error("Erro ao buscar itens da venda:", err);
    } finally {
      setLoadingItens(false);
    }
  };

  const montarComprovante = (
    venda: Venda,
    itens: ItemVendaDTO[],
  ): DadosComprovante => ({
    vendaId: venda.id,
    dataHora: venda.criadoEm,
    clienteNome: venda.cliente?.nome ?? null,
    clienteCpf: venda.cliente?.cpf ?? null,
    operadorNome: venda.caixa?.usuario?.nome || "Operador",
    caixaId: venda.caixa?.id ?? null,
    formaPagamento: venda.formaPagamento,
    statusPagamento: venda.statusPagamento,
    valorTotal: Number(venda.valorTotal || 0),
    itens: itens.map((item) => ({
      nome: item.produtoNome,
      quantidade: item.quantidade,
      precoUnitario: Number(item.precoUnitario || 0),
      subtotal: Number(item.subtotal || 0),
    })),
  });

  const abrirComprovanteDaTabela = async (venda: Venda) => {
    try {
      setCarregandoReciboId(venda.id);
      const resp = await api.get<ItemVendaDTO[]>(
        `/api/vendas/${venda.id}/itens`,
      );
      setComprovanteVenda(montarComprovante(venda, resp.data));
    } catch (err) {
      console.error("Erro ao gerar comprovante:", err);
      toast.error("Não foi possível carregar os itens para o comprovante.");
    } finally {
      setCarregandoReciboId(null);
    }
  };

  const confirmarCancelamento = async () => {
    if (!vendaParaCancelar) return;

    try {
      setCancelando(true);
      await api.put(`/api/vendas/${vendaParaCancelar.id}/cancelar`);

      setVendas((prev) =>
        prev.map((v) =>
          v.id === vendaParaCancelar.id
            ? { ...v, statusPagamento: "CANCELADA" }
            : v,
        ),
      );

      toast.success(
        `Venda #${vendaParaCancelar.id} cancelada e estoque estornado!`,
      );
      setVendaParaCancelar(null);
    } catch (error: any) {
      console.error("Erro ao cancelar venda:", error);
      const msgBackend =
        typeof error.response?.data === "string" ? error.response.data : null;
      toast.error(msgBackend || "Não foi possível cancelar a venda.");
    } finally {
      setCancelando(false);
    }
  };

  const limparFiltros = () => {
    setBusca("");
    setFiltroPagamento("TODOS");
    setDataInicio("");
    setDataFim("");
  };

  const vendasFiltradas = vendas.filter((venda) => {
    const termo = busca.trim().toLowerCase();
    const nomeCliente = (
      venda.cliente?.nome || "Consumidor Final"
    ).toLowerCase();
    const cpfCliente = (venda.cliente?.cpf || "").toLowerCase();
    const idStr = String(venda.id);

    const bateBusca =
      !termo ||
      idStr.includes(termo) ||
      nomeCliente.includes(termo) ||
      cpfCliente.includes(termo);

    const batePagamento =
      filtroPagamento === "TODOS" || venda.formaPagamento === filtroPagamento;

    const dataVendaStr = venda.criadoEm ? venda.criadoEm.slice(0, 10) : "";
    const bateInicio =
      !dataInicio || (dataVendaStr && dataVendaStr >= dataInicio);
    const bateFim = !dataFim || (dataVendaStr && dataVendaStr <= dataFim);

    return bateBusca && batePagamento && bateInicio && bateFim;
  });

  const vendasAtivasFiltradas = vendasFiltradas.filter(
    (v) => v.statusPagamento?.toUpperCase() !== "CANCELADA",
  );

  const totalFiltrado = vendasAtivasFiltradas.reduce(
    (acc, v) => acc + Number(v.valorTotal || 0),
    0,
  );

  return (
    <div className="h-full flex flex-col space-y-6 pb-6">
      {/* CABEÇALHO */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Histórico de Vendas
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Consulte vendas concluídas, clientes vinculados e itens de cada
            pedido.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-right">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
              Total Válido ({vendasAtivasFiltradas.length})
            </span>
            <span className="text-base font-bold text-emerald-400">
              {formatarMoeda(totalFiltrado)}
            </span>
          </div>

          <button
            onClick={carregarVendas}
            className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
          >
            Atualizar
          </button>
        </div>
      </div>

      {/* BARRA DE FILTROS */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <div className="md:col-span-2">
          <label className="block text-xs text-slate-400 mb-1">
            Pesquisar (ID, Cliente ou CPF)
          </label>
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Ex: #12, João, 000.000..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">Pagamento</label>
          <select
            value={filtroPagamento}
            onChange={(e) => setFiltroPagamento(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500"
          >
            <option value="TODOS">Todas as formas</option>
            <option value="DINHEIRO">Dinheiro</option>
            <option value="PIX">Pix</option>
            <option value="CARTAO_FISICO">Cartão (Físico)</option>
            <option value="CARTAO_ONLINE">Cartão (Online)</option>
            <option value="CARTAO_CREDITO">Cartão de Crédito</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400 mb-1">De</label>
          <input
            type="date"
            value={dataInicio}
            onChange={(e) => setDataInicio(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500 [color-scheme:dark]"
          />
        </div>

        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <label className="block text-xs text-slate-400 mb-1">Até</label>
            <input
              type="date"
              value={dataFim}
              onChange={(e) => setDataFim(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500 [color-scheme:dark]"
            />
          </div>
          {(busca || filtroPagamento !== "TODOS" || dataInicio || dataFim) && (
            <button
              onClick={limparFiltros}
              title="Limpar filtros"
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium transition-colors"
            >
              Limpar
            </button>
          )}
        </div>
      </div>

      {/* TABELA DE VENDAS */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden flex-1 flex flex-col">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            Carregando histórico de vendas...
          </div>
        ) : erro ? (
          <div className="p-8 text-center text-red-400 text-sm">{erro}</div>
        ) : vendasFiltradas.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            Nenhuma venda encontrada para os filtros selecionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/40 text-xs uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-5">Venda</th>
                  <th className="py-3.5 px-5">Data / Hora</th>
                  <th className="py-3.5 px-5">Cliente</th>
                  <th className="py-3.5 px-5">Pagamento</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Total</th>
                  <th className="py-3.5 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-sm">
                {vendasFiltradas.map((venda) => {
                  const isCancelada =
                    venda.statusPagamento?.toUpperCase() === "CANCELADA";

                  return (
                    <tr
                      key={venda.id}
                      className={`transition-colors ${
                        isCancelada
                          ? "bg-red-950/10 opacity-75"
                          : "hover:bg-slate-800/30"
                      }`}
                    >
                      <td className="py-3.5 px-5 font-mono font-bold text-indigo-400">
                        #{venda.id}
                      </td>
                      <td className="py-3.5 px-5 text-slate-300">
                        {formatarDataHora(venda.criadoEm)}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="text-slate-200 font-medium block">
                          {venda.cliente?.nome || "Consumidor Final"}
                        </span>
                        {venda.cliente?.cpf && (
                          <span className="text-xs text-slate-500 font-mono">
                            {venda.cliente.cpf}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
                          {formatarFormaPagamento(venda.formaPagamento)}
                        </span>
                      </td>
                      <td className="py-3.5 px-5">
                        {isCancelada ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
                            CANCELADA
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            {venda.statusPagamento || "APROVADO"}
                          </span>
                        )}
                      </td>
                      <td
                        className={`py-3.5 px-5 text-right font-bold ${
                          isCancelada
                            ? "text-slate-500 line-through"
                            : "text-white"
                        }`}
                      >
                        {formatarMoeda(venda.valorTotal)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => abrirDetalhesVenda(venda)}
                            className="px-3 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500 text-indigo-400 hover:text-white text-xs font-semibold transition-colors"
                          >
                            Ver Itens
                          </button>

                          <button
                            onClick={() => abrirComprovanteDaTabela(venda)}
                            disabled={carregandoReciboId === venda.id}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white text-xs font-semibold transition-colors disabled:opacity-50"
                          >
                            {carregandoReciboId === venda.id
                              ? "Gerando..."
                              : "Recibo"}
                          </button>

                          {!isCancelada && (
                            <button
                              onClick={() => setVendaParaCancelar(venda)}
                              className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white text-xs font-semibold transition-colors"
                            >
                              Cancelar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL DE DETALHES DA VENDA */}
      {vendaSelecionada && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Detalhes da Venda #{vendaSelecionada.id}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Realizada em {formatarDataHora(vendaSelecionada.criadoEm)} •
                  Caixa #{vendaSelecionada.caixa?.id || "-"}
                </p>
              </div>
              <button
                onClick={() => setVendaSelecionada(null)}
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

            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-950/60 border border-slate-800 rounded-xl p-4 text-xs">
                <div>
                  <span className="text-slate-500 block">Cliente</span>
                  <span className="text-slate-200 font-semibold text-sm">
                    {vendaSelecionada.cliente?.nome || "Consumidor Final"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">
                    Forma de Pagamento
                  </span>
                  <span className="text-slate-200 font-semibold text-sm">
                    {formatarFormaPagamento(vendaSelecionada.formaPagamento)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Operador</span>
                  <span className="text-slate-200 font-semibold text-sm">
                    {vendaSelecionada.caixa?.usuario?.nome || "Operador"}
                  </span>
                </div>
              </div>

              <div className="border border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-950/60 border-b border-slate-800 text-xs uppercase text-slate-400">
                      <th className="py-2.5 px-4">Produto</th>
                      <th className="py-2.5 px-4 text-center">Qtd</th>
                      <th className="py-2.5 px-4 text-right">Unitário</th>
                      <th className="py-2.5 px-4 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {loadingItens ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 text-center text-slate-400 text-xs"
                        >
                          Carregando itens da venda...
                        </td>
                      </tr>
                    ) : itensVenda.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="py-8 text-center text-slate-500 text-xs"
                        >
                          Nenhum item vinculado a esta venda.
                        </td>
                      </tr>
                    ) : (
                      itensVenda.map((item) => (
                        <tr key={item.id}>
                          <td className="py-3 px-4">
                            <span className="text-slate-200 font-medium block">
                              {item.produtoNome}
                            </span>
                            <span className="text-xs text-slate-500 font-mono">
                              SKU: {item.codigoBarras || "-"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center text-slate-300 font-semibold">
                            {item.quantidade}x
                          </td>
                          <td className="py-3 px-4 text-right text-slate-400">
                            {formatarMoeda(item.precoUnitario)}
                          </td>
                          <td className="py-3 px-4 text-right text-white font-semibold">
                            {formatarMoeda(item.subtotal)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-sm font-semibold text-slate-300">
                  Valor Total da Venda
                </span>
                <span
                  className={`text-2xl font-bold ${
                    vendaSelecionada.statusPagamento?.toUpperCase() ===
                    "CANCELADA"
                      ? "text-red-400 line-through"
                      : "text-emerald-400"
                  }`}
                >
                  {formatarMoeda(vendaSelecionada.valorTotal)}
                </span>
              </div>
            </div>

            <div className="p-4 bg-slate-950/50 border-t border-slate-800 flex justify-end gap-3">
              <button
                onClick={() =>
                  setComprovanteVenda(
                    montarComprovante(vendaSelecionada, itensVenda),
                  )
                }
                disabled={loadingItens}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors disabled:opacity-50"
              >
                Imprimir Comprovante
              </button>
              <button
                onClick={() => setVendaSelecionada(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE CANCELAMENTO */}
      {vendaParaCancelar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>

              <div>
                <h2 className="text-lg font-bold text-white">
                  Cancelar Venda #{vendaParaCancelar.id}?
                </h2>
                <p className="text-sm text-slate-400 mt-1">
                  O valor de{" "}
                  <span className="text-white font-semibold">
                    {formatarMoeda(vendaParaCancelar.valorTotal)}
                  </span>{" "}
                  será removido do faturamento e os itens comprados retornarão
                  automaticamente ao estoque. Esta ação não pode ser desfeita.
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-950/50 border-t border-slate-800 flex justify-end gap-3">
              <button
                onClick={() => setVendaParaCancelar(null)}
                disabled={cancelando}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm font-medium transition-colors disabled:opacity-50"
              >
                Voltar
              </button>
              <button
                onClick={confirmarCancelamento}
                disabled={cancelando}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-colors disabled:opacity-50"
              >
                {cancelando ? "Cancelando..." : "Confirmar Cancelamento"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE COMPROVANTE */}
      {comprovanteVenda && (
        <ModalComprovante
          dados={comprovanteVenda}
          onClose={() => setComprovanteVenda(null)}
        />
      )}
    </div>
  );
}
