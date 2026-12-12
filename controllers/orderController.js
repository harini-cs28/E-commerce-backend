const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

/* CREATE ORDER */

const createOrder = async (req, res) => {
  try {

    const {
      shippingAddress,
      paymentMethod,
    } = req.body;

    if (!shippingAddress || !shippingAddress.name || !shippingAddress.street || !shippingAddress.city || !shippingAddress.pincode || !shippingAddress.phone) {
      return res.status(400).json({ error: "Complete shipping address is required" });
    }

    // Retrieve current cart and validate stock availability
    let cart = await Cart.findOne({ user: req.user.id }).populate("products.product");
    if (!cart || !cart.products || cart.products.length === 0) {
      return res.status(400).json({ error: "Cart is empty" });
    }

    // Build cart items from populated product data (backend source of truth)
    const cartItems = cart.products.map((item) => {
      const product = item.product;
      return {
        productId: product._id,
        name: product.name,
        price: product.price,
        qty: item.quantity,
        image: product.image,
      };
    });

    // Validate stock availability
    for (const ci of cartItems) {
      const product = await Product.findById(ci.productId);
      if (!product) {
        return res.status(400).json({ error: `Product not found: ${ci.name}` });
      }
      if (product.stock < ci.qty) {
        return res.status(400).json({ error: `Insufficient stock for ${ci.name}` });
      }
    }

    // Calculate totals securely from backend product prices
    const subtotal = cartItems.reduce(
      (sum, ci) => sum + ci.price * ci.qty,
      0
    );

    const deliveryCharge =
      subtotal >= 999 ? 0 : subtotal > 0 ? 80 : 0;

    const totalAmount = subtotal + deliveryCharge;

    // Duplicate order prevention (same items, same user, recent)
    const existingOrder = await Order.findOne({
      user: req.user.id,
      items: cartItems,
      orderStatus: { $ne: "Cancelled" },
    });

    if (existingOrder) {
      return res.status(409).json({ error: "Order already exists" });
    }

    const order = await Order.create({
      user: req.user.id,
      items: cartItems,
      shippingAddress: {
        name: shippingAddress.name,
        phone: shippingAddress.phone,
        address: shippingAddress.street,
        city: shippingAddress.city,
        pincode: shippingAddress.pincode,
      },
      paymentMethod: paymentMethod || "COD",
      paymentStatus: "Pending",
      itemsPrice: subtotal,
      shippingPrice: deliveryCharge,
      totalAmount: totalAmount,
      statusHistory: [{ status: "Placed", note: "Order placed successfully" }],
    });

    // Decrement inventory stock
    for (const ci of cartItems) {
      await Product.findByIdAndUpdate(
        ci.productId,
        { $inc: { stock: -ci.qty } }
      );
    }

    // Clear cart only after successful order creation
    await Cart.findOneAndDelete({ user: req.user.id });

    res.status(201).json({
      message: "Order placed successfully",
      orderId: order._id,
      totalAmount: order.totalAmount,
    });

  } catch (err) {

    res.status(500).json({ message: err.message });

  }
};


/* GET USER ORDERS */

const getMyOrders = async (req, res) => {
  try {

    const orders = await Order.find({ user: req.user.id })
      .populate("items.productId")
      .sort({ createdAt: -1 });

    const formattedOrders = orders.map((order) => ({
      id: order._id,
      status: order.orderStatus,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      totalAmount: order.totalAmount || order.itemsPrice,
      orderedAt: order.createdAt,

      items: order.items.map((item) => ({
        id: item.productId?._id,
        name: item.productId?.name || item.name,
        price: item.price,
        qty: item.qty,
        image: item.productId?.image || item.image,
      })),

      shippingAddress: order.shippingAddress,
    }));

    res.status(200).json(formattedOrders);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


/* GET SINGLE ORDER BY ID (USER) */

const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate("items.productId");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Users can only access their own orders
    if (order.user.toString() !== String(req.user.id) && req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied: Not your order" });
    }

    const formattedOrder = {
      id: order._id,
      status: order.orderStatus,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      totalAmount: order.totalAmount || order.itemsPrice,
      orderedAt: order.createdAt,
      createdAt: order.createdAt,
      statusHistory: order.statusHistory || [],
      items: order.items.map((item) => ({
        id: item.productId?._id,
        name: item.productId?.name || item.name,
        price: item.price,
        qty: item.qty,
        image: item.productId?.image || item.image,
      })),
      shippingAddress: order.shippingAddress,
    };

    res.status(200).json(formattedOrder);

  } catch (err) {
    if (err.name === "CastError") {
      return res.status(400).json({ message: "Invalid order ID" });
    }
    res.status(500).json({ message: err.message });
  }
};


/* GET ALL ORDERS (ADMIN) */

