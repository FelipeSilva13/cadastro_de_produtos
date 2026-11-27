package org.cadastrodeprodutos.dto;

import org.cadastrodeprodutos.entity.FormaPagamento;

/** formaPagamento e obrigatoria apenas ao avancar de PENDENTE_PAGAMENTO para PAGO. */
public record AvancarStatusRequest(FormaPagamento formaPagamento) {}
