package org.cadastrodeprodutos.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.cadastrodeprodutos.dto.RelatorioCaixaResponse;
import org.cadastrodeprodutos.dto.RelatorioCaixaResponse.OperadorVendas;
import org.cadastrodeprodutos.dto.RelatorioCaixaResponse.Venda;
import org.cadastrodeprodutos.entity.FormaPagamento;
import org.cadastrodeprodutos.entity.Pedido;
import org.cadastrodeprodutos.repository.PedidoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Relatorio de fechamento do PDV. Considera apenas vendas efetivadas (pagas, nao
 * canceladas) registradas por um operador de caixa.
 */
@Service
public class RelatorioCaixaService {

    private final PedidoRepository pedidoRepository;

    public RelatorioCaixaService(PedidoRepository pedidoRepository) {
        this.pedidoRepository = pedidoRepository;
    }

    @Transactional(readOnly = true)
    public RelatorioCaixaResponse gerar(LocalDate inicio, LocalDate fim, Integer numeroCaixa) {
        if (fim.isBefore(inicio)) {
            throw new IllegalStateException("A data final deve ser igual ou posterior a data inicial");
        }

        List<Pedido> vendas = pedidoRepository.findByOperadorIsNotNullAndDataPedidoBetweenOrderByIdAsc(inicio, fim).stream()
                .filter(p -> p.getStatus().baixouEstoque() && p.getPagamento() != null)
                .filter(p -> numeroCaixa == null || numeroCaixa.equals(p.getNumeroCaixa()))
                .toList();

        Map<Integer, List<Pedido>> porOperador = new LinkedHashMap<>();
        for (Pedido pedido : vendas) {
            porOperador.computeIfAbsent(pedido.getOperador().getId(), id -> new ArrayList<>()).add(pedido);
        }

        List<OperadorVendas> operadores = porOperador.values().stream()
                .map(RelatorioCaixaService::resumirOperador)
                .sorted(Comparator.comparing(OperadorVendas::operadorNome, String.CASE_INSENSITIVE_ORDER))
                .toList();

        return new RelatorioCaixaResponse(
                inicio, fim, numeroCaixa, operadores, vendas.size(),
                arredondar(vendas.stream().mapToDouble(Pedido::getDesconto).sum()),
                arredondar(vendas.stream().mapToDouble(Pedido::getTotal).sum()),
                totalPorForma(vendas));
    }

    private static OperadorVendas resumirOperador(List<Pedido> pedidos) {
        Pedido primeiro = pedidos.get(0);
        List<Integer> caixas = pedidos.stream().map(Pedido::getNumeroCaixa)
                .filter(Objects::nonNull).distinct().sorted().toList();
        List<Venda> vendas = pedidos.stream().map(p -> new Venda(
                p.getId(), p.getNumeroCaixa(), p.getPagamento().getPagoEm(), p.getCliente().getNome(),
                p.getPagamento().getFormaPagamento(), arredondar(p.getDesconto()), arredondar(p.getTotal())))
                .toList();
        return new OperadorVendas(
                primeiro.getOperador().getId(), primeiro.getOperador().getNome(), caixas, pedidos.size(),
                arredondar(pedidos.stream().mapToDouble(Pedido::getTotal).sum()),
                totalPorForma(pedidos), vendas);
    }

    private static Map<FormaPagamento, Double> totalPorForma(List<Pedido> pedidos) {
        Map<FormaPagamento, Double> totais = new EnumMap<>(FormaPagamento.class);
        for (FormaPagamento forma : FormaPagamento.values()) {
            totais.put(forma, 0.0);
        }
        for (Pedido pedido : pedidos) {
            totais.merge(pedido.getPagamento().getFormaPagamento(), pedido.getTotal(), Double::sum);
        }
        totais.replaceAll((forma, valor) -> arredondar(valor));
        return totais;
    }

    private static double arredondar(double valor) {
        return Math.round(valor * 100.0) / 100.0;
    }
}
