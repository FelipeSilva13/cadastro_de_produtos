package org.cadastrodeprodutos.dto;

import java.time.LocalDate;
import java.util.List;
import org.cadastrodeprodutos.entity.StatusPedido;

public record PedidoResponse(Integer id, Integer clienteId, String clienteNome, LocalDate dataPedido,
                             double total, double desconto, StatusPedido status, List<ItemPedidoResponse> itens,
                             PagamentoResponse pagamento, Integer operadorId, String operadorNome,
                             Integer numeroCaixa) {}
