package org.cadastrodeprodutos.controller;

import java.util.List;

import org.cadastrodeprodutos.dto.OperadorRequest;
import org.cadastrodeprodutos.dto.OperadorResponse;
import org.cadastrodeprodutos.service.OperadorService;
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
@RequestMapping("/operadores")
@Validated
public class OperadorController {

    private final OperadorService operadorService;

    public OperadorController(OperadorService operadorService) {
        this.operadorService = operadorService;
    }

    @GetMapping
    public List<OperadorResponse> listar() {
        return operadorService.listar();
    }

    @GetMapping("/{id}")
    public OperadorResponse buscarPorId(@PathVariable Integer id) {
        return operadorService.buscarPorId(id);
    }

    @PostMapping
    public OperadorResponse criar(@Valid @RequestBody OperadorRequest request) {
        return operadorService.criar(request);
    }

    @PutMapping("/{id}")
    public OperadorResponse atualizar(@PathVariable Integer id, @Valid @RequestBody OperadorRequest request) {
        return operadorService.atualizar(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Integer id) {
        operadorService.deletar(id);
        return ResponseEntity.noContent().build();
    }
}
