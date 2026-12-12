const Product = require("../models/Product");
const Category = require("../models/Category");

// Helper: Generate unique slug
const generateSlug = async (name, excludeId = null) => {
  let baseSlug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  let slug = baseSlug;
  let counter = 1;
  const query = { slug };
  if (excludeId) query._id = { $ne: excludeId };

  while (await Product.findOne(query)) {
    slug = `${baseSlug}-${counter}`;
    counter++;
    query.slug = slug;
  }
  return slug;
};

// Helper: Validate category-specific attributes
const validateCategoryAttributes = (category, attributes) => {
  const cat = category?.toLowerCase();
  const errors = [];

  if (cat === "fashion" && attributes.fashionAttributes) {
    const fa = attributes.fashionAttributes;
    if (fa.gender && !["men", "women", "boys", "girls", "unisex"].includes(fa.gender)) {
      errors.push("Invalid gender for fashion");
    }
    if (fa.fit && !["regular", "slim", "loose", "oversized", "skinny", "straight", "relaxed"].includes(fa.fit)) {
      errors.push("Invalid fit for fashion");
    }
    if (fa.pattern && !["solid", "striped", "floral", "geometric", "abstract", "animal", "plaid", "polka-dot", "other"].includes(fa.pattern)) {
      errors.push("Invalid pattern for fashion");
    }
    if (fa.sleeveType && fa.sleeveType !== "" && !["sleeveless", "short", "long", "three-quarter", "cap", "bell", "raglan", "kimono"].includes(fa.sleeveType)) {
      errors.push("Invalid sleeveType for fashion");
    }
    if (fa.neckType && fa.neckType !== "" && !["crew", "v-neck", "scoop", "boat", "high", "turtleneck", "cowl", "off-shoulder", "halter", "sweetheart"].includes(fa.neckType)) {
      errors.push("Invalid neckType for fashion");
    }
    if (fa.occasion && !["casual", "formal", "party", "work", "sports", "wedding", "festival", "beach", "travel"].includes(fa.occasion)) {
      errors.push("Invalid occasion for fashion");
    }
  }

  if (cat === "shoes" && attributes.shoesAttributes) {
    const sa = attributes.shoesAttributes;
    if (sa.gender && !["men", "women", "boys", "girls", "unisex"].includes(sa.gender)) {
      errors.push("Invalid gender for shoes");
    }
    if (sa.shoeType && sa.shoeType !== "" && !["sneakers", "heels", "sandals", "flats", "boots", "formal", "loafers", "oxfords", "derby", "brogues", "mules", "clogs", "espadrilles"].includes(sa.shoeType)) {
      errors.push("Invalid shoeType for shoes");
    }
    if (sa.material && sa.material !== "" && !["leather", "suede", "canvas", "mesh", "synthetic", "patent", "velvet", "knit", "rubber", "cork"].includes(sa.material)) {
      errors.push("Invalid material for shoes");
    }
    if (sa.soleMaterial && sa.soleMaterial !== "" && !["rubber", "leather", "eva", "tpu", "crepe", "cork", "jute"].includes(sa.soleMaterial)) {
      errors.push("Invalid soleMaterial for shoes");
    }
    if (sa.closureType && sa.closureType !== "" && !["lace-up", "slip-on", "velcro", "zipper", "buckle", "elastic", "boots"].includes(sa.closureType)) {
      errors.push("Invalid closureType for shoes");
    }
    if (sa.heelType && !["flat", "low", "mid", "high", "stiletto", "block", "wedge", "platform", "kitten"].includes(sa.heelType)) {
      errors.push("Invalid heelType for shoes");
    }
    if (sa.occasion && !["casual", "formal", "party", "work", "sports", "wedding", "outdoor", "beach"].includes(sa.occasion)) {
      errors.push("Invalid occasion for shoes");
    }
    if (sa.sizeSystem && !["US", "UK", "EU", "CM"].includes(sa.sizeSystem)) {
      errors.push("Invalid sizeSystem for shoes");
    }
  }

  if ((cat === "beauty" || cat === "makeup & beauty") && attributes.beautyAttributes) {
    const ba = attributes.beautyAttributes;
    if (ba.productType && ba.productType !== "" && !["lipstick", "foundation", "skincare", "eye-makeup", "mascara", "perfume", "beauty-tools", "concealer", "blush", "highlighter", "primer", "setting-spray", "lip-gloss", "lip-liner", "eyeliner", "eyeshadow", "eyebrow", "nail-polish", "face-mask", "cleanser", "toner", "moisturizer", "serum", "sunscreen", "exfoliator", "other"].includes(ba.productType)) {
      errors.push("Invalid productType for beauty");
    }
    if (ba.skinType && ba.skinType !== "" && !["normal", "dry", "oily", "combination", "sensitive", "all", "mature", "acne-prone"].includes(ba.skinType)) {
      errors.push("Invalid skinType for beauty");
    }
    if (ba.skinConcern && ba.skinConcern !== "" && !["aging", "acne", "dark-spots", "dryness", "oil-control", "pores", "redness", "dullness", "texture", "all"].includes(ba.skinConcern)) {
      errors.push("Invalid skinConcern for beauty");
    }
    if (ba.finish && ba.finish !== "" && !["matte", "satin", "glossy", "shimmer", "metallic", "natural", "dewy", "radiant", "velvet", "cream", "powder", "liquid"].includes(ba.finish)) {
      errors.push("Invalid finish for beauty");
    }
    if (ba.suitableFor && !["men", "women", "unisex", "kids"].includes(ba.suitableFor)) {
      errors.push("Invalid suitableFor for beauty");
    }
  }

  return errors;
};

