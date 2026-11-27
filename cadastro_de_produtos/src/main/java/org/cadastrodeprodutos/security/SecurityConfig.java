package org.cadastrodeprodutos.security;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.List;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.cadastrodeprodutos.dto.OperadorResponse;
import org.cadastrodeprodutos.service.OperadorService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;

import com.nimbusds.jose.jwk.source.ImmutableSecret;

import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;

/**
 * Toda a API exige login (token Bearer), exceto o proprio login, imagens e a
 * documentacao. OPERADOR acessa so o necessario para o caixa; o resto e ADMIN.
 */
@Slf4j
@Configuration
public class SecurityConfig {

    private static final String[] PERFIS_CAIXA = {"ADMIN", "OPERADOR"};

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, OperadorService operadorService) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable) // sem cookies: o token vai no cabecalho Authorization
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/auth/login").permitAll()
                .requestMatchers("/error", "/uploads/**", "/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/auth/me").authenticated()
                // O que o operador de caixa precisa no PDV
                .requestMatchers(HttpMethod.GET,
                        "/produtos", "/produtos/*", "/produtos/codigo/*",
                        "/products", "/products/*", "/products/codigo/*",
                        "/clientes").hasAnyRole(PERFIS_CAIXA)
                .requestMatchers(HttpMethod.POST, "/pdv/vendas").hasAnyRole(PERFIS_CAIXA)
                .requestMatchers(HttpMethod.GET, "/pdv/vendas/*/finalizacao").hasAnyRole(PERFIS_CAIXA)
                // Todo o resto (cadastros, pedidos, relatorios, usuarios) e do administrador
                .anyRequest().hasRole("ADMIN"))
            .oauth2ResourceServer(oauth -> oauth
                .jwt(jwt -> jwt.jwtAuthenticationConverter(usuarioAtivo(operadorService)))
                .authenticationEntryPoint(naoAutenticado())
                .accessDeniedHandler(semPermissao()))
            .exceptionHandling(e -> e
                .authenticationEntryPoint(naoAutenticado())
                .accessDeniedHandler(semPermissao()));
        return http.build();
    }

    /**
     * Confere a cada requisicao que o usuario do token ainda existe e esta ativo, e
     * usa o perfil atual do banco: desativar ou rebaixar alguem vale na hora.
     */
    private static Converter<Jwt, AbstractAuthenticationToken> usuarioAtivo(OperadorService operadorService) {
        return jwt -> {
            OperadorResponse usuario = operadorService.buscarAtivoPorId(JwtService.usuarioId(jwt))
                    .orElseThrow(() -> new DisabledException("Usuario desativado ou removido"));
            return new JwtAuthenticationToken(jwt,
                    List.of(new SimpleGrantedAuthority("ROLE_" + usuario.perfil().name())), usuario.login());
        };
    }

    @Bean
    SecretKey jwtSecretKey(@Value("${app.jwt.secret:}") String segredo) {
        byte[] bytes;
        if (segredo == null || segredo.isBlank()) {
            bytes = new byte[32];
            new SecureRandom().nextBytes(bytes);
            log.warn("APP_JWT_SECRET nao definido: usando chave temporaria; todos precisarao entrar de novo quando o backend reiniciar");
        } else {
            bytes = segredo.getBytes(StandardCharsets.UTF_8);
            if (bytes.length < 32) {
                throw new IllegalStateException("APP_JWT_SECRET deve ter pelo menos 32 caracteres");
            }
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }

    @Bean
    JwtEncoder jwtEncoder(SecretKey jwtSecretKey) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(jwtSecretKey));
    }

    @Bean
    JwtDecoder jwtDecoder(SecretKey jwtSecretKey) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(jwtSecretKey).macAlgorithm(MacAlgorithm.HS256).build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(JwtService.EMISSOR));
        return decoder;
    }

    private static AuthenticationEntryPoint naoAutenticado() {
        return (request, response, ex) -> escreverErro(response, HttpStatus.UNAUTHORIZED,
                "Unauthorized", "Sessao expirada ou login necessario. Entre novamente.");
    }

    private static AccessDeniedHandler semPermissao() {
        return (request, response, ex) -> escreverErro(response, HttpStatus.FORBIDDEN,
                "Forbidden", "Seu usuario nao tem permissao para esta funcao");
    }

    private static void escreverErro(HttpServletResponse response, HttpStatus status, String erro, String mensagem)
            throws java.io.IOException {
        response.setStatus(status.value());
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write("{\"error\":\"" + erro + "\",\"message\":\"" + mensagem + "\"}");
    }
}
