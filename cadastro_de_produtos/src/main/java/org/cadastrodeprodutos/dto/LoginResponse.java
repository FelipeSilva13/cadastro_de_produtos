package org.cadastrodeprodutos.dto;

import java.time.Instant;

/** Token Bearer a enviar no cabecalho Authorization de cada requisicao. */
public record LoginResponse(String token, Instant expiraEm, OperadorResponse usuario) {}
