package org.cadastrodeprodutos.security;

import java.security.SecureRandom;
import java.util.Base64;

import org.cadastrodeprodutos.service.OperadorService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import lombok.extern.slf4j.Slf4j;

/**
 * Na primeira execucao (ou em um banco sem administrador ativo) cria o usuario
 * administrador. A senha vem de APP_ADMIN_SENHA; sem ela, gera uma senha
 * temporaria e a mostra uma unica vez no log do backend.
 */
@Slf4j
@Component
public class AdminBootstrap implements ApplicationRunner {

    private final OperadorService operadorService;
    private final String login;
    private final String senha;

    public AdminBootstrap(OperadorService operadorService,
                          @Value("${app.admin.login:admin}") String login,
                          @Value("${app.admin.senha:}") String senha) {
        this.operadorService = operadorService;
        this.login = login;
        this.senha = senha;
    }

    @Override
    public void run(ApplicationArguments args) {
        boolean gerada = senha == null || senha.isBlank();
        String senhaUsada = gerada ? gerarSenha() : senha;
        if (!operadorService.garantirAdministrador(login, "Administrador", senhaUsada)) {
            return;
        }
        if (gerada) {
            log.warn("""

                    ============================================================
                     Administrador criado:  login '{}'  senha '{}'
                     Entre no sistema e troque a senha em Usuarios,
                     ou defina APP_ADMIN_SENHA antes da primeira execucao.
                    ============================================================""", login, senhaUsada);
        } else {
            log.info("Administrador '{}' criado com a senha definida em APP_ADMIN_SENHA", login);
        }
    }

    private static String gerarSenha() {
        byte[] bytes = new byte[9];
        new SecureRandom().nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
