package pdv_api.dtos;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class CaixaResumoDTO {

    private Long caixaId;
    private String operadorNome;
    private LocalDateTime dataAbertura;
    private String status;
    private BigDecimal saldoInicial;
    private long quantidadeVendas;
    private BigDecimal faturamentoTotal;
    private BigDecimal totalDinheiro;
    private BigDecimal saldoEsperadoGaveta;
    private List<FormaPagamentoResumo> vendasPorFormaPagamento;

    public CaixaResumoDTO(
            Long caixaId,
            String operadorNome,
            LocalDateTime dataAbertura,
            String status,
            BigDecimal saldoInicial,
            long quantidadeVendas,
            BigDecimal faturamentoTotal,
            BigDecimal totalDinheiro,
            BigDecimal saldoEsperadoGaveta,
            List<FormaPagamentoResumo> vendasPorFormaPagamento) {
        this.caixaId = caixaId;
        this.operadorNome = operadorNome;
        this.dataAbertura = dataAbertura;
        this.status = status;
        this.saldoInicial = saldoInicial;
        this.quantidadeVendas = quantidadeVendas;
        this.faturamentoTotal = faturamentoTotal;
        this.totalDinheiro = totalDinheiro;
        this.saldoEsperadoGaveta = saldoEsperadoGaveta;
        this.vendasPorFormaPagamento = vendasPorFormaPagamento;
    }

    public Long getCaixaId() { return caixaId; }
    public String getOperadorNome() { return operadorNome; }
    public LocalDateTime getDataAbertura() { return dataAbertura; }
    public String getStatus() { return status; }
    public BigDecimal getSaldoInicial() { return saldoInicial; }
    public long getQuantidadeVendas() { return quantidadeVendas; }
    public BigDecimal getFaturamentoTotal() { return faturamentoTotal; }
    public BigDecimal getTotalDinheiro() { return totalDinheiro; }
    public BigDecimal getSaldoEsperadoGaveta() { return saldoEsperadoGaveta; }
    public List<FormaPagamentoResumo> getVendasPorFormaPagamento() { return vendasPorFormaPagamento; }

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
}