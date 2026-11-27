package org.cadastrodeprodutos.repository;

import org.cadastrodeprodutos.entity.Produto;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ProdutoRepository extends JpaRepository<Produto, Integer> {
    boolean existsByNumero(Long numero);

    Optional<Produto> findByCodigoBarras(String codigoBarras);

    Optional<Produto> findByNumero(Long numero);

}
