package org.cadastrodeprodutos.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import lombok.AllArgsConstructor;
import org.cadastrodeprodutos.dto.AvancarStatusRequest;
import org.cadastrodeprodutos.dto.ItemPedidoRequest;
import org.cadastrodeprodutos.dto.VendaPdvRequest;
import org.cadastrodeprodutos.dto.VendaPdvResponse;
import org.cadastrodeprodutos.dto.PagamentoRequest;
import org.cadastrodeprodutos.dto.PagamentoResponse;
import org.cadastrodeprodutos.dto.PedidoRequest;
import org.cadastrodeprodutos.dto.PedidoResponse;
import org.cadastrodeprodutos.entity.*;
import org.cadastrodeprodutos.mapper.PagamentoMapper;
import org.cadastrodeprodutos.mapper.PedidoMapper;
import org.cadastrodeprodutos.repository.ClienteRepository;
import org.cadastrodeprodutos.repository.PedidoRepository;
import org.cadastrodeprodutos.repository.ProdutoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@AllArgsConstructor
public class PedidoService {

    private final PedidoRepository pedidoRepository;
    private final PedidoMapper pedidoMapper;
    private final PagamentoMapper pagamentoMapper;
    private final ClienteRepository clienteRepository;
    private final ProdutoRepository produtoRepository;
    private final OperadorService operadorService;

    static final String EMAIL_CONSUMIDOR_FINAL = "consumidor.final@pdv.local";

