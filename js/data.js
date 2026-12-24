// Pakistan Rise - Data Layer (localStorage-backed)
// Provides persistent storage, seed data, and CRUD helpers.

const DB_KEY = 'pakistan_rise_db_v1';

const Seed = (() => {
  const now = Date.now();
  const day = 86400000;
  return {
    users: [
      {
        id: 'u_admin',
        name: 'Pakistan Rise Admin',
        email: 'admin@pakistanrise.pk',
        password: 'Admin@123',
        roles: ['admin'],
        location: 'Islamabad',
        bio: 'Platform administrator.',
        phone: '0300-0000000',
        createdAt: now - day * 30
      },
      {
        id: 'u_inv1',
        name: 'Ahmed Raza',
        email: 'ahmed.raza@example.com',
        password: 'Pass@123',
        roles: ['investor'],
        location: 'Lahore',
        bio: 'Investor focused on supporting Pakistani SMEs and ethical businesses.',
        phone: '0321-4567890',
        createdAt: now - day * 20
      },
      {
        id: 'u_ent1',
        name: 'Sana Malik',
        email: 'sana.malik@example.com',
        password: 'Pass@123',
        roles: ['entrepreneur'],
        location: 'Karachi',
        bio: 'Founder of a sustainable packaging startup serving local businesses.',
        phone: '0333-1122334',
        createdAt: now - day * 18
      },
      {
        id: 'u_ent2',
        name: 'Bilal Hussain',
        email: 'bilal.hussain@example.com',
        password: 'Pass@123',
        roles: ['entrepreneur'],
        location: 'Faisalabad',
        bio: 'Textile entrepreneur building a direct-to-customer brand for local weavers.',
        phone: '0302-9988776',
        createdAt: now - day * 15
      },
      {
        id: 'u_sell1',
        name: 'Hira Saeed',
        email: 'hira.saeed@example.com',
        password: 'Pass@123',
        roles: ['seller'],
        location: 'Multan',
        bio: 'Artisan making handcrafted home decor inspired by Pakistani culture.',
        phone: '0315-6677889',
        createdAt: now - day * 14
      },
      {
        id: 'u_cook1',
        name: 'Mrs. Farzana Begum',
        email: 'farzana.begum@example.com',
        password: 'Pass@123',
        roles: ['cook'],
        location: 'Gulshan-e-Iqbal, Karachi',
        neighbourhood: 'Gulshan-e-Iqbal',
        city: 'Karachi',
        bio: 'Home cook specialising in traditional Karachi flavours. Fresh food made daily with care.',
        phone: '0345-2211334',
        createdAt: now - day * 12
      },
      {
        id: 'u_cook2',
        name: 'Amna Tariq',
        email: 'amna.tariq@example.com',
        password: 'Pass@123',
        roles: ['cook'],
        location: 'Model Town, Lahore',
        neighbourhood: 'Model Town',
        city: 'Lahore',
        bio: 'Passionate about homemade Punjabi food and healthy lunch boxes.',
        phone: '0301-7788990',
        createdAt: now - day * 10
      },
      {
        id: 'u_skill1',
        name: 'Usman Ali',
        email: 'usman.ali@example.com',
        password: 'Pass@123',
        roles: ['freelancer'],
        location: 'Islamabad',
        bio: 'Web developer helping Pakistani businesses go digital.',
        phone: '0334-5566778',
        skills: ['Web Development', 'WordPress', 'JavaScript'],
        createdAt: now - day * 9
      },
      {
        id: 'u_skill2',
        name: 'Ayesha Noor',
        email: 'ayesha.noor@example.com',
        password: 'Pass@123',
        roles: ['freelancer'],
        location: 'Rawalpindi',
        bio: 'Graphic designer and branding specialist for small businesses.',
        phone: '0322-4433221',
        skills: ['Graphic Design', 'Branding', 'Social Media'],
        createdAt: now - day * 8
      },
      {
        id: 'u_buyer1',
        name: 'Hamza Khan',
        email: 'hamza.khan@example.com',
        password: 'Pass@123',
        roles: ['buyer'],
        location: 'Peshawar',
        bio: 'Supports local Pakistani businesses.',
        phone: '0311-8899001',
        createdAt: now - day * 7
      }
    ],

    businesses: [
      {
        id: 'b1',
        ownerId: 'u_ent1',
        ownerName: 'Sana Malik',
        name: 'GreenPak Packaging',
        category: 'Sustainable Products',
        location: 'Karachi',
        description: 'Eco-friendly packaging made from recycled materials for Pakistani retailers and food businesses. We help small brands reduce plastic use while keeping costs manageable.',
        idea: 'Scale production of biodegradable packaging and supply 200 local shops in Karachi within 12 months.',
        investmentNeeded: 1500000,
        raised: 450000,
        useOfFunds: 'Machinery purchase (60%), raw materials (25%), delivery setup (15%).',
        image: 'https://images.unsplash.com/photo-1605000797499-95a51c5269ae?w=1200&q=80&auto=format&fit=crop',
        status: 'active',
        createdAt: now - day * 12
      },
      {
        id: 'b2',
        ownerId: 'u_ent2',
        ownerName: 'Bilal Hussain',
        name: 'Loom & Thread Co.',
        category: 'Textile & Handicrafts',
        location: 'Faisalabad',
        description: 'A community-based textile initiative connecting local weavers directly with urban customers. We produce quality handwoven fabrics and home textiles.',
        idea: 'Launch an online-ready product line and provide stable income to 15 local weaving families.',
        investmentNeeded: 900000,
        raised: 300000,
        useOfFunds: 'Loom upgrades (40%), raw cotton and dyes (35%), branding and packaging (25%).',
        image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1200&q=80&auto=format&fit=crop',
        status: 'active',
        createdAt: now - day * 10
      },
      {
        id: 'b3',
        ownerId: 'u_ent1',
        ownerName: 'Sana Malik',
        name: 'AgriSmart Karachi',
        category: 'Agri-Tech',
        location: 'Karachi',
        description: 'A startup idea helping small urban farmers and kitchen-garden sellers track orders and reduce waste through a simple mobile-first system.',
        idea: 'Build a pilot with 50 home growers and connect them to neighbourhood buyers.',
        investmentNeeded: 600000,
        raised: 75000,
        useOfFunds: 'App development (50%), pilot operations (30%), community training (20%).',
        image: 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?w=1200&q=80&auto=format&fit=crop',
        status: 'active',
        createdAt: now - day * 6
      },
      {
        id: 'b4',
        ownerId: 'u_ent2',
        ownerName: 'Bilal Hussain',
        name: 'Chai Corner Express',
        category: 'Food & Beverage',
        location: 'Lahore',
        description: 'A small tea-and-snacks kiosk concept focused on clean service, fair prices, and local employment for young people.',
        idea: 'Open two kiosks near university areas with a consistent quality model.',
        investmentNeeded: 400000,
        raised: 120000,
        useOfFunds: 'Kiosk setup (55%), initial inventory (25%), permits and branding (20%).',
        image: 'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?w=1200&q=80&auto=format&fit=crop',
        status: 'active',
        createdAt: now - day * 4
      }
    ],
    products: [
      {
        id: 'p1',
        sellerId: 'u_sell1',
        sellerName: 'Hira Saeed',
        name: 'Hand-Painted Truck Art Tray',
        category: 'Home Decor',
        price: 2800,
        location: 'Multan',
        description: 'Wooden serving tray hand-painted with traditional Pakistani truck art motifs. A bright, cultural piece for your home.',
        image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=1200&q=80&auto=format&fit=crop',
        stock: 12,
        rating: 4.8,
        reviewsCount: 24,
        createdAt: now - day * 11
      },
      {
        id: 'p2',
        sellerId: 'u_sell1',
        sellerName: 'Hira Saeed',
        name: 'Ajrak Cushion Cover Set (2 pcs)',
        category: 'Home Decor',
        price: 2200,
        location: 'Multan',
        description: 'Premium cushion covers inspired by Sindhi Ajrak patterns. Adds a warm Pakistani touch to any living room.',
        image: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=1200&q=80&auto=format&fit=crop',
        stock: 20,
        rating: 4.7,
        reviewsCount: 18,
        createdAt: now - day * 9
      },
      {
        id: 'p3',
        sellerId: 'u_ent2',
        sellerName: 'Bilal Hussain',
        name: 'Handwoven Cotton Shawl',
        category: 'Clothing',
        price: 3500,
        location: 'Faisalabad',
        description: 'Soft handwoven cotton shawl made by local weavers. Comfortable, durable, and crafted with care.',
        image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1200&q=80&auto=format&fit=crop',
        stock: 15,
        rating: 4.9,
        reviewsCount: 31,
        createdAt: now - day * 8
      },
      {
        id: 'p4',
        sellerId: 'u_sell1',
        sellerName: 'Hira Saeed',
        name: 'Blue Pottery Vase',
        category: 'Handicrafts',
        price: 4200,
        location: 'Multan',
        description: 'Multani blue pottery vase, handcrafted by local artisans. Each piece has unique character.',
        image: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?w=1200&q=80&auto=format&fit=crop',
        stock: 8,
        rating: 4.9,
        reviewsCount: 12,
        createdAt: now - day * 7
      },
      {
        id: 'p5',
        sellerId: 'u_ent1',
        sellerName: 'Sana Malik',
        name: 'Eco-Friendly Lunch Box',
        category: 'Sustainable Products',
        price: 1600,
        location: 'Karachi',
        description: 'Reusable lunch box made from sustainable materials. Ideal for students and office workers.',
        image: 'https://images.unsplash.com/photo-1605000797499-95a51c5269ae?w=1200&q=80&auto=format&fit=crop',
        stock: 30,
        rating: 4.6,
        reviewsCount: 9,
        createdAt: now - day * 5
      },
      {
        id: 'p6',
        sellerId: 'u_sell1',
        sellerName: 'Hira Saeed',
        name: 'Leather Khussa (Handmade)',
        category: 'Footwear',
        price: 3200,
        location: 'Multan',
        description: 'Traditional handmade khussa with comfortable padding. Made by skilled local craftsmen.',
        image: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?w=1200&q=80&auto=format&fit=crop',
        stock: 10,
        rating: 4.5,
        reviewsCount: 15,
        createdAt: now - day * 3
      }
    ],

    cooks: [
      {
        id: 'c1',
        userId: 'u_cook1',
        name: 'Mrs. Farzana Begum',
        kitchenName: "Farzana's Home Kitchen",
        neighbourhood: 'Gulshan-e-Iqbal',
        city: 'Karachi',
        specialty: 'Traditional Karachi Cuisine',
        bio: 'Cooking fresh homemade food for my neighbours for over 10 years. Known for biryani and kebabs.',
        image: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=1200&q=80&auto=format&fit=crop',
        rating: 4.9,
        reviewsCount: 42,
        pickupAvailable: true,
        deliveryAvailable: true,
        deliveryNote: 'Delivery available within Gulshan-e-Iqbal and nearby areas. Pickup details shared after order confirmation.',
        createdAt: now - day * 12
      },
      {
        id: 'c2',
        userId: 'u_cook2',
        name: 'Amna Tariq',
        kitchenName: "Amna's Punjabi Kitchen",
        neighbourhood: 'Model Town',
        city: 'Lahore',
        specialty: 'Punjabi Home Food',
        bio: 'Healthy, homestyle Punjabi meals prepared with fresh ingredients. Perfect for students and office lunches.',
        image: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=1200&q=80&auto=format&fit=crop',
        rating: 4.8,
        reviewsCount: 27,
        pickupAvailable: true,
        deliveryAvailable: false,
        deliveryNote: 'Pickup available in Model Town. Exact pickup point shared privately after order confirmation.',
        createdAt: now - day * 10
      }
    ],

    foodItems: [
      {
        id: 'f1',
        cookId: 'c1',
        cookUserId: 'u_cook1',
        cookName: "Farzana's Home Kitchen",
        neighbourhood: 'Gulshan-e-Iqbal',
        city: 'Karachi',
        name: 'Chicken Biryani (Single)',
        category: 'Rice',
        price: 450,
        description: 'Aromatic Karachi-style chicken biryani with raita. Freshly prepared.',
        image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=1200&q=80&auto=format&fit=crop',
        available: true,
        rating: 4.9,
        reviewsCount: 30,
        createdAt: now - day * 10
      },
      {
        id: 'f2',
        cookId: 'c1',
        cookUserId: 'u_cook1',
        cookName: "Farzana's Home Kitchen",
        neighbourhood: 'Gulshan-e-Iqbal',
        city: 'Karachi',
        name: 'Seekh Kabab (4 pcs)',
        category: 'BBQ',
        price: 380,
        description: 'Juicy homemade seekh kababs served with chutney and salad.',
        image: 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?w=1200&q=80&auto=format&fit=crop',
        available: true,
        rating: 4.8,
        reviewsCount: 18,
        createdAt: now - day * 9
      },
      {
        id: 'f3',
        cookId: 'c1',
        cookUserId: 'u_cook1',
        cookName: "Farzana's Home Kitchen",
        neighbourhood: 'Gulshan-e-Iqbal',
        city: 'Karachi',
        name: 'Kheer (Dessert Bowl)',
        category: 'Dessert',
        price: 220,
        description: 'Creamy homemade kheer topped with nuts.',
        image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=1200&q=80&auto=format&fit=crop',
        available: true,
        rating: 4.9,
        reviewsCount: 14,
        createdAt: now - day * 8
      },
      {
        id: 'f4',
        cookId: 'c2',
        cookUserId: 'u_cook2',
        cookName: "Amna's Punjabi Kitchen",
        neighbourhood: 'Model Town',
        city: 'Lahore',
        name: 'Daal Chawal Plate',
        category: 'Home Meal',
        price: 300,
        description: 'Comforting homestyle daal with fresh rice, salad, and pickle.',
        image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=1200&q=80&auto=format&fit=crop',
        available: true,
        rating: 4.7,
        reviewsCount: 16,
        createdAt: now - day * 7
      },
      {
        id: 'f5',
        cookId: 'c2',
        cookUserId: 'u_cook2',
        cookName: "Amna's Punjabi Kitchen",
        neighbourhood: 'Model Town',
        city: 'Lahore',
        name: 'Chicken Karahi (Half)',
        category: 'Curry',
        price: 850,
        description: 'Fresh tomato-based chicken karahi, made to order. Serves 2.',
        image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=1200&q=80&auto=format&fit=crop',
        available: true,
        rating: 4.8,
        reviewsCount: 21,
        createdAt: now - day * 6
      },
      {
        id: 'f6',
        cookId: 'c2',
        cookUserId: 'u_cook2',
        cookName: "Amna's Punjabi Kitchen",
        neighbourhood: 'Model Town',
        city: 'Lahore',
        name: 'Paratha Roll',
        category: 'Snacks',
        price: 280,
        description: 'Crispy paratha roll with chicken, chutney, and onions.',
        image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=1200&q=80&auto=format&fit=crop',
        available: false,
        rating: 4.6,
        reviewsCount: 11,
        createdAt: now - day * 5
      }
    ],
    services: [
      {
        id: 's1',
        sellerId: 'u_skill1',
        sellerName: 'Usman Ali',
        title: 'Professional Business Website (5 Pages)',
        category: 'Web Development',
        price: 25000,
        deliveryTime: '7 days',
        location: 'Islamabad',
        description: 'I will build a clean, responsive 5-page website for your business using modern web technologies. Includes contact form and mobile-friendly design.',
        image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&q=80&auto=format&fit=crop',
        rating: 4.9,
        reviewsCount: 19,
        skills: ['HTML', 'CSS', 'JavaScript', 'React'],
        createdAt: now - day * 11
      },
      {
        id: 's2',
        sellerId: 'u_skill2',
        sellerName: 'Ayesha Noor',
        title: 'Logo and Brand Identity Pack',
        category: 'Graphic Design',
        price: 8000,
        deliveryTime: '3 days',
        location: 'Rawalpindi',
        description: 'Professional logo with color palette, typography guide, and social media profile kit for your Pakistani brand.',
        image: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?w=1200&q=80&auto=format&fit=crop',
        rating: 5.0,
        reviewsCount: 34,
        skills: ['Logo Design', 'Branding', 'Illustrator'],
        createdAt: now - day * 10
      },
      {
        id: 's3',
        sellerId: 'u_skill1',
        sellerName: 'Usman Ali',
        title: 'WordPress Store Setup',
        category: 'Web Development',
        price: 18000,
        deliveryTime: '5 days',
        location: 'Islamabad',
        description: 'Complete WordPress/WooCommerce store setup with product pages, basic SEO, and training for your team.',
        image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1200&q=80&auto=format&fit=crop',
        rating: 4.7,
        reviewsCount: 11,
        skills: ['WordPress', 'WooCommerce', 'SEO'],
        createdAt: now - day * 8
      },
      {
        id: 's4',
        sellerId: 'u_skill2',
        sellerName: 'Ayesha Noor',
        title: 'Social Media Post Designs (15 posts)',
        category: 'Digital Marketing',
        price: 6000,
        deliveryTime: '4 days',
        location: 'Rawalpindi',
        description: 'Eye-catching social media designs tailored for Pakistani audiences. Includes captions suggestions and editable files.',
        image: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=1200&q=80&auto=format&fit=crop',
        rating: 4.8,
        reviewsCount: 22,
        skills: ['Social Media', 'Canva', 'Photoshop'],
        createdAt: now - day * 6
      },
      {
        id: 's5',
        sellerId: 'u_skill1',
        sellerName: 'Usman Ali',
        title: 'Bug Fix and Website Speed Optimization',
        category: 'Web Development',
        price: 5000,
        deliveryTime: '2 days',
        location: 'Islamabad',
        description: 'I will fix frontend bugs and improve your website loading speed for better user experience.',
        image: 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=1200&q=80&auto=format&fit=crop',
        rating: 4.8,
        reviewsCount: 15,
        skills: ['Debugging', 'Performance', 'JavaScript'],
        createdAt: now - day * 4
      },
      {
        id: 's6',
        sellerId: 'u_skill2',
        sellerName: 'Ayesha Noor',
        title: 'Product Photography Editing (20 images)',
        category: 'Photography',
        price: 4500,
        deliveryTime: '2 days',
        location: 'Rawalpindi',
        description: 'Clean background removal and color correction for your marketplace product photos.',
        image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=1200&q=80&auto=format&fit=crop',
        rating: 4.9,
        reviewsCount: 13,
        skills: ['Photo Editing', 'Retouching', 'Lightroom'],
        createdAt: now - day * 2
      }
    ],

    investmentInterests: [
      { id: 'ii1', businessId: 'b1', investorId: 'u_inv1', investorName: 'Ahmed Raza', message: 'I am interested in learning more about your production capacity and timeline.', createdAt: now - day * 3, status: 'new' }
    ],
    orders: [],
    foodOrders: [],
    serviceRequests: [],
    reviews: [
      { id: 'r1', type: 'product', targetId: 'p1', userId: 'u_buyer1', userName: 'Hamza Khan', rating: 5, comment: 'Beautiful quality and exactly as shown. Proud to support a local artisan.', createdAt: now - day * 5 },
      { id: 'r2', type: 'food', targetId: 'f1', userId: 'u_buyer1', userName: 'Hamza Khan', rating: 5, comment: 'Amazing biryani, fresh and full of flavour.', createdAt: now - day * 4 },
      { id: 'r3', type: 'service', targetId: 's1', userId: 'u_ent1', userName: 'Sana Malik', rating: 5, comment: 'Very professional work and delivered on time.', createdAt: now - day * 6 }
    ],
    cart: [],
    messages: [],
    reports: []
  };
})();

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      localStorage.setItem(DB_KEY, JSON.stringify(Seed));
      return JSON.parse(JSON.stringify(Seed));
    }
    const parsed = JSON.parse(raw);
    // Basic shape guard
    if (!parsed.users || !parsed.products) throw new Error('bad db');
    return parsed;
  } catch (e) {
    localStorage.setItem(DB_KEY, JSON.stringify(Seed));
    return JSON.parse(JSON.stringify(Seed));
  }
}

function saveDB(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function uid(prefix) {
  return prefix + '_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

const DB = {
  get() { return loadDB(); },
  save(db) { saveDB(db); },

  reset() {
    localStorage.removeItem(DB_KEY);
    localStorage.removeItem('pakistan_rise_session');
    return loadDB();
  },

  collection(name) {
    const db = loadDB();
    return db[name] || [];
  },

  getById(name, id) {
    return this.collection(name).find(x => x.id === id) || null;
  },

  insert(name, item) {
    const db = loadDB();
    if (!db[name]) db[name] = [];
    db[name].unshift(item);
    saveDB(db);
    return item;
  },

  update(name, id, patch) {
    const db = loadDB();
    const list = db[name] || [];
    const idx = list.findIndex(x => x.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...patch };
    db[name] = list;
    saveDB(db);
    return list[idx];
  },

  remove(name, id) {
    const db = loadDB();
    const list = db[name] || [];
    db[name] = list.filter(x => x.id !== id);
    saveDB(db);
    return true;
  }
};
