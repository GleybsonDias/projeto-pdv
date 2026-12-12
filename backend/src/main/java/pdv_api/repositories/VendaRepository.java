package pdv_api.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pdv_api.models.Venda;
import java.util.List;
import pdv_api.models.Venda;

@Repository
public interface VendaRepository extends JpaRepository<Venda, Long> {
    List<Venda> findByCaixaId(Long caixaId);
    // Não é necessário escrever nada aqui dentro.
    // O Spring Data JPA já fornece save(), findAll(), findById(), etc.
}