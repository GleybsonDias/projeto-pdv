package pdv_api.services;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import pdv_api.dtos.CaixaResumoDTO;
import pdv_api.models.Caixa;
import pdv_api.models.Venda;
import pdv_api.repositories.CaixaRepository;
import pdv_api.repositories.VendaRepository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class CaixaService {

    @Autowired
    private CaixaRepository caixaRepository;

    @Autowired
    private VendaRepository vendaRepository;

    public List<Caixa> listarTodos() {
        return caixaRepository.findAll();
    }

    public Caixa abrirCaixa(Caixa caixa) {
        caixa.setStatus("ABERTO");
        return caixaRepository.save(caixa);
    }

    public CaixaResumoDTO obterResumoCaixa(Long id) {
        Caixa caixa = caixaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Caixa não encontrado"));

        List<Venda> vendasDoCaixa = vendaRepository.findByCaixaId(id);

        BigDecimal saldoInicial = caixa.getSaldoInicial() != null ? caixa.getSaldoInicial() : BigDecimal.ZERO;
        BigDecimal faturamentoTotal = BigDecimal.ZERO;
        BigDecimal totalDinheiro = BigDecimal.ZERO;

        Map<String, BigDecimal> totalPorForma = new LinkedHashMap<>();
        Map<String, Long> qtdPorForma = new LinkedHashMap<>();

        long quantidadeVendasAtivas = 0;
        for (Venda v : vendasDoCaixa) {
            if ("CANCELADA".equalsIgnoreCase(v.getStatusPagamento())) {
                continue;
            }
            quantidadeVendasAtivas++;

            BigDecimal valor = v.getValorTotal() != null ? v.getValorTotal() : BigDecimal.ZERO;
            String forma = v.getFormaPagamento() != null ? v.getFormaPagamento() : "OUTROS";

            faturamentoTotal = faturamentoTotal.add(valor);
            if ("DINHEIRO".equalsIgnoreCase(forma)) {
                totalDinheiro = totalDinheiro.add(valor);
            }

            totalPorForma.put(forma, totalPorForma.getOrDefault(forma, BigDecimal.ZERO).add(valor));
            qtdPorForma.put(forma, qtdPorForma.getOrDefault(forma, 0L) + 1);
        }
        List<CaixaResumoDTO.FormaPagamentoResumo> formas = totalPorForma.entrySet().stream()
                .map(entry -> new CaixaResumoDTO.FormaPagamentoResumo(
                        entry.getKey(),
                        entry.getValue(),
                        qtdPorForma.getOrDefault(entry.getKey(), 0L)))
                .collect(Collectors.toList());

        BigDecimal saldoEsperadoGaveta = saldoInicial.add(totalDinheiro);
        String operadorNome = caixa.getUsuario() != null ? caixa.getUsuario().getNome() : "Operador";

        return new CaixaResumoDTO(
                caixa.getId(),
                operadorNome,
                caixa.getDataAbertura(),
                caixa.getStatus(),
                saldoInicial,
                quantidadeVendasAtivas,
                faturamentoTotal,
                totalDinheiro,
                saldoEsperadoGaveta,
                formas);
    }

    public Caixa fecharCaixa(Long id) {
        Caixa caixa = caixaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Caixa não encontrado"));

        if ("FECHADO".equals(caixa.getStatus())) {
            throw new RuntimeException("O caixa já se encontra fechado.");
        }

        caixa.setStatus("FECHADO");
        caixa.setDataFechamento(LocalDateTime.now());
        return caixaRepository.save(caixa);
    }
}