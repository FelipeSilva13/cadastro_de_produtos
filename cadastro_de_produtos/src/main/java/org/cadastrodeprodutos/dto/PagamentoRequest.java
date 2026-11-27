package org.cadastrodeprodutos.dto;

import jakarta.validation.constraints.NotNull;
import org.cadastrodeprodutos.entity.FormaPagamento;

public record PagamentoRequest(@NotNull FormaPagamento formaPagamento) {}
