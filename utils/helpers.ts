import { SalesOrder, RecipeItem, Part, InventoryItem, Product } from '../types';

// --- DATE & CURRENCY HELPERS ---
export const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
        return new Date(dateStr).toLocaleDateString('fa-IR-u-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' });
    } catch (e) {
        return 'تاریخ نامعتبر';
    }
}
export const formatCurrency = (amount: number) => new Intl.NumberFormat('fa-IR').format(amount) + ' ریال';
export const generateId = () => `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;


// --- SHAMSI CALENDAR LOGIC ---
export const shamsiMonthNames = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];

function toShamsi(gy: number, gm: number, gd: number) {
    const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    const gy2 = (gm > 2) ? (gy + 1) : gy;
    let days = 355666 + (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_d_m[gm - 1];
    let jy = -1595 + (33 * Math.floor(days / 12053));
    days %= 12053;
    jy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
        jy += Math.floor((days - 1) / 365);
        days = (days - 1) % 365;
    }
    const jm = (days < 186) ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
    const jd = 1 + ((days < 186) ? (days % 31) : ((days - 186) % 30));
    return { jy, jm, jd };
}

function toGregorian(jy: number, jm: number, jd: number) {
    jy += 1595;
    let days = -355668 + (365 * jy) + (Math.floor(jy / 33) * 8) + Math.floor(((jy % 33) + 3) / 4) + jd + ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
    let gy = 400 * Math.floor(days / 146097);
    days %= 146097;
    if (days > 36524) {
        gy += 100 * Math.floor(--days / 36524);
        days %= 36524;
        if (days >= 365) days++;
    }
    gy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
        gy += Math.floor((days - 1) / 365);
        days = (days - 1) % 365;
    }
    let gd = days + 1;
    const sal_a = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0)) sal_a[2] = 29;
    let gm = 0;
    for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) gd -= sal_a[gm];
    return { gy, gm, gd };
}

export const isShamsiLeap = (year: number) => [1, 5, 9, 13, 17, 22, 26, 30].includes(year % 33);

export const getDaysInShamsiMonth = (year: number, month: number): number => {
    if (month < 7) return 31;
    if (month < 12) return 30;
    return isShamsiLeap(year) ? 30 : 29;
};

export const parseISOToShamsi = (isoString: string): { jy: number, jm: number, jd: number } => {
    if (!isoString) {
        const today = new Date();
        return toShamsi(today.getFullYear(), today.getMonth() + 1, today.getDate());
    }
    const date = new Date(isoString);
    return toShamsi(date.getFullYear(), date.getMonth() + 1, date.getDate());
};

export const shamsiToISO = (jy: number, jm: number, jd: number): string => {
    const { gy, gm, gd } = toGregorian(jy, jm, jd);
    return new Date(gy, gm - 1, gd + 1).toISOString().split('T')[0];
};

export const getShamsiDayOfWeek = (jy: number, jm: number, jd: number) => {
    const { gy, gm, gd } = toGregorian(jy, jm, jd);
    // Note: getDay() is Sun=0, Sat=6. We want Sat=0, Fri=6.
    const dayOfWeek = new Date(gy, gm - 1, gd).getDay();
    return (dayOfWeek + 1) % 7;
};

// --- NOTIFICATION HELPER ---
export const showNotification = (title: string, options?: NotificationOptions) => {
    if (!('Notification' in window)) {
        console.warn('This browser does not support desktop notification.');
        return;
    }

    if (Notification.permission === 'granted') {
        new Notification(title, options);
    }
};


// --- BUSINESS LOGIC HELPERS ---
export const calculateRecipeCost = (recipe: RecipeItem[], parts: Part[], inventoryItems: InventoryItem[]): number => {
    let totalCost = 0;
    
    const costMap = new Map<string, number>();

    const getPartCost = (partId: string): number => {
        if (costMap.has(partId)) {
            return costMap.get(partId)!;
        }

        const part = parts.find(p => p.id === partId);
        if (!part) return 0;

        let cost = 0;
        if (part.type === 'raw') {
            const invItem = inventoryItems.find(i => i.id === part.inventoryItemId);
            cost = invItem?.averageCost || 0;
        } else if (part.type === 'assembled' && part.recipe) {
            cost = part.recipe.reduce((sum, recipeItem) => {
                return sum + (getPartCost(recipeItem.partId) * recipeItem.quantity);
            }, 0);
        }
        
        costMap.set(partId, cost);
        return cost;
    };

    totalCost = recipe.reduce((sum, recipeItem) => {
        return sum + (getPartCost(recipeItem.partId) * recipeItem.quantity);
    }, 0);

    return totalCost;
};

export const getOrderShortages = (order: SalesOrder, db: { products: Product[], parts: Part[], inventoryItems: InventoryItem[] }) => {
    if (order.fulfillmentStatus !== 'pending') return [];

    const { products, parts, inventoryItems } = db;
    const requiredRawItems: { [itemId: string]: { required: number, part: Part } } = {};

    const getRequirements = (recipe: RecipeItem[], multiplier: number) => {
        recipe.forEach(item => {
            const part = parts.find((p: Part) => p.id === item.partId);
            if (!part) return;

            if (part.type === 'raw') {
                if (!requiredRawItems[part.inventoryItemId]) requiredRawItems[part.inventoryItemId] = { required: 0, part };
                requiredRawItems[part.inventoryItemId].required += item.quantity * multiplier;
            } else if (part.type === 'assembled' && part.recipe) {
                getRequirements(part.recipe, item.quantity * multiplier);
            }
        });
    };

    order.items.forEach(orderItem => {
        const product = products.find((p: any) => p.id === orderItem.productId);
        if (product) {
            getRequirements(product.recipe, orderItem.quantity);
        }
    });

    const shortages: { itemId: string, name: string; required: number; inStock: number; shortage: number }[] = [];
    for (const itemId in requiredRawItems) {
        const invItem = inventoryItems.find((i: InventoryItem) => i.id === itemId);
        const required = requiredRawItems[itemId].required;
        const inStock = invItem?.quantity || 0;
        if (inStock < required) {
            shortages.push({
                itemId: invItem?.id || '',
                name: invItem?.name || 'Unknown Item',
                required: required,
                inStock: inStock,
                shortage: required - inStock,
            });
        }
    }
    return shortages;
};

export const getFulfillableOrders = (db: any) => {
    const pendingOrders = db.salesOrders.filter((o: SalesOrder) => o.fulfillmentStatus === 'pending');
    return pendingOrders.filter((order: SalesOrder) => getOrderShortages(order, db).length === 0);
};

export const getRequiredAssembliesForPendingOrders = (db: any) => {
    const pendingOrders = db.salesOrders.filter((o: SalesOrder) => o.fulfillmentStatus === 'pending');
    const requiredAssembled = new Map<string, { part: Part, required: number }>();

    for (const order of pendingOrders) {
        for (const item of order.items) {
            const product = db.products.find((p: Product) => p.id === item.productId);
            if (!product) continue;

            const getTopLevelAssemblies = (recipe: RecipeItem[], multiplier: number) => {
                for (const recipeItem of recipe) {
                    const part = db.parts.find((p: Part) => p.id === recipeItem.partId);
                    if (part && part.type === 'assembled') {
                        const current = requiredAssembled.get(part.id)?.required || 0;
                        requiredAssembled.set(part.id, { part, required: current + recipeItem.quantity * multiplier });
                    }
                }
            };
            getTopLevelAssemblies(product.recipe, item.quantity);
        }
    }

    const shortages: { part: Part, required: number, inStock: number, shortage: number }[] = [];
    for (const data of requiredAssembled.values()) {
        const invItem = db.inventoryItems.find((i: InventoryItem) => i.id === data.part.inventoryItemId);
        const inStock = invItem?.quantity || 0;
        if (data.required > inStock) {
            shortages.push({
                ...data,
                inStock,
                shortage: data.required - inStock
            });
        }
    }

    return shortages.sort((a, b) => b.shortage - a.shortage);
};


export const exportToCsv = (filename: string, rows: object[]) => {
    if (!rows || !rows.length) {
        return;
    }
    const separator = ',';
    const keys = Object.keys(rows[0]);
    // Add BOM for UTF-8 support in Excel
    const csvContent = '\uFEFF' +
        keys.join(separator) +
        '\n' +
        rows.map(row => {
            return keys.map(k => {
                let cell = (row as any)[k] === null || (row as any)[k] === undefined ? '' : (row as any)[k];
                cell = cell instanceof Date
                    ? cell.toLocaleString('fa-IR')
                    : cell.toString().replace(/"/g, '""');
                if (cell.search(/("|,|\n)/g) >= 0) {
                    cell = `"${cell}"`;
                }
                return cell;
            }).join(separator);
        }).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
};

export const calculateOptimalStockLevels = (db: {
    salesOrders: SalesOrder[],
    products: Product[],
    parts: Part[],
    inventoryItems: InventoryItem[]
}) => {
    const LOOKBACK_DAYS = 90;
    const LEAD_TIME_DAYS = 14;
    const SAFETY_STOCK_DAYS = 7;
    const TOTAL_BUFFER_DAYS = LEAD_TIME_DAYS + SAFETY_STOCK_DAYS;

    const consumption = new Map<string, number>(); // inventoryItemId -> totalConsumed

    const getRawRequirements = (recipe: RecipeItem[], multiplier: number) => {
        recipe.forEach(item => {
            const part = db.parts.find(p => p.id === item.partId);
            if (!part) return;

            if (part.type === 'raw') {
                const currentConsumption = consumption.get(part.inventoryItemId) || 0;
                consumption.set(part.inventoryItemId, currentConsumption + item.quantity * multiplier);
            } else if (part.type === 'assembled' && part.recipe) {
                getRawRequirements(part.recipe, item.quantity * multiplier);
            }
        });
    };

    const lookbackDate = new Date();
    lookbackDate.setDate(lookbackDate.getDate() - LOOKBACK_DAYS);

    const recentFulfilledOrders = db.salesOrders.filter(o =>
        o.fulfillmentStatus === 'fulfilled' && new Date(o.orderDate) >= lookbackDate
    );
    
    recentFulfilledOrders.forEach(order => {
        order.items.forEach(orderItem => {
            const product = db.products.find(p => p.id === orderItem.productId);
            if (product) {
                getRawRequirements(product.recipe, orderItem.quantity);
            }
        });
    });

    const rawInventoryItems = db.inventoryItems.filter(i => i.type === 'raw');

    return rawInventoryItems.map(item => {
        const totalConsumed = consumption.get(item.id) || 0;
        const dailyConsumption = totalConsumed / LOOKBACK_DAYS;
        const recommendedStock = dailyConsumption * TOTAL_BUFFER_DAYS;
        const currentStock = item.quantity;
        const difference = currentStock - recommendedStock;

        return {
            itemId: item.id,
            itemName: item.name,
            currentStock,
            dailyConsumption,
            recommendedStock,
            difference,
        };
    }).sort((a,b) => a.difference - b.difference); // Sort by most needed first
};

export const calculateInventoryForecast = (db: {
    salesOrders: SalesOrder[],
    products: Product[],
    parts: Part[],
    inventoryItems: InventoryItem[]
}) => {
    // Map<inventoryItemId, data>
    const requirements = new Map<string, { 
        required: number, 
        inventoryItem: InventoryItem, 
        part?: Part 
    }>();

    const getRequirements = (recipe: RecipeItem[], multiplier: number) => {
        recipe.forEach(item => {
            const part = db.parts.find(p => p.id === item.partId);
            if (!part) return;
            
            const inventoryItem = db.inventoryItems.find(i => i.id === part.inventoryItemId);
            if (!inventoryItem) return;

            const requiredQuantity = item.quantity * multiplier;

            // Add the requirement for this specific part/item.
            const currentReq = requirements.get(inventoryItem.id) || { 
                required: 0, 
                inventoryItem, 
                part: inventoryItem.type === 'assembled' ? part : undefined
            };
            currentReq.required += requiredQuantity;
            requirements.set(inventoryItem.id, currentReq);
            
            if (part.type === 'assembled' && part.recipe) {
                getRequirements(part.recipe, requiredQuantity);
            }
        });
    };

    const pendingOrders = db.salesOrders.filter(o => o.fulfillmentStatus === 'pending');
    
    pendingOrders.forEach(order => {
        order.items.forEach(orderItem => {
            const product = db.products.find(p => p.id === orderItem.productId);
            if (product) {
                getRequirements(product.recipe, orderItem.quantity);
            }
        });
    });

    const forecast = Array.from(requirements.values()).map(req => {
        const inStock = req.inventoryItem.quantity;
        return {
            itemId: req.inventoryItem.id,
            itemName: req.inventoryItem.name,
            itemType: req.inventoryItem.type,
            required: req.required,
            inStock,
            balance: inStock - req.required,
            partId: req.part?.id,
        };
    });

    return forecast.sort((a, b) => a.balance - b.balance);
};
