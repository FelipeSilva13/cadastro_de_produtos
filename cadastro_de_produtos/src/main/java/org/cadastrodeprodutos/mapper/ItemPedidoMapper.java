package org.cadastrodeprodutos.mapper;

import org.cadastrodeprodutos.dto.ItemPedidoRequest;
import org.springframework.stereotype.Component;
import org.cadastrodeprodutos.dto.ItemPedidoResponse;
import org.cadastrodeprodutos.entity.ItemPedido;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Component
@Mapper(componentModel = "spring")
public interface ItemPedidoMapper {

    @Mapping(source = "produto.id", target = "produtoId")
    @Mapping(source = "produto.name", target = "produtoNome")
    ItemPedidoResponse toResponse(ItemPedido itemPedido);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "pedido", ignore = true)
    @Mapping(target = "produto", ignore = true)
    @Mapping(target = "subtotal", ignore = true)
    ItemPedido toEntity(ItemPedidoRequest itemPedidoRequest);

}
