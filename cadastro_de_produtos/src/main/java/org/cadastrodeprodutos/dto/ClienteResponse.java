package org.cadastrodeprodutos.dto;

public record ClienteResponse(
    Integer id,
    String nome,
    String email,
    String telefone,
    String endereco
) {
}
