package org.cadastrodeprodutos.mapper;

import org.cadastrodeprodutos.dto.PedidoRequest;
import org.cadastrodeprodutos.dto.PedidoResponse;
import org.cadastrodeprodutos.entity.Pedido;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", uses = {ItemPedidoMapper.class, PagamentoMapper.class})
public interface PedidoMapper {

    @Mapping(source = "cliente.id", target = "clienteId")
    @Mapping(source = "cliente.nome", target = "clienteNome")
    @Mapping(source = "itens", target = "itens")
    @Mapping(source = "operador.id", target = "operadorId")
    @Mapping(source = "operador.nome", target = "operadorNome")
     PedidoResponse toResponse(Pedido pedido);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "cliente", ignore = true)
    @Mapping(target = "total", ignore = true)
    @Mapping(target = "itens", ignore = true)
    @Mapping(target = "pagamento", ignore = true)
    @Mapping(target = "dataPedido", ignore = true)
    @Mapping(target = "status", ignore = true)
    @Mapping(target = "operador", ignore = true)
    @Mapping(target = "numeroCaixa", ignore = true)
    Pedido toEntity(PedidoRequest pedidoRequest);
}
