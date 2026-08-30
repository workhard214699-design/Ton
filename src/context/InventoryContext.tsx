import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from 'react';
import { Product, Shipment, StockMovement, GoogleUser, SyncInfo, ShipmentStatus, Expense } from '../types';
import { INITIAL_PRODUCTS, INITIAL_SHIPMENTS, INITIAL_MOVEMENTS, INITIAL_EXPENSES } from '../data/mockData';
import { GoogleSheetsService } from '../services/googleSheets';

interface InventoryContextType {
  products: Product[];
  shipments: Shipment[];
  movements: StockMovement[];
  expenses: Expense[];
  categories: string[];
  user: GoogleUser | null;
  syncInfo: SyncInfo;
  isInitialLoading: boolean;

  // Product Actions (Direct Google Sheets persistence)
  addProduct: (product: Omit<Product, 'id' | 'lastUpdated'>) => Promise<void>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  adjustStock: (productId: string, amount: number, type: 'in' | 'out' | 'adjust', reason: string) => Promise<void>;

  // Shipment Actions
  addShipment: (shipment: Omit<Shipment, 'id' | 'shipmentNumber' | 'createdAt'>) => Promise<void>;
  updateShipment: (id: string, updates: Partial<Shipment>) => Promise<void>;
  updateShipmentStatus: (id: string, newStatus: ShipmentStatus) => Promise<void>;
  deleteShipment: (id: string) => Promise<void>;

