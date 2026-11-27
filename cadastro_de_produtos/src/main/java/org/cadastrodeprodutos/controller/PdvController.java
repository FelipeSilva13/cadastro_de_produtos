package org.cadastrodeprodutos.controller;

import java.time.LocalDate;

import org.cadastrodeprodutos.dto.FinalizacaoVendaResponse;
import org.cadastrodeprodutos.dto.RelatorioCaixaResponse;
import org.cadastrodeprodutos.service.RelatorioCaixaService;
import org.cadastrodeprodutos.security.JwtService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.RequestParam;
import org.cadastrodeprodutos.dto.PedidoResponse;
import org.cadastrodeprodutos.dto.VendaPdvRequest;
import org.cadastrodeprodutos.dto.VendaPdvResponse;
import org.cadastrodeprodutos.service.PedidoService;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/pdv")
@Validated
public class PdvController {

    private final PedidoService pedidoService;
    private final RelatorioCaixaService relatorioCaixaService;

    public PdvController(PedidoService pedidoService, RelatorioCaixaService relatorioCaixaService) {
        this.pedidoService = pedidoService;
        this.relatorioCaixaService = relatorioCaixaService;
    }

    /** Confere se a venda foi gravada como finalizada (paga e entregue). */
    @GetMapping("/vendas/{id}/finalizacao")
    public FinalizacaoVendaResponse verificarFinalizacao(@PathVariable Integer id) {
        PedidoResponse pedido = pedidoService.buscarPorId(id);
        boolean finalizado = pedidoService.isFinalizado(id);
        String codigo = String.format("PED-%03d", id);
        return new FinalizacaoVendaResponse(id, pedido.status(), finalizado,
                finalizado ? "Pedido " + codigo + " finalizado com sucesso"
                           : "Pedido " + codigo + " ainda nao foi finalizado (status " + pedido.status() + ")");
    }

    /**
     * Fechamento: vendas do PDV no periodo, separadas por operador, com subtotal
     * de cada um e o total geral. "caixa" filtra um numero de caixa especifico.
     */
    @GetMapping("/relatorio")
    public RelatorioCaixaResponse relatorio(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fim,
            @RequestParam(required = false) Integer caixa) {
        LocalDate hoje = LocalDate.now();
        return relatorioCaixaService.gerar(inicio != null ? inicio : hoje, fim != null ? fim : hoje, caixa);
    }

    @PostMapping("/vendas")
    public VendaPdvResponse registrarVenda(@Valid @RequestBody VendaPdvRequest request,
                                           @AuthenticationPrincipal Jwt usuario) {
        return pedidoService.registrarVendaPdv(request, JwtService.usuarioId(usuario));
    }
}
