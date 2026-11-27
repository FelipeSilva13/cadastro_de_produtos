package org.cadastrodeprodutos.dto;

import java.time.LocalDateTime;

public record ProdutoResponse(Integer id, Long numero, String name, double price, int stock,
                              String description, String category, String imageUrl, String codigoBarras,
                              LocalDateTime createdAt, LocalDateTime updatedAt) {}
