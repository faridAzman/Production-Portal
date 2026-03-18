import axios from 'axios';

// Prefer an explicit environment variable, otherwise use the same-origin /api path.
// const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
const API_BASE_URL = 'http://192.168.1.47:8531/api';

const getStoredToken = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem('token');
};

const api = axios.create({
  baseURL: API_BASE_URL,
});

const initialToken = getStoredToken();
if (initialToken) {
  api.defaults.headers.common['Authorization'] = `Bearer ${initialToken}`;
}

const clearPersistedAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('userId');
  localStorage.removeItem('role');
  delete api.defaults.headers.common['Authorization'];
};

api.interceptors.request.use((config) => {
  const storedToken = getStoredToken();
  const hasAuthHeader = Boolean(config.headers?.Authorization || config.headers?.authorization);

  if (storedToken && !hasAuthHeader) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${storedToken}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const authHeader = error.config?.headers?.Authorization ?? error.config?.headers?.authorization;

    if (status === 401 && authHeader) {
      clearPersistedAuth();

      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }

    return Promise.reject(error);
  }
);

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
  email: string;
}

export interface LookupOption {
  lookupOptionID: number;
  lookupType: string;
  lookupCode: string;
  lookupName: string | null;
  qtyShip?: number | null;
  allocatedQtyMt?: number | null;
  remainingQtyMt?: number | null;
}

export interface ProductionLotListParams {
  lotNumber?: string;
  oilCode?: string;
  fgsCode?: string;
  storageTank?: string;
  labType?: string;
  status?: string;
  shipmentNo?: string;
  bypassQaRequest?: boolean;
  productionStartFrom?: string;
  productionStartTo?: string;
  page?: number;
  pageSize?: number;
}

export interface ProductionLotLineGroup {
  productionLotShipmentID?: number;
  shipmentNo: string;
  qtyShip: number;
  allocatedQtyMt: number;
  shipmentRemainingQtyMt: number;
  locations: string[];
}

export interface SaveProductionLotLine {
  productionLotShipmentID?: number;
  shipmentNo: string;
  allocatedQtyMt: number;
  locations: string[];
}

export interface ProductionLotListItem {
  productionLotID: number;
  lotNumber: string;
  oilCode: string;
  oilName: string;
  fgsCode: string;
  fgsName: string;
  storageTank: string;
  quantityMt: number;
  allocatedQtyMt: number;
  remainingQtyMt: number;
  sampleSentDate: string | null;
  estimatedResultDate: string | null;
  labType: string;
  testMethod: string;
  dioxinResult: number | null;
  nickelResult: number | null;
  productionStartDate: string | null;
  productionEndDate: string | null;
  status: string;
  bypassQaRequest: boolean;
  lines: ProductionLotLineGroup[];
  createdBy: string;
  createdAt: string;
  updatedBy: string | null;
  updatedAt: string | null;
}

export interface ProductionLotListResponse {
  items: ProductionLotListItem[];
  page: number;
  pageSize: number;
  totalCount: number;
}

export type ProductionLot = ProductionLotListItem;

export interface ProductionLotLookups {
  oils: LookupOption[];
  fgsItems: LookupOption[];
  storageTanks: LookupOption[];
  rackLocations: LookupOption[];
  shipmentNumbers: LookupOption[];
}

export interface SaveProductionLotRequest {
  lotNumber: string;
  oilCode: string;
  oilName: string;
  fgsCode: string;
  fgsName: string;
  storageTank: string;
  quantityMt: number;
  sampleSentDate: string | null;
  estimatedResultDate: string | null;
  labType: string;
  testMethod: string;
  dioxinResult: number | null;
  nickelResult: number | null;
  productionStartDate: string | null;
  productionEndDate: string | null;
  status: string;
  bypassQaRequest: boolean;
  lines: SaveProductionLotLine[];
}

export interface SaveProductionLotResponse {
  message: string;
  productionLotID: number;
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
  login: async (userID: string, password: string): Promise<{ token: string; userID: string; role: string; email: string }> => {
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

export const productionLotApi = {
  getList: async (params: ProductionLotListParams): Promise<ProductionLotListResponse> => {
    const response = await api.get('/ProductionLot/list', { params });
    return response.data;
  },

  getById: async (id: number): Promise<ProductionLot> => {
    const response = await api.get(`/ProductionLot/${id}`);
    return response.data;
  },

  getLookups: async (): Promise<ProductionLotLookups> => {
    const response = await api.get('/ProductionLot/lookups');
    return response.data;
  },

  create: async (data: SaveProductionLotRequest): Promise<SaveProductionLotResponse> => {
    const response = await api.post('/ProductionLot', data);
    return response.data;
  },

  update: async (id: number, data: SaveProductionLotRequest): Promise<SaveProductionLotResponse> => {
    const response = await api.put(`/ProductionLot/${id}`, data);
    return response.data;
  },
};
