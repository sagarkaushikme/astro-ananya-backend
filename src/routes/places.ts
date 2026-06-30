import { Router } from "express";
import { searchPlaces } from "../services/geocoding.js";

const router = Router();

router.get("/search", async (req, res) => {
  try {
    const q = (req.query.q as string) ?? "";
    if (q.length < 2) return res.json([]);
    const results = await searchPlaces(q);
    res.json(results);
  } catch {
    res.json([]);
  }
});

export default router;
