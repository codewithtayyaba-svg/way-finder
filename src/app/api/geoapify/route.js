import { NextResponse } from "next/server";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const lat = searchParams.get("lat");
    const lon = searchParams.get("lon");
    const category = searchParams.get("category") || "accommodation";
    const radius = searchParams.get("radius") || "5000";

    if (!lat || !lon) {
      return NextResponse.json(
        { error: "Latitude and longitude are required." },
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

    const url = new URL("https://api.geoapify.com/v2/places");

    url.searchParams.set("categories", category);
    url.searchParams.set(
      "filter",
      `circle:${lon},${lat},${radius}`
    );
    url.searchParams.set("bias", `proximity:${lon},${lat}`);
    url.searchParams.set("limit", "100");
    url.searchParams.set("lang", "en");
    url.searchParams.set("apiKey", apiKey);

    const response = await fetch(url);

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: "Geoapify request failed.", details: data },
        { status: response.status }
      );
    }

    return NextResponse.json(data);

  } catch (error) {
    return NextResponse.json(
      { error: "Something went wrong.", details: error.message },
      { status: 500 }
    );
  }
}