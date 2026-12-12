import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface FormaPagamentoResumo {
  formaPagamento: string;
  total: number;
  quantidade: number;
}

interface FaturamentoDia {
  data: string;
  total: number;
  quantidade: number;
}

interface VendaRecente {
  id: number;
  clienteNome: string;
  valorTotal: number;
  formaPagamento: string;
  statusPagamento: string;
  criadoEm: string;
}

interface DashboardResumo {
  faturamentoHoje: number;
  faturamentoTotal: number;
  totalVendasHoje: number;
  totalVendas: number;
  ticketMedio: number;
  vendasPorFormaPagamento: FormaPagamentoResumo[];
  faturamentoUltimos7Dias: FaturamentoDia[];
  ultimasVendas: VendaRecente[];
}

interface Produto {
  id: number;
  codigoBarras: string;
  nome: string;
  preco: number;
  quantidadeEstoque: number;
}

type PeriodoFiltro = "TODOS" | "HOJE" | "7_DIAS" | "30_DIAS" | "PERSONALIZADO";

const formatarMoeda = (valor: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor || 0);
};

const formatarDataHora = (dataIso?: string) => {
  if (!dataIso) return "-";
  const data = new Date(dataIso);
  return data.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatarDataParaApi = (data: Date) => {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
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

const CORES_PAGAMENTO = ["#6366f1", "#10b981", "#f59e0b", "#ec4899", "#06b6d4"];

export default function Dashboard() {
  const [resumo, setResumo] = useState<DashboardResumo | null>(null);
  const [produtosEstoqueBaixo, setProdutosEstoqueBaixo] = useState<Produto[]>(
    [],
  );
  const [totalClientes, setTotalClientes] = useState(0);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  // Estados do filtro de período para Formas de Pagamento
  const [periodoPagamento, setPeriodoPagamento] =
    useState<PeriodoFiltro>("TODOS");
  const [dataInicio, setDataInicio] = useState(() =>
    formatarDataParaApi(new Date()),
  );
  const [dataFim, setDataFim] = useState(() => formatarDataParaApi(new Date()));
  const [pagamentosFiltrados, setPagamentosFiltrados] = useState<
    FormaPagamentoResumo[]
  >([]);
  const [loadingPagamentos, setLoadingPagamentos] = useState(false);

  const obterParamsPeriodo = (
    periodo: PeriodoFiltro,
    inicioCustom: string,
    fimCustom: string,
  ) => {
    const hoje = new Date();
    const hojeStr = formatarDataParaApi(hoje);

    if (periodo === "HOJE") {
      return { dataInicio: hojeStr, dataFim: hojeStr };
    }
    if (periodo === "7_DIAS") {
      const inicio = new Date();
      inicio.setDate(hoje.getDate() - 6);
      return { dataInicio: formatarDataParaApi(inicio), dataFim: hojeStr };
    }
    if (periodo === "30_DIAS") {
      const inicio = new Date();
      inicio.setDate(hoje.getDate() - 29);
      return { dataInicio: formatarDataParaApi(inicio), dataFim: hojeStr };
    }
    if (periodo === "PERSONALIZADO") {
      const params: Record<string, string> = {};
      if (inicioCustom) params.dataInicio = inicioCustom;
      if (fimCustom) params.dataFim = fimCustom;
      return params;
    }
    return {};
  };

  const buscarPagamentosPorPeriodo = async (
    periodo: PeriodoFiltro,
    inicioCustom: string,
    fimCustom: string,
  ) => {
    try {
      setLoadingPagamentos(true);
      const params = obterParamsPeriodo(periodo, inicioCustom, fimCustom);
      const resp = await api.get<FormaPagamentoResumo[]>(
        "/api/vendas/resumo/pagamentos",
        { params },
      );
      setPagamentosFiltrados(resp.data);
    } catch (err) {
      console.error("Erro ao filtrar formas de pagamento:", err);
    } finally {
      setLoadingPagamentos(false);
    }
  };

  const carregarDados = async () => {
    try {
      setLoading(true);
      setErro("");

      const paramsPagamentos = obterParamsPeriodo(
        periodoPagamento,
        dataInicio,
        dataFim,
      );

      const [resumoResp, pagamentosResp, produtosResp, clientesResp] =
        await Promise.all([
          api.get<DashboardResumo>("/api/vendas/resumo"),
          api.get<FormaPagamentoResumo[]>("/api/vendas/resumo/pagamentos", {
            params: paramsPagamentos,
          }),
          api.get<Produto[]>("/api/produtos"),
          api.get("/api/clientes"),
        ]);

      setResumo(resumoResp.data);
      setPagamentosFiltrados(pagamentosResp.data);

      const criticos = produtosResp.data
        .filter((p) => p.quantidadeEstoque <= 10)
        .sort((a, b) => a.quantidadeEstoque - b.quantidadeEstoque);
      setProdutosEstoqueBaixo(criticos);

      setTotalClientes(clientesResp.data.length);
    } catch (err) {
      console.error("Erro ao carregar dashboard:", err);
      setErro("Não foi possível carregar os indicadores do servidor.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    carregarDados();
  }, []);

  const handleAlterarPeriodo = (novoPeriodo: PeriodoFiltro) => {
    setPeriodoPagamento(novoPeriodo);
    buscarPagamentosPorPeriodo(novoPeriodo, dataInicio, dataFim);
  };

  const handleAlterarDataInicio = (novaData: string) => {
    setDataInicio(novaData);
    buscarPagamentosPorPeriodo("PERSONALIZADO", novaData, dataFim);
  };

  const handleAlterarDataFim = (novaData: string) => {
    setDataFim(novaData);
    buscarPagamentosPorPeriodo("PERSONALIZADO", dataInicio, novaData);
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-3">
        <svg
          className="animate-spin h-9 w-9 text-indigo-500"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          ></circle>
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
        <span className="text-slate-400 font-medium">
          A carregar métricas do sistema...
        </span>
      </div>
    );
  }

  if (erro || !resumo) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4">
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl">
          {erro || "Erro ao carregar dados."}
        </div>
        <button
          onClick={carregarDados}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-medium transition-colors"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const dadosPizza = pagamentosFiltrados.map((item) => ({
    name: formatarFormaPagamento(item.formaPagamento),
    value: Number(item.total),
    quantidade: item.quantidade,
  }));

  const totalPagamentosPeriodo = dadosPizza.reduce(
    (acc, item) => acc + item.value,
    0,
  );

  return (
    <div className="h-full flex flex-col space-y-6 pb-6">
      {/* CABEÇALHO */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Dashboard
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Visão geral de faturamento, vendas e alertas de estoque em tempo
            real.
          </p>
        </div>

        <button
          onClick={carregarDados}
          className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-sm font-medium transition-all flex items-center gap-2"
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
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          Atualizar
        </button>
      </div>

      {/* CARDS DE KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Faturamento Hoje
            </span>
            <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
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
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-white">
            {formatarMoeda(resumo.faturamentoHoje)}
          </p>
          <p className="text-xs text-emerald-400 mt-1">
            {resumo.totalVendasHoje}{" "}
            {resumo.totalVendasHoje === 1
              ? "venda realizada hoje"
              : "vendas realizadas hoje"}
          </p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Faturamento Total
            </span>
            <span className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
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
                  d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-white">
            {formatarMoeda(resumo.faturamentoTotal)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {resumo.totalVendas} vendas acumuladas
          </p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Ticket Médio
            </span>
            <span className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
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
                  d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z"
                />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-white">
            {formatarMoeda(resumo.ticketMedio)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {totalClientes}{" "}
            {totalClientes === 1
              ? "cliente cadastrado"
              : "clientes cadastrados"}
          </p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Estoque Crítico
            </span>
            <span
              className={`p-2 rounded-lg ${
                produtosEstoqueBaixo.length > 0
                  ? "bg-red-500/10 text-red-400"
                  : "bg-emerald-500/10 text-emerald-400"
              }`}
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
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </span>
          </div>
          <p className="text-2xl font-bold text-white">
            {produtosEstoqueBaixo.length}{" "}
            <span className="text-base font-medium text-slate-400">itens</span>
          </p>
          <p
            className={`text-xs mt-1 ${
              produtosEstoqueBaixo.length > 0
                ? "text-red-400"
                : "text-emerald-400"
            }`}
          >
            {produtosEstoqueBaixo.length > 0
              ? "Produtos com 10 un. ou menos"
              : "Todos os produtos abastecidos"}
          </p>
        </div>
      </div>

      {/* GRÁFICOS (RECHARTS) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Faturamento Últimos 7 Dias */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-white">
              Faturamento dos Últimos 7 Dias
            </h2>
            <p className="text-xs text-slate-400">
              Evolução diária das vendas concluídas
            </p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={resumo.faturamentoUltimos7Dias}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="gradienteIndigo"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="data"
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  tickFormatter={(val) => `R$${val}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "12px",
                    color: "#f8fafc",
                  }}
                  formatter={(value: any) => [
                    formatarMoeda(Number(value || 0)),
                    "Faturamento",
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#gradienteIndigo)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Vendas por Forma de Pagamento */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold text-white">
                Formas de Pagamento
              </h2>
              <p className="text-xs text-slate-400">
                Total por meio de pagamento
              </p>
            </div>

            <select
              value={periodoPagamento}
              onChange={(e) =>
                handleAlterarPeriodo(e.target.value as PeriodoFiltro)
              }
              className="bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 outline-none focus:border-indigo-500"
            >
              <option value="TODOS">Todo o período</option>
              <option value="HOJE">Hoje</option>
              <option value="7_DIAS">Últimos 7 dias</option>
              <option value="30_DIAS">Últimos 30 dias</option>
              <option value="PERSONALIZADO">Personalizado</option>
            </select>
          </div>

          {periodoPagamento === "PERSONALIZADO" && (
            <div className="grid grid-cols-2 gap-2 mb-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  De
                </label>
                <input
                  type="date"
                  value={dataInicio}
                  onChange={(e) => handleAlterarDataInicio(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2 py-1.5 outline-none focus:border-indigo-500 [color-scheme:dark]"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Até
                </label>
                <input
                  type="date"
                  value={dataFim}
                  onChange={(e) => handleAlterarDataFim(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2 py-1.5 outline-none focus:border-indigo-500 [color-scheme:dark]"
                />
              </div>
            </div>
          )}

          {loadingPagamentos ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400 py-12">
              Atualizando período...
            </div>
          ) : dadosPizza.length === 0 ? (
            <div className="flex-1 flex flex-col justify-between">
              <div className="flex-1 flex items-center justify-center text-sm text-slate-500 py-12">
                Nenhuma venda neste período.
              </div>
              <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-sm">
                <span className="text-slate-300 font-bold">Total:</span>
                <span className="text-emerald-400 font-bold">
                  {formatarMoeda(0)}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between">
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dadosPizza}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={4}
                    >
                      {dadosPizza.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={CORES_PAGAMENTO[index % CORES_PAGAMENTO.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "12px",
                        color: "#f8fafc",
                      }}
                      formatter={(value: any) =>
                        formatarMoeda(Number(value || 0))
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div>
                <div className="mt-3 space-y-2">
                  {dadosPizza.map((item, index) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{
                            backgroundColor:
                              CORES_PAGAMENTO[index % CORES_PAGAMENTO.length],
                          }}
                        ></span>
                        <span className="text-slate-300 font-medium">
                          {item.name} ({item.quantidade})
                        </span>
                      </div>
                      <span className="text-white font-semibold">
                        {formatarMoeda(item.value)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between text-sm">
                  <span className="text-slate-300 font-bold">Total:</span>
                  <span className="text-emerald-400 font-bold">
                    {formatarMoeda(totalPagamentosPeriodo)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* LISTAS INFERIORES: ÚLTIMAS VENDAS + ALERTA DE ESTOQUE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Últimas Vendas */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-800 flex justify-between items-center">
            <div>
              <h2 className="text-base font-bold text-white">Últimas Vendas</h2>
              <p className="text-xs text-slate-400">
                5 transações mais recentes no caixa
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-800/60">
            {resumo.ultimasVendas.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Nenhuma venda registrada até o momento.
              </div>
            ) : (
              resumo.ultimasVendas.map((venda) => (
                <div
                  key={venda.id}
                  className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-800/30 transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-200">
                      #{venda.id} — {venda.clienteNome}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatarDataHora(venda.criadoEm)} •{" "}
                      {formatarFormaPagamento(venda.formaPagamento)}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-emerald-400">
                    {formatarMoeda(venda.valorTotal)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Alerta de Estoque Baixo */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
          <div className="p-5 border-b border-slate-800 flex justify-between items-center">
            <div>
              <h2 className="text-base font-bold text-white">
                Alertas de Estoque Baixo
              </h2>
              <p className="text-xs text-slate-400">
                Itens com 10 unidades ou menos disponíveis
              </p>
            </div>
            <Link
              to="/produtos"
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              Gerir estoque →
            </Link>
          </div>

          <div className="divide-y divide-slate-800/60">
            {produtosEstoqueBaixo.length === 0 ? (
              <div className="p-8 text-center text-sm text-emerald-400">
                Nenhum produto com estoque crítico no momento.
              </div>
            ) : (
              produtosEstoqueBaixo.slice(0, 5).map((produto) => (
                <div
                  key={produto.id}
                  className="px-5 py-3.5 flex items-center justify-between hover:bg-slate-800/30 transition-colors"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-200">
                      {produto.nome}
                    </p>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">
                      SKU: {produto.codigoBarras || "-"} •{" "}
                      {formatarMoeda(produto.preco)}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md text-xs font-bold bg-red-500/10 text-red-400 border border-red-500/20">
                    {produto.quantidadeEstoque} un
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
