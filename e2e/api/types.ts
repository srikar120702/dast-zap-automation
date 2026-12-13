/** Shapes of the Juice Shop API responses we use. Only the fields we read, not the whole payload. */

export interface LoginResponse {
  authentication: { token: string; bid: number; umail: string };
}

/** Juice Shop wraps most results in { status, data }. A *generic* type: T is filled in per endpoint. */
export interface Envelope<T> {
  status: string;
  data: T;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
}

export interface BasketItem {
  id: number;
  ProductId: number;
  BasketId: number;
  quantity: number;
}

export interface Basket {
  id: number;
  Products: Array<Product & { BasketItem: BasketItem }>;   // intersection type: a Product that also has BasketItem
}

export interface Captcha {
  captchaId: number;
  captcha: string;
  answer?: string;
}
