import { Product, Shipment, StockMovement, Expense, GoogleUser } from '../types';

const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
].join(' ');

const SPREADSHEET_TITLE = '📦 ระบบจัดการสต็อกสินค้า & บันทึกส่ง (Live Inventory)';

// Sheets Headers
export const PRODUCTS_HEADER = [
  'รหัสสินค้า (ID)',
  'SKU',
  'ชื่อสินค้า',
  'หมวดหมู่',
  'จำนวนคงเหลือ',
  'จุดเตือนสั่งซื้อ',
  'หน่วยนับ',
  'ราคาทุน (บาท)',
  'ราคาขาย (บาท)',
  'รายละเอียด',
  'อัปเดตล่าสุด',
];

export const SHIPMENTS_HEADER = [
  'รหัสจัดส่ง (ID)',
  'เลขที่จัดส่ง',
  'เลขที่คำสั่งซื้อ',
  'ชื่อลูกค้า/ผู้รับ',
  'เบอร์ติดต่อ',
  'ที่อยู่จัดส่ง',
  'วันที่จัดส่ง (YYYY-MM-DD)',
  'รายการสินค้า (JSON)',
  'จำนวนชิ้นรวม (ชิ้น)',
  'จำนวนกล่องพัสดุ (กล่อง)',
  'ยอดค่าสินค้า (บาท)',
  'ยอดรวมสุทธิ (บาท)',
  'บริษัทขนส่ง',
  'เลขพัสดุ (Tracking)',
  'สถานะ',
  'ตัดสต็อกแล้ว',
  'หมายเหตุ',
  'วันที่บันทึก',
];

export const MOVEMENTS_HEADER = [
  'รหัสรายการ',
  'วันที่เวลา',
  'ประเภทรายการ',
  'รหัสสินค้า',
  'SKU',
  'ชื่อสินค้า',
  'จำนวนที่เปลี่ยนแปลง',
  'คงเหลือหลังทำรายการ',
  'เหตุผล/รายละเอียด',
  'เลขอ้างอิง',
  'ผู้บันทึก',
];

export const EXPENSES_HEADER = [
  'รหัสค่าใช้จ่าย (ID)',
  'วันที่ (YYYY-MM-DD)',
  'หมวดหมู่',
  'รายการค่าใช้จ่าย',
  'จำนวนเงิน (บาท)',
  'แพลตฟอร์มยิงแอด',
  'ชื่อแคมเปญ',
  'หมายเหตุ',
  'ผู้บันทึก',
  'เลขอ้างอิง',
  'วันที่บันทึก',
];

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string; expires_in?: number }) => void;
            error_callback?: (err: unknown) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
        };
      };
    };
  }
}

export class GoogleSheetsService {
  private static tokenClient: any = null;

