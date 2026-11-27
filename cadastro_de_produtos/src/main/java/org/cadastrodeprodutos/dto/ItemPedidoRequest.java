package org.cadastrodeprodutos.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record ItemPedidoRequest(
    @NotNull(message = "O produto e obrigatorio")
    Integer produtoId,
    @Min(value = 1, message = "A quantidade deve ser maior que zero")
    int quantidade,

    double precoUnitario
) {}
