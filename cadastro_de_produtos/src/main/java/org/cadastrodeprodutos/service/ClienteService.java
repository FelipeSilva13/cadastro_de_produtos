package org.cadastrodeprodutos.service;

import org.cadastrodeprodutos.config.exception.ClienteNotFoundException;
import org.cadastrodeprodutos.dto.ClienteRequest;
import org.cadastrodeprodutos.dto.ClienteResponse;
import org.cadastrodeprodutos.entity.Cliente;
import org.cadastrodeprodutos.mapper.ClienteMapper;
import org.cadastrodeprodutos.repository.ClienteRepository;
import org.cadastrodeprodutos.repository.PedidoRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ClienteService {

    private final ClienteRepository clienteRepository;
    private final ClienteMapper clienteMapper;
    private final PedidoRepository pedidoRepository;

    public ClienteService(ClienteRepository clienteRepository, ClienteMapper clienteMapper,
                          PedidoRepository pedidoRepository) {
        this.clienteRepository = clienteRepository;
        this.clienteMapper = clienteMapper;
        this.pedidoRepository = pedidoRepository;
    }

    public List<ClienteResponse> listar() {
        return clienteRepository.findAll()
                .stream()
                .map(clienteMapper::toResponse)
                .toList();
    }

    public ClienteResponse buscarPorId(Integer id) {
        Cliente cliente = clienteRepository.findById(id)
                .orElseThrow(() -> new ClienteNotFoundException("Cliente não encontrado"));
        return clienteMapper.toResponse(cliente);
    }

    public ClienteResponse criar(ClienteRequest request) {
        Cliente cliente = clienteMapper.toEntity(request);
        Cliente salvo = clienteRepository.save(cliente);
        return clienteMapper.toResponse(salvo);
    }

    public ClienteResponse atualizar(Integer id, ClienteRequest request) {
        Cliente cliente = clienteRepository.findById(id)
                .orElseThrow(() -> new ClienteNotFoundException("Cliente não encontrado"));

        cliente.setNome(request.nome());
        cliente.setEmail(request.email());
        cliente.setTelefone(request.telefone());
        cliente.setEndereco(request.endereco());

        Cliente atualizado = clienteRepository.save(cliente);
        return clienteMapper.toResponse(atualizado);
    }

    public void deletar(Integer id) {

        if(!clienteRepository.existsById(id)) {
            throw new ClienteNotFoundException("Cliente não encontrado");
        }

        if (pedidoRepository.existsByClienteId(id)) {
            throw new IllegalStateException("Cliente possui pedidos e nao pode ser excluido");
        }

        clienteRepository.deleteById(id);
    }
}
