package org.cadastrodeprodutos.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileStorageService {

    private final String UPLOAD_DIR = "uploads/";

    public String salvar(MultipartFile arquivo) {

        try {

            String nomeArquivo = UUID.randomUUID()
                    + "_"
                    + arquivo.getOriginalFilename();

            Path caminho = Paths.get(UPLOAD_DIR);

            if (!Files.exists(caminho)) {
                Files.createDirectories(caminho);
            }

            Files.copy(
                    arquivo.getInputStream(),
                    caminho.resolve(nomeArquivo),
                    StandardCopyOption.REPLACE_EXISTING
            );

            return "/uploads/" + nomeArquivo;

        } catch (IOException e) {
            throw new RuntimeException("Erro ao salvar imagem");
        }
    }
}