package org.cadastrodeprodutos.dto;

import java.util.List;
import java.util.Map;

public record DashboardResponse(
        long totalPedidos,
        double totalVendido,
        double ticketMedio,
        long totalClientes,
        long totalProdutos,
        Map<String, Long> pedidosPorStatus,
        List<ProdutoResponse> produtosEmFalta,
        List<ProdutoResponse> produtosEstoqueBaixo,
        List<PedidoResponse> ultimosPedidos
) {}
