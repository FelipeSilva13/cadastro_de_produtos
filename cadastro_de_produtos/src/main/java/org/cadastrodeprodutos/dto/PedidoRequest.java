package org.cadastrodeprodutos.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.DecimalMin;
import java.util.List;

public record PedidoRequest(
    @NotNull(message = "O cliente e obrigatorio") Integer clienteId,
    @Valid @NotEmpty(message = "O pedido deve possuir pelo menos um item") List<ItemPedidoRequest> itens,
    @DecimalMin(value = "0.0", message = "O desconto nao pode ser negativo") double desconto
) {}
