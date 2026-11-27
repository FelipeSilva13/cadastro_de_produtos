package org.cadastrodeprodutos.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;

/**
 * O Hibernate cria colunas de enum como ENUM nativo no MySQL e o ddl-auto=update
 * nao altera colunas existentes. Sem isso, bancos antigos rejeitariam os novos
 * status (ENVIADO, ENTREGUE). Converte a coluna para VARCHAR uma unica vez.
 */
@Slf4j
@Component
public class StatusPedidoColumnMigration {

    private final DataSource dataSource;

    public StatusPedidoColumnMigration(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void migrar() {
        try (Connection connection = dataSource.getConnection()) {
            if (!connection.getMetaData().getDatabaseProductName().toLowerCase().contains("mysql")) {
                return;
            }
            JdbcTemplate jdbc = new JdbcTemplate(dataSource);
            String tipo = jdbc.query(
                    "SELECT DATA_TYPE FROM information_schema.COLUMNS " +
                            "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pedido' AND COLUMN_NAME = 'status'",
                    rs -> rs.next() ? rs.getString(1) : null);
            if ("enum".equalsIgnoreCase(tipo)) {
                jdbc.execute("ALTER TABLE pedido MODIFY status VARCHAR(50) NOT NULL");
                log.info("Coluna pedido.status convertida de ENUM para VARCHAR(50)");
            }
        } catch (Exception e) {
            log.warn("Nao foi possivel verificar a coluna pedido.status: {}", e.getMessage());
        }
    }
}
