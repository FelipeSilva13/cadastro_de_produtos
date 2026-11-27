package org.cadastrodeprodutos.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ClienteRequest(

    @NotBlank(message = "O nome é obrigatório")
    @Size(max = 80)
    String nome,

    @NotBlank(message = "O email é obrigatório")
    @Email(message = "Email inválido")
    @Size(max = 120, message = "o email de ter no max 120 caracteres")
    String email,

    @Size(max = 30, message = "O telefone deve ter no maximo 30 caracteres")
    String telefone,

    @Size(max = 250, message = "O endereço deve ter no máximo 250 caracteres")
    String endereco
) {
}
