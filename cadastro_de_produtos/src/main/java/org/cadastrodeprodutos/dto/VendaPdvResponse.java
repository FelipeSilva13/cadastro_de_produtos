package org.cadastrodeprodutos.dto;

/**
 * Resultado da venda do PDV. "finalizado" so e true depois que o pedido foi relido
 * do banco e confirmado como pago e entregue; "mensagem" e o texto exibido ao operador.
 */
public record VendaPdvResponse(PedidoResponse pedido, double valorRecebido, double troco,
                               boolean finalizado, String mensagem) {}
