package org.cadastrodeprodutos.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record ProdutoRequest(
    @NotNull(message = "O numero do produto e obrigatorio")
    @Positive(message = "O numero do produto deve ser positivo")
    Long numero,
    @NotBlank(message = "O nome e obrigatorio") @Size(max = 50) String name,
    @DecimalMin(value = "0.01", message = "O preco deve ser maior que zero") double price,
    @NotNull(message = "A quantidade e obrigatoria") int stock,
    @Size(max = 900) String description,
    @Size(max = 100) String category,
    String imageUrl,
    @Size(max = 50) String codigoBarras
) {}
