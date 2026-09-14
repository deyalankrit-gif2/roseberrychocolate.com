
export type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  customerType: 'VIP' | 'Regular' | 'Corporate' | 'Wholesale';
  vipLevel: 'Gold' | 'Platinum' | 'Diamond' | 'Silver';
  totalPurchaseValue: number;
  joinedDate: string;
  loginCount?: number;
};

export type UserAccount = {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: 'Super Admin' | 'Store Manager' | 'Staff';
  photoUrl?: string;
  createdAt: string;
  permissions: string[];
};

export type Testimonial = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  city: string;
  country: string;
  language: 'bn' | 'hi' | 'en';
  testimonial: string;
  rating: number;
  photoUrl?: string;
  occasion?: string;
  product?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
};

export type AllergenStatus = 'Contains' | 'Does Not Contain' | 'May Contain' | 'Cross-Contact Risk' | 'Unknown';

export type AllergenMatrix = {
  milk: AllergenStatus;
  egg: AllergenStatus;
  fish: AllergenStatus;
  crustacean: AllergenStatus;
  treeNuts: AllergenStatus;
  peanuts: AllergenStatus;
  wheat: AllergenStatus;
  soy: AllergenStatus;
  sesame: AllergenStatus;
  glutenFree: boolean;
  vegan: boolean;
  vegetarian: boolean;
  verificationDate?: string;
  verifiedBy?: string;
};

export type IngredientFunctionalRole = 
  | 'Cocoa Base' | 'Fat' | 'Sweetener' | 'Milk Solid' | 'Flavour' 
  | 'Colour' | 'Emulsifier' | 'Stabilizer' | 'Texture' | 'Crunch' 
  | 'Filling' | 'Fruit' | 'Nut' | 'Spice' | 'Acidifier' | 'Preservative' 
  | 'Decorative' | 'Moisture Controller' | 'Shelf-Life Support';

export type Ingredient = {
  id: string;
  name: string;
  sku?: string;
  category: string;
  masterCategorySource?: 'System' | 'Custom';
  subCategory?: string;
  subCategorySource?: 'System' | 'Custom';
  ingredientForm?: string;
  primaryRole?: string;
  secondaryRoles?: string[];
  brand?: string;
  supplierId?: string;
  supplierName?: string;
  supplierSku?: string;
  origin?: string;
  description?: string;
  defaultUnit: 'mg' | 'g' | 'kg' | 'ml' | 'L' | 'pcs' | 'tbsp' | 'tsp' | 'pinch';
  
  // Quality Parameters (Category Dependent)
  cocoaPercent?: number;
  fatPercent?: number;
  sugarPercent?: number;
  milkSolidsPercent?: number;
  moisturePercent?: number;
  brix?: number;
  ph?: number;
  waterActivity?: number;
  meltingPoint?: number;
  
  // Functional & Safety
  functionalRoles?: IngredientFunctionalRole[];
  allergens: AllergenMatrix;
  
  // Storage & Logistics
  storageCondition?: 'Ambient' | 'Cool & Dry' | 'Refrigerated' | 'Frozen' | 'Temp Controlled';
  minTemp?: number;
  maxTemp?: number;
  shelfLifeDays?: number;
  batchNumber?: string;
  lotNumber?: string;
  expiryDate?: string;
  
  // Costing
  purchasePrice?: number;
  purchaseQuantity?: number;
  purchaseUnit?: string;
  wastagePercent?: number;
  
  isActive: boolean;
  isFavourite?: boolean;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
};

export type RecipeIngredient = {
  ingredientId: string;
  name: string;
  quantity: number;
  unit: string;
  percentage?: number;
  preparation?: string;
  stage?: string;
  notes?: string;
  order: number;
};

export type RecipeStep = {
  id: string;
  title: string;
  instructions: string;
  temperature?: number;
  tempUnit: 'C' | 'F';
  time?: number;
  equipment?: string;
  order: number;
};

export type Recipe = {
  id: string;
  name: string;
  code?: string;
  associatedProductId?: string;
  productName?: string;
  chocolateType?: string;
  currentVersion: string;
  status: 'Draft' | 'Testing' | 'Approved' | 'Published' | 'Archived';
  difficulty?: 'Easy' | 'Intermediate' | 'Professional' | 'Master';
  prepTime?: number;
  processTime?: number;
  batchSize: number;
  batchUnit: string;
  yield?: number;
  yieldUnit?: string;
  shortDescription?: string;
  detailedDescription?: string;
  internalNotes?: string;
  ingredients: RecipeIngredient[];
  steps: RecipeStep[];
  allergens: string[];
  totalCost?: number;
  costPer100g?: number;
  updatedBy: string;
  updatedAt: string;
  createdAt: string;
};

