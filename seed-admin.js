require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const readline = require("readline");
const User = require("./models/User");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const question = (prompt) => new Promise((resolve) => rl.question(prompt, resolve));

const questionHidden = (prompt) => {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    const stdout = process.stdout;

    stdout.write(prompt);

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let password = "";

    const onData = (char) => {
      char = char.toString();

      switch (char) {
        case "\n":
        case "\r":
        case "\u0004":
          stdin.setRawMode(false);
          stdin.pause();
          stdin.removeListener("data", onData);
          stdout.write("\n");
          resolve(password);
          break;
        case "\u0003":
          process.exit();
          break;
        case "\u007f":
          if (password.length > 0) {
            password = password.slice(0, -1);
            stdout.write("\b \b");
          }
          break;
        default:
          password += char;
          stdout.write("*");
          break;
      }
    };

    stdin.on("data", onData);
  });
};

async function seedAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log("Connected to MongoDB\n");

    console.log("=== URBANSTYLE ADMIN SEED SCRIPT ===\n");
    console.log("This script creates a new admin account.");
    console.log("All input is hidden for passwords.\n");

    const name = await question("Admin Name: ");
    if (!name.trim()) {
      console.log("\nError: Name is required");
      process.exit(1);
    }

    const email = await question("Admin Email: ");
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.log("\nError: Valid email is required");
      process.exit(1);
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      console.log("\nError: User with this email already exists");
      process.exit(1);
    }

    let password = "";
    let confirmPassword = "";

    while (true) {
      password = await questionHidden("Admin Password (min 8 chars, upper, lower, number, special): ");
      if (password.length < 8) {
        console.log("\nError: Password must be at least 8 characters");
        continue;
      }
      if (!/[A-Z]/.test(password)) {
        console.log("\nError: Password must contain at least one uppercase letter");
        continue;
      }
      if (!/[a-z]/.test(password)) {
        console.log("\nError: Password must contain at least one lowercase letter");
        continue;
      }
      if (!/[0-9]/.test(password)) {
        console.log("\nError: Password must contain at least one number");
        continue;
      }
      if (!/[^A-Za-z0-9]/.test(password)) {
        console.log("\nError: Password must contain at least one special character");
        continue;
      }

      confirmPassword = await questionHidden("Confirm Password: ");
      if (password !== confirmPassword) {
        console.log("\nError: Passwords do not match. Try again.\n");
        continue;
      }

      break;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const admin = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: "admin",
      accountStatus: "active",
      emailVerified: true,
    });

    console.log("\n=== ADMIN ACCOUNT CREATED SUCCESSFULLY ===");
    console.log(`Name: ${admin.name}`);
    console.log(`Email: ${admin.email}`);
    console.log(`Role: ${admin.role}`);
    console.log(`Status: ${admin.accountStatus}`);
    console.log(`ID: ${admin._id}`);
    console.log("\nYou can now login at /login with these credentials.");
    console.log("The password has been securely hashed and stored.\n");

  } catch (err) {
    console.error("\nError:", err.message);
  } finally {
    rl.close();
    await mongoose.disconnect();
    process.exit(0);
  }
}

seedAdmin();