package pdv_api.dtos;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class DashboardResumoDTO {

    private BigDecimal faturamentoHoje;
    private BigDecimal faturamentoTotal;
    private long totalVendasHoje;
    private long totalVendas;
    private BigDecimal ticketMedio;
    private List<FormaPagamentoResumo> vendasPorFormaPagamento;
    private List<FaturamentoDia> faturamentoUltimos7Dias;
    private List<VendaRecente> ultimasVendas;

    public DashboardResumoDTO(
            BigDecimal faturamentoHoje,
            BigDecimal faturamentoTotal,
            long totalVendasHoje,
            long totalVendas,
            BigDecimal ticketMedio,
            List<FormaPagamentoResumo> vendasPorFormaPagamento,
            List<FaturamentoDia> faturamentoUltimos7Dias,
            List<VendaRecente> ultimasVendas) {
        this.faturamentoHoje = faturamentoHoje;
        this.faturamentoTotal = faturamentoTotal;
        this.totalVendasHoje = totalVendasHoje;
        this.totalVendas = totalVendas;
        this.ticketMedio = ticketMedio;
        this.vendasPorFormaPagamento = vendasPorFormaPagamento;
        this.faturamentoUltimos7Dias = faturamentoUltimos7Dias;
        this.ultimasVendas = ultimasVendas;
    }

    public BigDecimal getFaturamentoHoje() { return faturamentoHoje; }
    public BigDecimal getFaturamentoTotal() { return faturamentoTotal; }
    public long getTotalVendasHoje() { return totalVendasHoje; }
    public long getTotalVendas() { return totalVendas; }
    public BigDecimal getTicketMedio() { return ticketMedio; }
    public List<FormaPagamentoResumo> getVendasPorFormaPagamento() { return vendasPorFormaPagamento; }
    public List<FaturamentoDia> getFaturamentoUltimos7Dias() { return faturamentoUltimos7Dias; }
    public List<VendaRecente> getUltimasVendas() { return ultimasVendas; }

    public static class FormaPagamentoResumo {
        private String formaPagamento;
        private BigDecimal total;
        private long quantidade;

        public FormaPagamentoResumo(String formaPagamento, BigDecimal total, long quantidade) {
            this.formaPagamento = formaPagamento;
            this.total = total;
            this.quantidade = quantidade;
        }

        public String getFormaPagamento() { return formaPagamento; }
        public BigDecimal getTotal() { return total; }
        public long getQuantidade() { return quantidade; }
    }

    public static class FaturamentoDia {
        private String data;
        private BigDecimal total;
        private long quantidade;

        public FaturamentoDia(String data, BigDecimal total, long quantidade) {
            this.data = data;
            this.total = total;
            this.quantidade = quantidade;
        }

        public String getData() { return data; }
        public BigDecimal getTotal() { return total; }
        public long getQuantidade() { return quantidade; }
    }

    public static class VendaRecente {
        private Long id;
        private String clienteNome;
        private BigDecimal valorTotal;
        private String formaPagamento;
        private String statusPagamento;
        private LocalDateTime criadoEm;

        public VendaRecente(Long id, String clienteNome, BigDecimal valorTotal,
                            String formaPagamento, String statusPagamento, LocalDateTime criadoEm) {
            this.id = id;
            this.clienteNome = clienteNome;
            this.valorTotal = valorTotal;
            this.formaPagamento = formaPagamento;
            this.statusPagamento = statusPagamento;
            this.criadoEm = criadoEm;
        }

        public Long getId() { return id; }
        public String getClienteNome() { return clienteNome; }
        public BigDecimal getValorTotal() { return valorTotal; }
        public String getFormaPagamento() { return formaPagamento; }
        public String getStatusPagamento() { return statusPagamento; }
        public LocalDateTime getCriadoEm() { return criadoEm; }
    }
}