//Sign Up a New User
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { generateToken } from "../lib/utils.js";
import cloudinary from "../lib/cloudinary.js";

export const signup = async (req, res) => {
  const { email, fullName, password, bio } = req.body;
  try {
    if (!email || !fullName || !password) {
      //greatstack added !bio also to check if bio is provided
      return res.json({ success: false, message: "All fields are required" });
    }
    const user = await User.findOne({ email });
    if (user) {
      return res.json({ success: false, message: "User already exists" });
    }
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const newUser = await User.create({
      email,
      fullName,
      password: hashedPassword,
      bio: bio || "",
    });

    const token = generateToken(newUser._id);

    return res.json({
      success: true,
      user: newUser,
      token,
      message: "User created",
    });
  } catch (error) {
    console.error("Error signing up user:", error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

//Sign In a User

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.json({ success: false, message: "All fields are required" });
    }
    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.json({ success: false, message: "Invalid credentials" });
    }
    const token = generateToken(user._id);
    return res.json({
      success: true,
      user: user,
      token,
      message: "User logged in",
    });
  } catch (error) {
    console.error("Error logging in user:", error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

//Controller to check if user is authenticated
export const checkAuth = (req, res) => {
  if (req.user) {
    return res.json({ success: true, user: req.user });
  } else {
    return res
      .status(401)
      .json({ success: false, message: "Not authenticated" });
  }
};

//Controller to update user profile details
export const updateProfile = async (req, res) => {
  try {
    const { profilePic, fullName, bio } = req.body;
    const userId = req.user._id;
    let updatedUser;

    if (!profilePic) {
      updatedUser = await User.findByIdAndUpdate(
        userId,
        { fullName, bio },
        { new: true }
      );
    } else {
      const upload = await cloudinary.uploader.upload(profilePic, {
        folder: "profile_pics",
      });
      updatedUser = await User.findByIdAndUpdate(
        userId,
        { fullName, bio, profilePic: upload.secure_url },
        { new: true }
      );
    }

    return res.json({
      success: true,
      user: updatedUser,
      message: "Profile updated successfully",
    });
  } catch (error) {
    console.error("Error updating profile:", error.message);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};