// GET ALL PRODUCTS (ADMIN) - with pagination, search, filters
const getProductsAdmin = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = "",
      category = "",
      subcategory = "",
      brand = "",
      status = "",
      isFeatured = "",
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    const query = {};

    if (search) {
      query.$text = { $search: search };
    }

    if (category) {
      query.category = category;
    }

    if (subcategory) {
      query.subcategory = subcategory;
    }

    if (brand) {
      query.brand = brand;
    }

    if (status) {
      query.status = status;
    } else {
      // Default: exclude archived unless explicitly requested
      query.status = { $ne: "archived" };
    }

    if (isFeatured !== "") {
      query.isFeatured = isFeatured === "true";
    }

    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    const products = await Product.find(query)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Product.countDocuments(query);

    res.status(200).json({
      products,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalProducts: total,
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET ALL PRODUCTS (PUBLIC) - for customer-facing pages
const getProducts = async (req, res) => {
  try {
    const {
      category = "",
      subcategory = "",
      brand = "",
      minPrice = "",
      maxPrice = "",
      search = "",
      sortBy = "createdAt",
      sortOrder = "desc",
      page = 1,
      limit = 50,
      size = "",
      color = "",
      fabric = "",
      shoeType = "",
      productType = "",
      skinType = "",
      shade = "",
      finish = "",
      gender = "",
      minDiscount = "",
    } = req.query;

    const query = { status: "active", isActive: true };

    if (category) query.category = category;
    if (subcategory) query.subcategory = subcategory;
    if (brand) query.brand = brand;

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    if (search) {
      query.$text = { $search: search };
    }

    // Category-specific filters
    if (size) query["variants.size"] = size;
    if (color) query["variants.color"] = color;
    if (fabric) query["fashionAttributes.fabric"] = fabric;
    if (shoeType) query["shoesAttributes.shoeType"] = shoeType;
    if (productType) query["beautyAttributes.productType"] = productType;
    if (skinType) query["beautyAttributes.skinType"] = skinType;
    if (shade) query["beautyAttributes.shade"] = shade;
    if (finish) query["beautyAttributes.finish"] = finish;
    if (gender) {
      query.$or = [
        { "fashionAttributes.gender": gender },
        { "shoesAttributes.gender": gender },
        { "beautyAttributes.suitableFor": gender },
      ];
    }

    if (minDiscount) {
      query.$expr = {
        $gte: [
          { $multiply: [{ $subtract: ["$originalPrice", "$price"] }, { $divide: [100, "$originalPrice"] }] },
          Number(minDiscount)
        ]
      };
    }

    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    const products = await Product.find(query)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select("-variants -sizes -colors -tags -createdBy -updatedBy -fashionAttributes -shoesAttributes -beautyAttributes -metaTitle -metaDescription -createdAt -updatedAt");

    const total = await Product.countDocuments(query);

    // Transform products for customer-facing API
    const transformedProducts = products.map(p => ({
      _id: p._id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      shortDescription: p.shortDescription,
      price: p.price,
      originalPrice: p.originalPrice,
      discountPercentage: p.discountPercentage,
      images: p.images,
      primaryImage: p.primaryImage,
      category: p.category,
      subcategory: p.subcategory,
      brand: p.brand,
      sku: p.sku,
      stock: p.availableStock,
      hasVariants: p.hasVariants,
      variants: p.variants?.filter(v => v.isActive).map(v => ({
        sku: v.sku,
        size: v.size,
        color: v.color,
        shade: v.shade,
        stock: v.stock,
        price: v.price,
        originalPrice: v.originalPrice,
        image: v.image,
      })) || [],
      sizes: p.sizes,
      colors: p.colors,
      tags: p.tags,
      isFeatured: p.isFeatured,
    }));

    res.status(200).json({
      products: transformedProducts,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalProducts: total,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET PRODUCT BY ID (PUBLIC)
const getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate("createdBy", "name email");

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    if (product.status !== "active" || !product.isActive) {
      return res.status(404).json({ error: "Product not available" });
    }

    // Transform for customer-facing API
    const transformed = {
      _id: product._id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      shortDescription: product.shortDescription,
      price: product.price,
      originalPrice: product.originalPrice,
      discountPercentage: product.discountPercentage,
      images: product.images,
      primaryImage: product.primaryImage,
      category: product.category,
      subcategory: product.subcategory,
      brand: product.brand,
      sku: product.sku,
      stock: product.availableStock,
      hasVariants: product.hasVariants,
      variants: product.variants?.filter(v => v.isActive).map(v => ({
        sku: v.sku,
        size: v.size,
        color: v.color,
        shade: v.shade,
        stock: v.stock,
        price: v.price,
        originalPrice: v.originalPrice,
        image: v.image,
        discountPercentage: v.originalPrice && v.originalPrice > v.price
          ? Math.round(((v.originalPrice - v.price) / v.originalPrice) * 100)
          : 0,
      })) || [],
      sizes: product.sizes,
      colors: product.colors,
      tags: product.tags,
      isFeatured: product.isFeatured,
      fashionAttributes: product.fashionAttributes,
      shoesAttributes: product.shoesAttributes,
      beautyAttributes: product.beautyAttributes,
      metaTitle: product.metaTitle,
      metaDescription: product.metaDescription,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };

    res.status(200).json(transformed);
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid product ID" });
    }
    res.status(500).json({ error: err.message });
  }
};

// GET PRODUCT BY SLUG (PUBLIC)
const getProductBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug }).populate("createdBy", "name email");

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    if (product.status !== "active" || !product.isActive) {
      return res.status(404).json({ error: "Product not available" });
    }

    // Same transformation as getProductById
    const transformed = {
      _id: product._id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      shortDescription: product.shortDescription,
      price: product.price,
      originalPrice: product.originalPrice,
      discountPercentage: product.discountPercentage,
      images: product.images,
      primaryImage: product.primaryImage,
      category: product.category,
      subcategory: product.subcategory,
      brand: product.brand,
      sku: product.sku,
      stock: product.availableStock,
      hasVariants: product.hasVariants,
      variants: product.variants?.filter(v => v.isActive).map(v => ({
        sku: v.sku,
        size: v.size,
        color: v.color,
        shade: v.shade,
        stock: v.stock,
        price: v.price,
        originalPrice: v.originalPrice,
        image: v.image,
        discountPercentage: v.originalPrice && v.originalPrice > v.price
          ? Math.round(((v.originalPrice - v.price) / v.originalPrice) * 100)
          : 0,
      })) || [],
      sizes: product.sizes,
      colors: product.colors,
      tags: product.tags,
      isFeatured: product.isFeatured,
      fashionAttributes: product.fashionAttributes,
      shoesAttributes: product.shoesAttributes,
      beautyAttributes: product.beautyAttributes,
      metaTitle: product.metaTitle,
      metaDescription: product.metaDescription,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };

    res.status(200).json(transformed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET PRODUCT BY ID (ADMIN) - includes inactive/archived products
const getProductByIdAdmin = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email");

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.status(200).json(product);
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid product ID" });
    }
    res.status(500).json({ error: err.message });
  }
};

