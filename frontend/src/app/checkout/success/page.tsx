import Link from "next/link";

export default function CheckoutSuccessPage() {
  return (
    <main className="status-page">
      <h1>Pedido recebido</h1>
      <p>Seu pagamento esta em processamento. Assim que o gateway confirmar, o pedido sera atualizado.</p>
      <Link className="primary-link" href="/">
        Voltar para a loja
      </Link>
    </main>
  );
}