    @Transactional(readOnly = true)
    public List<PedidoResponse> listar(Integer clienteId) {
        List<Pedido> pedidos = clienteId == null
                ? pedidoRepository.findAllByOrderByIdDesc()
                : pedidoRepository.findByClienteIdOrderByIdDesc(clienteId);
        return pedidos.stream().map(pedidoMapper::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PedidoResponse buscarPorId(Integer id) {
        return pedidoMapper.toResponse(buscarEntidade(id));
    }

    @Transactional
    public PedidoResponse criar(PedidoRequest request) {
        Cliente cliente = clienteRepository.findById(request.clienteId())
                .orElseThrow(() -> new IllegalArgumentException("Cliente nao encontrado"));
        return pedidoMapper.toResponse(pedidoRepository.save(montarPedido(cliente, request.itens(), request.desconto())));
    }

    /**
     * Venda de balcao: monta o pedido, registra o pagamento (baixando o estoque) e
     * ja o marca como ENTREGUE, porque o cliente sai com os produtos.
     */
    @Transactional
    public VendaPdvResponse registrarVendaPdv(VendaPdvRequest request, Integer operadorId) {
        Cliente cliente = request.clienteId() == null
                ? consumidorFinal()
                : clienteRepository.findById(request.clienteId())
                        .orElseThrow(() -> new IllegalArgumentException("Cliente nao encontrado"));

        Pedido pedido = montarPedido(cliente, request.itens(), request.desconto());
        pedido.setOperador(operadorService.buscarAtivo(operadorId));
        pedido.setNumeroCaixa(request.numeroCaixa());

        double valorRecebido = pedido.getTotal();
        if (request.formaPagamento() == FormaPagamento.DINHEIRO && request.valorRecebido() != null) {
            valorRecebido = request.valorRecebido();
            if (valorRecebido + 0.005 < pedido.getTotal()) {
                throw new IllegalStateException("Valor recebido menor que o total da venda");
            }
        }

        pagar(pedido, request.formaPagamento());
        pedido.setStatus(StatusPedido.ENTREGUE);
        Pedido salvo = pedidoRepository.saveAndFlush(pedido);
        double troco = Math.round((valorRecebido - pedido.getTotal()) * 100.0) / 100.0;

        // Confere no banco se o pedido realmente ficou finalizado antes de confirmar ao operador.
        boolean finalizado = isFinalizado(salvo.getId());
        if (!finalizado) {
            throw new IllegalStateException("Nao foi possivel confirmar a finalizacao do pedido " + codigo(salvo.getId()));
        }
        String mensagem = "Pedido " + codigo(salvo.getId()) + " finalizado com sucesso";
        return new VendaPdvResponse(pedidoMapper.toResponse(salvo), valorRecebido, troco, true, mensagem);
    }

    /** Pedido finalizado = pago (com pagamento registrado) e entregue ao cliente. */
    @Transactional(readOnly = true)
    public boolean isFinalizado(Integer pedidoId) {
        return pedidoRepository.findById(pedidoId)
                .map(p -> p.getStatus() == StatusPedido.ENTREGUE && p.getPagamento() != null)
                .orElse(false);
    }

    private static String codigo(Integer id) {
        return String.format("PED-%03d", id);
    }

    private Cliente consumidorFinal() {
        return clienteRepository.findByEmail(EMAIL_CONSUMIDOR_FINAL).orElseGet(() -> {
            Cliente cliente = new Cliente();
            cliente.setNome("Consumidor final");
            cliente.setEmail(EMAIL_CONSUMIDOR_FINAL);
            return clienteRepository.save(cliente);
        });
    }

    private Pedido montarPedido(Cliente cliente, List<ItemPedidoRequest> itens, double desconto) {
        Pedido pedido = new Pedido();
        pedido.setCliente(cliente);
        pedido.setDataPedido(LocalDate.now());
        pedido.setStatus(StatusPedido.PENDENTE_PAGAMENTO);

        itens.forEach(requisicaoItem -> {
            Produto produto = produtoRepository.findById(requisicaoItem.produtoId())
                    .orElseThrow(() -> new IllegalArgumentException("Produto nao encontrado: " + requisicaoItem.produtoId()));
            if (produto.getStock() < requisicaoItem.quantidade()) {
                throw new IllegalStateException("Estoque insuficiente para " + produto.getName()
                        + " (disponivel: " + produto.getStock() + ")");
            }

            ItemPedido item = new ItemPedido();
            item.setPedido(pedido);
            item.setProduto(produto);
            item.setQuantidade(requisicaoItem.quantidade());
            item.setPrecoUnitario(produto.getPrice());
            item.setSubtotal(produto.getPrice() * requisicaoItem.quantidade());
            pedido.getItens().add(item);
        });

        double subtotal = pedido.getItens().stream().mapToDouble(ItemPedido::getSubtotal).sum();
        if (desconto > subtotal) {
            throw new IllegalArgumentException("O desconto nao pode ser maior que o subtotal");
        }

        pedido.setDesconto(desconto);
        pedido.setTotal(subtotal - desconto);
        return pedido;
    }

    /** O pedido e imutavel apos criado; aqui so se troca o cliente enquanto pendente. */
    @Transactional
    public PedidoResponse atualizar(Integer id, PedidoRequest request) {
        Pedido pedido = buscarEntidade(id);
        if (pedido.getStatus() != StatusPedido.PENDENTE_PAGAMENTO) {
            throw new IllegalStateException("Somente pedidos pendentes podem ser alterados");
        }

        Cliente cliente = clienteRepository.findById(request.clienteId())
                .orElseThrow(() -> new IllegalArgumentException("Cliente nao encontrado"));
        pedido.setCliente(cliente);
        return pedidoMapper.toResponse(pedidoRepository.save(pedido));
    }

    /** Pedidos que ja baixaram estoque devem ser cancelados, nao excluidos. */
    @Transactional
    public void deletar(Integer id) {
        Pedido pedido = buscarEntidade(id);
        if (pedido.getStatus().baixouEstoque()) {
            throw new IllegalStateException("Pedidos pagos nao podem ser excluidos; cancele o pedido");
        }
        pedidoRepository.delete(pedido);
    }

    @Transactional
    public PedidoResponse cancelar(Integer id) {
        Pedido pedido = buscarEntidade(id);
        if (pedido.getStatus() == StatusPedido.CANCELADO) {
            throw new IllegalStateException("O pedido ja esta cancelado");
        }
        if (pedido.getStatus() == StatusPedido.ENTREGUE) {
            throw new IllegalStateException("Pedidos entregues nao podem ser cancelados");
        }

        if (pedido.getStatus().baixouEstoque()) {
            for (ItemPedido item : pedido.getItens()) {
                Produto produto = item.getProduto();
                produto.setStock(produto.getStock() + item.getQuantidade());
            }
        }

        pedido.setStatus(StatusPedido.CANCELADO);
        return pedidoMapper.toResponse(pedidoRepository.save(pedido));
    }

    /**
     * Avanca o pedido para o proximo status do fluxo. Sair de PENDENTE_PAGAMENTO
     * registra o pagamento e baixa o estoque, por isso exige a forma de pagamento.
     */
    @Transactional
    public PedidoResponse avancarStatus(Integer id, AvancarStatusRequest request) {
        Pedido pedido = buscarEntidade(id);
        StatusPedido proximo = pedido.getStatus().proximo();
        if (proximo == null) {
            throw new IllegalStateException("Pedido " + pedido.getStatus() + " nao pode avancar de status");
        }

        if (pedido.getStatus() == StatusPedido.PENDENTE_PAGAMENTO) {
            if (request == null || request.formaPagamento() == null) {
                throw new IllegalStateException("Informe a forma de pagamento para confirmar o pagamento");
            }
            pagar(pedido, request.formaPagamento());
        } else {
            pedido.setStatus(proximo);
        }
        return pedidoMapper.toResponse(pedidoRepository.save(pedido));
    }

    @Transactional
    public PagamentoResponse registrarPagamento(Integer pedidoId, PagamentoRequest request) {
        Pedido pedido = buscarEntidade(pedidoId);
        if (pedido.getStatus() != StatusPedido.PENDENTE_PAGAMENTO) {
            throw new IllegalStateException("Somente pedidos pendentes podem ser pagos");
        }
        pagar(pedido, request.formaPagamento());
        return pagamentoMapper.toResponse(pedidoRepository.save(pedido).getPagamento());
    }

    private void pagar(Pedido pedido, FormaPagamento formaPagamento) {
        for (ItemPedido item : pedido.getItens()) {
            Produto produto = item.getProduto();
            if (produto.getStock() < item.getQuantidade()) {
                throw new IllegalStateException("Estoque insuficiente para " + produto.getName());
            }
            produto.setStock(produto.getStock() - item.getQuantidade());
        }

        Pagamento pagamento = new Pagamento();
        pagamento.setPedido(pedido);
        pagamento.setFormaPagamento(formaPagamento);
        pagamento.setValor(pedido.getTotal());
        pagamento.setPagoEm(LocalDateTime.now());
        pedido.setPagamento(pagamento);
        pedido.setStatus(StatusPedido.PAGO);
    }

    private Pedido buscarEntidade(Integer id) {
        return pedidoRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Pedido nao encontrado"));
    }
}
