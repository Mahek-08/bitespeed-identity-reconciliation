import { Request, Response } from "express";
import { identifyContact } from "../services/identify.service";

export const identify = async (req: Request, res: Response) => {
  try {
    const result = await identifyContact(req.body);
    return res.status(200).json(result);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};