// CREATE PRODUCT (ADMIN)
const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      shortDescription,
      price,
      originalPrice,
      images,
      category,
      subcategory,
      brand,
      sku,
      stock,
      variants,
      sizes,
      colors,
      status,
      isFeatured,
      tags,
      fashionAttributes,
      shoesAttributes,
      beautyAttributes,
      metaTitle,
      metaDescription,
    } = req.body;

    // Validation
    if (!name || !price || !category || !subcategory) {
      return res.status(400).json({ error: "Name, price, category, and subcategory are required" });
    }

    if (price < 0) {
      return res.status(400).json({ error: "Price must be positive" });
    }

    if (originalPrice && originalPrice < price) {
      return res.status(400).json({ error: "Original price cannot be less than selling price" });
    }

    // Validate category exists
    const catExists = await Category.findOne({ slug: category.toLowerCase() });
    if (!catExists) {
      return res.status(400).json({ error: "Invalid category" });
    }

    // Validate subcategory exists under parent category
    const subExists = await Category.findOne({ slug: subcategory.toLowerCase(), parentCategory: catExists._id });
    if (!subExists) {
      return res.status(400).json({ error: "Invalid subcategory for selected category" });
    }

    // Validate images
    const validImages = (images || []).filter(img => img && img.trim() !== "");
    if (validImages.length === 0 && (!variants || variants.length === 0)) {
      return res.status(400).json({ error: "At least one image is required" });
    }

    // Validate variants
    if (variants && variants.length > 0) {
      const variantSkus = new Set();
      for (const variant of variants) {
        if (variant.sku && variantSkus.has(variant.sku)) {
          return res.status(400).json({ error: `Duplicate variant SKU: ${variant.sku}` });
        }
        if (variant.sku) variantSkus.add(variant.sku);
        if (variant.stock < 0) {
          return res.status(400).json({ error: "Variant stock cannot be negative" });
        }
        if (variant.originalPrice && variant.originalPrice < (variant.price || 0)) {
          return res.status(400).json({ error: "Variant original price cannot be less than selling price" });
        }
      }
    }

    // Validate category-specific attributes
    const attrErrors = validateCategoryAttributes(category, {
      fashionAttributes,
      shoesAttributes,
      beautyAttributes,
    });
    if (attrErrors.length > 0) {
      return res.status(400).json({ error: attrErrors.join(", ") });
    }

    // Generate slug
    const slug = await generateSlug(name);

    // Prepare product data
    const productData = {
      name,
      slug,
      description: description || "",
      shortDescription: shortDescription || "",
      price: Number(price),
      originalPrice: originalPrice ? Number(originalPrice) : 0,
      images: validImages,
      primaryImage: validImages[0] || "",
      category: catExists.slug,
      subcategory: subExists.slug,
      brand,
      sku,
      stock: stock || 0,
      variants: variants || [],
      sizes: sizes || [],
      colors: colors || [],
      status: status || "draft",
      isFeatured: isFeatured || false,
      tags: tags || [],
      fashionAttributes: catExists.slug === "fashion" ? fashionAttributes : undefined,
      shoesAttributes: catExists.slug === "shoes" ? shoesAttributes : undefined,
      beautyAttributes: (catExists.slug === "beauty" || catExists.slug === "makeup & beauty") ? beautyAttributes : undefined,
      metaTitle,
      metaDescription,
      createdBy: req.user.id,
    };

    // Set publishedAt if status is active
    if (productData.status === "active") {
      productData.publishedAt = new Date();
    }

    const product = await Product.create(productData);

    res.status(201).json({
      message: "Product created successfully",
      product,
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: Object.values(err.errors).map(e => e.message).join(", ") });
    }
    if (err.code === 11000) {
      return res.status(400).json({ error: "Product with this name/SKU already exists" });
    }
    res.status(500).json({ error: err.message });
  }
};

