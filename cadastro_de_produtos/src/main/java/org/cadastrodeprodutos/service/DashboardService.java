package org.cadastrodeprodutos.service;

import org.cadastrodeprodutos.dto.DashboardResponse;
import org.cadastrodeprodutos.dto.ProdutoResponse;
import org.cadastrodeprodutos.entity.Pedido;
import org.cadastrodeprodutos.entity.Produto;
import org.cadastrodeprodutos.entity.StatusPedido;
import org.cadastrodeprodutos.mapper.PedidoMapper;
import org.cadastrodeprodutos.mapper.ProdutoMapper;
import org.cadastrodeprodutos.repository.ClienteRepository;
import org.cadastrodeprodutos.repository.PedidoRepository;
import org.cadastrodeprodutos.repository.ProdutoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {

    /** Abaixo deste valor (e acima de zero) o produto e considerado com estoque baixo. */
    public static final int LIMITE_ESTOQUE_BAIXO = 10;

    private final PedidoRepository pedidoRepository;
    private final ProdutoRepository produtoRepository;
    private final ClienteRepository clienteRepository;
    private final PedidoMapper pedidoMapper;
    private final ProdutoMapper produtoMapper;

    public DashboardService(PedidoRepository pedidoRepository, ProdutoRepository produtoRepository,
                            ClienteRepository clienteRepository, PedidoMapper pedidoMapper,
                            ProdutoMapper produtoMapper) {
        this.pedidoRepository = pedidoRepository;
        this.produtoRepository = produtoRepository;
        this.clienteRepository = clienteRepository;
        this.pedidoMapper = pedidoMapper;
        this.produtoMapper = produtoMapper;
    }

    @Transactional(readOnly = true)
    public DashboardResponse resumo() {
        List<Pedido> pedidos = pedidoRepository.findAllByOrderByIdDesc();
        List<Produto> produtos = produtoRepository.findAll();

        List<Pedido> vendas = pedidos.stream().filter(p -> p.getStatus().baixouEstoque()).toList();
        double totalVendido = vendas.stream().mapToDouble(Pedido::getTotal).sum();
        double ticketMedio = vendas.isEmpty() ? 0 : totalVendido / vendas.size();

        Map<String, Long> porStatus = new LinkedHashMap<>();
        for (StatusPedido status : StatusPedido.values()) {
            porStatus.put(status.name(), pedidos.stream().filter(p -> p.getStatus() == status).count());
        }

        List<ProdutoResponse> emFalta = produtos.stream()
                .filter(p -> p.getStock() <= 0)
                .sorted(Comparator.comparing(Produto::getName))
                .map(produtoMapper::toResponse)
                .toList();
        List<ProdutoResponse> estoqueBaixo = produtos.stream()
                .filter(p -> p.getStock() > 0 && p.getStock() < LIMITE_ESTOQUE_BAIXO)
                .sorted(Comparator.comparingInt(Produto::getStock))
                .map(produtoMapper::toResponse)
                .toList();

        return new DashboardResponse(
                pedidos.size(),
                totalVendido,
                ticketMedio,
                clienteRepository.count(),
                produtos.size(),
                porStatus,
                emFalta,
                estoqueBaixo,
                pedidos.stream().limit(5).map(pedidoMapper::toResponse).toList()
        );
    }
}
