package org.cadastrodeprodutos.entity;

/**
 * Fluxo: PENDENTE_PAGAMENTO -> PAGO -> ENVIADO -> ENTREGUE.
 * CANCELADO pode ser aplicado a qualquer status antes de ENTREGUE.
 */
public enum StatusPedido {
    PENDENTE_PAGAMENTO, PAGO, ENVIADO, ENTREGUE, CANCELADO;

    public StatusPedido proximo() {
        return switch (this) {
            case PENDENTE_PAGAMENTO -> PAGO;
            case PAGO -> ENVIADO;
            case ENVIADO -> ENTREGUE;
            case ENTREGUE, CANCELADO -> null;
        };
    }

    /** Status em que o estoque já foi baixado (pedido conta como venda). */
    public boolean baixouEstoque() {
        return this == PAGO || this == ENVIADO || this == ENTREGUE;
    }
}
