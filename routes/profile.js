const express = require("express");
const router = express.Router();
const User = require("../models/User");
const auth = require("../middlewares/authMiddleware");
const multer = require("multer");

const storage = multer.memoryStorage();
const upload = multer({ storage });

/* ================= GET PROFILE ================= */

router.get("/", auth, async (req, res) => {
  try {
    const user = await User
      .findById(req.user.id)
      .select("-password -resetPasswordToken -resetPasswordExpires");

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= UPDATE BASIC PROFILE ================= */

router.put("/", auth, async (req, res) => {
  try {
    const { name, phone } = req.body;

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    if (name) user.name = name;
    if (phone) user.phone = phone;

    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.resetPasswordToken;
    delete userResponse.resetPasswordExpires;

    res.json(userResponse);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= ADD ADDRESS ================= */

router.post("/address", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const {
      name,
      phone,
      street,
      city,
      pincode,
      addressLine2,
      state,
      country,
      label,
      isDefault,
    } = req.body;

    if (!name || !phone || !street || !city || !pincode) {
      return res.status(400).json({
        error: "Required fields: name, phone, street, city, pincode",
      });
    }

    const newAddress = {
      label: label || "Home",
      fullName: name,
      phone,
      addressLine1: street,
      addressLine2: addressLine2 || "",
      city,
      state: state || "Tamil Nadu",
      postalCode: pincode,
      country: country || "India",
      isDefault: isDefault || false,
    };

    if (newAddress.isDefault || user.addresses.length === 0) {
      user.addresses.forEach(addr => {
        addr.isDefault = false;
      });
      newAddress.isDefault = true;
    }

    user.addresses.push(newAddress);

    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.resetPasswordToken;
    delete userResponse.resetPasswordExpires;

    res.json(userResponse);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= DELETE ADDRESS ================= */

router.delete("/address/:id", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const addressIndex = user.addresses.findIndex(
      addr => addr._id.toString() === req.params.id
    );

    if (addressIndex === -1) {
      return res.status(404).json({ error: "Address not found" });
    }

    const wasDefault = user.addresses[addressIndex].isDefault;

    user.addresses.splice(addressIndex, 1);

    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.resetPasswordToken;
    delete userResponse.resetPasswordExpires;

    res.json(userResponse);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= SET DEFAULT ADDRESS ================= */

router.put("/address/default/:id", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const address = user.addresses.id(req.params.id);

    if (!address) {
      return res.status(404).json({ error: "Address not found" });
    }

    user.addresses.forEach(addr => {
      addr.isDefault = false;
    });

    address.isDefault = true;

    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.resetPasswordToken;
    delete userResponse.resetPasswordExpires;

    res.json(userResponse);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ================= UPLOAD AVATAR ================= */

router.put("/avatar", auth, upload.single("avatar"), async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const base64 = req.file.buffer.toString("base64");
    const avatar = `data:${req.file.mimetype};base64,${base64}`;

    user.avatar = avatar;

    await user.save();

    const userResponse = user.toObject();
    delete userResponse.password;
    delete userResponse.resetPasswordToken;
    delete userResponse.resetPasswordExpires;

    res.json(userResponse);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;