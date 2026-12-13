import { expect, type APIRequestContext } from '@playwright/test';
import type { Basket, BasketItem, Captcha, Envelope, LoginResponse, Product } from './types';
import { solveCaptcha, type Credentials } from '@utils/data';

export interface Session {
  token: string;
  bid: number;
  headers: { Authorization: string };
}

/** The API-layer counterpart of a page object: one class that knows the endpoints. */
export class JuiceShopApi {
  constructor(private readonly request: APIRequestContext) {}

  async register({ email, password }: Credentials): Promise<void> {
    const res = await this.request.post('/api/Users', {
      data: { email, password, passwordRepeat: password, securityQuestion: { id: 1 }, securityAnswer: 'dast' },
    });
    expect(res.status(), `register failed for ${email}`).toBe(201);
  }

  async login({ email, password }: Credentials): Promise<Session> {
    const res = await this.request.post('/rest/user/login', { data: { email, password } });
    expect(res.ok(), `login failed for ${email}`).toBeTruthy();
    const { authentication } = (await res.json()) as LoginResponse;
    return { token: authentication.token, bid: authentication.bid, headers: { Authorization: `Bearer ${authentication.token}` } };
  }

  async products(): Promise<Product[]> {
    return this.getData<Product[]>('/api/Products');
  }

  async searchProducts(q: string): Promise<Product[]> {
    return this.getData<Product[]>(`/rest/products/search?q=${encodeURIComponent(q)}`);
  }

  async basket(s: Session): Promise<Basket> {
    return this.getData<Basket>(`/rest/basket/${s.bid}`, s);
  }

  /** Adds a product; returns false (instead of failing) when it is already in the basket. */
  async addToBasket(s: Session, productId: number, quantity = 1): Promise<boolean> {
    const res = await this.request.post('/api/BasketItems/', {
      headers: s.headers,
      data: { ProductId: productId, BasketId: String(s.bid), quantity },
    });
    return res.ok();
  }

  async setQuantity(s: Session, itemId: number, quantity: number): Promise<BasketItem> {
    const res = await this.request.put(`/api/BasketItems/${itemId}`, { headers: s.headers, data: { quantity } });
    expect(res.ok()).toBeTruthy();
    return ((await res.json()) as Envelope<BasketItem>).data;
  }

  async sendFeedback(comment: string, rating: number): Promise<number> {
    const captcha = (await (await this.request.get('/rest/captcha/')).json()) as Captcha;
    const res = await this.request.post('/api/Feedbacks/', {
      data: { captchaId: captcha.captchaId, captcha: solveCaptcha(captcha.captcha), comment, rating },
    });
    return res.status();
  }

  /** Generic helper: the caller says what T is, we unwrap the { data } envelope. */
  private async getData<T>(url: string, s?: Session): Promise<T> {
    const res = await this.request.get(url, { headers: s?.headers });
    expect(res.ok(), `GET ${url} -> ${res.status()}`).toBeTruthy();
    return ((await res.json()) as Envelope<T>).data;
  }
}
