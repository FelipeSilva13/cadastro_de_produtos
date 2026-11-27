package org.cadastrodeprodutos.security;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.cadastrodeprodutos.dto.OperadorRequest;
import org.cadastrodeprodutos.dto.OperadorResponse;
import org.cadastrodeprodutos.entity.PerfilUsuario;
import org.cadastrodeprodutos.repository.OperadorRepository;
import org.cadastrodeprodutos.service.OperadorService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.jayway.jsonpath.JsonPath;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class SecurityTest {

    @Autowired MockMvc mvc;
    @Autowired OperadorService operadorService;
    @Autowired OperadorRepository operadorRepository;

    private String login(String login, String senha) throws Exception {
        String body = mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"login\":\"" + login + "\",\"senha\":\"" + senha + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + JsonPath.read(body, "$.token");
    }

    private OperadorResponse criarOperador() {
        return operadorService.criar(new OperadorRequest("Caixa Teste", "caixa" + System.nanoTime(), "1234", true, null));
    }

    @Test
    void semTokenNaoAcessaAApi() throws Exception {
        mvc.perform(get("/produtos")).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").exists());
        mvc.perform(get("/operadores")).andExpect(status().isUnauthorized());
        mvc.perform(get("/pdv/relatorio")).andExpect(status().isUnauthorized());
    }

    @Test
    void tokenInvalidoERecusado() throws Exception {
        mvc.perform(get("/produtos").header("Authorization", "Bearer abc.def.ghi")).andExpect(status().isUnauthorized());
    }

    @Test
    void senhaErradaERecusada() throws Exception {
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"login\":\"admin\",\"senha\":\"errada\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void administradorCriadoNaPrimeiraExecucaoAcessaTudo() throws Exception {
        String token = login("admin", "admin-teste-123");
        mvc.perform(get("/auth/me").header("Authorization", token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.perfil").value("ADMIN"));
        mvc.perform(get("/operadores").header("Authorization", token)).andExpect(status().isOk());
        mvc.perform(get("/pdv/relatorio").header("Authorization", token)).andExpect(status().isOk());
        mvc.perform(get("/produtos").header("Authorization", token)).andExpect(status().isOk());
    }

    @Test
    void operadorAcessaSoOCaixa() throws Exception {
        OperadorResponse operador = criarOperador();
        String token = login(operador.login(), "1234");

        mvc.perform(get("/produtos").header("Authorization", token)).andExpect(status().isOk());
        mvc.perform(get("/clientes").header("Authorization", token)).andExpect(status().isOk());
        mvc.perform(get("/operadores").header("Authorization", token)).andExpect(status().isForbidden());
        mvc.perform(get("/pdv/relatorio").header("Authorization", token)).andExpect(status().isForbidden());
        mvc.perform(get("/pedidos").header("Authorization", token)).andExpect(status().isForbidden());
    }

    @Test
    void desativarUsuarioInvalidaOTokenNaHora() throws Exception {
        OperadorResponse operador = criarOperador();
        String token = login(operador.login(), "1234");
        operadorService.atualizar(operador.id(), new OperadorRequest(operador.nome(), operador.login(), null, false, null));

        mvc.perform(get("/produtos").header("Authorization", token)).andExpect(status().isUnauthorized());
    }

    @Test
    void naoPermiteFicarSemAdministrador() {
        Integer adminId = operadorRepository.findByLoginIgnoreCase("admin").orElseThrow().getId();
        assertThrows(IllegalStateException.class, () -> operadorService.atualizar(adminId,
                new OperadorRequest("Administrador", "admin", null, true, PerfilUsuario.OPERADOR)));
        assertThrows(IllegalStateException.class, () -> operadorService.atualizar(adminId,
                new OperadorRequest("Administrador", "admin", null, false, null)));
        assertThrows(IllegalStateException.class, () -> operadorService.deletar(adminId));
    }
}
