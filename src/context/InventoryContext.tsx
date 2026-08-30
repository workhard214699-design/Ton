import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product, Shipment, StockMovement, GoogleUser, SyncInfo, ShipmentStatus } from '../types';
import { INITIAL_PRODUCTS, INITIAL_SHIPMENTS, INITIAL_MOVEMENTS } from '../data/mockData';
import { GoogleSheetsService } from '../services/googleSheets';

interface InventoryContextType {
  products: Product[];
  shipments: Shipment[];
  movements: StockMovement[];
  categories: string[];
  user: GoogleUser | null;
  syncInfo: SyncInfo;
  isInitialLoading: boolean;

  // Product Actions
  addProduct: (product: Omit<Product, 'id' | 'lastUpdated'>) => void;
  updateProduct: (id: string, updates: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  adjustStock: (productId: string, amount: number, type: 'in' | 'out' | 'adjust', reason: string) => void;

  // Shipment Actions
  addShipment: (shipment: Omit<Shipment, 'id' | 'shipmentNumber' | 'createdAt'>) => void;
  updateShipment: (id: string, updates: Partial<Shipment>) => void;
  updateShipmentStatus: (id: string, newStatus: ShipmentStatus) => void;
  deleteShipment: (id: string) => void;

  // Category Actions
  addCategory: (categoryName: string) => void;

  // Google Sheets & Auth
  loginWithGoogle: () => Promise<void>;
  logoutGoogle: () => void;
  syncWithGoogleSheets: (forceDirection?: 'push' | 'pull') => Promise<void>;

  // Data helpers
  resetToSampleData: () => void;
  exportDataAsCSV: (type: 'products' | 'shipments' | 'movements') => void;
}

const STORAGE_KEYS = {
  PRODUCTS: 'inv_products_v3',
  SHIPMENTS: 'inv_shipments_v3',
  MOVEMENTS: 'inv_movements_v3',
  USER: 'inv_google_user_v1',
  SYNC: 'inv_sync_info_v1',
  CATEGORIES: 'inv_categories_v3',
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

  // Product Methods
  const addProduct = (prodData: Omit<Product, 'id' | 'lastUpdated'>) => {
    const newId = `prod-${Date.now()}`;
    const newProduct: Product = {
      ...prodData,
      id: newId,
      lastUpdated: new Date().toISOString(),
    };

    setProducts((prev) => [newProduct, ...prev]);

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
      setMovements((prev) => [newMovement, ...prev]);
    }

    if (prodData.category && !categories.includes(prodData.category)) {
      setCategories((prev) => [...prev, prodData.category]);
    }
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return {
            ...p,
            ...updates,
            lastUpdated: new Date().toISOString(),
          };
        }
        return p;
      })
    );
  };

  const deleteProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const adjustStock = (productId: string, amount: number, type: 'in' | 'out' | 'adjust', reason: string) => {
    setProducts((prev) =>
      prev.map((p) => {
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
          const newMovement: StockMovement = {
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
          setMovements((prevM) => [newMovement, ...prevM]);

          return {
            ...p,
            stockQuantity: newQuantity,
            lastUpdated: new Date().toISOString(),
          };
        }
        return p;
      })
    );
  };

  // Shipment Methods
  const addShipment = (shipmentData: Omit<Shipment, 'id' | 'shipmentNumber' | 'createdAt'>) => {
    const timestamp = Date.now();
    const count = shipments.length + 1;
    const shipmentNumber = `SH-${new Date().getFullYear()}-${String(count).padStart(4, '0')}`;
    const newId = `ship-${timestamp}`;

    const newShipment: Shipment = {
      ...shipmentData,
      id: newId,
      shipmentNumber,
      createdAt: new Date().toISOString(),
    };

    setShipments((prev) => [newShipment, ...prev]);

    // If stock deduction is enabled and status is preparing or shipped
    if (newShipment.isStockDeducted) {
      // Deduct items from stock
      newShipment.items.forEach((item) => {
        setProducts((prevProds) =>
          prevProds.map((prod) => {
            if (prod.id === item.productId) {
              const newQty = Math.max(0, prod.stockQuantity - item.quantity);
              
              // Movement log
              const newMovement: StockMovement = {
                id: `mov-${Date.now()}-${item.productId}`,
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
              };
              setMovements((prevM) => [newMovement, ...prevM]);

              return {
                ...prod,
                stockQuantity: newQty,
                lastUpdated: new Date().toISOString(),
              };
            }
            return prod;
          })
        );
      });
    }
  };

  const updateShipment = (id: string, updates: Partial<Shipment>) => {
    setShipments((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
    );
  };

  const updateShipmentStatus = (id: string, newStatus: ShipmentStatus) => {
    setShipments((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          // If status becomes shipped and stock wasn't deducted yet
          if ((newStatus === 'shipped' || newStatus === 'delivered') && !s.isStockDeducted) {
            // Trigger deduction
            s.items.forEach((item) => {
              adjustStock(item.productId, item.quantity, 'out', `ส่งสินค้า ${s.shipmentNumber}`);
            });
            return { ...s, status: newStatus, isStockDeducted: true };
          }
          return { ...s, status: newStatus };
        }
        return s;
      })
    );
  };

  const deleteShipment = (id: string) => {
    setShipments((prev) => prev.filter((s) => s.id !== id));
  };

  const addCategory = (categoryName: string) => {
    const trimmed = categoryName.trim();
    if (trimmed && !categories.includes(trimmed)) {
      setCategories((prev) => [...prev, trimmed]);
    }
  };

  // Google Sheets Authentication & Sync
  const loginWithGoogle = async () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
    setIsInitialLoading(true);

    try {
      let accessToken = '';
      if (!clientId) {
        // Fallback for immediate preview if client id is not yet configured
        // Provide user friendly prompt or fallback demo account
        console.warn('VITE_GOOGLE_CLIENT_ID not found, using simulation mode');
        const mockUser: GoogleUser = {
          email: 'workhard214699@gmail.com',
          name: 'Purivat M. (Google Account)',
          picture: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
          sub: 'google-user-001',
        };
        setUser(mockUser);
        setSyncInfo({
          status: 'synced',
          lastSyncedAt: new Date().toLocaleTimeString('th-TH'),
          spreadsheetUrl: 'https://docs.google.com/spreadsheets',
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
      });

      // Initial push of current data
      await GoogleSheetsService.syncAllToGoogleSheet(
        sheet.id,
        accessToken,
        products,
        shipments,
        movements
      );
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
          movements
        );
      } else {
        const cloudData = await GoogleSheetsService.fetchAllFromGoogleSheet(
          syncInfo.spreadsheetId,
          user.accessToken
        );
        if (cloudData.products.length > 0) setProducts(cloudData.products);
        if (cloudData.shipments.length > 0) setShipments(cloudData.shipments);
        if (cloudData.movements.length > 0) setMovements(cloudData.movements);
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
        errorMessage: err.message || 'เกิดข้อผิดพลาดในการซิงค์ข้อมูล',
      }));
    }
  };

  const resetToSampleData = () => {
    if (window.confirm('คุณต้องการรีเซ็ตข้อมูลเป็นชุดตัวอย่างเริ่มต้นใช่หรือไม่?')) {
      setProducts(INITIAL_PRODUCTS);
      setShipments(INITIAL_SHIPMENTS);
      setMovements(INITIAL_MOVEMENTS);
    }
  };

  const exportDataAsCSV = (type: 'products' | 'shipments' | 'movements') => {
    let csvContent = '\uFEFF'; // UTF-8 BOM for Excel Thai language support

    if (type === 'products') {
      csvContent += 'รหัสสินค้า,SKU,ชื่อสินค้า,หมวดหมู่,คงเหลือ,จุดเตือน,หน่วยนับ,ราคาทุน,ราคาขาย,มูลค่าคงเหลือ,อัปเดตล่าสุด\n';
      products.forEach((p) => {
        csvContent += `"${p.id}","${p.sku}","${p.name.replace(/"/g, '""')}","${p.category}",${p.stockQuantity},${p.minStockThreshold},"${p.unit}",${p.costPrice},${p.sellingPrice},${p.stockQuantity * p.costPrice},"${p.lastUpdated}"\n`;
      });
    } else if (type === 'shipments') {
      csvContent += 'เลขที่จัดส่ง,เลขที่คำสั่งซื้อ,ชื่อลูกค้า,เบอร์โทร,วันที่ส่ง,จำนวนรวม,ยอดเงินรวม,ขนส่ง,เลขพัสดุ,สถานะ,ตัดสต็อกแล้ว,ที่อยู่\n';
      shipments.forEach((s) => {
        csvContent += `"${s.shipmentNumber}","${s.orderNumber || ''}","${s.customerName}","${s.customerPhone || ''}","${s.shippingDate}",${s.totalQuantity},${s.totalAmount},"${s.carrier}","${s.trackingNumber || ''}","${s.status}","${s.isStockDeducted ? 'ใช่' : 'ไม่ใช่'}","${(s.shippingAddress || '').replace(/"/g, '""')}"\n`;
      });
    } else {
      csvContent += 'รหัสรายการ,วันที่,ประเภท,รหัสสินค้า,SKU,ชื่อสินค้า,จำนวนเปลี่ยนแปลง,คงเหลือหลังทำรายการ,เหตุผล,ผู้บันทึก\n';
      movements.forEach((m) => {
        csvContent += `"${m.id}","${m.date}","${m.type}","${m.productId}","${m.sku}","${m.productName.replace(/"/g, '""')}",${m.quantityChange},${m.stockAfter},"${(m.reason || '').replace(/"/g, '""')}","${m.recordedBy}"\n`;
      });
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `รายงาน_${type}_${new Date().toISOString().split('T')[0]}.csv`);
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
        addCategory,
        loginWithGoogle,
        logoutGoogle,
        syncWithGoogleSheets,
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