// UPDATE PRODUCT (ADMIN)
const updateProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      shortDescription,
      price,
      originalPrice,
      images,
      category,
      subcategory,
      brand,
      sku,
      stock,
      variants,
      sizes,
      colors,
      status,
      isFeatured,
      tags,
      fashionAttributes,
      shoesAttributes,
      beautyAttributes,
      metaTitle,
      metaDescription,
    } = req.body;

    const updateData = {};

    if (name) {
      updateData.name = name;
      updateData.slug = await generateSlug(name, req.params.id);
    }
    if (description !== undefined) updateData.description = description;
    if (shortDescription !== undefined) updateData.shortDescription = shortDescription;
    if (price !== undefined) {
      if (price < 0) return res.status(400).json({ error: "Price must be positive" });
      updateData.price = Number(price);
    }
    if (originalPrice !== undefined) {
      const currentPrice = originalPrice !== undefined ? Number(originalPrice) : 
        (await Product.findById(req.params.id)).price;
      if (originalPrice !== 0 && originalPrice < currentPrice) {
        return res.status(400).json({ error: "Original price cannot be less than selling price" });
      }
      updateData.originalPrice = originalPrice ? Number(originalPrice) : 0;
    }
    if (images) {
      const validImages = images.filter(img => img && img.trim() !== "");
      updateData.images = validImages;
      if (validImages.length > 0) updateData.primaryImage = validImages[0];
    }
    if (category) {
      const catExists = await Category.findOne({ slug: category.toLowerCase() });
      if (!catExists) return res.status(400).json({ error: "Invalid category" });
      updateData.category = catExists.slug;
      
      // If category changed, validate subcategory
      if (subcategory) {
        const subExists = await Category.findOne({ slug: subcategory.toLowerCase(), parentCategory: catExists._id });
        if (!subExists) return res.status(400).json({ error: "Invalid subcategory for selected category" });
        updateData.subcategory = subExists.slug;
      }
    }
    if (subcategory && !category) {
      // Category not changing, just validate subcategory exists under current category
      const product = await Product.findById(req.params.id);
      const catExists = await Category.findOne({ slug: product.category });
      if (catExists) {
        const subExists = await Category.findOne({ slug: subcategory.toLowerCase(), parentCategory: catExists._id });
        if (!subExists) return res.status(400).json({ error: "Invalid subcategory for selected category" });
        updateData.subcategory = subExists.slug;
      }
    }
    if (brand !== undefined) updateData.brand = brand;
    if (sku !== undefined) updateData.sku = sku;
    if (stock !== undefined) updateData.stock = stock;
    if (variants) {
      // Validate variants
      const variantSkus = new Set();
      for (const variant of variants) {
        if (variant.sku && variantSkus.has(variant.sku)) {
          return res.status(400).json({ error: `Duplicate variant SKU: ${variant.sku}` });
        }
        if (variant.sku) variantSkus.add(variant.sku);
        if (variant.stock < 0) {
          return res.status(400).json({ error: "Variant stock cannot be negative" });
        }
        if (variant.originalPrice && variant.originalPrice < (variant.price || 0)) {
          return res.status(400).json({ error: "Variant original price cannot be less than selling price" });
        }
      }
      updateData.variants = variants;
    }
    if (sizes) updateData.sizes = sizes;
    if (colors) updateData.colors = colors;
    if (status !== undefined) {
      const validStatuses = ["draft", "active", "archived"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }
      updateData.status = status;
      if (status === "active") updateData.publishedAt = new Date();
      if (status === "archived") updateData.archivedAt = new Date();
    }
    if (isFeatured !== undefined) updateData.isFeatured = isFeatured;
    if (tags) updateData.tags = tags;

    // Validate category-specific attributes
    const cat = updateData.category || (await Product.findById(req.params.id)).category;
    const attrErrors = validateCategoryAttributes(cat, {
      fashionAttributes,
      shoesAttributes,
      beautyAttributes,
    });
    if (attrErrors.length > 0) {
      return res.status(400).json({ error: attrErrors.join(", ") });
    }

    // Only set relevant attributes based on category
    const catSlug = updateData.category || (await Product.findById(req.params.id)).category;
    if (catSlug === "fashion") {
      if (fashionAttributes !== undefined) updateData.fashionAttributes = fashionAttributes;
      updateData.shoesAttributes = undefined;
      updateData.beautyAttributes = undefined;
    } else if (catSlug === "shoes") {
      if (shoesAttributes !== undefined) updateData.shoesAttributes = shoesAttributes;
      updateData.fashionAttributes = undefined;
      updateData.beautyAttributes = undefined;
    } else if (catSlug === "beauty" || catSlug === "makeup & beauty") {
      if (beautyAttributes !== undefined) updateData.beautyAttributes = beautyAttributes;
      updateData.fashionAttributes = undefined;
      updateData.shoesAttributes = undefined;
    }

    if (metaTitle !== undefined) updateData.metaTitle = metaTitle;
    if (metaDescription !== undefined) updateData.metaDescription = metaDescription;

    updateData.updatedBy = req.user.id;

    const product = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.status(200).json({
      message: "Product updated successfully",
      product,
    });
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ error: Object.values(err.errors).map(e => e.message).join(", ") });
    }
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid product ID" });
    }
    if (err.code === 11000) {
      return res.status(400).json({ error: "Product with this name/SKU already exists" });
    }
    res.status(500).json({ error: err.message });
  }
};

