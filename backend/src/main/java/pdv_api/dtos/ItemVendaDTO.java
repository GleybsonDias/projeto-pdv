package pdv_api.dtos;

import java.math.BigDecimal;

public class ItemVendaDTO {

    private Long id;
    private Long produtoId;
    private String produtoNome;
    private String codigoBarras;
    private Integer quantidade;
    private BigDecimal precoUnitario;
    private BigDecimal subtotal;

    public ItemVendaDTO(
            Long id,
            Long produtoId,
            String produtoNome,
            String codigoBarras,
            Integer quantidade,
            BigDecimal precoUnitario,
            BigDecimal subtotal) {
        this.id = id;
        this.produtoId = produtoId;
        this.produtoNome = produtoNome;
        this.codigoBarras = codigoBarras;
        this.quantidade = quantidade;
        this.precoUnitario = precoUnitario;
        this.subtotal = subtotal;
    }

    public Long getId() { return id; }
    public Long getProdutoId() { return produtoId; }
    public String getProdutoNome() { return produtoNome; }
    public String getCodigoBarras() { return codigoBarras; }
    public Integer getQuantidade() { return quantidade; }
    public BigDecimal getPrecoUnitario() { return precoUnitario; }
    public BigDecimal getSubtotal() { return subtotal; }
}