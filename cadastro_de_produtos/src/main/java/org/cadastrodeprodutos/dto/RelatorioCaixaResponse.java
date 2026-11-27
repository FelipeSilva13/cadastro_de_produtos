package org.cadastrodeprodutos.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.cadastrodeprodutos.entity.FormaPagamento;

/** Fechamento de caixa: vendas do PDV agrupadas por operador, com subtotais e total geral. */
public record RelatorioCaixaResponse(
    LocalDate inicio,
    LocalDate fim,
    Integer numeroCaixa,
    List<OperadorVendas> operadores,
    int quantidadeVendas,
    double totalDescontos,
    double totalGeral,
    Map<FormaPagamento, Double> totalPorForma
) {

    public record OperadorVendas(
        Integer operadorId,
        String operadorNome,
        List<Integer> caixas,
        int quantidadeVendas,
        double total,
        Map<FormaPagamento, Double> totalPorForma,
        List<Venda> vendas
    ) {}

    public record Venda(
        Integer pedidoId,
        Integer numeroCaixa,
        LocalDateTime pagoEm,
        String clienteNome,
        FormaPagamento formaPagamento,
        double desconto,
        double total
    ) {}
}
