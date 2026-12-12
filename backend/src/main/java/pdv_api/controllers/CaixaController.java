package pdv_api.controllers;

import pdv_api.dtos.CaixaResumoDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pdv_api.models.Caixa;
import pdv_api.services.CaixaService;

import java.util.List;

@RestController
@RequestMapping("/api/caixas")
public class CaixaController {

    @Autowired
    private CaixaService caixaService;

    @GetMapping
    public List<Caixa> listarTodos() {
        return caixaService.listarTodos();
    }

    @PostMapping("/abrir")
    public ResponseEntity<Caixa> abrir(@RequestBody Caixa caixa) {
        Caixa novoCaixa = caixaService.abrirCaixa(caixa);
        return ResponseEntity.status(HttpStatus.CREATED).body(novoCaixa);
    }

    @PutMapping("/{id}/fechar")
    public ResponseEntity<Caixa> fechar(@PathVariable Long id) {
        try {
            Caixa caixaFechado = caixaService.fecharCaixa(id);
            return ResponseEntity.ok(caixaFechado);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/{id}/resumo")
    public ResponseEntity<CaixaResumoDTO> obterResumo(@PathVariable Long id) {
        try {
            return ResponseEntity.ok(caixaService.obterResumoCaixa(id));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }
}