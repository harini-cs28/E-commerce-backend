const Category = require("../models/Category");
const Product = require("../models/Product");

const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

// GET ALL CATEGORIES (ADMIN) - with pagination, search
const getCategories = async (req, res) => {
  try {
    const { page = 1, limit = 50, search = "", isActive = "", parentOnly = false } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { slug: { $regex: search, $options: "i" } },
      ];
    }

    if (isActive !== "") {
      query.isActive = isActive === "true";
    }

    if (parentOnly) {
      query.parentCategory = null;
    }

    const categories = await Category.find(query)
      .populate("parentCategory", "name slug")
      .sort({ sortOrder: 1, name: 1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Category.countDocuments(query);

    // Get product count for each category
    const categoriesWithCount = await Promise.all(
      categories.map(async (cat) => {
        const productCount = await Product.countDocuments({ category: cat.slug });
        return { ...cat.toObject(), productCount };
      })
    );

    res.status(200).json({
      categories: categoriesWithCount,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalCategories: total,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET ALL CATEGORIES (PUBLIC) - for navigation/filtering
const getCategoriesPublic = async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true })
      .populate("parentCategory", "name slug")
      .sort({ sortOrder: 1, name: 1 })
      .select("name slug description image parentCategory");

    res.status(200).json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET CATEGORY BY ID
const getCategoryById = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id).populate("parentCategory", "name slug");

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    const productCount = await Product.countDocuments({ category: category.slug });
    const subcategories = await Category.find({ parentCategory: category._id }).select("name slug image");

    res.status(200).json({ ...category.toObject(), productCount, subcategories });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// CREATE CATEGORY
const createCategory = async (req, res) => {
  try {
    const { name, description, image, parentCategory, isActive, sortOrder, metaTitle, metaDescription } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Category name is required" });
    }

    let slug = generateSlug(name);
    let counter = 1;
    let originalSlug = slug;
    while (await Category.findOne({ slug })) {
      slug = `${originalSlug}-${counter}`;
      counter++;
    }

    // Resolve parentCategory by slug if it's not an ObjectId
    let parentCategoryId = null;
    if (parentCategory) {
      if (parentCategory.match(/^[0-9a-fA-F]{24}$/)) {
        parentCategoryId = parentCategory;
      } else {
        const parentCat = await Category.findOne({ slug: parentCategory.toLowerCase() });
        if (!parentCat) {
          return res.status(400).json({ error: "Parent category not found" });
        }
        parentCategoryId = parentCat._id;
      }
    }

    const category = await Category.create({
      name,
      slug,
      description: description || "",
      image: image || "",
      parentCategory: parentCategoryId,
      isActive: isActive !== undefined ? isActive : true,
      sortOrder: sortOrder || 0,
      metaTitle: metaTitle || "",
      metaDescription: metaDescription || "",
    });

    res.status(201).json({
      message: "Category created successfully",
      category,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: "Category name already exists" });
    }
    res.status(500).json({ error: err.message });
  }
};

  // UPDATE CATEGORY
  const updateCategory = async (req, res) => {
    try {
      const { name, description, image, parentCategory, isActive, sortOrder, metaTitle, metaDescription } = req.body;

      const updateData = {};

      if (name) {
        updateData.name = name;
        let slug = generateSlug(name);
        let counter = 1;
        let originalSlug = slug;
        while (await Category.findOne({ slug, _id: { $ne: req.params.id } })) {
          slug = `${originalSlug}-${counter}`;
          counter++;
        }
        updateData.slug = slug;
      }

      if (description !== undefined) updateData.description = description;
      if (image !== undefined) updateData.image = image;
      if (parentCategory !== undefined) {
        // Prevent circular reference
        if (parentCategory === req.params.id) {
          return res.status(400).json({ error: "Category cannot be its own parent" });
        }
        // Resolve parentCategory by slug if it's not an ObjectId
        if (parentCategory) {
          let parentCategoryId = null;
          if (parentCategory.match(/^[0-9a-fA-F]{24}$/)) {
            parentCategoryId = parentCategory;
          } else {
            const parentCat = await Category.findOne({ slug: parentCategory.toLowerCase() });
            if (!parentCat) {
              return res.status(400).json({ error: "Parent category not found" });
            }
            parentCategoryId = parentCat._id;
          }
          // Prevent circular reference
          if (parentCategoryId && parentCategoryId.toString() === req.params.id) {
            return res.status(400).json({ error: "Category cannot be its own parent" });
          }
          updateData.parentCategory = parentCategoryId;
        }
      }
      if (isActive !== undefined) updateData.isActive = isActive;
      if (sortOrder !== undefined) updateData.sortOrder = sortOrder;
      if (metaTitle !== undefined) updateData.metaTitle = metaTitle;
      if (metaDescription !== undefined) updateData.metaDescription = metaDescription;

      const category = await Category.findByIdAndUpdate(req.params.id, updateData, { new: true, runValidators: true });

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // If slug changed, update all products with old slug
    if (name && category.slug !== updateData.slug) {
      await Product.updateMany({ category: updateData.slug }, { category: category.slug });
    }

    res.status(200).json({
      message: "Category updated successfully",
      category,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ error: "Category name already exists" });
    }
    res.status(500).json({ error: err.message });
  }
};

// DELETE CATEGORY
const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    // Check if category has products
    const productCount = await Product.countDocuments({ category: category.slug });
    if (productCount > 0) {
      return res.status(400).json({
        error: `Cannot delete category. ${productCount} products are associated with this category. Please reassign or delete them first.`,
        productCount,
      });
    }

    // Check if category has subcategories
    const subcategoryCount = await Category.countDocuments({ parentCategory: category._id });
    if (subcategoryCount > 0) {
      return res.status(400).json({
        error: `Cannot delete category. ${subcategoryCount} subcategories exist. Please delete or reassign them first.`,
        subcategoryCount,
      });
    }

    await category.deleteOne();

    res.json({ message: "Category deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET CATEGORY TREE (for navigation)
const getCategoryTree = async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true })
      .select("name slug image parentCategory sortOrder")
      .sort({ sortOrder: 1, name: 1 });

    // Build tree structure
    const categoryMap = {};
    const roots = [];

    categories.forEach(cat => {
      categoryMap[cat._id.toString()] = { ...cat.toObject(), children: [] };
    });

    categories.forEach(cat => {
      if (cat.parentCategory && categoryMap[cat.parentCategory.toString()]) {
        categoryMap[cat.parentCategory.toString()].children.push(categoryMap[cat._id.toString()]);
      } else {
        roots.push(categoryMap[cat._id.toString()]);
      }
    });

    res.status(200).json(roots);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = {
  getCategories,
  getCategoriesPublic,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryTree,
};