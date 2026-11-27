package org.cadastrodeprodutos.service;

import java.util.List;
import java.util.Optional;

import org.cadastrodeprodutos.dto.DescricaoRequest;
import org.cadastrodeprodutos.dto.DescricaoResponse;
import org.cadastrodeprodutos.dto.EstoqueRequest;
import org.cadastrodeprodutos.dto.ProdutoRequest;
import org.cadastrodeprodutos.dto.ProdutoResponse;
import org.cadastrodeprodutos.entity.Produto;
import org.cadastrodeprodutos.mapper.ProdutoMapper;
import org.cadastrodeprodutos.repository.ProdutoRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProdutoService {

    private final ProdutoRepository produtoRepository;
    private final ProdutoMapper produtoMapper;
    private final FileStorageService fileStorageService;
    private final IAClient iaClient;

    public ProdutoService(ProdutoRepository produtoRepository, ProdutoMapper produtoMapper, FileStorageService fileStorageService, IAClient iaClient) {
        this.produtoRepository = produtoRepository;
        this.produtoMapper = produtoMapper;
        this.fileStorageService = fileStorageService;
        this.iaClient = iaClient;
    }

    // LISTAR
    public List<ProdutoResponse> listar() {
        return produtoRepository.findAll()
                .stream()
                .map(produtoMapper::toResponse)
                .toList();
    }

    // BUSCAR POR ID
    public ProdutoResponse buscarPorId(Integer id) {

        Produto produto = produtoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Produto não encontrado"));

        return produtoMapper.toResponse(produto);
    }

    // CRIAR
    public ProdutoResponse criar(ProdutoRequest request, MultipartFile image) {

        validarNumeroDisponivel(request.numero(), null);
        validarCodigoBarrasDisponivel(request.codigoBarras(), null);

        Produto produto = produtoMapper.toEntity(request);
        produto.setCodigoBarras(normalizarCodigo(request.codigoBarras()));

        if (image != null && !image.isEmpty()) {
            String contentType = image.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                throw new IllegalArgumentException("Formato de arquivo inválido. Envie um arquivo de imagem.");
            }
            String uploadedUrl = fileStorageService.salvar(image);
            produto.setImageUrl(uploadedUrl);
        } else {
            produto.setImageUrl(request.imageUrl());
        }

        Produto salvo = produtoRepository.save(produto);

        return produtoMapper.toResponse(salvo);
    }

    // ATUALIZAR
    public ProdutoResponse atualizar(Integer id, ProdutoRequest request) {

        validarNumeroDisponivel(request.numero(), id);
        validarCodigoBarrasDisponivel(request.codigoBarras(), id);

        Produto produto = produtoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Produto não encontrado"));

        produto.setName(request.name());
        produto.setNumero(request.numero());
        produto.setPrice(request.price());
        produto.setStock(request.stock());
        produto.setDescription(request.description());
        produto.setCategory(request.category());
        produto.setImageUrl(request.imageUrl());
        produto.setCodigoBarras(normalizarCodigo(request.codigoBarras()));

        Produto atualizado = produtoRepository.save(produto);

        return produtoMapper.toResponse(atualizado);
    }

    // ATUALIZAR via multipart se precisar trocar a imagem
    public ProdutoResponse atualizar(Integer id, ProdutoRequest request, MultipartFile image) {

        validarNumeroDisponivel(request.numero(), id);
        validarCodigoBarrasDisponivel(request.codigoBarras(), id);

        Produto produto = produtoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Produto não encontrado"));

        produto.setName(request.name());
        produto.setNumero(request.numero());
        produto.setPrice(request.price());
        produto.setStock(request.stock());
        produto.setDescription(request.description());
        produto.setCategory(request.category());
        produto.setCodigoBarras(normalizarCodigo(request.codigoBarras()));

        if (image != null && !image.isEmpty()) {
            String contentType = image.getContentType();
            if (contentType == null || !contentType.startsWith("image/")) {
                throw new IllegalArgumentException("Formato de arquivo inválido. Envie um arquivo de imagem.");
            }
            String uploadedUrl = fileStorageService.salvar(image);
            produto.setImageUrl(uploadedUrl);
        } else {
            produto.setImageUrl(request.imageUrl());
        }

        Produto atualizado = produtoRepository.save(produto);

        return produtoMapper.toResponse(atualizado);
    }

    // CONTROLE DE ESTOQUE
    public ProdutoResponse movimentarEstoque(Integer id, EstoqueRequest request) {
        Produto produto = produtoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Produto não encontrado"));

        int novoEstoque = switch (request.tipo()) {
            case ENTRADA -> produto.getStock() + request.quantidade();
            case SAIDA -> produto.getStock() - request.quantidade();
            case AJUSTE -> request.quantidade();
        };
        if (novoEstoque < 0) {
            throw new IllegalStateException("Estoque insuficiente: disponível " + produto.getStock());
        }

        produto.setStock(novoEstoque);
        return produtoMapper.toResponse(produtoRepository.save(produto));
    }

    // DELETAR
    public void deletar(Integer id) {
        produtoRepository.deleteById(id);
    }

    public DescricaoResponse gerarDescricao(Integer id) {

        Produto produto = produtoRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Produto não encontrado."));

        DescricaoRequest request = new DescricaoRequest(
                produto.getName(),
                produto.getCategory(),
                produto.getDescription()
        );

        return iaClient.gerarDescricao(request);
    }

    public DescricaoResponse gerarDescricao(DescricaoRequest request) {
        return iaClient.gerarDescricao(request);
    }

    private void validarNumeroDisponivel(Long numero, Integer produtoId) {
        produtoRepository.findAll().stream()
                .filter(produto -> numero.equals(produto.getNumero()))
                .filter(produto -> !produto.getId().equals(produtoId))
                .findFirst()
                .ifPresent(produto -> { throw new IllegalStateException("O numero do produto ja esta em uso"); });
    }

    // BUSCAR PELO CODIGO LIDO NO PDV: codigo de barras, ou o numero do produto como alternativa
    public ProdutoResponse buscarPorCodigo(String codigo) {
        String normalizado = normalizarCodigo(codigo);
        if (normalizado == null) {
            throw new IllegalArgumentException("Informe o codigo do produto");
        }
        return produtoRepository.findByCodigoBarras(normalizado)
                .or(() -> normalizado.matches("\\d{1,18}")
                        ? produtoRepository.findByNumero(Long.parseLong(normalizado))
                        : Optional.empty())
                .map(produtoMapper::toResponse)
                .orElseThrow(() -> new IllegalArgumentException("Produto nao encontrado para o codigo " + normalizado));
    }

    private void validarCodigoBarrasDisponivel(String codigoBarras, Integer produtoId) {
        String normalizado = normalizarCodigo(codigoBarras);
        if (normalizado == null) {
            return;
        }
        produtoRepository.findByCodigoBarras(normalizado)
                .filter(produto -> !produto.getId().equals(produtoId))
                .ifPresent(produto -> {
                    throw new IllegalStateException("O codigo de barras ja esta em uso pelo produto " + produto.getName());
                });
    }

    private static String normalizarCodigo(String codigo) {
        if (codigo == null) {
            return null;
        }
        String limpo = codigo.trim();
        return limpo.isEmpty() ? null : limpo;
    }
}
