package org.cadastrodeprodutos.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * ENTRADA soma, SAIDA subtrai e AJUSTE define a quantidade exata em estoque.
 */
public record EstoqueRequest(
        @NotNull(message = "O tipo de movimentacao e obrigatorio") TipoMovimentacao tipo,
        @Min(value = 0, message = "A quantidade nao pode ser negativa") int quantidade
) {
    public enum TipoMovimentacao { ENTRADA, SAIDA, AJUSTE }
}
