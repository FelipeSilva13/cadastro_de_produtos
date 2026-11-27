package org.cadastrodeprodutos.entity;

import jakarta.persistence.*;
import java.util.List;
import java.util.ArrayList;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "cliente")
public class Cliente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Integer id;

    @OneToMany(mappedBy = "cliente", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Pedido> pedidos = new  ArrayList<>();

    @Column(name = "nome", length = 80, nullable = false)
    private String nome;

    @Column(name = "email", length = 120, nullable = false, unique = true)
    private String email;

    @Column(name = "telefone", length = 30)
    private String telefone;

    @Column(name = "endereco", length = 250)
    private String endereco;
}
