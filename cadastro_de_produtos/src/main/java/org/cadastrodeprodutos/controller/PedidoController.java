package org.cadastrodeprodutos.controller;

import java.util.List;

import org.cadastrodeprodutos.dto.AvancarStatusRequest;
import org.cadastrodeprodutos.dto.PedidoRequest;
import org.cadastrodeprodutos.dto.PedidoResponse;
import org.cadastrodeprodutos.dto.PagamentoRequest;
import org.cadastrodeprodutos.dto.PagamentoResponse;
import org.cadastrodeprodutos.service.PedidoService;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/pedidos")
@Validated
public class PedidoController {

    private final PedidoService pedidoService;

    
    public PedidoController(PedidoService pedidoService) {
        this.pedidoService = pedidoService;
    }

    @GetMapping
    public List<PedidoResponse> listar(@RequestParam(required = false) Integer clienteId) {
        return pedidoService.listar(clienteId);
    }

    @GetMapping("/{id}")
    public PedidoResponse buscarPorId(@PathVariable Integer id) {
        return pedidoService.buscarPorId(id);
    }

    @PostMapping
    public PedidoResponse criar(@Valid @RequestBody PedidoRequest request) {
        return pedidoService.criar(request);
    }

    @PutMapping("/{id}")
    public PedidoResponse atualizar(
            @PathVariable Integer id,
            @Valid @RequestBody PedidoRequest request) {
        return pedidoService.atualizar(id, request);
    }

    @PostMapping("/{id}/pagamentos")
    public PagamentoResponse registrarPagamento(@PathVariable Integer id, @Valid @RequestBody PagamentoRequest request) {
        return pedidoService.registrarPagamento(id, request);
    }

    @PostMapping("/{id}/avancar")
    public PedidoResponse avancarStatus(@PathVariable Integer id,
                                        @RequestBody(required = false) AvancarStatusRequest request) {
        return pedidoService.avancarStatus(id, request);
    }

    @PostMapping("/{id}/cancelar")
    public PedidoResponse cancelar(@PathVariable Integer id) {
        return pedidoService.cancelar(id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Integer id) {
        pedidoService.deletar(id);
        return ResponseEntity.noContent().build();
    }
}
