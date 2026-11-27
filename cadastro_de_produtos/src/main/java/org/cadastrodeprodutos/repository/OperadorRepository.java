package org.cadastrodeprodutos.repository;

import java.util.List;
import java.util.Optional;

import org.cadastrodeprodutos.entity.Operador;
import org.cadastrodeprodutos.entity.PerfilUsuario;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OperadorRepository extends JpaRepository<Operador, Integer> {
    Optional<Operador> findByLoginIgnoreCase(String login);

    List<Operador> findAllByOrderByNomeAsc();

    long countByPerfilAndAtivoTrue(PerfilUsuario perfil);
}
