package org.cadastrodeprodutos.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.List;
import java.util.ArrayList;

import java.time.LocalDate;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "pedido")
public class Pedido {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Integer id;

    @OneToMany(mappedBy = "pedido", cascade = CascadeType.ALL,  orphanRemoval = true)
    private List<ItemPedido> itens = new ArrayList<>();

    @ManyToOne
    @JoinColumn(name = "cliente_id", nullable = false)
    private Cliente cliente;

    /** Operador do caixa que registrou a venda (apenas vendas do PDV). */
    @ManyToOne
    @JoinColumn(name = "operador_id")
    private Operador operador;

    /** Numero do caixa (terminal) onde a venda foi registrada (apenas vendas do PDV). */
    @Column(name = "numero_caixa")
    private Integer numeroCaixa;

    @Column(name = "data_pedido", nullable = false)
    private LocalDate dataPedido;

    @Column(name = "total", nullable = false)
    private double total;

    @Column(name = "desconto", nullable = false)
    private double desconto;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 50, columnDefinition = "varchar(50)")
    private StatusPedido status;

    @OneToOne(mappedBy = "pedido", cascade = CascadeType.ALL)
    private Pagamento pagamento;


}
