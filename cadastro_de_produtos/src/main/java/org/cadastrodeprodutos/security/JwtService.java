package org.cadastrodeprodutos.security;

import java.time.Duration;
import java.time.Instant;

import org.cadastrodeprodutos.dto.LoginResponse;
import org.cadastrodeprodutos.dto.OperadorResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Service;

/** Emite o token de acesso (JWT assinado com HS256) depois do login. */
@Service
public class JwtService {

    static final String EMISSOR = "sysvendas";
    static final String CLAIM_USUARIO_ID = "uid";

    private final JwtEncoder encoder;
    private final Duration validade;

    public JwtService(JwtEncoder encoder, @Value("${app.jwt.validade-horas:12}") long validadeHoras) {
        this.encoder = encoder;
        this.validade = Duration.ofHours(validadeHoras);
    }

    public LoginResponse emitir(OperadorResponse usuario) {
        Instant agora = Instant.now();
        Instant expiraEm = agora.plus(validade);
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(EMISSOR)
                .subject(usuario.login())
                .issuedAt(agora)
                .expiresAt(expiraEm)
                .claim(CLAIM_USUARIO_ID, usuario.id())
                .claim("nome", usuario.nome())
                .claim("perfil", usuario.perfil().name())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new LoginResponse(token, expiraEm, usuario);
    }

    /** Id do usuario dono do token. */
    public static Integer usuarioId(Jwt jwt) {
        Object uid = jwt == null ? null : jwt.getClaim(CLAIM_USUARIO_ID);
        if (!(uid instanceof Number numero)) {
            throw new InvalidBearerTokenException("Token sem identificacao do usuario");
        }
        return numero.intValue();
    }
}
