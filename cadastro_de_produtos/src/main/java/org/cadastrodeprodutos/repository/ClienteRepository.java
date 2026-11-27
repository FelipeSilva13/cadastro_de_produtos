package org.cadastrodeprodutos.repository;

import org.cadastrodeprodutos.entity.Cliente;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ClienteRepository extends JpaRepository<Cliente, Integer> {
    Optional<Cliente> findByEmail(String email);
}
