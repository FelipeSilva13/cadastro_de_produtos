package org.cadastrodeprodutos.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI cadastroDeProdutosOpenAPI() {

        return new OpenAPI()
                .info(new Info()
                        .title("Cadastro de Produtos API")
                        .description("API REST para gerenciamento de produtos, clientes e pedidos.")
                        .version("1.0.0"));
    }
}