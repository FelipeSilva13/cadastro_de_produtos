package org.cadastrodeprodutos.dto;

import jakarta.validation.constraints.NotBlank;

public record LoginOperadorRequest(
    @NotBlank(message = "Informe o login") String login,
    @NotBlank(message = "Informe a senha") String senha
) {}
