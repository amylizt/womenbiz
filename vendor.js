import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { zodToJsonSchema } from "zod-to-json-schema";
import fs from 'fs';
import { parse } from 'csv-parse/sync';
import * as dotenv from 'dotenv';

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Schema to ensure Gemini returns a structured one-word category
const vendorSchema = z.object({
  category: z.string().describe("A one or two-word description of the business category."),
});

async function getBusinessCategory(record) {
  const name = record['name'];
  const narrative = record['narrative'];
  const website = record['website'];

  const prompt = `
    Business Name: "${name}"
    Website: ${website}
    CSV Description: ${narrative}
    INSTRUCTIONS:
    1. Use Google Search to visit the website provided above to understand their specific services.
    2. Provide a ONE or TWO-WORD category that best describes this business (e.g., "IT Consulting").
    3. Prioritize their actual service model (Consulting, Manufacturing, etc.) over generic industry terms.
    4. Return as a JSON object with the key "category".`


  // --- START OF REQUESTED TRY/CATCH BLOCK ---
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: zodToJsonSchema(vendorSchema),
      },
    });

    // The SDK returns text in a slightly different path depending on the version
    const responseText = response.text || response.candidates?.[0]?.content?.parts?.[0]?.text;
    return JSON.parse(responseText);
  } catch (error) {
    console.error(`❌ API Error for ${name}:`, error.message);
    return null;
  }
  // --- END OF REQUESTED TRY/CATCH BLOCK ---
}

async function main() {
  try {
    // Read the CSV file
    const fileContent = fs.readFileSync('SmallBusiness.csv', 'utf-8');
    
    // Parse CSV into objects
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true
    });

    const finalResults = [];

    console.log(`🚀 Starting processing for ${records.length} records...`);

    for (const record of records) {
      console.log(`🔍 Processing: ${record['name']}...`);
      
      const analysis = await getBusinessCategory(record);
      
      // Merge original columns with the new Category
      const enrichedEntry = {
        ...record,
        Category: analysis ? analysis.category : "Unknown"
      };
      
      finalResults.push(enrichedEntry);

      // Rate limiting delay (2 seconds as per model logic)
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    // Save all results to a JSON file
    fs.writeFileSync('business_categories.json', JSON.stringify(finalResults, null, 2));
    console.log(`\n🎉 Success! Data saved to business_categories.json`);

  } catch (err) {
    console.error("Critical Execution Error:", err);
  }
}

main();
