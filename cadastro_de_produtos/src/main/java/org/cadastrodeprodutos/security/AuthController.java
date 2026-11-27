package org.cadastrodeprodutos.security;

import org.cadastrodeprodutos.config.exception.CredenciaisInvalidasException;
import org.cadastrodeprodutos.dto.LoginOperadorRequest;
import org.cadastrodeprodutos.dto.LoginResponse;
import org.cadastrodeprodutos.dto.OperadorResponse;
import org.cadastrodeprodutos.service.OperadorService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/auth")
@Validated
public class AuthController {

    private final OperadorService operadorService;
    private final JwtService jwtService;

    public AuthController(OperadorService operadorService, JwtService jwtService) {
        this.operadorService = operadorService;
        this.jwtService = jwtService;
    }

    /** Confere login e senha e devolve o token de acesso. */
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginOperadorRequest request) {
        return jwtService.emitir(operadorService.autenticar(request));
    }

    /** Usuario dono do token (usado pelo frontend para restaurar a sessao). */
    @GetMapping("/me")
    public OperadorResponse me(@AuthenticationPrincipal Jwt jwt) {
        return operadorService.buscarAtivoPorId(JwtService.usuarioId(jwt))
                .orElseThrow(() -> new CredenciaisInvalidasException("Usuario desativado ou removido"));
    }
}
