import Link from "next/link";

export default function CheckoutCancelPage() {
  return (
    <main className="status-page">
      <h1>Checkout cancelado</h1>
      <p>Nenhuma cobranca foi concluida. Voce pode voltar ao carrinho e tentar novamente.</p>
      <Link className="primary-link" href="/">
        Voltar para a loja
      </Link>
    </main>
  );
}
