package org.cadastrodeprodutos.dto;

import java.time.LocalDateTime;

import org.cadastrodeprodutos.entity.PerfilUsuario;

public record OperadorResponse(Integer id, String nome, String login, boolean ativo, PerfilUsuario perfil,
                               LocalDateTime createdAt) {}
