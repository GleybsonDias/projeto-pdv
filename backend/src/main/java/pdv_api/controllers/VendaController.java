package pdv_api.controllers;

import pdv_api.dtos.ItemVendaDTO;
import org.springframework.format.annotation.DateTimeFormat;
import java.time.LocalDate;
import pdv_api.dtos.DashboardResumoDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pdv_api.models.Venda;
import pdv_api.services.VendaService;

import java.util.List;

@RestController
@RequestMapping("/api/vendas")
public class VendaController {

    @Autowired
    private VendaService vendaService;

    @GetMapping
    public List<Venda> listarTodos() {
        return vendaService.listarTodos();
    }

    @PostMapping
    public ResponseEntity<Venda> criar(@RequestBody Venda venda) {
        Venda novaVenda = vendaService.salvar(venda);
        return ResponseEntity.status(HttpStatus.CREATED).body(novaVenda);
    }

    @GetMapping("/resumo")
    public ResponseEntity<DashboardResumoDTO> obterResumoDashboard() {
        return ResponseEntity.ok(vendaService.obterResumoDashboard());
    }

    @GetMapping("/resumo/pagamentos")
    public ResponseEntity<List<DashboardResumoDTO.FormaPagamentoResumo>> obterResumoPagamentos(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataInicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dataFim) {
        return ResponseEntity.ok(vendaService.obterResumoPagamentosPorPeriodo(dataInicio, dataFim));
    }

    @GetMapping("/{id}/itens")
    public ResponseEntity<List<ItemVendaDTO>> listarItens(@PathVariable Long id) {
        return ResponseEntity.ok(vendaService.listarItensDaVenda(id));
    }

    @PutMapping("/{id}/cancelar")
    public ResponseEntity<?> cancelar(@PathVariable Long id) {
        try {
            Venda vendaCancelada = vendaService.cancelarVenda(id);
            return ResponseEntity.ok(vendaCancelada);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}