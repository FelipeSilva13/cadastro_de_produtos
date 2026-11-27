package org.cadastrodeprodutos.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;

/** Usuario que opera o caixa (PDV). A senha e guardada apenas como hash. */
@Getter
@Setter
@Entity
@Table(name = "operador")
public class Operador {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Integer id;

    @Column(name = "nome", length = 80, nullable = false)
    private String nome;

    @Column(name = "login", length = 40, nullable = false, unique = true)
    private String login;

    @Column(name = "senha_hash", length = 200, nullable = false)
    private String senhaHash;

    /** Coluna anulavel para bancos antigos: nulo e tratado como OPERADOR. */
    @Enumerated(EnumType.STRING)
    @Column(name = "perfil", length = 20)
    private PerfilUsuario perfil;

    @Column(name = "ativo", nullable = false)
    private boolean ativo = true;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    public PerfilUsuario getPerfil() {
        return perfil == null ? PerfilUsuario.OPERADOR : perfil;
    }

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
    }
}
