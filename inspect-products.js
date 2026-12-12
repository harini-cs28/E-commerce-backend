const mongoose = require('mongoose');
require('dotenv').config();
const Product = require('./models/Product');

mongoose.connect(process.env.MONGO_URL).then(async () => {
  const products = await Product.find({}).lean();
  console.log('Total products:', products.length);
  products.forEach((p, i) => {
    console.log('\n--- Product ' + (i+1) + ' ---');
    console.log('name:', p.name);
    console.log('category:', p.category);
    console.log('subcategory:', p.subcategory);
    console.log('brand:', p.brand);
    console.log('price:', p.price);
    console.log('discountedPrice:', p.discountedPrice);
    console.log('stock:', p.stock);
    console.log('images:', p.images);
    console.log('variants:', JSON.stringify(p.variants, null, 2));
    console.log('sizes:', p.sizes);
    console.log('colors:', p.colors);
    console.log('isActive:', p.isActive);
    console.log('isFeatured:', p.isFeatured);
    console.log('tags:', p.tags);
    console.log('createdBy:', p.createdBy);
    console.log('createdAt:', p.createdAt);
  });
  process.exit(0);
}).catch(e => { console.error(e); process.exit(1); });