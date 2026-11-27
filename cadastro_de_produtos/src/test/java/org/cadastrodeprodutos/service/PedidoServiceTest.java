package org.cadastrodeprodutos.service;

import org.cadastrodeprodutos.dto.AvancarStatusRequest;
import org.cadastrodeprodutos.dto.DashboardResponse;
import org.cadastrodeprodutos.dto.EstoqueRequest;
import org.cadastrodeprodutos.dto.ItemPedidoRequest;
import org.cadastrodeprodutos.dto.PedidoRequest;
import org.cadastrodeprodutos.dto.PedidoResponse;
import org.cadastrodeprodutos.config.exception.CredenciaisInvalidasException;
import org.cadastrodeprodutos.dto.LoginOperadorRequest;
import org.cadastrodeprodutos.dto.OperadorRequest;
import org.cadastrodeprodutos.dto.OperadorResponse;
import org.cadastrodeprodutos.dto.RelatorioCaixaResponse;
import org.cadastrodeprodutos.dto.VendaPdvRequest;
import org.cadastrodeprodutos.dto.VendaPdvResponse;
import org.cadastrodeprodutos.entity.Cliente;
import org.cadastrodeprodutos.entity.FormaPagamento;
import org.cadastrodeprodutos.entity.Produto;
import org.cadastrodeprodutos.entity.StatusPedido;
import org.cadastrodeprodutos.repository.ClienteRepository;
import org.cadastrodeprodutos.repository.PedidoRepository;
import org.cadastrodeprodutos.repository.ProdutoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class PedidoServiceTest {

    @Autowired PedidoService pedidoService;
    @Autowired ProdutoService produtoService;
    @Autowired DashboardService dashboardService;
    @Autowired ClienteRepository clienteRepository;
    @Autowired ProdutoRepository produtoRepository;

    @Autowired OperadorService operadorService;
    @Autowired RelatorioCaixaService relatorioCaixaService;
    @Autowired PedidoRepository pedidoRepository;

    Cliente cliente;
    Produto produto;
    OperadorResponse operador;

    @BeforeEach
    void setUp() {
        cliente = new Cliente();
        cliente.setNome("Maria");
        cliente.setEmail("maria" + System.nanoTime() + "@teste.com");
        cliente = clienteRepository.save(cliente);

        produto = new Produto();
        produto.setNumero(System.nanoTime());
        produto.setName("Caneta");
        produto.setPrice(10.0);
        produto.setStock(5);
        produto = produtoRepository.save(produto);

        operador = operadorService.criar(new OperadorRequest("Ana Caixa", "ana" + System.nanoTime(), "1234", true, null));
    }

    private PedidoResponse criarPedido(int quantidade) {
        return pedidoService.criar(new PedidoRequest(cliente.getId(),
                List.of(new ItemPedidoRequest(produto.getId(), quantidade, 0)), 5.0));
    }

    @Test
    void fluxoCompletoDeStatusBaixaEstoqueNoPagamento() {
        PedidoResponse pedido = criarPedido(3);
        assertEquals(StatusPedido.PENDENTE_PAGAMENTO, pedido.status());
        assertEquals(25.0, pedido.total());
        assertEquals(5, produtoRepository.findById(produto.getId()).orElseThrow().getStock());

        assertThrows(IllegalStateException.class, () -> pedidoService.avancarStatus(pedido.id(), null));

        PedidoResponse pago = pedidoService.avancarStatus(pedido.id(), new AvancarStatusRequest(FormaPagamento.PIX));
        assertEquals(StatusPedido.PAGO, pago.status());
        assertNotNull(pago.pagamento());
        assertEquals(2, produtoRepository.findById(produto.getId()).orElseThrow().getStock());

        assertEquals(StatusPedido.ENVIADO, pedidoService.avancarStatus(pedido.id(), null).status());
        assertEquals(StatusPedido.ENTREGUE, pedidoService.avancarStatus(pedido.id(), null).status());
        assertThrows(IllegalStateException.class, () -> pedidoService.avancarStatus(pedido.id(), null));
        assertThrows(IllegalStateException.class, () -> pedidoService.cancelar(pedido.id()));
    }

    @Test
    void cancelarPedidoPagoDevolveEstoque() {
        PedidoResponse pedido = criarPedido(2);
        pedidoService.avancarStatus(pedido.id(), new AvancarStatusRequest(FormaPagamento.CARTAO));
        pedidoService.avancarStatus(pedido.id(), null); // ENVIADO

        assertEquals(StatusPedido.CANCELADO, pedidoService.cancelar(pedido.id()).status());
        assertEquals(5, produtoRepository.findById(produto.getId()).orElseThrow().getStock());
    }

    @Test
    void naoCriaPedidoSemEstoque() {
        assertThrows(IllegalStateException.class, () -> criarPedido(6));
    }

    @Test
    void historicoDoClienteEDashboard() {
        PedidoResponse pedido = criarPedido(5);
        pedidoService.avancarStatus(pedido.id(), new AvancarStatusRequest(FormaPagamento.DINHEIRO));

        assertEquals(1, pedidoService.listar(cliente.getId()).size());

        DashboardResponse dashboard = dashboardService.resumo();
        assertTrue(dashboard.totalPedidos() >= 1);
        assertTrue(dashboard.totalVendido() >= 45.0);
        assertTrue(dashboard.produtosEmFalta().stream().anyMatch(p -> p.id().equals(produto.getId())));
    }

    @Test
    void movimentacaoDeEstoque() {
        assertEquals(8, produtoService.movimentarEstoque(produto.getId(),
                new EstoqueRequest(EstoqueRequest.TipoMovimentacao.ENTRADA, 3)).stock());
        assertEquals(6, produtoService.movimentarEstoque(produto.getId(),
                new EstoqueRequest(EstoqueRequest.TipoMovimentacao.SAIDA, 2)).stock());
        assertEquals(1, produtoService.movimentarEstoque(produto.getId(),
                new EstoqueRequest(EstoqueRequest.TipoMovimentacao.AJUSTE, 1)).stock());
        assertThrows(IllegalStateException.class, () -> produtoService.movimentarEstoque(produto.getId(),
                new EstoqueRequest(EstoqueRequest.TipoMovimentacao.SAIDA, 2)));
    }

    @Test
    void vendaPdvEmDinheiroCalculaTrocoEBaixaEstoque() {
        VendaPdvResponse venda = pedidoService.registrarVendaPdv(new VendaPdvRequest(1, null,
                List.of(new ItemPedidoRequest(produto.getId(), 2, 0)), 0, FormaPagamento.DINHEIRO, 50.0), operador.id());

        assertEquals(StatusPedido.ENTREGUE, venda.pedido().status());
        assertEquals("Consumidor final", venda.pedido().clienteNome());
        assertEquals(20.0, venda.pedido().total());
        assertEquals(30.0, venda.troco());
        assertTrue(venda.finalizado());
        assertEquals("Pedido " + String.format("PED-%03d", venda.pedido().id()) + " finalizado com sucesso", venda.mensagem());
        assertEquals("Ana Caixa", venda.pedido().operadorNome());
        assertTrue(pedidoService.isFinalizado(venda.pedido().id()));
        assertEquals(3, produtoRepository.findById(produto.getId()).orElseThrow().getStock());
    }

    @Test
    void vendaPdvRecusaValorRecebidoInsuficiente() {
        assertThrows(IllegalStateException.class, () -> pedidoService.registrarVendaPdv(new VendaPdvRequest(1, null,
                List.of(new ItemPedidoRequest(produto.getId(), 2, 0)), 0, FormaPagamento.DINHEIRO, 10.0), operador.id()));
        assertEquals(5, produtoRepository.findById(produto.getId()).orElseThrow().getStock());
    }

    @Test
    void buscaProdutoPorCodigoDeBarrasOuNumero() {
        produto.setCodigoBarras("7891234567895");
        produtoRepository.save(produto);

        assertEquals(produto.getId(), produtoService.buscarPorCodigo(" 7891234567895 ").id());
        assertEquals(produto.getId(), produtoService.buscarPorCodigo(String.valueOf(produto.getNumero())).id());
        assertThrows(IllegalArgumentException.class, () -> produtoService.buscarPorCodigo("0000000000000"));
    }

    @Test
    void vendaPdvExigeOperadorAtivo() {
        operadorService.atualizar(operador.id(), new OperadorRequest("Ana Caixa", operador.login(), null, false, null));
        assertThrows(IllegalStateException.class, () -> pedidoService.registrarVendaPdv(new VendaPdvRequest(1, null,
                List.of(new ItemPedidoRequest(produto.getId(), 1, 0)), 0, FormaPagamento.PIX, null), operador.id()));
    }

    @Test
    void loginDoOperadorConfereSenhaEStatus() {
        assertEquals(operador.id(), operadorService.autenticar(new LoginOperadorRequest(operador.login().toUpperCase(), "1234")).id());
        assertThrows(CredenciaisInvalidasException.class,
                () -> operadorService.autenticar(new LoginOperadorRequest(operador.login(), "errada")));
        assertThrows(IllegalStateException.class,
                () -> operadorService.criar(new OperadorRequest("Outro", operador.login(), "1234", true, null)));

        operadorService.atualizar(operador.id(), new OperadorRequest("Ana Caixa", operador.login(), "", false, null));
        assertThrows(CredenciaisInvalidasException.class,
                () -> operadorService.autenticar(new LoginOperadorRequest(operador.login(), "1234")));
    }

    @Test
    void pedidoPendenteNaoEstaFinalizado() {
        assertFalse(pedidoService.isFinalizado(criarPedido(1).id()));
    }

    @Test
    void relatorioSeparaVendasPorOperadorComTotalGeral() {
        produto.setStock(50);
        produtoRepository.save(produto);
        OperadorResponse bruno = operadorService.criar(new OperadorRequest("Bruno Caixa", "bruno" + System.nanoTime(), "1234", true, null));

        vender(operador.id(), 1, 2, FormaPagamento.DINHEIRO);   // 20,00
        vender(operador.id(), 2, 1, FormaPagamento.PIX);        // 10,00
        vender(bruno.id(), 2, 3, FormaPagamento.CARTAO);        // 30,00
        VendaPdvResponse cancelada = vender(bruno.id(), 2, 1, FormaPagamento.PIX);
        var pedidoCancelado = pedidoRepository.findById(cancelada.pedido().id()).orElseThrow();
        pedidoCancelado.setStatus(StatusPedido.CANCELADO);
        pedidoRepository.save(pedidoCancelado);

        LocalDate hoje = LocalDate.now();
        RelatorioCaixaResponse relatorio = relatorioCaixaService.gerar(hoje, hoje, null);

        assertEquals(3, relatorio.quantidadeVendas());
        assertEquals(60.0, relatorio.totalGeral());
        assertEquals(20.0, relatorio.totalPorForma().get(FormaPagamento.DINHEIRO));
        assertEquals(10.0, relatorio.totalPorForma().get(FormaPagamento.PIX));
        assertEquals(30.0, relatorio.totalPorForma().get(FormaPagamento.CARTAO));
        assertEquals(2, relatorio.operadores().size());

        RelatorioCaixaResponse.OperadorVendas ana = relatorio.operadores().get(0);
        assertEquals("Ana Caixa", ana.operadorNome());
        assertEquals(List.of(1, 2), ana.caixas());
        assertEquals(2, ana.quantidadeVendas());
        assertEquals(30.0, ana.total());

        RelatorioCaixaResponse.OperadorVendas brunoResumo = relatorio.operadores().get(1);
        assertEquals(1, brunoResumo.quantidadeVendas());
        assertEquals(30.0, brunoResumo.total());

        RelatorioCaixaResponse soCaixa2 = relatorioCaixaService.gerar(hoje, hoje, 2);
        assertEquals(2, soCaixa2.quantidadeVendas());
        assertEquals(40.0, soCaixa2.totalGeral());
    }

    private VendaPdvResponse vender(Integer operadorId, int caixa, int quantidade, FormaPagamento forma) {
        return pedidoService.registrarVendaPdv(new VendaPdvRequest(caixa, null,
                List.of(new ItemPedidoRequest(produto.getId(), quantidade, 0)), 0, forma, null), operadorId);
    }
}
