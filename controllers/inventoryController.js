const Product = require("../models/Product");
const InventoryLog = require("../models/InventoryLog");

// GET INVENTORY OVERVIEW (low stock, out of stock, etc.)
const getInventoryOverview = async (req, res) => {
  try {
    const { page = 1, limit = 50, search = "", stockStatus = "", category = "" } = req.query;

    const query = { isActive: true };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { sku: { $regex: search, $options: "i" } },
      ];
    }

    if (stockStatus === "low") {
      query.$expr = { $lte: ["$stock", 10] };
    } else if (stockStatus === "out") {
      query.stock = 0;
    } else if (stockStatus === "healthy") {
      query.$expr = { $gt: ["$stock", 10] };
    }

    if (category) {
      query.category = category;
    }

    const products = await Product.find(query)
      .populate("createdBy", "name email")
      .sort({ stock: 1, name: 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select("_id name sku stock variants category subcategory brand images isActive createdBy createdAt");

    const total = await Product.countDocuments(query);

    // Get low stock count for badge
    const lowStockCount = await Product.countDocuments({ isActive: true, $expr: { $lte: ["$stock", 10] } });
    const outOfStockCount = await Product.countDocuments({ isActive: true, stock: 0 });

    res.status(200).json({
      products,
      summary: {
        lowStock: lowStockCount,
        outOfStock: outOfStockCount,
        totalProducts: await Product.countDocuments({ isActive: true }),
      },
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

// GET INVENTORY LOGS FOR A PRODUCT
const getInventoryLogs = async (req, res) => {
  try {
    const { productId } = req.params;
    const { page = 1, limit = 50, type = "" } = req.query;

    const query = { product: productId };
    if (type) query.type = type;

    const logs = await InventoryLog.find(query)
      .populate("performedBy", "name email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await InventoryLog.countDocuments(query);

    res.status(200).json({
      logs,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalLogs: total,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ADJUST PRODUCT STOCK (main product or variant)
const adjustStock = async (req, res) => {
  try {
    const { productId, variantSku, quantityChange, type = "adjustment", reason = "", reference = "", notes = "" } = req.body;

    if (!productId) {
      return res.status(400).json({ error: "productId is required" });
    }

    if (!quantityChange || quantityChange === 0) {
      return res.status(400).json({ error: "quantityChange is required and cannot be zero" });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    let previousStock = 0;
    let newStock = 0;
    let variant = null;

    if (variantSku) {
      // Adjust variant stock
      const variantIndex = product.variants.findIndex(v => v.sku === variantSku);
      if (variantIndex === -1) {
        return res.status(404).json({ error: "Variant not found" });
      }

      variant = product.variants[variantIndex];
      previousStock = variant.stock || 0;
      newStock = previousStock + quantityChange;

      if (newStock < 0) {
        return res.status(400).json({ error: "Insufficient stock for this adjustment" });
      }

      product.variants[variantIndex].stock = newStock;
    } else {
      // Adjust main product stock
      previousStock = product.stock || 0;
      newStock = previousStock + quantityChange;

      if (newStock < 0) {
        return res.status(400).json({ error: "Insufficient stock for this adjustment" });
      }

      product.stock = newStock;
    }

    await product.save();

    // Create inventory log
    const log = await InventoryLog.create({
      product: productId,
      variant: variant ? { size: variant.size, color: variant.color, sku: variant.sku } : undefined,
      type,
      quantityChange,
      previousStock,
      newStock,
      reason,
      reference,
      referenceModel: reference ? (type === "sale" ? "Order" : type === "return" ? "Return" : "Manual") : "Manual",
      performedBy: req.user.id,
      notes,
    });

    // Populate the log for response
    await log.populate("performedBy", "name email");

    res.status(200).json({
      message: "Stock adjusted successfully",
      product: {
        _id: product._id,
        name: product.name,
        stock: product.stock,
        variants: product.variants,
      },
      log,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// BULK STOCK ADJUSTMENT
const bulkAdjustStock = async (req, res) => {
  try {
    const { adjustments } = req.body; // Array of { productId, variantSku, quantityChange, reason }

    if (!Array.isArray(adjustments) || adjustments.length === 0) {
      return res.status(400).json({ error: "Adjustments array is required" });
    }

    const results = [];
    const errors = [];

    for (const adj of adjustments) {
      try {
        const { productId, variantSku, quantityChange, type = "adjustment", reason = "", reference = "", notes = "" } = adj;

        const product = await Product.findById(productId);
        if (!product) {
          errors.push({ productId, error: "Product not found" });
          continue;
        }

        let previousStock = 0;
        let newStock = 0;
        let variant = null;

        if (variantSku) {
          const variantIndex = product.variants.findIndex(v => v.sku === variantSku);
          if (variantIndex === -1) {
            errors.push({ productId, variantSku, error: "Variant not found" });
            continue;
          }
          variant = product.variants[variantIndex];
          previousStock = variant.stock || 0;
          newStock = previousStock + quantityChange;
          if (newStock < 0) {
            errors.push({ productId, variantSku, error: "Insufficient stock" });
            continue;
          }
          product.variants[variantIndex].stock = newStock;
        } else {
          previousStock = product.stock || 0;
          newStock = previousStock + quantityChange;
          if (newStock < 0) {
            errors.push({ productId, error: "Insufficient stock" });
            continue;
          }
          product.stock = newStock;
        }

        await product.save();

        const log = await InventoryLog.create({
          product: productId,
          variant: variant ? { size: variant.size, color: variant.color, sku: variant.sku } : undefined,
          type,
          quantityChange,
          previousStock,
          newStock,
          reason,
          reference,
          referenceModel: "Manual",
          performedBy: req.user.id,
          notes,
        });

        results.push({ productId, variantSku, previousStock, newStock, logId: log._id });
      } catch (e) {
        errors.push({ productId: adj.productId, variantSku: adj.variantSku, error: e.message });
      }
    }

    res.status(200).json({
      message: `Processed ${results.length} adjustments, ${errors.length} errors`,
      results,
      errors,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET LOW STOCK PRODUCTS (for alerts)
const getLowStockProducts = async (req, res) => {
  try {
    const { threshold = 10 } = req.query;

    const products = await Product.find({
      isActive: true,
      $expr: { $lte: ["$stock", parseInt(threshold)] }
    })
      .select("name sku stock variants category subcategory brand images")
      .sort({ stock: 1 });

    // Also check variants with low stock
    const variantLowStock = [];
    const allProducts = await Product.find({ isActive: true }).select("name sku variants category subcategory brand");
    for (const p of allProducts) {
      for (const v of p.variants) {
        if ((v.stock || 0) <= parseInt(threshold) && (v.stock || 0) > 0) {
          variantLowStock.push({
            productId: p._id,
            productName: p.name,
            productSku: p.sku,
            variant: { size: v.size, color: v.color, sku: v.sku, stock: v.stock },
            category: p.category,
            subcategory: p.subcategory,
            brand: p.brand,
          });
        }
      }
    }

    res.status(200).json({
      lowStockProducts: products,
      lowStockVariants: variantLowStock,
      threshold: parseInt(threshold),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// UPDATE VARIANT STOCK SPECIFICALLY
const updateVariantStock = async (req, res) => {
  try {
    const { productId, variantSku } = req.params;
    const { stock, price } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    const variantIndex = product.variants.findIndex(v => v.sku === variantSku);
    if (variantIndex === -1) {
      return res.status(404).json({ error: "Variant not found" });
    }

    const previousStock = product.variants[variantIndex].stock || 0;
    const newStock = stock !== undefined ? stock : previousStock;

    if (newStock < 0) {
      return res.status(400).json({ error: "Stock cannot be negative" });
    }

    product.variants[variantIndex].stock = newStock;
    if (price !== undefined) product.variants[variantIndex].price = price;

    await product.save();

    // Log if stock changed
    if (stock !== undefined && previousStock !== newStock) {
      await InventoryLog.create({
        product: productId,
        variant: { size: product.variants[variantIndex].size, color: product.variants[variantIndex].color, sku: variantSku },
        type: "adjustment",
        quantityChange: newStock - previousStock,
        previousStock,
        newStock,
        reason: "Variant stock updated",
        referenceModel: "Manual",
        performedBy: req.user.id,
        notes: `Variant stock set to ${newStock}`,
      });
    }

    res.status(200).json({
      message: "Variant updated successfully",
      variant: product.variants[variantIndex],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getInventoryOverview,
  getInventoryLogs,
  adjustStock,
  bulkAdjustStock,
  getLowStockProducts,
  updateVariantStock,
};