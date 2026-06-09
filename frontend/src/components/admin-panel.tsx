"use client";

import Link from "next/link";
import { useState } from "react";

import { adminFetch } from "@/lib/api";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type AdminOrder = {
  id: string;
  status: string;
  payment_status: string;
  total_amount: number;
  customer_email: string;
  created_at: string;
};

export function AdminPanel() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [message, setMessage] = useState("");

  async function signIn() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setMessage("Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.");
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.session?.access_token) {
      setMessage(error?.message ?? "Login invalido.");
      return;
    }

    setToken(data.session.access_token);
    setMessage("Login feito. Carregando pedidos...");
    await loadOrders(data.session.access_token);
  }

  async function loadOrders(accessToken = token) {
    try {
      const payload = await adminFetch<{ orders: AdminOrder[] }>("/admin/orders", accessToken);
      setOrders(payload.orders);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Nao foi possivel carregar pedidos.");
    }
  }

  return (
    <main className="admin-page">
      <div className="admin-shell">
        <Link href="/">Voltar para loja</Link>
        <h1>Admin Luperfumes</h1>
        <p>Endpoints admin exigem JWT Supabase e role permitida no backend.</p>

        <section className="admin-card">
          <h2>Entrar</h2>
          <input placeholder="E-mail admin" value={email} onChange={(event) => setEmail(event.target.value)} />
          <input
            placeholder="Senha"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <button type="button" onClick={signIn}>
            Entrar e carregar pedidos
          </button>
          {message ? <p>{message}</p> : null}
        </section>

        <section className="admin-card">
          <div className="admin-card-title">
            <h2>Pedidos</h2>
            <button type="button" onClick={() => loadOrders()} disabled={!token}>
              Atualizar
            </button>
          </div>
          <div className="admin-table">
            <table>
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Status</th>
                  <th>Pagamento</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.id.slice(0, 8)}</td>
                    <td>{order.customer_email}</td>
                    <td>{order.status}</td>
                    <td>{order.payment_status}</td>
                    <td>R${(order.total_amount / 100).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
