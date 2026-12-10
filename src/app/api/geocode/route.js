import { NextResponse } from "next/server";

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);
        const city = searchParams.get("city");

        if (!city) {
            return NextResponse.json(
                { error: "Destination is required." },
                { status: 400 }
            );
        }

        const apiKey = process.env.GEOAPIFY_API_KEY;

        if (!apiKey) {
            return NextResponse.json(
                { error: "Geoapify API key is missing." },
                { status: 500 }
            );
        }

        const url = new URL("https://api.geoapify.com/v1/geocode/search");

        url.searchParams.set("text", city);
        url.searchParams.set("format", "json");
        url.searchParams.set("limit", "1");
        url.searchParams.set("apiKey", apiKey);

        const response = await fetch(url);
        const data = await response.json();

        if (!response.ok) {
            return NextResponse.json(
                { error: "Geocoding request failed.", details: data },
                { status: response.status }
            );
        }

        if (!data.results || data.results.length === 0) {
            return NextResponse.json(
                { error: "Destination not found." },
                { status: 404 }
            );
        }

        return NextResponse.json({
            lat: data.results[0].lat,
            lon: data.results[0].lon,
            formatted: data.results[0].formatted,
        });

    } catch (error) {
        return NextResponse.json(
            { error: "Something went wrong.", details: error.message },
            { status: 500 }
        );
    }
}