export type OrderHistoryItem = {
  status: string;
  timestamp: string;
  adminName: string;
  reason?: string;
  recipeId?: string;
  recipeName?: string;
};

export type ShippingMode = 'Manual' | 'DistanceBased';

export type Order = {
  id: string;
  customerId: string;
  customerName: string;
  orderDate: string;
  totalAmount: number;
  taxableAmount?: number;
  taxType?: 'INTRA' | 'INTER';
  sellerState?: string;
  customerState?: string;
  shippingAmount?: number;
  totalGstAmount?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  hasDistanceBasedShipping?: boolean;
  products: {
    productId: string;
    quantity: number;
    appliedGstRate?: number;
    appliedHsn?: string;
  }[];
  paymentStatus: 'Paid' | 'Pending' | 'Failed';
  deliveryStatus: 'New Order' | 'Order Confirmed' | 'Sent for Production' | 'Order On Hold' | 'Order Rejected' | 'Pending' | 'Confirmed' | 'Preparing' | 'Packed' | 'Shipped' | 'Delivered' | 'New Order for Production' | 'Production Started' | 'Production Ongoing' | 'Production Complete' | 'Product Packaging Complete' | 'Product Ready' | 'Ready for Dispatch' | 'Dispatched' | 'Expected Arrival Date';
  statusReason?: string;
  history?: OrderHistoryItem[];
  shippingStatus?: 'Order Received' | 'Production in Progress' | 'Ready for Dispatch' | 'Dispatched' | 'Delivered' | 'Cancelled' | 'On Hold';
  dispatchDetails?: {
    description: string;
    courierName: string;
    trackingNumber: string;
    dispatchDate: string;
    expectedDeliveryDate?: string;
    updatedBy: string;
    updatedAt: string;
  };
};

export type QuotationItem = {
  productId: string;
  productName: string;
  quantity: number;
  pricePerUnit: number;
  total: number;
};

export type Quotation = {
  id: string;
  customerId: string;
  customerName: string;
  date: string;
  expiryDate: string;
  totalAmount: number;
  status: 'Draft' | 'Sent' | 'Accepted' | 'Expired' | 'Converted to Order';
  items: QuotationItem[];
  notes?: string;
  terms?: string;
};

export type ProductDimensions = {
  unit: 'mm' | 'cm' | 'inch';
  length?: number;
  width?: number;
  height?: number;
  diameter?: number;
  sideLength?: number;
  base?: number;
  radius?: number;
  custom1?: number;
  custom2?: number;
  custom3?: number;
  customLabel1?: string;
  customLabel2?: string;
  customLabel3?: string;
  additionalDescription?: string;
};

export type SurfacePatternParams = {
  length?: number;
  width?: number;
  depth?: number;
  scale?: number;
  repeatX?: number;
  repeatY?: number;
  spacing?: number;
  offsetX?: number;
  offsetY?: number;
  rotation?: number;
};

export type ProductTexture = {
  id: string;
  name: string;
  category: string;
  description: string;
  color: number;
  roughness: number;
  metalness: number;
  normalType?: 'Smooth' | 'Velvet' | 'Hammered' | 'Ridged' | 'Dusted' | 'Cracked' | 'Bubbles' | 'Rippled';
  glossLevel?: 'Glossy' | 'Satin' | 'Matte' | 'Semi-Matte';
};

export type SurfacePattern = 
  | 'None' 
  | 'Molded Chocolate Grid Texture' 
  | 'Rippled Surface' 
  | 'Wavy Surface' 
  | 'Ribbed Surface' 
  | 'Striped Surface'
  | 'Crosshatch Surface'
  | 'Polka Dot Surface'
  | 'Granular Surface'
  | 'Embossed Surface' 
  | 'Debossed Surface';

export type SurfacePatternParamsType = {
  length: number;
  width: number;
  depth: number;
  scale: number;
  repeatX: number;
  repeatY: number;
  spacing: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
};

export type SegmentType = 'Square' | 'Rectangular' | 'Rounded' | 'Modular' | 'Premium';

