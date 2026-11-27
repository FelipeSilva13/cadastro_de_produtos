package org.cadastrodeprodutos.repository;

import org.cadastrodeprodutos.entity.Pedido;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface PedidoRepository extends JpaRepository<Pedido, Integer> {
    List<Pedido> findAllByOrderByIdDesc();

    List<Pedido> findByClienteIdOrderByIdDesc(Integer clienteId);

    boolean existsByClienteId(Integer clienteId);

    boolean existsByOperadorId(Integer operadorId);

    List<Pedido> findByOperadorIsNotNullAndDataPedidoBetweenOrderByIdAsc(LocalDate inicio, LocalDate fim);
}