// DELETE PRODUCT (ADMIN)
const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Check for dependencies (orders, carts, etc.)
    // For now, allow deletion but could add checks here

    await product.deleteOne();

    res.json({ message: "Product deleted successfully" });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid product ID" });
    }
    res.status(500).json({ error: err.message });
  }
};

// TOGGLE PRODUCT ACTIVE STATUS (ADMIN) - legacy support
const toggleProductStatus = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    product.isActive = !product.isActive;
    product.status = product.isActive ? "active" : "draft";
    if (product.isActive && !product.publishedAt) product.publishedAt = new Date();
    await product.save();

    res.status(200).json({
      message: `Product ${product.isActive ? "activated" : "deactivated"} successfully`,
      product,
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid product ID" });
    }
    res.status(500).json({ error: err.message });
  }
};

// PUBLISH PRODUCT (ADMIN) - draft to active
const publishProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    // Validate required fields for publishing
    if (!product.images || product.images.length === 0) {
      return res.status(400).json({ error: "Cannot publish product without images" });
    }

    if (!product.description) {
      return res.status(400).json({ error: "Cannot publish product without description" });
    }

    if (product.variants && product.variants.length > 0) {
      const hasValidVariant = product.variants.some(v => v.isActive && v.stock > 0);
      if (!hasValidVariant) {
        return res.status(400).json({ error: "Cannot publish product with variants that have no stock" });
      }
    } else if (product.stock <= 0) {
      return res.status(400).json({ error: "Cannot publish product with no stock" });
    }

    product.status = "active";
    product.isActive = true;
    product.publishedAt = new Date();
    await product.save();

    res.status(200).json({
      message: "Product published successfully",
      product,
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid product ID" });
    }
    res.status(500).json({ error: err.message });
  }
};

