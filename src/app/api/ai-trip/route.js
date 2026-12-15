import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

export async function POST(request) {
    try {
        const {
            destination,
            days,
            travelers,
            transportCost,
            nearbyPlaces,
        } = await request.json();

        if (
            !destination?.trim() ||
            Number(days) < 1 ||
            Number(travelers) < 1
        ) {
            return NextResponse.json(
                { error: "Please provide valid trip details." },
                { status: 400 }
            );
        }

        if (!process.env.GEMINI_API_KEY) {
            throw new Error("Gemini API key is missing.");
        }

        const prompt = `
You are an intelligent Pakistan travel planning assistant.

Create a complete travel plan using the following information.

Destination: ${destination}
Trip Duration: ${days} days
Travelers: ${travelers}
Transport Cost: PKR ${transportCost}

Available nearby places:
${JSON.stringify(nearbyPlaces || [])}

Requirements:

1. Create a separate itinerary for every day.
2. Recommend tourist attractions for each day.
3. Arrange nearby attractions together.
4. Give a short description of every recommended place.
5. Estimate hotel expenses for the complete trip.
6. Estimate food expenses for the complete trip.
7. Use the provided transport cost. Do not change it.
8. Estimate activities and sightseeing expenses.
9. Estimate other expenses.
10. Calculate total budget.
11. Calculate daily budget.
12. Calculate per-person budget.
13. Use Pakistani Rupees (PKR).
14. All prices must be approximate estimates, not verified live prices.
15. Do not claim hotel availability or confirmed bookings.
16. Do not invent hotel names or booking information.
17. Do not include hotel names in the budget breakdown.

Return ONLY valid JSON in this exact structure:

{
  "itinerary": [
    {
      "day": 1,
      "title": "Day title",
      "places": [
        {
          "name": "Place name",
          "description": "Short description"
        }
      ]
    }
  ],
  "budget": {
    "hotelCost": 0,
    "foodCost": 0,
    "transportCost": 0,
    "activitiesCost": 0,
    "otherCost": 0,
    "totalBudget": 0,
    "dailyBudget": 0,
    "perPersonBudget": 0
  },
  "disclaimer": "All prices are approximate estimates."
}

All budget values must be numbers, not strings.
Use the exact transport cost provided.
`;
let response;
let lastError;

for (let attempt = 1; attempt <= 3; attempt++) {
    try {
        response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: prompt,
            config: {
                temperature: 0.4,
                maxOutputTokens: 4000,
                responseMimeType: "application/json",
            },
        });

        break;

    } catch (error) {
        lastError = error;

        const errorMessage = String(error.message || "").toLowerCase();

        const temporaryError =
            errorMessage.includes("503") ||
            errorMessage.includes("unavailable") ||
            errorMessage.includes("high demand") ||
            errorMessage.includes("overloaded") ||
            errorMessage.includes("429") ||
            errorMessage.includes("resource_exhausted");

        if (!temporaryError || attempt === 3) {
            throw error;
        }

        console.log(`Gemini retry attempt: ${attempt}`);

        await new Promise(resolve =>
            setTimeout(resolve, attempt * 2000)
        );
    }
}

if (!response) {
    throw lastError || new Error("Gemini failed to generate a trip plan.");
}

const plan = JSON.parse(response.text);

        return NextResponse.json({
            success: true,
            plan,
        });

    } catch (error) {
    console.error("Gemini Trip Planner Error:", error);

    const message = String(error.message || "").toLowerCase();

    const isTemporaryError =
        message.includes("503") ||
        message.includes("unavailable") ||
        message.includes("high demand") ||
        message.includes("overloaded") ||
        message.includes("429") ||
        message.includes("resource_exhausted");

    return NextResponse.json(
        {
            error: isTemporaryError
                ? "AI service is temporarily busy. Please try again in a few moments."
                : error.message || "Unable to generate trip plan.",
        },
        {
            status: isTemporaryError ? 503 : 500,
        }
    );
}
}