package org.cadastrodeprodutos.dto;

import org.cadastrodeprodutos.entity.PerfilUsuario;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Na edicao, senha em branco mantem a senha atual. */
public record OperadorRequest(
    @NotBlank(message = "O nome e obrigatorio") @Size(max = 80) String nome,
    @NotBlank(message = "O login e obrigatorio")
    @Size(min = 3, max = 40, message = "O login deve ter entre 3 e 40 caracteres")
    @Pattern(regexp = "^[A-Za-z0-9._-]+$", message = "O login aceita apenas letras, numeros, ponto, hifen e sublinhado")
    String login,
    @Size(max = 100) String senha,
    Boolean ativo,
    /** Opcional; no cadastro, o padrao e OPERADOR. */
    PerfilUsuario perfil
) {}