// ARCHIVE PRODUCT (ADMIN)
const archiveProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    product.status = "archived";
    product.isActive = false;
    product.archivedAt = new Date();
    await product.save();

    res.status(200).json({
      message: "Product archived successfully",
      product,
    });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid product ID" });
    }
    res.status(500).json({ error: err.message });
  }
};

// GET PRODUCT STATS (ADMIN DASHBOARD)
const getProductStats = async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments();
    const activeProducts = await Product.countDocuments({ status: "active" });
    const draftProducts = await Product.countDocuments({ status: "draft" });
    const archivedProducts = await Product.countDocuments({ status: "archived" });
    const featuredProducts = await Product.countDocuments({ isFeatured: true, status: "active" });
    const lowStockProducts = await Product.countDocuments({ 
      $or: [
        { stock: { $lte: 10, $gt: 0 }, variants: { $size: 0 } },
        { "variants.stock": { $lte: 10, $gt: 0 }, "variants.isActive": true }
      ],
      status: "active"
    });
    const outOfStockProducts = await Product.countDocuments({ 
      $or: [
        { stock: 0, variants: { $size: 0 } },
        { "variants.stock": 0, "variants.isActive": true }
      ],
      status: "active"
    });

    const categoryStats = await Product.aggregate([
      { $match: { status: "active" } },
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const brandStats = await Product.aggregate([
      { $match: { status: "active", brand: { $exists: true, $ne: "" } } },
      { $group: { _id: "$brand", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    res.status(200).json({
      totalProducts,
      activeProducts,
      draftProducts,
      archivedProducts,
      featuredProducts,
      lowStockProducts,
      outOfStockProducts,
      categoryStats,
      brandStats,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET FILTER OPTIONS FOR CATEGORY (PUBLIC)
const getFilterOptions = async (req, res) => {
  try {
    const { category } = req.params;
    const cat = category?.toLowerCase();

    if (!cat) {
      return res.status(400).json({ error: "Category is required" });
    }

    const query = { status: "active", isActive: true };
    if (cat !== "all") query.category = cat;

    const products = await Product.find(query).lean();

    const brands = [...new Set(products.map(p => p.brand).filter(Boolean))].sort();
    const sizes = [...new Set(products.flatMap(p => p.sizes || []).filter(Boolean))].sort();
    const colors = [...new Set(products.flatMap(p => p.colors || []).filter(Boolean))].sort();

    // Category-specific filters
    let categoryFilters = {};

    if (cat === "fashion") {
      const fabrics = [...new Set(products.map(p => p.fashionAttributes?.fabric).filter(Boolean))].sort();
      const fits = [...new Set(products.map(p => p.fashionAttributes?.fit).filter(Boolean))].sort();
      const patterns = [...new Set(products.map(p => p.fashionAttributes?.pattern).filter(Boolean))].sort();
      const occasions = [...new Set(products.map(p => p.fashionAttributes?.occasion).filter(Boolean))].sort();
      const genders = [...new Set(products.map(p => p.fashionAttributes?.gender).filter(Boolean))].sort();
      categoryFilters = { fabrics, fits, patterns, occasions, genders };
    } else if (cat === "shoes") {
      const materials = [...new Set(products.map(p => p.shoesAttributes?.material).filter(Boolean))].sort();
      const shoeTypes = [...new Set(products.map(p => p.shoesAttributes?.shoeType).filter(Boolean))].sort();
      const heelTypes = [...new Set(products.map(p => p.shoesAttributes?.heelType).filter(Boolean))].sort();
      const occasions = [...new Set(products.map(p => p.shoesAttributes?.occasion).filter(Boolean))].sort();
      const genders = [...new Set(products.map(p => p.shoesAttributes?.gender).filter(Boolean))].sort();
      categoryFilters = { materials, shoeTypes, heelTypes, occasions, genders };
    } else if (cat === "beauty" || cat === "makeup & beauty") {
      const productTypes = [...new Set(products.map(p => p.beautyAttributes?.productType).filter(Boolean))].sort();
      const skinTypes = [...new Set(products.map(p => p.beautyAttributes?.skinType).filter(Boolean))].sort();
      const skinConcerns = [...new Set(products.map(p => p.beautyAttributes?.skinConcern).filter(Boolean))].sort();
      const shades = [...new Set(products.map(p => p.beautyAttributes?.shade).filter(Boolean))].sort();
      const finishes = [...new Set(products.map(p => p.beautyAttributes?.finish).filter(Boolean))].sort();
      const suitableFor = [...new Set(products.map(p => p.beautyAttributes?.suitableFor).filter(Boolean))].sort();
      categoryFilters = { productTypes, skinTypes, skinConcerns, shades, finishes, suitableFor };
    }

    const priceRange = products.reduce((acc, p) => {
      if (p.price < acc.min) acc.min = p.price;
      if (p.price > acc.max) acc.max = p.price;
      return acc;
    }, { min: Infinity, max: 0 });

    res.status(200).json({
      brands,
      sizes,
      colors,
      priceRange: priceRange.min === Infinity ? { min: 0, max: 0 } : priceRange,
      ...categoryFilters,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET RELATED PRODUCTS (PUBLIC)
const getRelatedProducts = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit = 8 } = req.query;

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    const related = await Product.find({
      _id: { $ne: id },
      status: "active",
      isActive: true,
      $or: [
        { category: product.category },
        { brand: product.brand },
        { tags: { $in: product.tags || [] } },
      ],
    })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(parseInt(limit))
      .select("name slug price originalPrice images primaryImage category subcategory brand discountPercentage");

    res.status(200).json({ products: related });
  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ error: "Invalid product ID" });
    }
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getProductsAdmin,
  getProducts,
  getProductById,
  getProductBySlug,
  getProductByIdAdmin,
  createProduct,
  updateProduct,
  deleteProduct,
  toggleProductStatus,
  publishProduct,
  archiveProduct,
  getProductStats,
  getFilterOptions,
  getRelatedProducts,
};