export type Product = {
  id: string;
  name: string;
  flavor: string;
  description?: string;
  weight?: string;
  dimensions?: string;
  productDimensions?: ProductDimensions;
  surfacePatternParams?: SurfacePatternParams;
  productShape?: 'Square' | 'Rectangular' | 'Spherical' | 'Half Spherical' | 'Circular' | 'Cylindrical' | 'Oval' | 'Heart' | 'Triangular' | 'Conical' | 'Irregular' | 'Other' | 'Bar' | 'Dome';
  productSkin?: 'Dark' | 'Milk' | 'White' | 'Rose' | 'Gold';
  productTexture?: string;
  textureId?: string;
  textureName?: string;
  textureCategory?: string;
  surfacePattern?: SurfacePattern;
  segmentType?: SegmentType;
  price: number;
  wholesalePrice: number;
  discountPercent: number;
  gstRate?: number;
  hsnCode?: string;
  shippingCost?: number;
  shippingMode?: ShippingMode;
  availabilityStatus: 'In Stock' | 'Out of Stock';
  imageUrls: string[];
  mainImage?: string;
  subImages?: string[];
  imageHint: string;
  sku?: string;
  recipeUsed?: string;
  productionDate?: string;
  packagingDate?: string;
  quantityProduced?: number;
  unitOfMeasurement?: string;
  manufacturingCost?: number;
  expiryDate?: string;
  productionStatus?: string;
  originalOrderId?: string;
  isArchived?: boolean;
  deletedAt?: string;
  showOnSweetDelights?: boolean;
  isCustomizable?: boolean;
};

export type ProductGallery = {
  id: string;
  productId: string;
  productName: string;
  mainImage: string;
  subImages: string[];
  createdAt: string;
};

export type InventoryItem = {
  id: string;
  name: string;
  category: 'Raw Materials' | 'Packaging Materials' | 'Finished Products';
  stockLevel: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
};

export type Vendor = {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  categories: string[];
  status: 'Active' | 'Inactive';
  createdAt: string;
  updatedAt: string;
};

export type PurchaseItem = {
  ingredientId: string;
  name: string;
  quantity: number;
  unit: string;
  price: number;
};

export type MaterialPurchase = {
  id: string;
  purchaseDate: string;
  vendorId: string;
  vendorName: string;
  invoiceNumber: string;
  totalAmount: number;
  status: 'Ordered' | 'Received' | 'Cancelled';
  items: PurchaseItem[];
  createdAt: string;
  updatedAt: string;
};

export type SalesData = {
  month: string;
  sales: number;
};

export type TopProductData = {
  name: string;
  sales: number;
};

export type PerformanceDataPoint = {
  month: string;
  previousMonthName: string;
  currentMonthName: string;
  previousSales: number;
  currentSales: number;
  previousRevenue: number;
  currentRevenue: number;
  previousOrders: number;
  currentOrders: number;
  previousCustomers: number;
  currentCustomers: number;
};

export type CostingSnapshot = {
  ingredientPrices: Record<string, { purchasePrice: number; purchaseQuantity: number; purchaseUnit: string }>;
  packagingCosts: {
    primary?: number;
    secondary?: number;
    label?: number;
    box?: number;
    other?: number;
  };
  labourRate: number;
  labourType: 'Hour' | 'Batch' | 'Unit';
  overheadRate: number;
  overheadType: 'Fixed' | 'Percentage';
  wastagePercent: number;
};

export type Costing = {
  id: string;
  productId: string;
  productName: string;
  productCode?: string;
  recipeId?: string;
  recipeName?: string;
  recipeVersion?: string;
  version: string;
  date: string;
  status: 'Draft' | 'Calculated' | 'Reviewed' | 'Approved' | 'Archived';
  
  snapshot: CostingSnapshot;
  
  labourHours: number;
  numWorkers: number;
  productionYield: number;
  
  results: {
    rawMaterialCost: number;
    wastageAmount: number;
    adjustedRawMaterialCost: number;
    totalPackagingCost: number;
    totalLabourCost: number;
    totalOverheadCost: number;
    basicManufacturingCost: number;
    costPerUnit: number;
    costPer100g: number;
  };
  
  pricing?: {
    desiredProfitPercent: number;
    distributorMarginPercent: number;
    suggestedRetailPrice: number;
  };
  
  notes?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type Facility = {
  id: string;
  title: string;
  caption: string;
  description: string;
  imageUrl: string;
  order: number;
  isActive: boolean;
  showOnHomepage: boolean;
  createdAt: string;
  updatedAt: string;
};

export type FacilitiesPageSettings = {
  eyebrowText: string;
  title: string;
  subtitle: string;
  description: string;
  heroImageUrl: string;
  homepageTitle: string;
  homepageSubtitle: string;
  homepageDescription: string;
  homepageButtonText: string;
  homepageButtonEnabled: boolean;
  bottomStatement: string;
  bottomDescription: string;
  logoUrl?: string;
};

export type DirectorSettings = {
  enabled: boolean;
  name: string;
  designation?: string;
  message: string;
  photoUrl: string;
  signatureUrl?: string;
  updatedAt: string;
};

export type ChocolatierSettings = {
  name: string;
  designation: string;
  description: string;
  quote?: string;
  imageUrl: string;
  isVisible: boolean;
  updatedAt: string;
};

export type OccasionMessage = {
  id: string;
  title: string;
  date: string;
  message: string;
  imageUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
