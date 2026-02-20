
import { GoogleGenAI, Type } from "@google/genai";
import { Employee } from "../types";

// Define the shape of the response we expect from AI
export interface AICategoryResult {
  categoryName: string;
  employeeIds: string[];
  count: number;
}

export interface AIFilterResponse {
  categories: AICategoryResult[];
  totalCount: number;
}

export const analyzeEmployeeRequest = async (
  query: string,
  employees: Employee[]
): Promise<AIFilterResponse> => {
  try {
    // Fix: Adhering to @google/genai initialization rules
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    // 1. Minimize data payload to save tokens and improve focus
    // We only send relevant fields for filtering/grouping
    const minimizedData = employees.map((e) => ({
      id: e.ID_NhanVien,
      name: e.hoTen,
      role: e.chucDanh, // Leader, Sub Leader...
      rank: e.capBac, // Technician, Manager...
      area: e.khuVuc, // Sub Assembly, etc.
      shift: e.caLamViec, // Ca A, Ca B...
      detail: e.chiTiet, // Line 1...
    }));

    // 2. Define Schema for structured JSON output
    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        categories: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              categoryName: {
                type: Type.STRING,
                description: "The name of the category based on user request (e.g., 'Leader Ca A', 'Part Leader')",
              },
              employeeIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of Employee IDs that belong to this category",
              },
              count: {
                type: Type.NUMBER,
                description: "Number of employees in this category",
              },
            },
            required: ["categoryName", "employeeIds", "count"],
          },
        },
        totalCount: {
            type: Type.NUMBER,
            description: "Total number of unique employees found across all categories",
        }
      },
      required: ["categories", "totalCount"],
    };

    // 3. call Gemini
    // Fix: Use allowed model name 'gemini-3-flash-preview' and response.text property access
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            text: `You are an expert HR Data Assistant. 
            User Request: "${query}"
            
            Here is the list of employees data (JSON):
            ${JSON.stringify(minimizedData)}

            Task:
            1. Analyze the User Request to identify specific groups or categories they want (e.g., "Part Leader", "Leader Ca A", "Sub Leader Ca A").
            2. Filter the employee list and assign them to these categories. 
            3. If the user asks for "Line PM", map this to "Part Leader" or "Sub Part Leader" if not explicitly found, or look for "Manager".
            4. Be strict with "Shift" (Ca A vs Ca B) if specified.
            5. Return a JSON object containing the categories, the list of matching Employee IDs for each, and the count.
            `,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    const text = response.text;
    if (text) {
      return JSON.parse(text.trim()) as AIFilterResponse;
    }
    
    throw new Error("No response from AI");
  } catch (error) {
    console.error("AI Filter Error:", error);
    throw error;
  }
};
