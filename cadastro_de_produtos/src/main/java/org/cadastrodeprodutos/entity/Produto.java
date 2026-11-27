package org.cadastrodeprodutos.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.ArrayList;
import java.util.List;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "produto")
public class Produto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Integer id;

    @Column(name = "numero", unique = true)
    private Long numero;

    /** EAN-13, EAN-8, UPC ou codigo interno lido pelo leitor do PDV. */
    @Column(name = "codigo_barras", length = 50, unique = true)
    private String codigoBarras;

    @OneToMany(mappedBy = "produto")
    private List<ItemPedido> itensPedido = new ArrayList<>();

    @Column(name = "nome", length = 50, nullable = false)
    private String name;

    @Column(name = "preco", nullable = false)
    private double price;

    @Column(name = "quantidade", nullable = false)
    private int     stock;

    @Column(name = "descricao", length = 900)
    private String description;

    @Column(name = "categoria", length = 100)
    private String category;

    @Column(name = "imagem_url", length = 255)
    private String imageUrl;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
