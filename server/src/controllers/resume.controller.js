import { createRequire } from "module";
const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

export async function parseResume(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded." });
    }

    let text = "";

    if (req.file.mimetype === "application/pdf") {
      try {
        const data = await pdfParse(req.file.buffer);
        text = data.text;
      } catch (_error) {
        return res.status(422).json({
          message: "The PDF file is corrupted or unreadable. Please try a different file format.",
        });
      }
    } else {
      text = req.file.buffer.toString("utf-8");
    }

    // Clean and trim the text
    text = text
      .replace(/\r\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[^\x20-\x7E\n]/g, " ")
      .trim()
      .slice(0, 6000);

    if (!text || text.length < 50) {
      return res.status(422).json({
        message:
          "Could not extract readable text from this file. Try a text-based PDF or paste your highlights manually.",
      });
    }

    return res.json({ text, charCount: text.length, source: req.file.originalname });
  } catch (error) {
    next(error);
  }
}
