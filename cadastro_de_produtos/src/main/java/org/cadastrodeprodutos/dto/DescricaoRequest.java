package org.cadastrodeprodutos.dto;

public record DescricaoRequest(
    String nome,
    String categoria,
    String descricao
) {
}