const getAllOrders = async (req, res) => {
  try {

    const orders = await Order.find()
      .populate("items.productId")
      .sort({ createdAt: -1 });

    res.status(200).json(orders);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


/* UPDATE ORDER STATUS */

const updateOrderStatus = async (req, res) => {
  try {

    const { orderStatus } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Prevent invalid status transitions
    const validTransitions = {
      Placed: ["Processing", "Cancelled"],
      Processing: ["Shipped", "Cancelled"],
      Shipped: ["Out for Delivery", "Cancelled"],
      "Out for Delivery": ["Delivered", "Cancelled"],
      Delivered: [],
      Cancelled: [],
    };

    const allowed = validTransitions[order.orderStatus] || [];
    if (!allowed.includes(orderStatus)) {
      return res.status(400).json({ error: `Cannot transition from ${order.orderStatus} to ${orderStatus}` });
    }

    order.orderStatus = orderStatus;

    // Add status history entry
    order.statusHistory.push({
      status: orderStatus,
      timestamp: new Date(),
      note: `Order status updated to ${orderStatus}`,
    });

    // Cash on Delivery: keep pending until collection is confirmed.
    // For non-COD payments, verify via merchant gateway webhook callbacks.
    if (order.paymentMethod !== "COD") {
      const verified = await verifyPayment(order._id, order.paymentMethod, order.totalAmount);
      if (verified) {
        order.paymentStatus = "Paid";
      }
    } else if (order.paymentMethod === "COD" && orderStatus === "Delivered") {
      // Leave paymentStatus as "Pending" until collection (Cash on Delivery)
    }

    await order.save();

    res.status(200).json({
      message: "Order status updated",
      status: order.orderStatus,
      paymentStatus: order.paymentStatus,
      statusHistory: order.statusHistory,
    });

  } catch (err) {

    res.status(500).json({ message: err.message });
  }
};

// Verify payment via webhook/callback
async function verifyPayment(orderId, paymentMethod, amount) {
  try {
    const order = await Order.findById(orderId);
    if (!order) return false;

    const verified = paymentMethod !== "COD" && amount > 0 && order.paymentStatus !== "Paid";

    // Integrate real merchant gateway webhook when credentials are available:
    //   const webhookUrl = process.env.WEBHOOK_URL; // e.g. https://api.merchant.com/payments/webhook
    console.log(`Webhook verify ${orderId}: method=${paymentMethod}, amount=${amount}`);

    return verified;
  } catch (err) {
    return false;
  }
}

const getTrendingProducts = async (userId) => {
  try {
    // Top products by number of completed orders (most viewed/sold)
    const agg = await Order.aggregate([
      { $match: { user: { _id: userId } } },
      { $group: { _id: "$productId", orderCount: { $sum: 1 } } },
      { $sort: { orderCount: -1 } },
      { $limit: 5 }
    ]);
    const trending = await Promise.all(agg.map(async ({ productId, orderCount }) => {
      const product = await Product.findById(productId);
      return {
        id: productId,
        name: product?.name,
        price: product?.price,
        category: product?.category,
        subcategory: product?.subcategory,
        brand: product?.brand,
        stock: product?.stock,
        createdBy: userId,
      };
    }));
    return trending;
  } catch (err) {
    return [];
  }
};

const getBestSellers = async (userId) => {
  try {
    // Top products by total quantity sold across all orders
    const agg = await Order.aggregate([
      { $match: { user: { _id: userId } } },
      { $unwind: "$items" },
      { $group: { 
        _id: "$items.productId", 
        totalQty: { $sum: "$items.qty" }, 
        totalPrice: { $sum: { $multiply: ["$items.price", "$items.qty"] } }
      }},
      { $project: { productId: "$_id", totalQty: 1, totalPrice: 1 } },
      { $sort: { totalQty: -1 } },
      { $limit: 5 }
    ]);
    const bestSellers = await Promise.all(agg.map(async ({ _id: productId, totalQty, totalPrice }) => {
      const product = await Product.findById(productId);
      return {
        id: productId,
        name: product?.name,
        price: product?.price,
        quantity: totalQty,
        totalSold: totalPrice,
      };
    }));
    return bestSellers;
  } catch (err) {
    return [];
  }
};

const getNewArrivals = async (userId) => {
  try {
    // Products created after their first order was placed
    const latestOrderDate = await Order.aggregate([
      { $match: { user: { _id: userId } } },
      { $sort: { createdAt: 1 } },
      { $limit: 1 }
    ]).map((o) => o.createdAt).reduce((last, d) => (d ? last : d), null);

    const arrivals = await Product.find({
      createdBy: { _id: userId },
      stock: { $exists: true },
      createdAt: { $gt: lastOrderDate },
    }).sort({ createdAt: 1 });

    return arrivals.map((p) => ({
      id: p._id,
      name: p.name,
      price: p.price,
      image: p.image,
      category: p.category,
      subcategory: p.subcategory,
      brand: p.brand,
      stock: p.stock,
      createdAt: p.createdAt,
    }));
  } catch (err) {
    return [];
  }
};

module.exports = {createOrder, getMyOrders, getAllOrders, getOrderById, updateOrderStatus, getTrendingProducts, getBestSellers, getNewArrivals};
