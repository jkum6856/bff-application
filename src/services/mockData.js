// Mock data for development and testing
const mockCategories = [
  {
    id: "cat-001",
    name: "Fresh Vegetables",
    description: "Farm-fresh seasonal vegetables",
    imageUrl: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300&h=200&fit=crop",
    status: "active",
    createdAt: "2024-01-01T00:00:00Z"
  },
  {
    id: "cat-002", 
    name: "Fruits",
    description: "Sweet and fresh seasonal fruits",
    imageUrl: "https://images.unsplash.com/photo-1619566636858-adf3ef46400b?w=300&h=200&fit=crop",
    status: "active",
    createdAt: "2024-01-01T00:00:00Z"
  },
  {
    id: "cat-003",
    name: "Dairy Products",
    description: "Fresh dairy products from local farms",
    imageUrl: "https://images.unsplash.com/photo-1563636619-e9143da7973b?w=300&h=200&fit=crop",
    status: "active",
    createdAt: "2024-01-01T00:00:00Z"
  },
  {
    id: "cat-004",
    name: "Meat & Poultry",
    description: "Premium quality meat and poultry",
    imageUrl: "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=300&h=200&fit=crop",
    status: "active",
    createdAt: "2024-01-01T00:00:00Z"
  },
  {
    id: "cat-005",
    name: "Bakery",
    description: "Fresh baked goods and bread",
    imageUrl: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300&h=200&fit=crop",
    status: "active",
    createdAt: "2024-01-01T00:00:00Z"
  }
]

const mockProducts = [
  // Fresh Vegetables
  {
    id: "prod-001",
    name: "Organic Carrots",
    description: "Fresh organic carrots, 5lb bag",
    price: 12.99,
    imageUrl: "https://images.unsplash.com/photo-1445282768818-728615cc910a?w=300&h=200&fit=crop",
    categoryId: "cat-001",
    status: "approved",
    stockCount: 25,
    brandName: "Farm Fresh Co.",
    supplierInfo: {
      name: "Green Valley Farms"
    },
    createdAt: "2024-01-01T00:00:00Z"
  },
  {
    id: "prod-002",
    name: "Fresh Lettuce",
    description: "Crisp iceberg lettuce heads",
    price: 8.50,
    imageUrl: "https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=300&h=200&fit=crop",
    categoryId: "cat-001",
    status: "approved",
    stockCount: 30,
    brandName: "GreenLeaf",
    supplierInfo: {
      name: "Valley Fresh Produce"
    },
    createdAt: "2024-01-01T00:00:00Z"
  },
  {
    id: "prod-003",
    name: "Cherry Tomatoes",
    description: "Sweet cherry tomatoes, 2lb container",
    price: 15.75,
    imageUrl: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=300&h=200&fit=crop",
    categoryId: "cat-001",
    status: "approved",
    stockCount: 20,
    brandName: "Sunset Farms",
    supplierInfo: {
      name: "Sunny Acres"
    },
    createdAt: "2024-01-01T00:00:00Z"
  },
  {
    id: "prod-004",
    name: "Bell Peppers Mix",
    description: "Colorful bell peppers mix, 3lb bag",
    price: 18.00,
    imageUrl: "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=300&h=200&fit=crop",
    categoryId: "cat-001",
    status: "approved",
    stockCount: 15,
    brandName: "Rainbow Harvest",
    supplierInfo: {
      name: "Mountain View Farms"
    },
    createdAt: "2024-01-01T00:00:00Z"
  },
  {
    id: "prod-005",
    name: "Fresh Spinach",
    description: "Baby spinach leaves, organic",
    price: 9.25,
    imageUrl: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=300&h=200&fit=crop",
    categoryId: "cat-001",
    status: "approved",
    stockCount: 35,
    brandName: "Leafy Greens Co.",
    supplierInfo: {
      name: "Organic Fields"
    },
    createdAt: "2024-01-01T00:00:00Z"
  },
  {
    id: "prod-006",
    name: "Broccoli Crowns",
    description: "Fresh broccoli crowns, 2lb bag",
    price: 11.50,
    imageUrl: "https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?w=300&h=200&fit=crop",
    categoryId: "cat-001",
    status: "approved",
    stockCount: 22,
    brandName: "Green Choice",
    supplierInfo: {
      name: "Fresh Fields Farm"
    },
    createdAt: "2024-01-01T00:00:00Z"
  },
  
  // Fruits
  {
    id: "prod-007",
    name: "Red Apples",
    description: "Crisp red apples, 3lb bag",
    price: 13.99,
    imageUrl: "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=300&h=200&fit=crop",
    categoryId: "cat-002",
    status: "approved",
    stockCount: 40,
    brandName: "Orchard Fresh",
    supplierInfo: {
      name: "Apple Hill Orchard"
    },
    createdAt: "2024-01-01T00:00:00Z"
  },
  {
    id: "prod-008",
    name: "Bananas",
    description: "Yellow bananas, per bunch",
    price: 7.25,
    imageUrl: "https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=300&h=200&fit=crop",
    categoryId: "cat-002",
    status: "approved",
    stockCount: 50,
    brandName: "Tropical Best",
    supplierInfo: {
      name: "Sunshine Imports"
    },
    createdAt: "2024-01-01T00:00:00Z"
  },
  
  // Dairy Products
  {
    id: "prod-009",
    name: "Whole Milk",
    description: "Fresh whole milk, 1 gallon",
    price: 8.99,
    imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=300&h=200&fit=crop",
    categoryId: "cat-003",
    status: "approved",
    stockCount: 60,
    brandName: "Dairy Fresh",
    supplierInfo: {
      name: "Country Dairy Co."
    },
    createdAt: "2024-01-01T00:00:00Z"
  },
  
  // Meat & Poultry
  {
    id: "prod-010",
    name: "Chicken Breast",
    description: "Boneless chicken breast, 2lb pack",
    price: 24.99,
    imageUrl: "https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=300&h=200&fit=crop",
    categoryId: "cat-004",
    status: "approved",
    stockCount: 18,
    brandName: "Premium Poultry",
    supplierInfo: {
      name: "Farm Fresh Meats"
    },
    createdAt: "2024-01-01T00:00:00Z"
  }
]

module.exports = {
  mockCategories,
  mockProducts
}