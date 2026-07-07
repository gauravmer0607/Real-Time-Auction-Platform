import mongoose from "mongoose";
import bcrypt from 'bcryptjs';
import jwt from "jsonwebtoken";

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please provide a valid display name"],
      trim: true,
      maxlength: [
        50,
        "Name cannot exceed a maximum threshold of 50 characters",
      ],
    },
    email: {
      type: String,
      required: [true, "Please provide a functional email address"],
      unique: true,
      match: [
        /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid structured email verification string",
      ],
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, "Please provide an account access password"],
      minlength: [
        6,
        "Password security compliance requires at least 6 characters",
      ],
      select: false, // Prevents leakage when fetching user entities by default
    },
    role: {
      type: String,
      enum: ["buyer", "seller", "admin"],
      default: "buyer",
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    balance: {
      type: Number,
      default: 0, // Used for keeping virtual currency or user credit accounting
    },
  },
  {
    timestamps: true,
  },
);

// Mongoose Pre-Save Hook for Cryptographic Protection
UserSchema.pre("save", async function () {
  if (!this.isModified("password")) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Instance Method: Sign JWT Token Assembly
UserSchema.methods.getSignedJwtToken = function () {
  return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

// Instance Method: Cryptographic Mismatch Comparison Validation
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model("User", UserSchema);
