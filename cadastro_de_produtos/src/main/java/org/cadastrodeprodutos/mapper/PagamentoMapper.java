package org.cadastrodeprodutos.mapper;

import org.cadastrodeprodutos.dto.PagamentoResponse;
import org.cadastrodeprodutos.entity.Pagamento;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface PagamentoMapper {
    PagamentoResponse toResponse(Pagamento pagamento);
}
