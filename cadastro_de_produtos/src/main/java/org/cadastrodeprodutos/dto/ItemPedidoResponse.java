package org.cadastrodeprodutos.dto;

public record ItemPedidoResponse(
    Integer id,
    Integer produtoId,
    String produtoNome,
    int quantidade,
    double precoUnitario,
    double subtotal
) {
}
