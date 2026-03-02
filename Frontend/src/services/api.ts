import axios from 'axios';

// Use environment variable or fallback to production URL
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://192.168.1.47:8531/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Function to set auth token
export const setAuthToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

export interface OilPositionHeader {
  entryID: number;
  docNbr: string;
  entryDate: string;
  userID: string;
}

export interface StockData {
  valueID: number;
  categoryID: number;
  productID: number;
  value: number;
  userID: string;
  entryID: number;
}

export interface SaveRequest {
  EntryID: number;
  DocNbr: string;
  EntryDate: string; // ISO date string
  Values: StockValue[];
}

export interface StockValue {
  CategoryID: number;
  ProductID: number;
  Value: number;
}

export interface SaveResponse {
  message: string;
}

export interface Product {
  productID: number;
  productCode: string | null;
  groupName: string | null;
  isTrial: boolean | null;
}

export interface Category {
  categoryID: number;
  no: string | null;
  description: string | null;
  productRow: string | null;
  crudeFat: number | null;
  uom: string | null;
}

export interface CreateProductRequest {
  productCode: string | null;
  groupName: string | null;
  isTrial: boolean | null;
}

export interface CreateCategoryRequest {
  no: string | null;
  description: string | null;
  productRow: string | null;
  crudeFat: number | null;
  uom: string | null;
}

export interface CreateProductResponse {
  message: string;
  product: Product;
}

export interface UpdateProductResponse {
  message: string;
  product: Product;
}

export interface DeleteProductResponse {
  message: string;
}

export interface CreateCategoryResponse {
  message: string;
  category: Category;
}

export interface UpdateCategoryResponse {
  message: string;
  category: Category;
}

export interface DeleteCategoryResponse {
  message: string;
}

export interface SsoAuthResponse {
  token: string;
  userID: string;
  role: string;
}

export const oilPositionApi = {
  getList: async (): Promise<OilPositionHeader[]> => {
    const response = await api.get('/OilPosition/list');
    return response.data;
  },

  getStockData: async (): Promise<StockData[]> => {
    const response = await api.get('/OilPosition/data');
    return response.data;
  },

  getStockDataByEntry: async (entryId: number): Promise<StockData[]> => {
    const response = await api.get(`/OilPosition/data/${entryId}`);
    return response.data;
  },

  getProducts: async (): Promise<Product[]> => {
    const response = await api.get('/OilPosition/products');
    return response.data;
  },

  getProductGroups: async (): Promise<string[]> => {
    const response = await api.get('/OilPosition/product-groups');
    return response.data;
  },

  getProductsByGroup: async (groupName: string): Promise<Product[]> => {
    const response = await api.get(`/OilPosition/products-by-group?groupName=${encodeURIComponent(groupName)}`);
    return response.data;
  },

  createProduct: async (product: CreateProductRequest): Promise<CreateProductResponse> => {
    const response = await api.post('/OilPosition/products', product);
    return response.data;
  },

  updateProduct: async (id: number, product: CreateProductRequest): Promise<UpdateProductResponse> => {
    const response = await api.put(`/OilPosition/products/${id}`, product);
    return response.data;
  },

  deleteProduct: async (id: number): Promise<DeleteProductResponse> => {
    const response = await api.delete(`/OilPosition/products/${id}`);
    return response.data;
  },

  getCategories: async (): Promise<Category[]> => {
    const response = await api.get('/OilPosition/categories');
    return response.data;
  },

  createCategory: async (category: CreateCategoryRequest): Promise<CreateCategoryResponse> => {
    const response = await api.post('/OilPosition/categories', category);
    return response.data;
  },

  updateCategory: async (id: number, category: CreateCategoryRequest): Promise<UpdateCategoryResponse> => {
    const response = await api.put(`/OilPosition/categories/${id}`, category);
    return response.data;
  },

  deleteCategory: async (id: number): Promise<DeleteCategoryResponse> => {
    const response = await api.delete(`/OilPosition/categories/${id}`);
    return response.data;
  },

  saveEntry: async (data: SaveRequest): Promise<SaveResponse> => {
    const response = await api.post('/OilPosition/save', data);
    return response.data;
  },

  getNextDocNo: async (entryDate: string): Promise<string> => {
    const response = await api.get(`/OilPosition/next-doc-no?entryDate=${entryDate}`);
    return response.data;
  },
};

export const authApi = {
  login: async (userID: string, password: string): Promise<{ token: string; userID: string; role: string }> => {
    const response = await axios.post(`${API_BASE_URL}/Auth/login`, { userID, password });
    return response.data;
  },

  /**
   * Authenticate using SSO token from WPortal
   */
  ssoAuthenticate: async (token: string): Promise<SsoAuthResponse> => {
    const response = await axios.post(`${API_BASE_URL}/Auth/sso-authenticate`, { token });
    return response.data;
  },

  register: async (username: string, password: string, token: string): Promise<string> => {
    const response = await axios.post(`${API_BASE_URL}/Auth/register`, { username, password }, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  logout: async (token: string): Promise<string> => {
    const response = await axios.post(`${API_BASE_URL}/Auth/logout`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
};
