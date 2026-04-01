import express from "express";
import { generateOutfitVariations } from "../app/services/gemini.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { personImage, clothingImages } = req.body;

    if (!personImage || !clothingImages || !Array.isArray(clothingImages)) {
      return res.status(400).json({
        success: false,
        error:
          "Missing required fields: personImage and clothingImages (array)",
      });
    }

    console.log("Starting generation...");
    const results = await generateOutfitVariations(personImage, clothingImages);

    res.json({
      success: true,
      results,
    });
  } catch (error) {
    console.error("Generation error:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
