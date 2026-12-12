package pdv_api.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pdv_api.models.ItemVenda;
import java.util.List;
import pdv_api.models.ItemVenda;

@Repository
public interface ItemVendaRepository extends JpaRepository<ItemVenda, Long> {
    List<ItemVenda> findByVendaId(Long vendaId);
    // Não é necessário escrever nada aqui dentro.
    // O Spring Data JPA já fornece save(), findAll(), findById(), etc.
}