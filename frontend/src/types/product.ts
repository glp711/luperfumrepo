export type Product = {
  id: string;
  number: number;
  page: number;
  name: string;
  price: string;
  priceNumber: number;
  status: string;
  variants: number;
  skus: string;
  link: string;
  image: string;
  type: string;
  size: string;
  aroma: string;
};

export type CartLine = {
  productId: string;
  quantity: number;
};

export type CheckoutCustomer = {
  name: string;
  email: string;
  phone?: string;
};

export type ShippingAddress = {
  zipcode: string;
  street: string;
  number: string;
  complement?: string;
  district: string;
  city: string;
  state: string;
};
