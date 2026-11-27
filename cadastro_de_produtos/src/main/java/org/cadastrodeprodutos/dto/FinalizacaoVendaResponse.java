package org.cadastrodeprodutos.dto;

import org.cadastrodeprodutos.entity.StatusPedido;

public record FinalizacaoVendaResponse(Integer pedidoId, StatusPedido status, boolean finalizado, String mensagem) {}
