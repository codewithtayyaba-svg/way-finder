import { NextResponse } from "next/server";

export async function GET() {
    try {
        const response = await fetch(
            "https://oilprices.pk/api/latest",
            {
                next: { revalidate: 300 },
            }
        );

        if (!response.ok) {
            throw new Error("Unable to fetch fuel prices.");
        }

        const data = await response.json();

        return NextResponse.json({
            success: true,
            source: "OilPrices.pk",
            fuelPrices: data,
        });

    } catch (error) {
        return NextResponse.json(
            {
                success: false,
                error: error.message,
            },
            { status: 500 }
        );
    }
}