package pdv_api.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pdv_api.dtos.DashboardResumoDTO;
import pdv_api.dtos.ItemVendaDTO;
import pdv_api.models.Caixa;
import pdv_api.models.Cliente;
import pdv_api.models.ItemVenda;
import pdv_api.models.Produto;
import pdv_api.models.Venda;
import pdv_api.repositories.CaixaRepository;
import pdv_api.repositories.ClienteRepository;
import pdv_api.repositories.ItemVendaRepository;
import pdv_api.repositories.ProdutoRepository;
import pdv_api.repositories.VendaRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class VendaService {

    @Autowired
    private VendaRepository vendaRepository;

    @Autowired
    private CaixaRepository caixaRepository;

    @Autowired
    private ClienteRepository clienteRepository;

    @Autowired
    private ItemVendaRepository itemVendaRepository;

    @Autowired
    private ProdutoRepository produtoRepository;

    public List<Venda> listarTodos() {
        return vendaRepository.findAll();
    }

    public Venda salvar(Venda venda) {
        // 1. Vai à base de dados procurar o Caixa pelo ID enviado na requisição
        Caixa caixa = caixaRepository.findById(venda.getCaixa().getId())
                .orElseThrow(() -> new RuntimeException("Erro: Caixa não encontrado."));

        // 2. Regra de Negócio: Se o status não for ABERTO, bloqueia a operação
        if (!"ABERTO".equals(caixa.getStatus())) {
            throw new RuntimeException("Operação negada: O caixa selecionado está " + caixa.getStatus());
        }

        venda.setCaixa(caixa);

        // 3. Se um cliente foi informado na venda, busca e vincula a entidade do banco
        if (venda.getCliente() != null && venda.getCliente().getId() != null) {
            Cliente cliente = clienteRepository.findById(venda.getCliente().getId())
                    .orElseThrow(() -> new RuntimeException("Erro: Cliente não encontrado."));
            venda.setCliente(cliente);
        } else {
            venda.setCliente(null);
        }

        // 4. Salva a venda com o caixa e o cliente (se houver) devidamente vinculados
        return vendaRepository.save(venda);
    }

    @Transactional
    public Venda cancelarVenda(Long id) {
        Venda venda = vendaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Venda não encontrada."));

        if ("CANCELADA".equalsIgnoreCase(venda.getStatusPagamento())) {
            throw new RuntimeException("Esta venda já se encontra cancelada.");
        }

        // Estorna a quantidade de cada item de volta para o estoque do produto
        List<ItemVenda> itens = itemVendaRepository.findByVendaId(id);
        for (ItemVenda item : itens) {
            Produto produto = item.getProduto();
            if (produto != null && item.getQuantidade() != null) {
                int estoqueAtual = produto.getQtdEstoque() != null ? produto.getQtdEstoque() : 0;
                produto.setQtdEstoque(estoqueAtual + item.getQuantidade());
                produtoRepository.save(produto);
            }
        }

        venda.setStatusPagamento("CANCELADA");
        return vendaRepository.save(venda);
    }

    public DashboardResumoDTO obterResumoDashboard() {
        List<Venda> vendas = vendaRepository.findAll().stream()
                .filter(v -> !"CANCELADA".equalsIgnoreCase(v.getStatusPagamento()))
                .collect(Collectors.toList());

        LocalDate hoje = LocalDate.now();
        DateTimeFormatter formatterDia = DateTimeFormatter.ofPattern("dd/MM");

        BigDecimal faturamentoTotal = BigDecimal.ZERO;
        BigDecimal faturamentoHoje = BigDecimal.ZERO;
        long totalVendasHoje = 0;

        Map<String, BigDecimal> totalPorForma = new LinkedHashMap<>();
        Map<String, Long> qtdPorForma = new LinkedHashMap<>();

        // Prepara os últimos 7 dias em ordem cronológica (mesmo dias sem vendas)
        Map<LocalDate, BigDecimal> totalPorDia = new LinkedHashMap<>();
        Map<LocalDate, Long> qtdPorDia = new LinkedHashMap<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate dia = hoje.minusDays(i);
            totalPorDia.put(dia, BigDecimal.ZERO);
            qtdPorDia.put(dia, 0L);
        }

        for (Venda v : vendas) {
            BigDecimal valor = v.getValorTotal() != null ? v.getValorTotal() : BigDecimal.ZERO;
            faturamentoTotal = faturamentoTotal.add(valor);

            if (v.getCriadoEm() != null) {
                LocalDate dataVenda = v.getCriadoEm().toLocalDate();
                if (dataVenda.equals(hoje)) {
                    faturamentoHoje = faturamentoHoje.add(valor);
                    totalVendasHoje++;
                }
                if (totalPorDia.containsKey(dataVenda)) {
                    totalPorDia.put(dataVenda, totalPorDia.get(dataVenda).add(valor));
                    qtdPorDia.put(dataVenda, qtdPorDia.get(dataVenda) + 1);
                }
            }

            String forma = v.getFormaPagamento() != null ? v.getFormaPagamento() : "OUTROS";
            totalPorForma.put(forma, totalPorForma.getOrDefault(forma, BigDecimal.ZERO).add(valor));
            qtdPorForma.put(forma, qtdPorForma.getOrDefault(forma, 0L) + 1);
        }

        long totalVendas = vendas.size();
        BigDecimal ticketMedio = totalVendas > 0
                ? faturamentoTotal.divide(BigDecimal.valueOf(totalVendas), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        List<DashboardResumoDTO.FormaPagamentoResumo> listaFormas = totalPorForma.entrySet().stream()
                .map(entry -> new DashboardResumoDTO.FormaPagamentoResumo(
                        entry.getKey(),
                        entry.getValue(),
                        qtdPorForma.getOrDefault(entry.getKey(), 0L)))
                .collect(Collectors.toList());

        List<DashboardResumoDTO.FaturamentoDia> listaDias = new ArrayList<>();
        for (Map.Entry<LocalDate, BigDecimal> entry : totalPorDia.entrySet()) {
            listaDias.add(new DashboardResumoDTO.FaturamentoDia(
                    entry.getKey().format(formatterDia),
                    entry.getValue(),
                    qtdPorDia.getOrDefault(entry.getKey(), 0L)));
        }

        List<DashboardResumoDTO.VendaRecente> ultimasVendas = vendas.stream()
                .sorted(Comparator.comparing(
                        Venda::getCriadoEm,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(5)
                .map(v -> new DashboardResumoDTO.VendaRecente(
                        v.getId(),
                        v.getCliente() != null ? v.getCliente().getNome() : "Consumidor Final",
                        v.getValorTotal(),
                        v.getFormaPagamento(),
                        v.getStatusPagamento(),
                        v.getCriadoEm()))
                .collect(Collectors.toList());

        return new DashboardResumoDTO(
                faturamentoHoje,
                faturamentoTotal,
                totalVendasHoje,
                totalVendas,
                ticketMedio,
                listaFormas,
                listaDias,
                ultimasVendas);
    }

    public List<DashboardResumoDTO.FormaPagamentoResumo> obterResumoPagamentosPorPeriodo(
            LocalDate dataInicio, LocalDate dataFim) {
        List<Venda> vendas = vendaRepository.findAll();

        Map<String, BigDecimal> totalPorForma = new LinkedHashMap<>();
        Map<String, Long> qtdPorForma = new LinkedHashMap<>();

        for (Venda v : vendas) {
            if ("CANCELADA".equalsIgnoreCase(v.getStatusPagamento())) {
                continue;
            }

            if (dataInicio != null || dataFim != null) {
                if (v.getCriadoEm() == null) {
                    continue;
                }
                LocalDate dataVenda = v.getCriadoEm().toLocalDate();
                if (dataInicio != null && dataVenda.isBefore(dataInicio)) {
                    continue;
                }
                if (dataFim != null && dataVenda.isAfter(dataFim)) {
                    continue;
                }
            }

            BigDecimal valor = v.getValorTotal() != null ? v.getValorTotal() : BigDecimal.ZERO;
            String forma = v.getFormaPagamento() != null ? v.getFormaPagamento() : "OUTROS";

            totalPorForma.put(forma, totalPorForma.getOrDefault(forma, BigDecimal.ZERO).add(valor));
            qtdPorForma.put(forma, qtdPorForma.getOrDefault(forma, 0L) + 1);
        }

        return totalPorForma.entrySet().stream()
                .map(entry -> new DashboardResumoDTO.FormaPagamentoResumo(
                        entry.getKey(),
                        entry.getValue(),
                        qtdPorForma.getOrDefault(entry.getKey(), 0L)))
                .collect(Collectors.toList());
    }

    public List<ItemVendaDTO> listarItensDaVenda(Long vendaId) {
        List<ItemVenda> itens = itemVendaRepository.findByVendaId(vendaId);
        return itens.stream().map(item -> {
            BigDecimal preco = item.getPrecoUnitario() != null ? item.getPrecoUnitario() : BigDecimal.ZERO;
            int qtd = item.getQuantidade() != null ? item.getQuantidade() : 0;
            BigDecimal subtotal = preco.multiply(BigDecimal.valueOf(qtd));

            return new ItemVendaDTO(
                    item.getId(),
                    item.getProduto() != null ? item.getProduto().getId() : null,
                    item.getProduto() != null ? item.getProduto().getNome() : "Produto removido",
                    item.getProduto() != null ? item.getProduto().getCodigoBarras() : "-",
                    qtd,
                    preco,
                    subtotal);
        }).collect(Collectors.toList());
    }
}