  /**
   * Initialize Google OAuth Token Client and trigger popup sign-in
   */
  public static async requestGoogleLogin(clientId: string): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!window.google?.accounts?.oauth2) {
        reject(new Error('Google Identity Services library is loading. กรุณาลองใหม่อีกครั้งใน 2-3 วินาที'));
        return;
      }

      if (!clientId) {
        reject(new Error('ยังไม่ได้กำหนด Google Client ID'));
        return;
      }

      try {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: SCOPES,
          callback: (response) => {
            if (response.error) {
              reject(new Error(`เข้าสู่ระบบไม่สำเร็จ: ${response.error}`));
              return;
            }
            if (response.access_token) {
              resolve(response.access_token);
            } else {
              reject(new Error('ไม่ได้รับ Access Token จาก Google'));
            }
          },
          error_callback: (err) => {
            reject(err);
          },
        });

        GoogleSheetsService.tokenClient = client;
        client.requestAccessToken({ prompt: 'consent' });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Get User Profile using Access Token
   */
  public static async getUserProfile(accessToken: string): Promise<GoogleUser> {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!res.ok) {
      throw new Error(`ไม่สามารถดึงข้อมูลผู้ใช้ได้ (HTTP ${res.status})`);
    }

    const data = await res.json();
    return {
      sub: data.sub,
      name: data.name || data.email,
      email: data.email,
      picture: data.picture,
      accessToken,
    };
  }

  /**
   * Find or Create the Spreadsheet in user's Google Drive
   */
  public static async getOrCreateSpreadsheet(accessToken: string): Promise<{ id: string; url: string }> {
    // 1. Search for existing file
    const query = encodeURIComponent(`name = '${SPREADSHEET_TITLE}' and mimeType = 'application/vnd.google-apps.spreadsheet' and trashed = false`);
    const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink)`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (searchRes.ok) {
      const searchData = await searchRes.json();
      if (searchData.files && searchData.files.length > 0) {
        const existing = searchData.files[0];
        // Ensure all 4 sheets exist with headers
        await GoogleSheetsService.ensureSheetsExist(existing.id, accessToken);
        return {
          id: existing.id,
          url: existing.webViewLink || `https://docs.google.com/spreadsheets/d/${existing.id}/edit`,
        };
      }
    }

    // 2. If not found, create new spreadsheet with 4 sheets
    const createPayload = {
      properties: {
        title: SPREADSHEET_TITLE,
      },
      sheets: [
        { properties: { title: 'Products', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'Shipments', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'StockMovements', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'Expenses', gridProperties: { frozenRowCount: 1 } } },
      ],
    };

    const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(createPayload),
    });

    if (!createRes.ok) {
      const err = await createRes.text();
      throw new Error(`สร้าง Google Sheet ไม่สำเร็จ: ${err}`);
    }

    const createdData = await createRes.json();
    const spreadsheetId = createdData.spreadsheetId;
    const spreadsheetUrl = createdData.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

    // 3. Write initial headers
    await GoogleSheetsService.initializeHeaders(spreadsheetId, accessToken);

    return { id: spreadsheetId, url: spreadsheetUrl };
  }

  private static async ensureSheetsExist(spreadsheetId: string, accessToken: string) {
    try {
      const getRes = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets(properties(title,sheetId))`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!getRes.ok) return;

      const sheetData = await getRes.json();
      const existingTitles = sheetData.sheets?.map((s: any) => s.properties.title) || [];

      const required = ['Products', 'Shipments', 'StockMovements', 'Expenses'];
      const missing = required.filter((r) => !existingTitles.includes(r));

      if (missing.length > 0) {
        const requests = missing.map((title) => ({
          addSheet: {
            properties: {
              title,
              gridProperties: { frozenRowCount: 1 },
            },
          },
        }));

        await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ requests }),
        });

        await GoogleSheetsService.initializeHeaders(spreadsheetId, accessToken);
      }
    } catch (e) {
      console.warn('ensureSheetsExist notice:', e);
    }
  }

  private static async initializeHeaders(spreadsheetId: string, accessToken: string) {
    const data = [
      {
        range: 'Products!A1:K1',
        values: [PRODUCTS_HEADER],
      },
      {
        range: 'Shipments!A1:R1',
        values: [SHIPMENTS_HEADER],
      },
      {
        range: 'StockMovements!A1:K1',
        values: [MOVEMENTS_HEADER],
      },
      {
        range: 'Expenses!A1:K1',
        values: [EXPENSES_HEADER],
      },
    ];

    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data,
      }),
    });
  }

  /**
   * Save All Data to Google Sheet (Sync / Batch Push)
   */
  public static async syncAllToGoogleSheet(
    spreadsheetId: string,
    accessToken: string,
    products: Product[],
    shipments: Shipment[],
    movements: StockMovement[],
    expenses: Expense[] = []
  ): Promise<void> {
    const productRows = products.map((p) => [
      p.id,
      p.sku,
      p.name,
      p.category,
      p.stockQuantity,
      p.minStockThreshold,
      p.unit,
      p.costPrice,
      p.sellingPrice,
      p.description || '',
      p.lastUpdated,
    ]);

    const shipmentRows = shipments.map((s) => {
      const prodAmt = s.productAmount !== undefined ? s.productAmount : s.items.reduce((sum, it) => sum + (it.unitPrice * it.quantity), 0);
      const boxCount = s.boxCount !== undefined ? s.boxCount : 1;
      const totalAmt = s.totalAmount || prodAmt;

      return [
        s.id,
        s.shipmentNumber,
        s.orderNumber || '',
        s.customerName,
        s.customerPhone || '',
        s.shippingAddress || '',
        s.shippingDate,
        JSON.stringify(s.items),
        s.totalQuantity,
        boxCount,
        prodAmt,
        totalAmt,
        s.carrier,
        s.trackingNumber || '',
        s.status,
        s.isStockDeducted ? 'ใช่' : 'ไม่ใช่',
        s.notes || '',
        s.createdAt,
      ];
    });

    const movementRows = movements.map((m) => [
      m.id,
      m.date,
      m.type,
      m.productId,
      m.sku,
      m.productName,
      m.quantityChange,
      m.stockAfter,
      m.reason,
      m.referenceId || '',
      m.recordedBy,
    ]);

    const expenseRows = expenses.map((e) => [
      e.id,
      e.date,
      e.category,
      e.title,
      e.amount,
      e.adPlatform || '',
      e.adCampaign || '',
      e.notes || '',
      e.recordedBy,
      e.referenceId || '',
      e.createdAt || e.date,
    ]);

    // Clear and write new data
    const batchUpdatePayload = {
      valueInputOption: 'USER_ENTERED',
      data: [
        {
          range: 'Products!A1:K' + Math.max(productRows.length + 1, 100),
          values: [PRODUCTS_HEADER, ...productRows],
        },
        {
          range: 'Shipments!A1:R' + Math.max(shipmentRows.length + 1, 100),
          values: [SHIPMENTS_HEADER, ...shipmentRows],
        },
        {
          range: 'StockMovements!A1:K' + Math.max(movementRows.length + 1, 100),
          values: [MOVEMENTS_HEADER, ...movementRows],
        },
        {
          range: 'Expenses!A1:K' + Math.max(expenseRows.length + 1, 100),
          values: [EXPENSES_HEADER, ...expenseRows],
        },
      ],
    };

    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(batchUpdatePayload),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`ซิงค์ข้อมูลไปยัง Google Sheet ล้มเหลว: ${errText}`);
    }
  }

  /**
   * Append a single product row directly to Google Sheets
   */
  public static async appendProductRow(
    spreadsheetId: string,
    accessToken: string,
    product: Product
  ): Promise<void> {
    const row = [
      product.id,
      product.sku,
      product.name,
      product.category,
      product.stockQuantity,
      product.minStockThreshold,
      product.unit,
      product.costPrice,
      product.sellingPrice,
      product.description || '',
      product.lastUpdated,
    ];

    await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Products!A:K:append?valueInputOption=USER_ENTERED`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: [row] }),
    });
  }

  /**
   * Read All Live Data from Google Sheet (Pull)
   */
  public static async fetchAllFromGoogleSheet(
    spreadsheetId: string,
    accessToken: string
  ): Promise<{
    products: Product[];
    shipments: Shipment[];
    movements: StockMovement[];
    expenses: Expense[];
  }> {
    const ranges = ['Products!A2:K', 'Shipments!A2:R', 'StockMovements!A2:K', 'Expenses!A2:K'];
    const queryRanges = ranges.map((r) => `ranges=${encodeURIComponent(r)}`).join('&');

    const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${queryRanges}`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`ดึงข้อมูลจาก Google Sheet ล้มเหลว: ${errText}`);
    }

    const data = await res.json();
    const valueRanges = data.valueRanges || [];

    // 1. Parse Products
    const products: Product[] = [];
    const prodRows = valueRanges[0]?.values || [];
    for (const row of prodRows) {
      if (row[0] && row[2]) {
        products.push({
          id: String(row[0] || ''),
          sku: String(row[1] || ''),
          name: String(row[2] || ''),
          category: String(row[3] || 'ทั่วไป'),
          stockQuantity: Number(row[4]) || 0,
          minStockThreshold: Number(row[5]) || 5,
          unit: String(row[6] || 'ชิ้น'),
          costPrice: Number(row[7]) || 0,
          sellingPrice: Number(row[8]) || 0,
          description: String(row[9] || ''),
          lastUpdated: String(row[10] || new Date().toISOString()),
        });
      }
    }

    // 2. Parse Shipments
    const shipments: Shipment[] = [];
    const shipRows = valueRanges[1]?.values || [];
    for (const row of shipRows) {
      if (row[0] && row[1]) {
        let items: any[] = [];
        try {
          items = JSON.parse(row[7] || '[]');
        } catch {
          items = [];
        }

        // Handle backward compatibility of columns
        let boxCount = 1;
        let prodAmt = 0;
        let totalAmt = 0;

        if (row.length >= 17) {
          // If row[9] is boxCount (usually integer <= 100) or prodAmt
          boxCount = Math.max(1, Number(row[9]) || 1);
          prodAmt = Number(row[10]) || 0;
          totalAmt = Number(row[11]) || prodAmt;
        } else {
          totalAmt = Number(row[9]) || 0;
          prodAmt = totalAmt;
          boxCount = 1;
        }

        const carrier = String(row[12] || row[10] || 'J&T Express');
        const trackingNumber = String(row[13] || row[11] || '');
        const status = (row[14] || row[12] || 'shipped') as any;
        const isStockDeducted = (row[15] || row[13]) === 'ใช่' || (row[15] || row[13]) === 'true';
        const notes = String(row[16] || row[14] || '');
        const createdAt = String(row[17] || row[15] || new Date().toISOString());

        shipments.push({
          id: String(row[0] || ''),
          shipmentNumber: String(row[1] || ''),
          orderNumber: String(row[2] || ''),
          customerName: String(row[3] || ''),
          customerPhone: String(row[4] || ''),
          shippingAddress: String(row[5] || ''),
          shippingDate: String(row[6] || new Date().toISOString().split('T')[0]),
          items,
          totalQuantity: Number(row[8]) || 0,
          boxCount,
          productAmount: prodAmt,
          shippingFee: 0,
          totalAmount: totalAmt,
          carrier,
          trackingNumber,
          status,
          isStockDeducted,
          notes,
          createdAt,
        });
      }
    }

    // 3. Parse Movements
    const movements: StockMovement[] = [];
    const moveRows = valueRanges[2]?.values || [];
    for (const row of moveRows) {
      if (row[0]) {
        movements.push({
          id: String(row[0] || ''),
          date: String(row[1] || ''),
          type: (row[2] as any) || 'adjust',
          productId: String(row[3] || ''),
          sku: String(row[4] || ''),
          productName: String(row[5] || ''),
          quantityChange: Number(row[6]) || 0,
          stockAfter: Number(row[7]) || 0,
          reason: String(row[8] || ''),
          referenceId: String(row[9] || ''),
          recordedBy: String(row[10] || 'ระบบ'),
        });
      }
    }

    // 4. Parse Expenses
    const expenses: Expense[] = [];
    const expRows = valueRanges[3]?.values || [];
    for (const row of expRows) {
      if (row[0] && row[3]) {
        expenses.push({
          id: String(row[0] || ''),
          date: String(row[1] || new Date().toISOString().split('T')[0]),
          category: (row[2] as any) || 'other',
          title: String(row[3] || ''),
          amount: Number(row[4]) || 0,
          adPlatform: (row[5] as any) || undefined,
          adCampaign: String(row[6] || ''),
          notes: String(row[7] || ''),
          recordedBy: String(row[8] || 'ระบบ'),
          referenceId: String(row[9] || ''),
          createdAt: String(row[10] || new Date().toISOString()),
        });
      }
    }

    return { products, shipments, movements, expenses };
  }
}
