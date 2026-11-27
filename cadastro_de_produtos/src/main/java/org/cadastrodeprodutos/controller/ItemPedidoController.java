package org.cadastrodeprodutos.controller;

import java.util.List;

import org.cadastrodeprodutos.dto.ItemPedidoRequest;
import org.cadastrodeprodutos.dto.ItemPedidoResponse;
import org.cadastrodeprodutos.service.ItemPedidoService;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/item-produtos")
@Validated
public class ItemPedidoController {

    private final ItemPedidoService itemProdutoService;

    public ItemPedidoController(ItemPedidoService itemProdutoService) {
        this.itemProdutoService = itemProdutoService;
    }

    @GetMapping
    public List<ItemPedidoResponse> listar() {
        return itemProdutoService.listar();
    }

    @GetMapping("/{id}")
    public ItemPedidoResponse buscarPorId(@PathVariable Integer id) {
        return itemProdutoService.buscarPorId(id);
    }

    @PostMapping
    public ItemPedidoResponse criar(@Valid @RequestBody ItemPedidoRequest request) {
        return itemProdutoService.criar(request);
    }

    @PutMapping("/{id}")
    public ItemPedidoResponse atualizar(
            @PathVariable Integer id,
            @Valid @RequestBody ItemPedidoRequest request) {
        return itemProdutoService.atualizar(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Integer id) {
        itemProdutoService.deletar(id);
        return ResponseEntity.noContent().build();
    }
}
