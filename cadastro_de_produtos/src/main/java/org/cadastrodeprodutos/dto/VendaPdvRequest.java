package org.cadastrodeprodutos.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import org.cadastrodeprodutos.entity.FormaPagamento;

/**
 * Venda de balcao (PDV): cria, paga e finaliza o pedido numa unica chamada.
 * Sem clienteId, a venda vai para o cliente "Consumidor final". O operador e o
 * usuario autenticado (token), nunca um valor enviado pelo navegador.
 */
public record VendaPdvRequest(
    @NotNull(message = "Informe o numero do caixa")
    @Min(value = 1, message = "O numero do caixa deve ser entre 1 e 99")
    @Max(value = 99, message = "O numero do caixa deve ser entre 1 e 99")
    Integer numeroCaixa,
    Integer clienteId,
    @Valid @NotEmpty(message = "A venda deve possuir pelo menos um item") List<ItemPedidoRequest> itens,
    @DecimalMin(value = "0.0", message = "O desconto nao pode ser negativo") double desconto,
    @NotNull(message = "Informe a forma de pagamento") FormaPagamento formaPagamento,
    /** Valor entregue pelo cliente; obrigatorio apenas em dinheiro, para calcular o troco. */
    Double valorRecebido
) {}
