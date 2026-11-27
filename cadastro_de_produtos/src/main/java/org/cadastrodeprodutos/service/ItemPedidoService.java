package org.cadastrodeprodutos.service;

import java.util.List;

import org.cadastrodeprodutos.config.exception.ClienteNotFoundException;
import org.cadastrodeprodutos.dto.ItemPedidoRequest;
import org.cadastrodeprodutos.dto.ItemPedidoResponse;
import org.cadastrodeprodutos.entity.ItemPedido;
import org.cadastrodeprodutos.mapper.ItemPedidoMapper;
import org.cadastrodeprodutos.repository.ItemPedidoRepository;
import org.springframework.stereotype.Service;

@Service
public class ItemPedidoService {

    private final ItemPedidoRepository itemProdutoRepository;
    private final ItemPedidoMapper itemProdutoMapper;

    public ItemPedidoService(ItemPedidoRepository itemProdutoRepository, ItemPedidoMapper itemPedidoMapper) {
        this.itemProdutoRepository = itemProdutoRepository;
        this.itemProdutoMapper = itemPedidoMapper;
    }

    public List<ItemPedidoResponse> listar() {
        return itemProdutoRepository.findAll()
                .stream()
                .map(itemProdutoMapper::toResponse)
                .toList();
    }

    public ItemPedidoResponse buscarPorId(Integer id) {
        ItemPedido item = itemProdutoRepository.findById(id)
                .orElseThrow(() -> new ClienteNotFoundException("ItemProduto não encontrado"));
        return itemProdutoMapper.toResponse(item);
    }

    public ItemPedidoResponse criar(ItemPedidoRequest request) {
        ItemPedido item = itemProdutoMapper.toEntity(request);
        ItemPedido salvo = itemProdutoRepository.save(item);
        return itemProdutoMapper.toResponse(salvo);
    }

    public ItemPedidoResponse atualizar(Integer id, ItemPedidoRequest request) {
        ItemPedido item = itemProdutoRepository.findById(id)
                .orElseThrow(() -> new ClienteNotFoundException("ItemProduto não encontrado"));

        item.setQuantidade(request.quantidade());
        item.setPrecoUnitario(request.precoUnitario());

        ItemPedido atualizado = itemProdutoRepository.save(item);
        return itemProdutoMapper.toResponse(atualizado);
    }

    public void deletar(Integer id) {
        itemProdutoRepository.deleteById(id);
    }
}
