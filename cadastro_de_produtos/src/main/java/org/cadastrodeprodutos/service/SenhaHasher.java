package org.cadastrodeprodutos.service;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

import org.springframework.stereotype.Component;

/** Hash de senha com PBKDF2-HMAC-SHA256 e salt aleatorio (apenas JDK, sem dependencias). */
@Component
public class SenhaHasher {

    private static final String ALGORITMO = "PBKDF2WithHmacSHA256";
    private static final int ITERACOES = 120_000;
    private static final int TAMANHO_BITS = 256;
    private final SecureRandom random = new SecureRandom();

    public String hash(String senha) {
        byte[] salt = new byte[16];
        random.nextBytes(salt);
        byte[] hash = derivar(senha, salt, ITERACOES);
        Base64.Encoder b64 = Base64.getEncoder();
        return "pbkdf2$" + ITERACOES + "$" + b64.encodeToString(salt) + "$" + b64.encodeToString(hash);
    }

    public boolean confere(String senha, String armazenado) {
        if (senha == null || armazenado == null) {
            return false;
        }
        String[] partes = armazenado.split("\\$");
        if (partes.length != 4 || !"pbkdf2".equals(partes[0])) {
            return false;
        }
        Base64.Decoder b64 = Base64.getDecoder();
        byte[] salt = b64.decode(partes[2]);
        byte[] esperado = b64.decode(partes[3]);
        byte[] calculado = derivar(senha, salt, Integer.parseInt(partes[1]));
        return MessageDigest.isEqual(esperado, calculado);
    }

    private byte[] derivar(String senha, byte[] salt, int iteracoes) {
        try {
            PBEKeySpec spec = new PBEKeySpec(senha.toCharArray(), salt, iteracoes, TAMANHO_BITS);
            return SecretKeyFactory.getInstance(ALGORITMO).generateSecret(spec).getEncoded();
        } catch (Exception e) {
            throw new IllegalStateException("Falha ao calcular o hash da senha", e);
        }
    }
}
