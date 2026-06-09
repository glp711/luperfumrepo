"use client";

import Image from "next/image";
import Link from "next/link";
import { Search, ShoppingBag, SlidersHorizontal, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { createCheckoutSession } from "@/lib/api";
import { formatCurrency, uniqueProductValues } from "@/lib/products";
import type { CheckoutCustomer, Product, ShippingAddress } from "@/types/product";

type SortMode = "featured" | "price-asc" | "price-desc" | "name-asc";

type StorefrontProps = {
  products: Product[];
};

const emptyCustomer: CheckoutCustomer = { name: "", email: "", phone: "" };
const emptyAddress: ShippingAddress = {
  zipcode: "",
  street: "",
  number: "",
  complement: "",
  district: "",
  city: "",
  state: "",
};

export function Storefront({ products }: StorefrontProps) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("Todos");
  const [aroma, setAroma] = useState("Todos");
  const [size, setSize] = useState("Todos");
  const [sort, setSort] = useState<SortMode>("featured");
  const [visible, setVisible] = useState(24);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [customer, setCustomer] = useState(emptyCustomer);
  const [shippingAddress, setShippingAddress] = useState(emptyAddress);
  const [checkoutError, setCheckoutError] = useState("");
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  useEffect(() => {
    setCart(JSON.parse(localStorage.getItem("luperfumes-cart") ?? "{}"));
  }, []);

  useEffect(() => {
    localStorage.setItem("luperfumes-cart", JSON.stringify(cart));
  }, [cart]);

  const types = useMemo(() => uniqueProductValues(products, "type"), [products]);
  const aromas = useMemo(() => uniqueProductValues(products, "aroma"), [products]);
  const sizes = useMemo(() => uniqueProductValues(products, "size"), [products]);
  const heroProduct = products.find((item) => item.type === "Difusor") ?? products[0];

  const filteredProducts = useMemo(() => {
    const normalizedQuery = normalize(query);
    const list = products.filter((item) => {
      const searchable = normalize(`${item.name} ${item.type} ${item.aroma} ${item.size} ${item.skus}`);
      return (
        (!normalizedQuery || searchable.includes(normalizedQuery)) &&
        (type === "Todos" || item.type === type) &&
        (aroma === "Todos" || item.aroma === aroma) &&
        (size === "Todos" || item.size === size)
      );
    });

    return [...list].sort((a, b) => {
      if (sort === "price-asc") return a.priceNumber - b.priceNumber;
      if (sort === "price-desc") return b.priceNumber - a.priceNumber;
      if (sort === "name-asc") return a.name.localeCompare(b.name, "pt-BR");
      return a.number - b.number;
    });
  }, [aroma, products, query, size, sort, type]);

  const visibleProducts = filteredProducts.slice(0, visible);
  const cartLines = Object.entries(cart)
    .map(([productId, quantity]) => ({
      product: products.find((item) => item.id === productId),
      quantity,
    }))
    .filter((line): line is { product: Product; quantity: number } => Boolean(line.product));
  const cartCount = cartLines.reduce((sum, line) => sum + line.quantity, 0);
  const cartTotal = cartLines.reduce((sum, line) => sum + line.product.priceNumber * line.quantity, 0);

  function resetVisible() {
    setVisible(24);
  }

  function addToCart(productId: string) {
    setCart((current) => ({ ...current, [productId]: (current[productId] ?? 0) + 1 }));
    setCartOpen(true);
  }

  function updateQuantity(productId: string, delta: number) {
    setCart((current) => {
      const next = (current[productId] ?? 0) + delta;
      if (next <= 0) {
        const copy = { ...current };
        delete copy[productId];
        return copy;
      }
      return { ...current, [productId]: next };
    });
  }

  async function handleCheckout() {
    setCheckoutError("");
    setCheckoutLoading(true);
    try {
      const { checkoutUrl } = await createCheckoutSession({
        items: cartLines.map((line) => ({
          productId: line.product.id,
          quantity: line.quantity,
        })),
        customer,
        shippingAddress,
      });
      window.location.href = checkoutUrl;
    } catch (error) {
      setCheckoutError(error instanceof Error ? error.message : "Erro ao iniciar checkout.");
    } finally {
      setCheckoutLoading(false);
    }
  }

  return (
    <>
      <header className="site-header">
        <Link className="brand" href="/">
          <span className="brand-mark">L</span>
          <span>
            <strong>Luperfumes</strong>
            <small>perfumaria de ambiente</small>
          </span>
        </Link>
        <nav className="header-nav" aria-label="Navegacao principal">
          <a href="#catalogo">Catalogo</a>
          <a href="#aromas">Aromas</a>
          <Link href="/admin">Admin</Link>
        </nav>
        <button className="icon-button" type="button" onClick={() => setCartOpen(true)}>
          <ShoppingBag aria-hidden />
          <span className="cart-count">{cartCount}</span>
        </button>
      </header>

      <main>
        <section className="hero">
          <Image
            src={heroProduct.image}
            alt={heroProduct.name}
            fill
            priority
            sizes="100vw"
            className="hero-image"
          />
          <div className="hero-copy">
            <p className="eyebrow">colecao inicial</p>
            <h1>Aromas que vestem a casa com calma.</h1>
            <p>Difusores, refis, aguas perfumadas e sabonetes em uma experiencia de compra completa.</p>
            <a className="primary-link" href="#catalogo">
              Ver produtos
            </a>
          </div>
        </section>

        <section className="metrics">
          <div>
            <strong>{products.length}</strong>
            <span>produtos iniciais</span>
          </div>
          <div>
            <strong>{types.length}</strong>
            <span>familias de produto</span>
          </div>
          <div>
            <strong>{aromas.length}</strong>
            <span>aromas e linhas</span>
          </div>
        </section>

        <section className="catalog-shell" id="catalogo">
          <aside className="filters">
            <div className="filter-title">
              <SlidersHorizontal aria-hidden />
              <h2>Catalogo</h2>
            </div>
            <label className="field with-icon">
              <span>Busca</span>
              <Search aria-hidden />
              <input
                value={query}
                placeholder="Buscar produto, aroma ou SKU"
                onChange={(event) => {
                  setQuery(event.target.value);
                  resetVisible();
                }}
              />
            </label>
            <FilterSelect label="Tipo" value={type} values={types} onChange={setTypeAndReset(setType, resetVisible)} />
            <FilterSelect
              label="Aroma"
              value={aroma}
              values={aromas}
              onChange={setTypeAndReset(setAroma, resetVisible)}
            />
            <FilterSelect
              label="Tamanho"
              value={size}
              values={sizes}
              onChange={setTypeAndReset(setSize, resetVisible)}
            />
          </aside>

          <section className="catalog-area">
            <div className="catalog-toolbar">
              <p>
                <strong>{filteredProducts.length}</strong> produtos encontrados
              </p>
              <label className="sort-field">
                <span>Ordenar</span>
                <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
                  <option value="featured">Destaques</option>
                  <option value="price-asc">Menor preco</option>
                  <option value="price-desc">Maior preco</option>
                  <option value="name-asc">Nome A-Z</option>
                </select>
              </label>
            </div>

            <div className="product-grid">
              {visibleProducts.map((item) => (
                <article className="product-card" key={item.id}>
                  <div className="product-image-wrap">
                    <Image src={item.image} alt={item.name} fill sizes="(max-width: 900px) 50vw, 25vw" />
                  </div>
                  <div className="product-info">
                    <div className="product-kicker">
                      <span className="pill">{item.type}</span>
                      <span className="pill alt">{item.aroma}</span>
                    </div>
                    <h3>{item.name}</h3>
                    <p>{item.size} · {item.variants} variacao{item.variants === 1 ? "" : "es"}</p>
                    <strong>{item.price}</strong>
                  </div>
                  <button type="button" onClick={() => addToCart(item.id)}>
                    Adicionar
                  </button>
                </article>
              ))}
            </div>

            {visible < filteredProducts.length ? (
              <button className="load-more" type="button" onClick={() => setVisible((current) => current + 24)}>
                Carregar mais
              </button>
            ) : null}
          </section>
        </section>

        <section className="scent-strip" id="aromas">
          <div>
            <p className="eyebrow">curadoria</p>
            <h2>Da entrada ao lavabo, uma assinatura para cada espaco.</h2>
          </div>
          <div className="scent-tags">
            {aromas.slice(0, 18).map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => {
                  setAroma(item);
                  resetVisible();
                }}
              >
                {item}
              </button>
            ))}
          </div>
        </section>
      </main>

      <aside className={cartOpen ? "cart-drawer is-open" : "cart-drawer"} aria-hidden={!cartOpen}>
        <div className="drawer-header">
          <h2>Carrinho</h2>
          <button className="icon-button" type="button" onClick={() => setCartOpen(false)}>
            <X aria-hidden />
          </button>
        </div>

        <div className="cart-items">
          {cartLines.length ? (
            cartLines.map(({ product, quantity }) => (
              <div className="cart-line" key={product.id}>
                <Image src={product.image} alt={product.name} width={70} height={70} />
                <div>
                  <h3>{product.name}</h3>
                  <p>{product.price}</p>
                  <div className="qty-control">
                    <button type="button" onClick={() => updateQuantity(product.id, -1)}>
                      -
                    </button>
                    <span>{quantity}</span>
                    <button type="button" onClick={() => updateQuantity(product.id, 1)}>
                      +
                    </button>
                  </div>
                </div>
                <button className="remove-button" type="button" onClick={() => updateQuantity(product.id, -quantity)}>
                  <Trash2 aria-hidden />
                </button>
              </div>
            ))
          ) : (
            <p>Seu carrinho esta vazio.</p>
          )}
        </div>

        <div className="checkout-form">
          <h3>Dados para checkout</h3>
          <input
            placeholder="Nome"
            value={customer.name}
            onChange={(event) => setCustomer({ ...customer, name: event.target.value })}
          />
          <input
            placeholder="E-mail"
            type="email"
            value={customer.email}
            onChange={(event) => setCustomer({ ...customer, email: event.target.value })}
          />
          <input
            placeholder="CEP"
            value={shippingAddress.zipcode}
            onChange={(event) => setShippingAddress({ ...shippingAddress, zipcode: event.target.value })}
          />
          <div className="two-cols">
            <input
              placeholder="Cidade"
              value={shippingAddress.city}
              onChange={(event) => setShippingAddress({ ...shippingAddress, city: event.target.value })}
            />
            <input
              placeholder="UF"
              value={shippingAddress.state}
              onChange={(event) => setShippingAddress({ ...shippingAddress, state: event.target.value })}
            />
          </div>
          {checkoutError ? <p className="form-error">{checkoutError}</p> : null}
        </div>

        <div className="drawer-footer">
          <div>
            <span>Total</span>
            <strong>{formatCurrency(cartTotal)}</strong>
          </div>
          <button type="button" disabled={!cartLines.length || checkoutLoading} onClick={handleCheckout}>
            {checkoutLoading ? "Abrindo..." : "Finalizar pedido"}
          </button>
        </div>
      </aside>
      <button
        className={cartOpen ? "drawer-backdrop is-open" : "drawer-backdrop"}
        aria-label="Fechar carrinho"
        type="button"
        onClick={() => setCartOpen(false)}
      />
    </>
  );
}

function FilterSelect({
  label,
  value,
  values,
  onChange,
}: {
  label: string;
  value: string;
  values: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option>Todos</option>
        {values.map((item) => (
          <option value={item} key={item}>
            {item}
          </option>
        ))}
      </select>
    </label>
  );
}

function setTypeAndReset(setter: (value: string) => void, reset: () => void) {
  return (value: string) => {
    setter(value);
    reset();
  };
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
