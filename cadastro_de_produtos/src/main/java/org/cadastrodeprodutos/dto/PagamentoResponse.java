package org.cadastrodeprodutos.dto;

import java.time.LocalDateTime;
import org.cadastrodeprodutos.entity.FormaPagamento;

public record PagamentoResponse(Integer id, FormaPagamento formaPagamento, double valor, LocalDateTime pagoEm) {}
