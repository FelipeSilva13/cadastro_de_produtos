package org.cadastrodeprodutos.controller;

import java.util.List;

import org.cadastrodeprodutos.dto.DescricaoRequest;
import org.cadastrodeprodutos.dto.DescricaoResponse;
import org.cadastrodeprodutos.dto.EstoqueRequest;
import org.cadastrodeprodutos.dto.ProdutoRequest;
import org.cadastrodeprodutos.dto.ProdutoResponse;
import org.cadastrodeprodutos.service.ProdutoService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import jakarta.validation.Valid;

@RestController
@RequestMapping({"/produtos", "/products"})
@Validated
public class ProdutoController {

    private final ProdutoService produtoService;

    public ProdutoController(ProdutoService produtoService) {
        this.produtoService = produtoService;
    }
    // LISTAR
    @GetMapping
    public List<ProdutoResponse> listar() {
        return produtoService.listar();
    }

    // BUSCAR POR ID
    @GetMapping("/{id}")
    public ProdutoResponse buscarPorId(@PathVariable Integer id) {
        return produtoService.buscarPorId(id);
    }

    // BUSCAR POR CODIGO DE BARRAS (ou numero do produto) - usado pelo PDV
    @GetMapping("/codigo/{codigo}")
    public ProdutoResponse buscarPorCodigo(@PathVariable String codigo) {
        return produtoService.buscarPorCodigo(codigo);
    }

    // CRIAR
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProdutoResponse criar(
            @RequestPart("produto") @Valid ProdutoRequest request,
            @RequestPart(value = "image", required = false) MultipartFile image
    ) {
        return produtoService.criar(request, image);
    }

    // ATUALIZAR via JSON
    @PutMapping("/{id}")
    public ProdutoResponse atualizar(
            @PathVariable Integer id,
            @Valid @RequestBody ProdutoRequest request) {

        return produtoService.atualizar(id, request);
    }

    // ATUALIZAR via multipart se precisar trocar a imagem
    @PutMapping(value = "/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ProdutoResponse atualizar(
            @PathVariable Integer id,
            @RequestPart("produto") @Valid ProdutoRequest request,
            @RequestPart(value = "image", required = false) MultipartFile image
    ) {
        return produtoService.atualizar(id, request, image);
    }

    // CONTROLE DE ESTOQUE: ENTRADA, SAIDA ou AJUSTE
    @PostMapping("/{id}/estoque")
    public ProdutoResponse movimentarEstoque(@PathVariable Integer id, @Valid @RequestBody EstoqueRequest request) {
        return produtoService.movimentarEstoque(id, request);
    }

    // DELETAR
    @DeleteMapping("/{id}")
    public void deletar(@PathVariable Integer id) {
        produtoService.deletar(id);
    }

    @PostMapping("/api/descricao")
    public ResponseEntity<DescricaoResponse> gerarDescricao(@RequestBody DescricaoRequest request) {
        return ResponseEntity.ok(produtoService.gerarDescricao(request));
    }
 }