  // Expense Actions (กำไร-ขาดทุน)
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => Promise<void>;
  updateExpense: (id: string, updates: Partial<Expense>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;

  // Category Actions
  addCategory: (categoryName: string) => void;

  // Google Sheets & Auth
  loginWithGoogle: () => Promise<void>;
  logoutGoogle: () => void;
  syncWithGoogleSheets: (forceDirection?: 'push' | 'pull') => Promise<void>;

  // Data helpers
  clearAllData: () => void;
  resetToSampleData: () => void;
  exportDataAsCSV: (type: 'products' | 'shipments' | 'movements' | 'expenses' | 'profit_loss') => void;
}

const STORAGE_KEYS = {
  PRODUCTS: 'inv_products_v6',
  SHIPMENTS: 'inv_shipments_v6',
  MOVEMENTS: 'inv_movements_v6',
  EXPENSES: 'inv_expenses_v6',
  USER: 'inv_google_user_v2',
  SYNC: 'inv_sync_info_v2',
  CATEGORIES: 'inv_categories_v6',
};

const InventoryContext = createContext<InventoryContextType | undefined>(undefined);

export const InventoryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [shipments, setShipments] = useState<Shipment[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SHIPMENTS);
    return saved ? JSON.parse(saved) : INITIAL_SHIPMENTS;
  });

  const [movements, setMovements] = useState<StockMovement[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.MOVEMENTS);
    return saved ? JSON.parse(saved) : INITIAL_MOVEMENTS;
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
  });

  const [categories, setCategories] = useState<string[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    if (saved) return JSON.parse(saved);
    const unique = Array.from(new Set(INITIAL_PRODUCTS.map((p) => p.category)));
    return unique.length > 0 ? unique : ['ทั่วไป'];
  });

  const [user, setUser] = useState<GoogleUser | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.USER);
    return saved ? JSON.parse(saved) : null;
  });

  const [syncInfo, setSyncInfo] = useState<SyncInfo>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SYNC);
    return saved
      ? JSON.parse(saved)
      : {
          status: 'not_connected',
        };
  });

  const [isInitialLoading, setIsInitialLoading] = useState(false);

  // Ref to hold current state values for async operations
  const stateRef = useRef({ products, shipments, movements, expenses, user, syncInfo });
  useEffect(() => {
    stateRef.current = { products, shipments, movements, expenses, user, syncInfo };
  }, [products, shipments, movements, expenses, user, syncInfo]);

  // Persist to local storage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SHIPMENTS, JSON.stringify(shipments));
  }, [shipments]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(movements));
  }, [movements]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SYNC, JSON.stringify(syncInfo));
  }, [syncInfo]);

  /**
   * Helper: Push current latest state directly to Google Sheets
   */
  const triggerDirectSheetsSync = useCallback(async (
    customProds?: Product[],
    customShips?: Shipment[],
    customMovs?: StockMovement[],
    customExps?: Expense[]
  ) => {
    const { user: currentUser, syncInfo: currentSync } = stateRef.current;
    if (!currentUser?.accessToken || !currentSync.spreadsheetId) {
      return;
    }

    const prodsToSend = customProds || stateRef.current.products;
    const shipsToSend = customShips || stateRef.current.shipments;
    const movsToSend = customMovs || stateRef.current.movements;
    const expsToSend = customExps || stateRef.current.expenses;

    try {
      setSyncInfo((prev) => ({ ...prev, status: 'syncing' }));
      await GoogleSheetsService.syncAllToGoogleSheet(
        currentSync.spreadsheetId,
        currentUser.accessToken,
        prodsToSend,
        shipsToSend,
        movsToSend,
        expsToSend
      );

      setSyncInfo((prev) => ({
        ...prev,
        status: 'synced',
        lastSyncedAt: new Date().toLocaleTimeString('th-TH'),
        errorMessage: undefined,
      }));
    } catch (err: any) {
      console.error('Direct Google Sheets sync error:', err);
      setSyncInfo((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: err.message || 'บันทึกลง Google Sheets ไม่สำเร็จ',
      }));
    }
  }, []);

  // Fetch directly from Google Sheets if user already connected
  useEffect(() => {
    if (user?.accessToken && syncInfo.spreadsheetId && syncInfo.status !== 'syncing') {
      // Pull latest from sheet
      GoogleSheetsService.fetchAllFromGoogleSheet(syncInfo.spreadsheetId, user.accessToken)
        .then((data) => {
          if (data.products.length > 0) {
            setProducts(data.products);
            const cats = Array.from(new Set(data.products.map((p) => p.category).filter(Boolean)));
            if (cats.length > 0) setCategories(cats);
          }
          if (data.shipments.length > 0) {
            setShipments(data.shipments);
          }
          if (data.movements.length > 0) {
            setMovements(data.movements);
          }
          if (data.expenses.length > 0) {
            setExpenses(data.expenses);
          }
          setSyncInfo((prev) => ({
            ...prev,
            status: 'synced',
            lastSyncedAt: new Date().toLocaleTimeString('th-TH'),
          }));
        })
        .catch((e) => {
          console.warn('Initial fetch from sheets failed, keeping cached data:', e);
        });
    }
  }, []);

  // Product CRUD Methods
  const addProduct = async (prodData: Omit<Product, 'id' | 'lastUpdated'>) => {
    const newId = `prod-${Date.now()}`;
    const newProduct: Product = {
      ...prodData,
      id: newId,
      lastUpdated: new Date().toISOString(),
    };

    const updatedProducts = [newProduct, ...products];
    setProducts(updatedProducts);

    let updatedMovements = movements;
    // Record movement for initial stock
    if (prodData.stockQuantity > 0) {
      const newMovement: StockMovement = {
        id: `mov-${Date.now()}`,
        date: new Date().toISOString(),
        type: 'in',
        productId: newId,
        sku: prodData.sku,
        productName: prodData.name,
        quantityChange: prodData.stockQuantity,
        stockAfter: prodData.stockQuantity,
        reason: 'เพิ่มสินค้าใหม่เข้าสู่ระบบ',
        recordedBy: user?.name || 'ผู้ดูแลระบบ',
      };
      updatedMovements = [newMovement, ...movements];
      setMovements(updatedMovements);
    }

    if (prodData.category && !categories.includes(prodData.category)) {
      setCategories((prev) => [...prev, prodData.category]);
    }

    // Direct write to Google Sheets
    await triggerDirectSheetsSync(updatedProducts, undefined, updatedMovements, undefined);
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    const updatedProducts = products.map((p) => {
      if (p.id === id) {
        return {
          ...p,
          ...updates,
          lastUpdated: new Date().toISOString(),
        };
      }
      return p;
    });

    setProducts(updatedProducts);

    // Direct write to Google Sheets
    await triggerDirectSheetsSync(updatedProducts, undefined, undefined, undefined);
  };

  const deleteProduct = async (id: string) => {
    const updatedProducts = products.filter((p) => p.id !== id);
    setProducts(updatedProducts);

    // Direct write to Google Sheets
    await triggerDirectSheetsSync(updatedProducts, undefined, undefined, undefined);
  };

  const adjustStock = async (productId: string, amount: number, type: 'in' | 'out' | 'adjust', reason: string) => {
    let newMovement: StockMovement | null = null;

    const updatedProducts = products.map((p) => {
      if (p.id === productId) {
        let newQuantity = p.stockQuantity;
        let qtyChange = amount;

        if (type === 'in') {
          newQuantity = p.stockQuantity + Math.abs(amount);
          qtyChange = Math.abs(amount);
        } else if (type === 'out') {
          newQuantity = Math.max(0, p.stockQuantity - Math.abs(amount));
          qtyChange = -Math.abs(amount);
        } else if (type === 'adjust') {
          newQuantity = Math.max(0, amount);
          qtyChange = newQuantity - p.stockQuantity;
        }

        // Record movement
        newMovement = {
          id: `mov-${Date.now()}`,
          date: new Date().toISOString(),
          type,
          productId: p.id,
          sku: p.sku,
          productName: p.name,
          quantityChange: qtyChange,
          stockAfter: newQuantity,
          reason: reason || (type === 'in' ? 'รับสินค้าเข้าสต็อก' : type === 'out' ? 'เบิกสินค้าออก' : 'ปรับยอดตรวจนับ'),
          recordedBy: user?.name || 'ผู้ดูแลระบบ',
        };

        return {
          ...p,
          stockQuantity: newQuantity,
          lastUpdated: new Date().toISOString(),
        };
      }
      return p;
    });

    setProducts(updatedProducts);

    let updatedMovements = movements;
    if (newMovement) {
      updatedMovements = [newMovement, ...movements];
      setMovements(updatedMovements);
    }

    // Direct write to Google Sheets
    await triggerDirectSheetsSync(updatedProducts, undefined, updatedMovements, undefined);
  };

  // Shipment Methods
  const addShipment = async (shipmentData: Omit<Shipment, 'id' | 'shipmentNumber' | 'createdAt'>) => {
    const timestamp = Date.now();
    const count = shipments.length + 1;
    const shipmentNumber = `SH-${new Date().getFullYear()}-${String(count).padStart(4, '0')}`;
    const newId = `ship-${timestamp}`;

    const prodAmount = shipmentData.productAmount !== undefined
      ? shipmentData.productAmount
      : shipmentData.items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);
    const boxCount = shipmentData.boxCount !== undefined ? Math.max(1, shipmentData.boxCount) : 1;
    const shippingFee = shipmentData.shippingFee || 0;
    const totalAmount = shipmentData.totalAmount || prodAmount;

    const newShipment: Shipment = {
      ...shipmentData,
      id: newId,
      shipmentNumber,
      boxCount,
      productAmount: prodAmount,
      shippingFee,
      totalAmount,
      createdAt: new Date().toISOString(),
    };

    const updatedShipments = [newShipment, ...shipments];
    setShipments(updatedShipments);

    let updatedProducts = products;
    let updatedMovements = movements;

    // If stock deduction is enabled
    if (newShipment.isStockDeducted) {
      const newMovementsToAdd: StockMovement[] = [];

      updatedProducts = products.map((prod) => {
        const item = newShipment.items.find((it) => it.productId === prod.id || it.sku === prod.sku);
        if (item) {
          const newQty = Math.max(0, prod.stockQuantity - item.quantity);
          newMovementsToAdd.push({
            id: `mov-${Date.now()}-${prod.id}`,
            date: new Date().toISOString(),
            type: 'shipment',
            productId: prod.id,
            sku: prod.sku,
            productName: prod.name,
            quantityChange: -item.quantity,
            stockAfter: newQty,
            reason: `ตัดสต็อกอัตโนมัติจากใบส่งของ ${shipmentNumber} (${newShipment.customerName})`,
            referenceId: newId,
            recordedBy: user?.name || 'ระบบอัตโนมัติ',
          });
          return {
            ...prod,
            stockQuantity: newQty,
            lastUpdated: new Date().toISOString(),
          };
        }
        return prod;
      });

      setProducts(updatedProducts);
      if (newMovementsToAdd.length > 0) {
        updatedMovements = [...newMovementsToAdd, ...movements];
        setMovements(updatedMovements);
      }
    }

    // Direct write to Google Sheets
    await triggerDirectSheetsSync(updatedProducts, updatedShipments, updatedMovements, undefined);
  };

  const updateShipment = async (id: string, updates: Partial<Shipment>) => {
    const updatedShipments = shipments.map((s) => (s.id === id ? { ...s, ...updates } : s));
    setShipments(updatedShipments);

    // Direct write to Google Sheets
    await triggerDirectSheetsSync(undefined, updatedShipments, undefined, undefined);
  };

  const updateShipmentStatus = async (id: string, newStatus: ShipmentStatus) => {
    let updatedProducts = products;
    let updatedMovements = movements;

    const updatedShipments = shipments.map((s) => {
      if (s.id === id) {
        // If status becomes returned or cancelled and stock was deducted, return stock back
        if ((newStatus === 'returned' || newStatus === 'cancelled') && s.isStockDeducted) {
          s.items.forEach((item) => {
            const p = updatedProducts.find((x) => x.id === item.productId);
            if (p) {
              const newQ = p.stockQuantity + item.quantity;
              updatedProducts = updatedProducts.map((prod) =>
                prod.id === p.id ? { ...prod, stockQuantity: newQ, lastUpdated: new Date().toISOString() } : prod
              );
              const m: StockMovement = {
                id: `mov-${Date.now()}-${p.id}`,
                date: new Date().toISOString(),
                type: 'in',
                productId: p.id,
                sku: p.sku,
                productName: p.name,
                quantityChange: item.quantity,
                stockAfter: newQ,
                reason: `พัสดุตีกลับ คืนสต็อกสินค้าจากเลขที่ ${s.shipmentNumber}`,
                referenceId: s.id,
                recordedBy: user?.name || 'ระบบอัตโนมัติ',
              };
              updatedMovements = [m, ...updatedMovements];
            }
          });
          return { ...s, status: newStatus, isStockDeducted: false };
        }

        // If status becomes shipped and stock wasn't deducted yet
        if ((newStatus === 'shipped' || newStatus === 'delivered') && !s.isStockDeducted) {
          // Trigger deduction
          s.items.forEach((item) => {
            const p = updatedProducts.find((x) => x.id === item.productId);
            if (p) {
              const newQ = Math.max(0, p.stockQuantity - item.quantity);
              updatedProducts = updatedProducts.map((prod) =>
                prod.id === p.id ? { ...prod, stockQuantity: newQ, lastUpdated: new Date().toISOString() } : prod
              );
              const m: StockMovement = {
                id: `mov-${Date.now()}-${p.id}`,
                date: new Date().toISOString(),
                type: 'shipment',
                productId: p.id,
                sku: p.sku,
                productName: p.name,
                quantityChange: -item.quantity,
                stockAfter: newQ,
                reason: `ส่งสินค้า ${s.shipmentNumber}`,
                referenceId: s.id,
                recordedBy: user?.name || 'ระบบอัตโนมัติ',
              };
              updatedMovements = [m, ...updatedMovements];
            }
          });
          return { ...s, status: newStatus, isStockDeducted: true };
        }
        return { ...s, status: newStatus };
      }
      return s;
    });

    setShipments(updatedShipments);
    setProducts(updatedProducts);
    setMovements(updatedMovements);

    // Direct write to Google Sheets
    await triggerDirectSheetsSync(updatedProducts, updatedShipments, updatedMovements, undefined);
  };

  const deleteShipment = async (id: string) => {
    const updatedShipments = shipments.filter((s) => s.id !== id);
    setShipments(updatedShipments);

    // Direct write to Google Sheets
    await triggerDirectSheetsSync(undefined, updatedShipments, undefined, undefined);
  };

  // Expense Methods
  const addExpense = async (expenseData: Omit<Expense, 'id' | 'createdAt'>) => {
    const newExpense: Expense = {
      ...expenseData,
      id: `exp-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const updatedExpenses = [newExpense, ...expenses];
    setExpenses(updatedExpenses);

    // Direct write to Google Sheets
    await triggerDirectSheetsSync(undefined, undefined, undefined, updatedExpenses);
  };

  const updateExpense = async (id: string, updates: Partial<Expense>) => {
    const updatedExpenses = expenses.map((e) => (e.id === id ? { ...e, ...updates } : e));
    setExpenses(updatedExpenses);

    // Direct write to Google Sheets
    await triggerDirectSheetsSync(undefined, undefined, undefined, updatedExpenses);
  };

  const deleteExpense = async (id: string) => {
    const updatedExpenses = expenses.filter((e) => e.id !== id);
    setExpenses(updatedExpenses);

    // Direct write to Google Sheets
    await triggerDirectSheetsSync(undefined, undefined, undefined, updatedExpenses);
  };

  const addCategory = (categoryName: string) => {
    const trimmed = categoryName.trim();
    if (trimmed && !categories.includes(trimmed)) {
      setCategories((prev) => [...prev, trimmed]);
    }
  };

  // Google Sheets Authentication & Direct Connect
  const loginWithGoogle = async () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
    setIsInitialLoading(true);

    try {
      let accessToken = '';
      if (!clientId) {
        console.warn('VITE_GOOGLE_CLIENT_ID not found, connecting in preview simulation mode');
        const mockUser: GoogleUser = {
          email: 'workhard214699@gmail.com',
          name: 'Purivat M. (Google Drive/Sheets)',
          picture: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
          sub: 'google-user-001',
        };
        setUser(mockUser);
        setSyncInfo({
          status: 'synced',
          lastSyncedAt: new Date().toLocaleTimeString('th-TH'),
          spreadsheetUrl: 'https://docs.google.com/spreadsheets',
          spreadsheetId: 'demo-live-sheet',
          isRealtimeSync: true,
        });
        setIsInitialLoading(false);
        return;
      }

      accessToken = await GoogleSheetsService.requestGoogleLogin(clientId);
      const userProfile = await GoogleSheetsService.getUserProfile(accessToken);
      setUser(userProfile);

      setSyncInfo((prev) => ({ ...prev, status: 'syncing' }));

      // Find or create spreadsheet
      const sheet = await GoogleSheetsService.getOrCreateSpreadsheet(accessToken);
      setSyncInfo({
        status: 'synced',
        spreadsheetId: sheet.id,
        spreadsheetUrl: sheet.url,
        lastSyncedAt: new Date().toLocaleTimeString('th-TH'),
        isRealtimeSync: true,
      });

      // Try pulling live data first; if sheet is empty, push existing data
      try {
        const cloudData = await GoogleSheetsService.fetchAllFromGoogleSheet(sheet.id, accessToken);
        if (cloudData.products.length > 0) {
          setProducts(cloudData.products);
          setShipments(cloudData.shipments);
          setMovements(cloudData.movements);
          setExpenses(cloudData.expenses);
        } else {
          // Push initial data
          await GoogleSheetsService.syncAllToGoogleSheet(
            sheet.id,
            accessToken,
            products,
            shipments,
            movements,
            expenses
          );
        }
      } catch (err) {
        // Push initial data if pull failed
        await GoogleSheetsService.syncAllToGoogleSheet(
          sheet.id,
          accessToken,
          products,
          shipments,
          movements,
          expenses
        );
      }
    } catch (err: any) {
      console.error('Google Sign-in error:', err);
      setSyncInfo((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: err.message || 'ไม่สามารถเชื่อมต่อ Google Sheets ได้',
      }));
    } finally {
      setIsInitialLoading(false);
    }
  };

  const logoutGoogle = () => {
    setUser(null);
    setSyncInfo({
      status: 'not_connected',
    });
  };

  const syncWithGoogleSheets = async (direction: 'push' | 'pull' = 'push') => {
    if (!user?.accessToken || !syncInfo.spreadsheetId) {
      if (!user) {
        await loginWithGoogle();
        return;
      }
      return;
    }

    setSyncInfo((prev) => ({ ...prev, status: 'syncing' }));

    try {
      if (direction === 'push') {
        await GoogleSheetsService.syncAllToGoogleSheet(
          syncInfo.spreadsheetId,
          user.accessToken,
          products,
          shipments,
          movements,
          expenses
        );
      } else {
        const cloudData = await GoogleSheetsService.fetchAllFromGoogleSheet(
          syncInfo.spreadsheetId,
          user.accessToken
        );
        if (cloudData.products.length > 0) {
          setProducts(cloudData.products);
          const cats = Array.from(new Set(cloudData.products.map((p) => p.category).filter(Boolean)));
          if (cats.length > 0) setCategories(cats);
        }
        if (cloudData.shipments.length > 0) setShipments(cloudData.shipments);
        if (cloudData.movements.length > 0) setMovements(cloudData.movements);
        if (cloudData.expenses.length > 0) setExpenses(cloudData.expenses);
      }

      setSyncInfo((prev) => ({
        ...prev,
        status: 'synced',
        lastSyncedAt: new Date().toLocaleTimeString('th-TH'),
        errorMessage: undefined,
      }));
    } catch (err: any) {
      console.error('Sync failed:', err);
      setSyncInfo((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: err.message || 'ซิงค์ข้อมูลล้มเหลว',
      }));
    }
  };

  const clearAllData = () => {
    if (window.confirm('คุณต้องการลบข้อมูลทั้งหมดในระบบ (สินค้า, รายการส่ง, ประวัติสต็อก, ค่าใช้จ่าย) ใช่หรือไม่?')) {
      setProducts([]);
      setShipments([]);
      setMovements([]);
      setExpenses([]);
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.SHIPMENTS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify([]));

      // Also clear in Google Sheets if connected
      triggerDirectSheetsSync([], [], [], []);
    }
  };

  const resetToSampleData = () => {
    if (window.confirm('คุณต้องการรีเซ็ตข้อมูลเป็นชุดตัวอย่างเริ่มต้นใช่หรือไม่?')) {
      setProducts(INITIAL_PRODUCTS);
      setShipments(INITIAL_SHIPMENTS);
      setMovements(INITIAL_MOVEMENTS);
      setExpenses(INITIAL_EXPENSES);
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
      localStorage.setItem(STORAGE_KEYS.SHIPMENTS, JSON.stringify(INITIAL_SHIPMENTS));
      localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(INITIAL_MOVEMENTS));
      localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(INITIAL_EXPENSES));

      // Push to Google Sheets
      triggerDirectSheetsSync(INITIAL_PRODUCTS, INITIAL_SHIPMENTS, INITIAL_MOVEMENTS, INITIAL_EXPENSES);
    }
  };

  const exportDataAsCSV = (type: 'products' | 'shipments' | 'movements' | 'expenses' | 'profit_loss') => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let filename = `inventory_${type}_${new Date().toISOString().split('T')[0]}.csv`;

    if (type === 'products') {
      headers = ['ID', 'SKU', 'Product Name', 'Category', 'Stock Qty', 'Min Threshold', 'Unit', 'Cost Price', 'Selling Price', 'Last Updated'];
      rows = products.map((p) => [p.id, p.sku, p.name, p.category, p.stockQuantity, p.minStockThreshold, p.unit, p.costPrice, p.sellingPrice, p.lastUpdated]);
    } else if (type === 'shipments') {
      headers = ['Shipment No', 'Order No', 'Customer Name', 'Shipping Date', 'Carrier', 'Items Qty', 'Product Amount', 'Shipping Fee', 'Total Amount', 'Status', 'Notes'];
      rows = shipments.map((s) => [
        s.shipmentNumber,
        s.orderNumber || '',
        s.customerName,
        s.shippingDate,
        s.carrier,
        s.totalQuantity,
        s.productAmount || (s.totalAmount - (s.shippingFee || 0)),
        s.shippingFee || 0,
        s.totalAmount,
        s.status,
        s.notes || '',
      ]);
    } else if (type === 'movements') {
      headers = ['Date', 'Type', 'Product Name', 'SKU', 'Quantity Change', 'Stock After', 'Reason', 'Recorded By'];
      rows = movements.map((m) => [m.date, m.type, m.productName, m.sku, m.quantityChange, m.stockAfter, m.reason, m.recordedBy]);
    } else if (type === 'expenses') {
      headers = ['Date', 'Category', 'Title', 'Amount', 'Platform', 'Campaign', 'Notes', 'Recorded By'];
      rows = expenses.map((e) => [e.date, e.category, e.title, e.amount, e.adPlatform || '', e.adCampaign || '', e.notes || '', e.recordedBy]);
    }

    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map((row) => row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <InventoryContext.Provider
      value={{
        products,
        shipments,
        movements,
        expenses,
        categories,
        user,
        syncInfo,
        isInitialLoading,
        addProduct,
        updateProduct,
        deleteProduct,
        adjustStock,
        addShipment,
        updateShipment,
        updateShipmentStatus,
        deleteShipment,
        addExpense,
        updateExpense,
        deleteExpense,
        addCategory,
        loginWithGoogle,
        logoutGoogle,
        syncWithGoogleSheets,
        clearAllData,
        resetToSampleData,
        exportDataAsCSV,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
};

export const useInventory = () => {
  const context = useContext(InventoryContext);
  if (!context) {
    throw new Error('useInventory must be used within an InventoryProvider');
  }
  return context;
};
