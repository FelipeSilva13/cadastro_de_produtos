package org.cadastrodeprodutos.service;

import org.cadastrodeprodutos.dto.DescricaoRequest;
import org.cadastrodeprodutos.dto.DescricaoResponse;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;


@Service
public class IAClient {

    private final RestClient restClient;

    public IAClient(RestClient restClient) {
        this.restClient = restClient;
    }

    public DescricaoResponse gerarDescricao(DescricaoRequest request) {

        return restClient.post()
                .uri("/api/descricao")
                .body(request)
                .retrieve()
                .body(DescricaoResponse.class);
    }

}
