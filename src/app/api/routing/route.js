
import { NextResponse } from "next/server";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const startLat = searchParams.get("startLat");
    const startLon = searchParams.get("startLon");
    const endLat = searchParams.get("endLat");
    const endLon = searchParams.get("endLon");

    if (!startLat || !startLon || !endLat || !endLon) {
      return NextResponse.json(
        { error: "Starting and destination coordinates are required." },
        { status: 400 }
      );
    }

    const coordinates = [startLat, startLon, endLat, endLon];

    if (!coordinates.every((value) => Number.isFinite(Number(value)))) {
      return NextResponse.json(
        { error: "Invalid coordinates." },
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

    const url = new URL("https://api.geoapify.com/v1/routing");

    url.searchParams.set(
      "waypoints",
      `${startLat},${startLon}|${endLat},${endLon}`
    );
   url.searchParams.set("mode", "drive");
url.searchParams.set("lang", "en");
url.searchParams.set("details", "instruction_details");
url.searchParams.set("apiKey", apiKey);

    const response = await fetch(url);
    const data = await response.json();
    console.log("Route API Response:", data);
    console.log("Routing Error Details:", data.details);
    if (!response.ok) {
      return NextResponse.json(
        { error: "Routing request failed.", details: data },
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
