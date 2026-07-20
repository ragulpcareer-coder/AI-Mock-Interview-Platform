import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: function() { return this.provider === 'local'; }
    },
    preferredRole: {
      type: String,
      default: "Software Engineer",
    },
    role: {
      type: String,
      enum: ["candidate", "recruiter", "admin"],
      default: "candidate",
    },
    // Auto-derived from the email domain at creation time (see
    // utils/organization.js). Used to scope recruiter access so a
    // recruiter can only view/override candidates in the same
    // organization, never an arbitrary stranger's interview.
    organization: {
      type: String,
      default: "",
    },
    experienceLevel: {
      type: String,
      default: "Intermediate",
    },
    provider: {
      type: String,
      enum: ["local", "google", "github"],
      default: "local",
    },
    refreshToken: String,
    resetPasswordToken: String,
    resetPasswordExpires: Date,
  },
  {
    timestamps: true,
  },
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
